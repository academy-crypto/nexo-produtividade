// ---------------------------------------------------------------------------
// Chat Service — Orquestração do streaming de conversação com IA
// ---------------------------------------------------------------------------

import { callLLMStream } from '../../integrations/llm/router';
import { recordTelemetry } from './telemetry';
import { buildWorkspaceSnapshot } from './context';
import { buildChatSystemPrompt } from './prompts';
import {
  extractSuggestedTask,
  extractCompositeReview,
  extractConfirmableAction,
  extractProposedAutomation,
  stripRawActionMarkers,
  createMarkerSafeChunkFilter,
} from './extractors';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface WorkspaceContext {
  tasks?: unknown[];
  goals?: unknown[];
  habits?: unknown[];
  integrations?: unknown[];
  weeklyReviews?: unknown[];
  user?: unknown;
  [key: string]: unknown;
}

interface AgentConfig {
  name: string;
  systemPrompt?: string;
  allowedActions?: string[];
}

interface ChatServiceInput {
  messages: ChatMessage[];
  context: WorkspaceContext;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
  summarizedContext?: string;
  skillSystemPrompt?: string;
  agent?: AgentConfig;
}

type ConfirmableActionResult =
  | { type: 'complete_task'; taskId: string; taskTitle: string }
  | { type: 'reschedule_task'; taskId: string; taskTitle: string; newDueDate: string }
  | { type: 'link_task_goal'; taskId: string; taskTitle: string; goalId: string; goalTitle: string }
  | { type: 'reschedule_batch'; taskIds: string[]; taskTitles: string[]; newDueDate: string }
  | { type: 'complete_batch'; taskIds: string[]; taskTitles: string[] };

interface ChatServiceOutput {
  reply: string;
  suggestedTask: ReturnType<typeof extractSuggestedTask>['suggestedTask'];
  compositeAction: ReturnType<typeof extractCompositeReview>['compositeAction'];
  confirmableAction: ConfirmableActionResult | null;
  proposedAutomation: ReturnType<typeof extractProposedAutomation>['proposedAutomation'];
  sources: Array<{ noteTitle: string }>;
  provider: string;
}

// ---------------------------------------------------------------------------
// F6.4 — Extração de citações de fonte [[FONTE nota="..."]]
// ---------------------------------------------------------------------------

function extractSources(text: string): {
  cleanText: string;
  sources: Array<{ noteTitle: string }>;
} {
  const sources: Array<{ noteTitle: string }> = [];
  const markerRegex = /\[\[FONTE\s+nota="([^"]*)"\]\]\s*/g;
  
  let match;
  while ((match = markerRegex.exec(text)) !== null) {
    const noteTitle = match[1]?.trim();
    if (noteTitle) {
      sources.push({ noteTitle });
    }
  }

  const cleanText = text.replace(markerRegex, '').trim();
  return { cleanText, sources };
}

// ---------------------------------------------------------------------------
// Core Chat Orchestration
// ---------------------------------------------------------------------------

/**
 * Processa uma conversa de chat com streaming, extrai ações estruturadas e
 * aplica scope enforcement do agente.
 * 
 * Fluxo:
 * 1. Constrói system prompt (base + agent + skill)
 * 2. Chama LLM com streaming filtrado (markers seguros)
 * 3. Extrai ações estruturadas em ordem de prioridade:
 *    - Revisão composta (CRIAR_REVISÃO)
 *    - Ação confirmável (CONCLUIR/REAGENDAR/LIGAR_META)
 *    - Automação proposta (PROPOR_AUTOMACAO)
 *    - Tarefa sugerida (SUGERIR_TAREFA)
 * 4. Extrai citações de fonte (FONTE)
 * 5. Limpa marcadores residuais
 * 6. Aplica scope enforcement (allowedActions do agente)
 * 7. Registra telemetria
 */
export async function processChatStream(
  input: ChatServiceInput,
  onChunk: (text: string) => void
): Promise<ChatServiceOutput> {
  const {
    messages,
    context,
    userApiKey,
    userProvider,
    userModel,
    summarizedContext,
    skillSystemPrompt,
    agent,
  } = input;

  const lastUserMessage = messages[messages.length - 1]?.content ?? '';
  
  // F6.4 — a pergunta atual vira query de recuperação das notas mais
  // relevantes, cujo conteúdo entra no snapshot (NOTAS RELEVANTES).
  const contextStr = buildWorkspaceSnapshot(context as any, lastUserMessage);

  // IA-08 / IA-07 — compõe o system prompt efetivo em camadas sobre o prompt
  // base: persona+escopo do agente e a skill ativa da mensagem.
  let effectiveSystemPrompt = buildChatSystemPrompt({ contextStr, agent, skillSystemPrompt });

  // Histórico de mensagens anteriores (exceto a última)
  const historyStr = messages
    .slice(0, -1)
    .map(m => `${m.role === 'user' ? 'Usuário' : 'Assistente'}: ${m.content}`)
    .join('\n');

  const summaryPrefix = summarizedContext ? `[Resumo da conversa anterior: ${summarizedContext}]\n\n` : '';
  const fullPrompt = summaryPrefix + (historyStr ? `${historyStr}\nUsuário: ${lastUserMessage}` : lastUserMessage);

  // Filtro de segurança para marcadores: só libera chunks seguros durante streaming
  const emitSafeChunk = createMarkerSafeChunkFilter(onChunk);

  // F6.2 — telemetria: mede a latência da chamada de LLM e regista o
  // resultado (provider + ok) para o /api/ai/stats agregar.
  const llmStartedAt = Date.now();
  
  try {
    const { fullText, provider } = await callLLMStream(
      fullPrompt,
      effectiveSystemPrompt,
      emitSafeChunk,
      userApiKey,
      userProvider,
      userModel
    );
    
    recordTelemetry(provider, Date.now() - llmStartedAt, true);

    // Cadeia de extração de marcações, na ordem de prioridade: revisão
    // composta primeiro (Fase 3), depois ação confirmável sobre tarefa
    // existente (Fase 18), automação proposta (Fase 6.1), e só por último
    // sugestão de tarefa NOVA (C2) — o systemPrompt já instrui o modelo a
    // emitir no máximo uma marcação por resposta, então isto é uma cadeia de
    // fallback, não uma combinação.
    const { cleanText, compositeAction } = extractCompositeReview(fullText);

    let reply = cleanText;
    let suggestedTask: ReturnType<typeof extractSuggestedTask>['suggestedTask'] = null;
    let confirmableAction: ConfirmableActionResult | null = null;
    let proposedAutomation: ReturnType<typeof extractProposedAutomation>['proposedAutomation'] = null;

    if (!compositeAction) {
      const confirmableResult = extractConfirmableAction(reply);
      if (confirmableResult.confirmableAction) {
        reply = confirmableResult.cleanText;
        confirmableAction = confirmableResult.confirmableAction;
      } else {
        const automationResult = extractProposedAutomation(reply);
        if (automationResult.proposedAutomation) {
          reply = automationResult.cleanText;
          proposedAutomation = automationResult.proposedAutomation;
        } else {
          const suggestedResult = extractSuggestedTask(reply);
          reply = suggestedResult.reply;
          suggestedTask = suggestedResult.suggestedTask;
        }
      }
    }

    // IA-07 — impõe o escopo de ações do agente: ações fora do `allowedActions`
    // são descartadas do payload estruturado (o texto continua limpo; a UI
    // simplesmente não oferece o botão de confirmação). allowedActions vazio ou
    // ausente = sem restrição (não existe UI para editá-lo ainda).
    const agentAllowed =
      agent?.allowedActions && agent.allowedActions.length > 0 ? new Set(agent.allowedActions) : null;
    const agentAllows = (kind: string) => !agentAllowed || agentAllowed.has(kind);
    
    if (confirmableAction && !agentAllows(confirmableAction.type)) confirmableAction = null;
    if (suggestedTask && !agentAllows('suggest_task')) suggestedTask = null;
    if (proposedAutomation && !agentAllows('propose_automation')) proposedAutomation = null;

    // F6.4 — citação de fonte: independente das ações, extrai [[FONTE ...]]
    // da resposta final. A extração corre depois da cadeia de ações porque a
    // citação pode coexistir com uma única ação (o systemPrompt já manda não
    // combinar; isto é só defesa em profundidade).
    const sourceResult = extractSources(reply);
    reply = sourceResult.cleanText;

    // Fase 7 — garante que nenhum marcador interno [[...]] residual chegue ao
    // usuário, mesmo quando a extração estruturada acima não o capturou.
    reply = stripRawActionMarkers(reply);

    return {
      reply,
      suggestedTask,
      compositeAction: compositeAction || null,
      confirmableAction,
      proposedAutomation,
      sources: sourceResult.sources,
      provider,
    };

  } catch (error) {
    const latency = Date.now() - llmStartedAt;
    recordTelemetry(userProvider || 'unknown', latency, false);
    throw error; // Propaga pro handler do endpoint
  }
}
