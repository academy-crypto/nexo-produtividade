/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Fase 19 — extraído do `AIAssistant.tsx` (balão flutuante) pra ser
 * reaproveitado pelo Hub de IA (`AssistantWorkspacePage`), sem duplicar o
 * parsing de SSE em dois lugares — um bug corrigido num dos dois surfaces e
 * não no outro é exatamente o tipo de coisa que esse tipo de duplicação
 * costuma gerar.
 *
 * O hook cuida só de ESTADO e LÓGICA (mensagens, streaming, persistência,
 * confirmação de ações). Renderização fica inteiramente fora dele — quem usa
 * decide como desenhar a lista de mensagens e o composer.
 *
 * Fase 2.2 — a thread global (`messages` + `ai_conversations`) pertence ao
 * balão flutuante. O Hub de IA usa `historyOverride`/`persistToThread: false`
 * e marca suas mensagens com `origin: 'hub'`, para que elas nunca vazem para
 * o balão nem sejam persistidas na thread global.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { ChatMessage, Task, Goal, Habit, Note, Plan, Attachment, TaskTemplate, DailyPlanning, WeeklyReview, AISettings, ActivityLogEntry, AutomationRule, AutomationActionType } from '../types';
import { fetchAIConversation, saveAIConversation } from '../data/repository';
import { todayLocalStr } from '../data/dateUtils';
import { parseMentions } from '../data/mentionUtils';

interface UndoEntry {
  taskId: string;
  previousStatus?: Task['status'];
  previousDueDate?: string;
}

export interface UseAIChatParams {
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  notes: Note[];
  plans: Plan[];
  attachments: Attachment[];
  taskTemplates: TaskTemplate[];
  planning?: DailyPlanning[];
  reviews?: WeeklyReview[];
  activityLog?: ActivityLogEntry[];
  aiSettings: AISettings;
  userId?: string;
  activeTab?: string;
  /** Fase 18 — Ações confirmáveis: só disparam depois do clique de confirmação, nunca automaticamente. */
  onCompleteTask?: (taskId: string) => void;
  onRescheduleTask?: (taskId: string, newDueDate: string) => void;
  onLinkTaskToGoal?: (taskId: string, goalId: string, goalTitle: string) => void;
  /** Fase 3.3 — Ações sobre hábitos e notas */
  onCreateHabit?: (title: string, category: string, frequency: string, weeklyTarget?: number) => void;
  onCreateNote?: (title: string, content: string) => void;
  /** Fase 4.1 — Ações em lote */
  onRescheduleBatch?: (taskIds: string[], newDueDate: string) => void;
  onCompleteBatch?: (taskIds: string[]) => void;
  /** F4.1 — Restaura estado anterior (undo de complete_task) */
  onRestoreTaskStatus?: (taskId: string, status: Task['status']) => void;
  /** F6.1 — Cria uma regra de automação proposta pela IA */
  onCreateAutomationRule?: (rule: { name: string; triggerType: AutomationRule['triggerType']; triggerDays: number; actionType: AutomationActionType; actionValue?: Task['status'] }) => void;
}

// ---------------------------------------------------------------------------
// SSE client — /api/ai/chat responde em text/event-stream. Um bloco de
// evento vem separado por linha em branco ("event: X\ndata: Y\n\n"); função
// pura e isolada pra poder testar sem precisar simular um fetch de verdade.
// ---------------------------------------------------------------------------

/**
 * Fase 2.2 / IA-07 / IA-08 — opções de envio de mensagem.
 * Permitem ao Hub de IA isolar o histórico por sessão, não gravar na thread
 * global, aplicar skill como system prompt e restringir o escopo do agente.
 */
export interface SendMessageOptions {
  /** Histórico da sessão atual (Hub de IA). Quando presente, é ele que vai ao
   * modelo — não a thread global — evitando vazar mensagens de outras sessões
   * para o contexto do LLM. */
  historyOverride?: ChatMessage[];
  /** Quando false, a mensagem não é gravada na thread global (ai_conversations)
   * nem aparece no balão flutuante. O Hub usa isso porque as conversas vivem
   * em `ai_session_messages` (produtos diferentes, ver Fase 2.2). */
  persistToThread?: boolean;
  /** Instruções de skill aplicadas como system prompt no backend (IA-08), em
   * vez de serem prefixadas na mensagem de usuário. */
  skillSystemPrompt?: string;
  /** Agente ativo — o backend impõe `allowedActions` (IA-07). */
  agent?: { id: string; name: string; systemPrompt?: string; allowedActions?: string[] };
}

function parseSseEventBlock(rawBlock: string): { event: string; data: string } | null {
  let eventName = 'message';
  let dataLine = '';
  for (const line of rawBlock.split('\n')) {
    if (line.startsWith('event:')) eventName = line.slice('event:'.length).trim();
    else if (line.startsWith('data:')) dataLine = line.slice('data:'.length).trim();
  }
  return dataLine ? { event: eventName, data: dataLine } : null;
}

interface ChatStreamChunkPayload { text: string }
interface ChatStreamDonePayload {
  reply: string;
  suggestedTask?: ChatMessage['suggestedTask'];
  provider?: string;
  compositeAction?: ChatMessage['compositeAction'];
  confirmableAction?: ChatMessage['confirmableAction'];
  proposedAutomation?: ChatMessage['proposedAutomation'];
  sources?: ChatMessage['sources'];
}
interface ChatStreamErrorPayload { error: string }

export function useAIChat({
  tasks,
  goals,
  habits,
  notes,
  plans,
  attachments,
  taskTemplates,
  planning = [],
  reviews = [],
  activityLog = [],
  aiSettings,
  userId,
  activeTab,
  onCompleteTask,
  onRescheduleTask,
  onLinkTaskToGoal,
  onCreateHabit,
  onCreateNote,
  onRescheduleBatch,
  onCompleteBatch,
  onRestoreTaskStatus,
  onCreateAutomationRule,
}: UseAIChatParams) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // Id da mensagem do assistente sendo escrita em tempo real via streaming —
  // só existe enquanto o "chunk" está chegando; controla o cursor piscando.
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  // Fase 18: ids de mensagens cujo confirmableAction já foi confirmado —
  // troca o botão por um "Feito" e impede clique duplo disparando a mutação
  // duas vezes (ex.: reagendar a mesma tarefa duas vezes seguidas).
  const [confirmedActionIds, setConfirmedActionIds] = useState<Set<string>>(new Set());
  // F4.1: undo snapshots — guarda estado anterior antes de aplicar cada ação
  const [undoSnapshots, setUndoSnapshots] = useState<Map<string, UndoEntry[]>>(new Map());
  // F1: AbortController para cancelar requisição em andamento.
  const abortRef = useRef<AbortController | null>(null);
  // F2.6: metadados do último snapshot enviado para transparência de contexto
  const [lastContextSnapshot, setLastContextSnapshot] = useState<{
    tasksCount: number; goalsCount: number; habitsCount: number;
    notesCount: number; plansCount: number; messagesCount: number;
  } | null>(null);
  // F4.2: última mensagem do utilizador (para regenerar)
  const lastUserMessageRef = useRef<string>('');
  // F5.1: sumarização de memória
  const summarizedContextRef = useRef<string | null>(null);
  const lastSummarizedCountRef = useRef<number>(0);
  const isSummarizingRef = useRef(false);

  // C1: Carregar histórico de conversa do Supabase ao iniciar. Só o balão
  // flutuante usa esta thread global; o Hub de IA carrega por sessão
  // (`fetchAISessionMessages` em `AssistantWorkspacePage`). Fase 2.2.
  useEffect(() => {
    if (userId) {
      fetchAIConversation(userId).then(loadedMsgs => {
        if (loadedMsgs && loadedMsgs.length > 0) {
          setMessages(loadedMsgs);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // C1: Salvar histórico de conversa após cada nova mensagem (com limite max de 50 msgs persistidas).
  // Fase 2.2: mensagens originadas no Hub de IA (origin === 'hub') NÃO entram
  // na thread global (`ai_conversations`) — elas vivem em `ai_session_messages`.
  useEffect(() => {
    if (userId && messages.length > 0) {
      const threadMessages = messages.filter(m => m.origin !== 'hub');
      if (threadMessages.length > 0) {
        saveAIConversation(userId, threadMessages.slice(-50));
      }
    }
  }, [messages, userId]);

  // F5.1: Sumarizar mensagens antigas quando ultrapassa o limiar
  const SUMMARIZE_THRESHOLD = 20;
  useEffect(() => {
    // Fase 2.2: a sumarização cobre só a thread global (balão), sem sessões do Hub.
    const threadMessages = messages.filter(m => m.origin !== 'hub');
    if (!userId || threadMessages.length < SUMMARIZE_THRESHOLD || isSummarizingRef.current) return;
    const unsummarized = threadMessages.length - lastSummarizedCountRef.current;
    if (unsummarized < 5) return;

    const toSummarize = threadMessages.slice(0, lastSummarizedCountRef.current || threadMessages.length - 10);
    if (toSummarize.length < 3) return;

    isSummarizingRef.current = true;
    const msgsForApi = toSummarize.map(m => ({ role: m.role, content: m.content }));

    fetch('/api/ai/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: msgsForApi, userId }),
    })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.summary) {
          summarizedContextRef.current = data.summary;
          lastSummarizedCountRef.current = toSummarize.length;
        }
      })
      .catch(e => console.warn('[useAIChat] Falha ao sumarizar:', e))
      .finally(() => { isSummarizingRef.current = false; });
  }, [messages, userId]);

  const handleClearHistory = () => {
    setMessages([]);
    summarizedContextRef.current = null;
    lastSummarizedCountRef.current = 0;
    if (userId) {
      saveAIConversation(userId, []);
    }
  };

  // Fase 18 — só chama a mutação real depois do clique no card; nunca a
  // partir da resposta da IA sozinha, mesmo que o marcador já tenha chegado.
  // F4.1 — também captura undo snapshot antes de aplicar.
  const handleConfirmAction = useCallback((msg: ChatMessage, filteredIds?: string[]) => {
    const action = msg.confirmableAction;
    if (!action || confirmedActionIds.has(msg.id)) return;

    const entries: UndoEntry[] = [];

    if (action.type === 'complete_task') {
      if (!onCompleteTask) return;
      const task = tasks.find(t => t.id === action.taskId);
      if (task) entries.push({ taskId: action.taskId, previousStatus: task.status });
      onCompleteTask(action.taskId);
    } else if (action.type === 'reschedule_task') {
      if (!onRescheduleTask) return;
      const task = tasks.find(t => t.id === action.taskId);
      if (task) entries.push({ taskId: action.taskId, previousDueDate: task.dueDate });
      onRescheduleTask(action.taskId, action.newDueDate);
    } else if (action.type === 'link_task_goal') {
      if (!onLinkTaskToGoal) return;
      onLinkTaskToGoal(action.taskId, action.goalId, action.goalTitle);
    } else if (action.type === 'create_habit') {
      if (!onCreateHabit) return;
      onCreateHabit(action.habitTitle, action.habitCategory, action.habitFrequency, action.weeklyTarget);
    } else if (action.type === 'create_note') {
      if (!onCreateNote) return;
      onCreateNote(action.noteTitle, action.noteContent);
    } else if (action.type === 'reschedule_batch') {
      if (!onRescheduleBatch) return;
      const targetIds = filteredIds || action.taskIds;
      targetIds.forEach(id => {
        const task = tasks.find(t => t.id === id);
        if (task) entries.push({ taskId: id, previousDueDate: task.dueDate });
      });
      onRescheduleBatch(targetIds, action.newDueDate);
    } else if (action.type === 'complete_batch') {
      if (!onCompleteBatch) return;
      const targetIds = filteredIds || action.taskIds;
      targetIds.forEach(id => {
        const task = tasks.find(t => t.id === id);
        if (task) entries.push({ taskId: id, previousStatus: task.status });
      });
      onCompleteBatch(targetIds);
    }

    if (entries.length > 0) {
      setUndoSnapshots(prev => new Map(prev).set(msg.id, entries));
    }
    setConfirmedActionIds(prev => new Set(prev).add(msg.id));
  }, [tasks, confirmedActionIds, onCompleteTask, onRescheduleTask, onLinkTaskToGoal, onCreateHabit, onCreateNote, onRescheduleBatch, onCompleteBatch]);

  // F4.1 — Desfaz a última ação confirmada
  const handleUndo = useCallback((msgId: string) => {
    const snapshot = undoSnapshots.get(msgId);
    if (!snapshot) return;

    let applied = false;
    snapshot.forEach(entry => {
      if (entry.previousStatus !== undefined && onRestoreTaskStatus) {
        onRestoreTaskStatus(entry.taskId, entry.previousStatus);
        applied = true;
      } else if (entry.previousDueDate !== undefined && onRescheduleTask) {
        onRescheduleTask(entry.taskId, entry.previousDueDate);
        applied = true;
      }
    });

    if (!applied) return;

    setUndoSnapshots(prev => {
      const next = new Map(prev);
      next.delete(msgId);
      return next;
    });
    setConfirmedActionIds(prev => {
      const next = new Set(prev);
      next.delete(msgId);
      return next;
    });
  }, [undoSnapshots, onRestoreTaskStatus, onRescheduleTask]);

  // F6.1 — Confirma uma automação proposta pela IA: chama o handler real
  // (createAutomationRule) e marca a mensagem como feita. Sem undo — a
  // regra criada é gerida na vista de Automação (toggle/apagar).
  const handleConfirmAutomation = useCallback((msg: ChatMessage) => {
    const automation = msg.proposedAutomation;
    if (!automation || !onCreateAutomationRule || confirmedActionIds.has(msg.id)) return;
    onCreateAutomationRule({
      name: automation.name,
      triggerType: automation.triggerType,
      triggerDays: automation.triggerDays,
      actionType: automation.actionType,
      actionValue: automation.actionValue,
    });
    setConfirmedActionIds(prev => new Set(prev).add(msg.id));
  }, [onCreateAutomationRule, confirmedActionIds]);

  const sendMessage = async (text: string, replaceLast?: boolean, options?: SendMessageOptions) => {
    if (!text.trim() || isLoading) return;

    lastUserMessageRef.current = text.trim();

    // Fase 2.2 — origem: mensagens do Hub de IA não entram na thread global.
    const origin: 'hub' | undefined = options?.persistToThread === false ? 'hub' : undefined;
    // Fase 2.2 — base de histórico: a sessão atual (Hub) ou a thread do balão
    // (sem mensagens de sessões do Hub, para não vazar contexto entre produtos).
    const threadMessages = options?.historyOverride ?? messages.filter(m => m.origin !== 'hub');

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toISOString(),
      origin,
    };

    // F4.2: se for substituir, remove o último par (user + assistant) primeiro
    if (replaceLast && threadMessages.length < 2) return;
    const baseMessages = replaceLast ? threadMessages.slice(0, -2) : threadMessages;
    if (replaceLast) setMessages(baseMessages);

    const updatedMessages = [...baseMessages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);

    let assistantId: string | null = null;
    let assistantStarted = false;

    try {
      // C3: Snapshot otimizado por relevância e ordenação por prazo
      const todayStr = todayLocalStr();

      // F5.3 — menções "@Título" ancoram entidades específicas no contexto,
      // forçando-as a entrar mesmo fora do top-N por relevância.
      const { anchoredTasks, anchoredGoals, anchoredNotes } = parseMentions(text, tasks, goals, notes);

      const pendingTaskIds = new Set<string>();
      const pendingTasks = [
        ...anchoredTasks.filter(t => t.status !== 'completed'),
        ...tasks
          .filter(t => t.status !== 'completed')
          .sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99')),
      ]
        .filter(t => { if (pendingTaskIds.has(t.id)) return false; pendingTaskIds.add(t.id); return true; })
        .slice(0, 15);

      const relevantGoalIds = new Set<string>();
      const relevantGoals = [
        ...anchoredGoals.filter(g => g.progress < 100),
        ...goals.filter(g => g.progress < 100),
      ]
        .filter(g => { if (relevantGoalIds.has(g.id)) return false; relevantGoalIds.add(g.id); return true; })
        .slice(0, 10);

      // F6.4 — Q&A sobre notas: o servidor recupera as notas mais relevantes
      // para a pergunta, então o cliente envia um leque maior de notas (com
      // conteúdo) em vez de só as 5 principais. As @menções continuam primeiro.
      const anchoredNoteIds = new Set<string>();
      const contextNotes = [
        ...anchoredNotes,
        ...notes,
      ]
        .filter(n => { if (anchoredNoteIds.has(n.id)) return false; anchoredNoteIds.add(n.id); return true; })
        .slice(0, 30);

      // Envia janela deslizante de no máximo 10 mensagens
      const recentHistory = updatedMessages.slice(-10).map(m => ({ role: m.role, content: m.content }));

      setLastContextSnapshot({
        tasksCount: pendingTasks.length,
        goalsCount: relevantGoals.length,
        habitsCount: habits.slice(0, 10).length,
        notesCount: contextNotes.length,
        plansCount: plans.slice(0, 5).length,
        messagesCount: recentHistory.length,
      });

      const controller = new AbortController();
      abortRef.current = controller;

      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: recentHistory,
          context: {
            todayStr,
            activeTab,
            tasks: pendingTasks,
            goals: relevantGoals,
            habits: habits.slice(0, 10),
            notes: contextNotes,
            plans: plans.slice(0, 5),
            attachments: attachments.slice(0, 5),
            templates: taskTemplates.slice(0, 5),
            planning: planning.slice(0, 3),
            reviews: reviews.slice(0, 2),
            recentActivity: activityLog.slice(0, 20),
          },
          userApiKey: aiSettings.provider !== 'integrated' ? aiSettings.apiKey : undefined,
          userProvider: aiSettings.provider !== 'integrated' ? aiSettings.provider : undefined,
          userModel: aiSettings.model || undefined,
          summarizedContext: summarizedContextRef.current || undefined,
          skillSystemPrompt: options?.skillSystemPrompt,
          agent: options?.agent,
        }),
      });

      // Rate limit (429) e erro de validação (400) não passam pelo caminho de
      // streaming — o servidor responde com JSON normal antes de sequer abrir
      // o event-stream, então o content-type é o jeito confiável de distinguir
      // os dois casos (status por si só não bastaria: um "error" também pode
      // vir dentro da stream já aberta, tratado mais abaixo).
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('text/event-stream')) {
        const data = await response.json().catch(() => ({}));
        let errorMsg: string;
        if (response.status === 429) {
          errorMsg = 'Muitas requisições de IA em pouco tempo. Aguarde alguns minutos antes de tentar de novo.';
        } else if ((response.status === 401 || response.status === 403) && aiSettings.provider !== 'integrated') {
          errorMsg = 'Erro de autenticação. Verifique sua chave de IA nas Configurações.';
        } else {
          errorMsg = data.error || 'Ocorreu um erro ao processar sua mensagem.';
        }
        setMessages(prev => [...prev, {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: errorMsg,
          timestamp: new Date().toISOString(),
          origin,
        }]);
        return;
      }

      if (!response.body) throw new Error('Resposta sem corpo de stream.');

      // A mensagem do assistente só entra na lista quando o primeiro chunk
      // chega — até lá o "Pensando..." continua visível, em vez de mostrar
      // uma bolha vazia esperando o primeiro token.
      assistantId = crypto.randomUUID();
      assistantStarted = false;
      let sawTerminalEvent = false;
      let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
      const decoder = new TextDecoder();
      let buffer = '';

      try {
        reader = response.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() || '';

          for (const rawBlock of blocks) {
            if (!rawBlock.trim()) continue;
            const parsedBlock = parseSseEventBlock(rawBlock);
            if (!parsedBlock) continue;

            if (parsedBlock.event === 'chunk') {
              const { text: chunkText } = JSON.parse(parsedBlock.data) as ChatStreamChunkPayload;
              if (!assistantStarted) {
                assistantStarted = true;
                setIsLoading(false);
                setStreamingMessageId(assistantId);
                setMessages(prev => [...prev, {
                  id: assistantId,
                  role: 'assistant',
                  content: chunkText,
                  timestamp: new Date().toISOString(),
                  origin,
                }]);
              } else {
                setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: m.content + chunkText } : m));
              }
            } else if (parsedBlock.event === 'done') {
              sawTerminalEvent = true;
              const donePayload = JSON.parse(parsedBlock.data) as ChatStreamDonePayload;
              setIsLoading(false);
              setStreamingMessageId(null);
              setMessages(prev => prev.map(m => m.id === assistantId ? {
                ...m,
                content: donePayload.reply,
                suggestedTask: donePayload.suggestedTask || null,
                provider: donePayload.provider,
                compositeAction: donePayload.compositeAction || null,
                confirmableAction: donePayload.confirmableAction || null,
                proposedAutomation: donePayload.proposedAutomation || null,
                sources: donePayload.sources || null,
              } : m));
            } else if (parsedBlock.event === 'error') {
              sawTerminalEvent = true;
              const errorPayload = JSON.parse(parsedBlock.data) as ChatStreamErrorPayload;
              setIsLoading(false);
              setStreamingMessageId(null);
              if (assistantStarted) {
                // Já tinha texto na tela quando o provider caiu no meio —
                // mantém o que foi gerado e anexa o aviso, em vez de apagar.
                setMessages(prev => prev.map(m => m.id === assistantId
                  ? { ...m, content: `${m.content}\n\n⚠️ ${errorPayload.error}` }
                  : m));
              } else {
                setMessages(prev => [...prev, {
                  id: assistantId,
                  role: 'assistant',
                  content: errorPayload.error || 'Ocorreu um erro ao processar sua mensagem.',
                  timestamp: new Date().toISOString(),
                  origin,
                }]);
              }
            }
          }
        }
      } finally {
        reader?.releaseLock();
      }

      // A conexão fechou sem um evento "done"/"error" — queda de rede, aba
      // fechada no meio, etc. Não deixa a mensagem parecer completa quando
      // não foi.
      if (!sawTerminalEvent && assistantStarted) {
        setStreamingMessageId(null);
        setMessages(prev => prev.map(m => m.id === assistantId
          ? { ...m, content: `${m.content}\n\n⚠️ A conexão foi interrompida antes do fim da resposta.` }
          : m));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        // F1: abortamento silencioso — o utilizador clicou "Parar"
        if (assistantStarted) {
          setMessages(prev => prev.map(m => m.id === assistantId
            ? { ...m, content: m.content + '\n\n⚠️ Resposta interrompida.' }
            : m));
        }
      } else {
        setMessages(prev => [...prev, {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: 'Erro de conexão. Verifique sua internet.',
          timestamp: new Date().toISOString(),
          origin,
        }]);
      }
    } finally {
      abortRef.current = null;
      setIsLoading(false);
      setStreamingMessageId(null);
    }
  };

  const abort = () => {
    abortRef.current?.abort();
    abortRef.current = null;
  };

  // F4.2 — Regenera a última resposta: remove o par anterior e reenvia
  const handleRegenerate = async () => {
    if (lastUserMessageRef.current && !isLoading) {
      await sendMessage(lastUserMessageRef.current, true);
    }
  };

  // F6.2 — Feedback 👍/👎 por resposta. Persiste no histórico (o efeito de
  // persistência observa `messages`) e manda fire-and-forget pro backend.
  const rateMessage = useCallback((messageId: string, rating: 'up' | 'down') => {
    const provider = messages.find(m => m.id === messageId)?.provider;
    setMessages(prev => prev.map(m => m.id === messageId && m.role === 'assistant'
      ? { ...m, feedback: rating }
      : m));
    fetch('/api/ai/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, rating }),
    }).catch(() => {});
  }, [messages]);

  return {
    messages,
    input,
    setInput,
    isLoading,
    streamingMessageId,
    confirmedActionIds,
    sendMessage,
    handleConfirmAction,
    handleConfirmAutomation,
    handleClearHistory,
    handleUndo,
    handleRegenerate,
    rateMessage,
    abort,
    lastContextSnapshot,
    undoSnapshots,
  };
}
