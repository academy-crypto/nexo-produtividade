import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Bot, Loader2, ClipboardCheck, CheckCircle2, CalendarClock, Link2, Info, Flame, StickyNote, X, Copy, RotateCcw, Undo2, ListChecks, ThumbsUp, ThumbsDown } from 'lucide-react';
import { ChatMessage, CompositeReviewAction, Goal, ProposedAutomation, TaskStatus } from '../types';
import { todayLocalStr } from '../data/dateUtils';
import { stripActionMarkers, stripMarkdownForPlainText } from '../data/cleanText';

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'A Fazer',
  in_progress: 'Em Andamento',
  completed: 'Concluído',
  postponed: 'Adiado',
};

function formatDatePtShort(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

interface ContextSnapshot {
  tasksCount: number; goalsCount: number; habitsCount: number;
  notesCount: number; plansCount: number; messagesCount: number;
}

interface AIChatMessagesProps {
  messages: ChatMessage[];
  isLoading: boolean;
  streamingMessageId: string | null;
  confirmedActionIds: Set<string>;
  lastContextSnapshot?: ContextSnapshot | null;
  onQuickCreateTask?: (title: string, priority?: string, category?: string, dueDate?: string, goalId?: string) => void;
  onSaveReview?: (action: CompositeReviewAction) => void;
  onConfirmAction: (msg: ChatMessage, filteredIds?: string[]) => void;
  /** F6.1 — confirma a automação proposta pela IA */
  onConfirmAutomation?: (msg: ChatMessage) => void;
  onUndo?: (msgId: string) => void;
  onRegenerate?: () => void;
  /** F6.2 — regista feedback 👍/👎 numa resposta do assistente. */
  onRateMessage?: (msgId: string, rating: 'up' | 'down') => void;
  undoableIds?: ReadonlySet<string>;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  goals?: Goal[];
}

function ContextChip({ snapshot }: { snapshot: ContextSnapshot }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="mt-1">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-[9px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors cursor-pointer"
      >
        <Info className="w-2.5 h-2.5" />
        baseado em {snapshot.tasksCount} tarefas · {snapshot.goalsCount} metas · {snapshot.messagesCount} msgs
      </button>
      {expanded && (
        <div className="mt-1 px-2 py-1 rounded-md bg-zinc-50 dark:bg-zinc-800/50 text-[9px] text-zinc-400 dark:text-zinc-500 space-y-0.5">
          <p>{snapshot.tasksCount} tarefas pendentes · {snapshot.goalsCount} metas ativas</p>
          <p>{snapshot.habitsCount} hábitos · {snapshot.notesCount} notas · {snapshot.plansCount} planos</p>
          <p>janela de {snapshot.messagesCount} mensagens</p>
        </div>
      )}
    </div>
  );
}

const CATEGORY_OPTIONS = ['Trabalho', 'Pessoal', 'Saúde', 'Finanças', 'Estudos'] as const;

interface SuggestedTaskEditorProps {
  task: NonNullable<ChatMessage['suggestedTask']>;
  goals: Goal[];
  onQuickCreateTask: NonNullable<AIChatMessagesProps['onQuickCreateTask']>;
}

function SuggestedTaskEditor({ task, goals, onQuickCreateTask }: SuggestedTaskEditorProps) {
  const [dueDate, setDueDate] = useState(task.dueDate || todayLocalStr());
  const [category, setCategory] = useState(task.category);
  const [goalId, setGoalId] = useState(task.goalId || '');
  const activeGoals = goals.filter(g => g.status !== 'completed');

  return (
    <div className="mt-2.5 rounded-r-md border-l-4 border-emerald-500 bg-emerald-500/[0.05] dark:bg-emerald-500/[0.08] py-1.5 pl-3 pr-2 space-y-2">
      <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 leading-snug">
        "{task.title}"
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <label className="text-[10px] text-zinc-500 dark:text-zinc-400">Data:</label>
        <input
          type="date"
          value={dueDate}
          onChange={e => setDueDate(e.target.value)}
          className="px-1.5 py-0.5 text-[11px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded font-mono focus:outline-none focus:ring-1 focus:ring-violet-500 text-zinc-800 dark:text-zinc-200"
        />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <label className="text-[10px] text-zinc-500 dark:text-zinc-400">Categoria:</label>
        <div className="flex flex-wrap gap-1">
          {CATEGORY_OPTIONS.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-1.5 py-0.5 rounded text-[10px] font-medium border transition-colors cursor-pointer ${category === c
                ? 'bg-violet-600 border-violet-600 text-white'
                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:border-violet-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {activeGoals.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <label className="text-[10px] text-zinc-500 dark:text-zinc-400">Meta:</label>
          <select
            value={goalId}
            onChange={e => setGoalId(e.target.value)}
            className="px-1.5 py-0.5 text-[11px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded focus:outline-none focus:ring-1 focus:ring-violet-500 text-zinc-800 dark:text-zinc-200 max-w-[160px]"
          >
            <option value="">Nenhuma</option>
            {activeGoals.map(g => (
              <option key={g.id} value={g.id}>{g.title}</option>
            ))}
          </select>
        </div>
      )}
      <button
        type="button"
        onClick={() => onQuickCreateTask(task.title, task.priority, category, dueDate, goalId || undefined)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-medium rounded-md transition-colors cursor-pointer w-full justify-center mt-1"
      >
        ⚡ Criar tarefa
      </button>
    </div>
  );
}

// F4.1 — Card de ação em lote com checkboxes
interface BatchActionCardProps {
  action: NonNullable<ChatMessage['confirmableAction']>;
  onConfirm: (filteredIds: string[]) => void;
}

function BatchActionCard({ action, onConfirm }: BatchActionCardProps) {
  if (action.type !== 'reschedule_batch' && action.type !== 'complete_batch') return null;

  const ids = action.taskIds;
  const titles = action.taskTitles;
  const isReschedule = action.type === 'reschedule_batch';

  const [selected, setSelected] = useState<Set<number>>(new Set(ids.map((_, i) => i)));

  const toggleItem = (index: number) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index); else next.add(index);
      return next;
    });
  };

  const handleConfirmBatch = () => {
    const selectedIndices = Array.from(selected).sort();
    if (selectedIndices.length === 0) return;
    const selectedIds = selectedIndices.map(i => ids[i]);
    onConfirm(selectedIds);
  };

  return (
    <div className="mt-2.5 rounded-r-md border-l-4 border-emerald-500 bg-emerald-500/[0.05] dark:bg-emerald-500/[0.08] py-1.5 pl-3 pr-2 space-y-1.5">
      <p className="text-[10px] font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wide font-mono">
        {isReschedule ? '📅 Reagendar em lote' : '✅ Concluir em lote'}
      </p>
      <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
        {isReschedule ? `Nova data: ${formatDatePtShort(action.newDueDate)}` : `${ids.length} tarefa(s)`}
      </p>
      <div className="space-y-1 max-h-32 overflow-y-auto">
        {titles.map((title, i) => (
          <label
            key={i}
            className={`flex items-center gap-2 px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${selected.has(i) ? 'bg-zinc-50 dark:bg-zinc-800/50 text-zinc-800 dark:text-zinc-200' : 'text-zinc-400 dark:text-zinc-500 line-through'
              }`}
          >
            <input
              type="checkbox"
              checked={selected.has(i)}
              onChange={() => toggleItem(i)}
              className="w-3 h-3 rounded border-zinc-300 dark:border-zinc-600 text-violet-600 focus:ring-violet-500 cursor-pointer"
            />
            {title}
          </label>
        ))}
      </div>
      <button
        type="button"
        onClick={handleConfirmBatch}
        disabled={selected.size === 0}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-[11px] font-medium rounded-md transition-colors cursor-pointer w-full justify-center"
      >
        <ListChecks className="w-3.5 h-3.5" />
        {isReschedule
          ? `Reagendar ${selected.size} para ${formatDatePtShort(action.newDueDate)}`
          : `Concluir ${selected.size} tarefa(s)`
        }
      </button>
    </div>
  );
}

// F6.1 — Card de automação proposta pela IA (padrão de prévia rotulada, nada
// é criado sem o clique de confirmação do utilizador).
function ProposedAutomationCard({ automation, onConfirm }: { automation: ProposedAutomation; onConfirm: () => void }) {
  const triggerLabel = automation.triggerType === 'stale_in_progress'
    ? `tarefa ficar "Em Andamento" há ${automation.triggerDays} dia${automation.triggerDays === 1 ? '' : 's'} sem concluir`
    : `tarefa atrasar ${automation.triggerDays} dia${automation.triggerDays === 1 ? '' : 's'}`;
  const actionLabel = automation.actionType === 'raise_priority'
    ? 'elevar a prioridade'
    : `mudar o status para "${STATUS_LABEL[automation.actionValue || 'postponed']}"`;

  return (
    <div className="mt-2.5 rounded-r-md border-l-4 border-emerald-500 bg-emerald-500/[0.05] dark:bg-emerald-500/[0.08] py-1.5 pl-3 pr-2 space-y-1.5">
      <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wide font-mono">
        ⚡ Automação proposta
      </p>
      <p className="text-[10px] text-zinc-500 dark:text-zinc-400 italic">
        Prévia — nada foi criado ainda
      </p>
      <p className="text-[11px] font-medium text-zinc-800 dark:text-zinc-200">
        "{automation.name}"
      </p>
      <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
        Se a {triggerLabel} → {actionLabel}
      </p>
      <button
        type="button"
        onClick={onConfirm}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-medium rounded-md transition-colors cursor-pointer w-full justify-center"
      >
        ⚡ Criar regra de automação
      </button>
      <p className="text-[9px] text-zinc-400 dark:text-zinc-600">
        A regra fica gerida na vista Automação — podes desativar ou apagar quando quiseres.
      </p>
    </div>
  );
}

export default function AIChatMessages({
  messages,
  isLoading,
  streamingMessageId,
  confirmedActionIds,
  lastContextSnapshot,
  onQuickCreateTask,
  onSaveReview,
  onConfirmAction,
  onConfirmAutomation,
  onUndo,
  onRegenerate,
  onRateMessage,
  undoableIds = new Set(),
  messagesEndRef,
  goals = [],
}: AIChatMessagesProps) {
  const lastAssistantMsgId = messages.reduce<string | null>((last, m) => m.role === 'assistant' ? m.id : last, null);

  return (
    <>
      {messages.map(msg => (
        <div
          key={msg.id}
          className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
        >
          {msg.role === 'assistant' && (
            <div className="w-6 h-6 rounded-full bg-violet-600/20 border border-violet-500/30 flex items-center justify-center mr-2 mt-1 shrink-0 ai-glow">
              <Bot className="w-3 h-3 text-violet-400" />
            </div>
          )}
          <div
            className={`group max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${msg.role === 'user'
              ? 'bg-gradient-to-br from-violet-600 to-violet-700 text-white rounded-tr-sm ai-glow-strong'
              : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800/80 rounded-tl-sm'
              }`}
          >
            {msg.role === 'assistant' ? (
              <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-li:my-0.5">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {stripActionMarkers(msg.content)}
                </ReactMarkdown>
              </div>
            ) : (
              msg.content
            )}
            {msg.role === 'assistant' && msg.id === streamingMessageId && (
              <>
                <span className="inline-block w-1.5 h-3.5 bg-violet-500 ml-0.5 align-middle animate-pulse" aria-hidden="true" />
                <span aria-live="polite" className="sr-only">A resposta está a ser escrita</span>
              </>
            )}

            {msg.role === 'assistant' && msg.provider && (
              <p className="mt-1.5 text-[10px] font-mono uppercase tracking-wide text-zinc-400 dark:text-zinc-600">
                via {msg.provider}
              </p>
            )}

            {/* F6.4 — fontes citadas na resposta (notas cujo conteúdo embasou a resposta) */}
            {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {msg.sources.map((s, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/30 text-[9px] font-mono text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/40"
                  >
                    <StickyNote className="w-3 h-3 shrink-0" />
                    <span className="max-w-[180px] truncate">{s.title}</span>
                  </span>
                ))}
              </div>
            )}

            {/* F6.2 — feedback 👍/👎 por resposta. Só em respostas completas
                (não em streaming) e quando o handler foi fornecido. */}
            {msg.role === 'assistant' && msg.id !== streamingMessageId && onRateMessage && (
              <div className="mt-1.5 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onRateMessage(msg.id, 'up')}
                  title="Resposta útil"
                  aria-pressed={msg.feedback === 'up'}
                  className={`p-1 rounded transition-colors cursor-pointer ${msg.feedback === 'up'
                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
                    : 'text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20'}`}
                >
                  <ThumbsUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onRateMessage(msg.id, 'down')}
                  title="Resposta não foi útil"
                  aria-pressed={msg.feedback === 'down'}
                  className={`p-1 rounded transition-colors cursor-pointer ${msg.feedback === 'down'
                    ? 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40'
                    : 'text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20'}`}
                >
                  <ThumbsDown className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* F4.2: timestamp */}
            <p className="mt-1 text-[9px] text-zinc-400 dark:text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity">
              {formatTimestamp(msg.timestamp)}
            </p>

            {msg.role === 'assistant' && msg.suggestedTask && onQuickCreateTask && (
              <SuggestedTaskEditor
                task={msg.suggestedTask}
                goals={goals}
                onQuickCreateTask={onQuickCreateTask}
              />
            )}

            {msg.role === 'assistant' && msg.compositeAction?.type === 'save_weekly_review' && onSaveReview && (
              <div className="mt-2.5 rounded-r-md border-l-4 border-emerald-500 bg-emerald-500/[0.05] dark:bg-emerald-500/[0.08] py-1.5 pl-3 pr-2 space-y-1.5">
                <p className="text-[10px] font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wide font-mono">
                  📊 Revisão Semanal Gerada
                </p>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  <span className="font-semibold text-zinc-700 dark:text-zinc-300">Bem-estar:</span>{' '}
                  {'★'.repeat(msg.compositeAction.wellbeingScore)}{'☆'.repeat(5 - msg.compositeAction.wellbeingScore)}
                </p>
                {msg.compositeAction.focusNextWeek.length > 0 && (
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">Focos:</span>{' '}
                    {msg.compositeAction.focusNextWeek.map(f => f.text).join(' · ')}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => onSaveReview(msg.compositeAction as CompositeReviewAction)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium rounded-md transition-colors cursor-pointer w-full justify-center mt-1"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  Salvar Revisão Semanal
                </button>
              </div>
            )}

            {msg.role === 'assistant' && msg.confirmableAction && (
              <div className="mt-2.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                {confirmedActionIds.has(msg.id) ? (
                  <div className="space-y-1.5">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Feito
                    </p>
                    {/* F4.1: Undo button */}
                    {undoableIds.has(msg.id) && onUndo && (
                      <button
                        type="button"
                        onClick={() => onUndo(msg.id)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        <Undo2 className="w-3 h-3" />
                        Desfazer
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {/* F4.1: Batch actions render differently */}
                    {(msg.confirmableAction.type === 'reschedule_batch' || msg.confirmableAction.type === 'complete_batch') ? (
                      <BatchActionCard
                        action={msg.confirmableAction}
                        onConfirm={(filteredIds) => onConfirmAction(msg, filteredIds)}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => onConfirmAction(msg)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-medium rounded-md transition-colors cursor-pointer w-full justify-center"
                      >
                        {msg.confirmableAction.type === 'complete_task' && (
                          <><CheckCircle2 className="w-3.5 h-3.5" />Concluir "{msg.confirmableAction.taskTitle}"</>
                        )}
                        {msg.confirmableAction.type === 'reschedule_task' && (
                          <><CalendarClock className="w-3.5 h-3.5" />Reagendar "{msg.confirmableAction.taskTitle}" para {formatDatePtShort(msg.confirmableAction.newDueDate)}</>
                        )}
                        {msg.confirmableAction.type === 'link_task_goal' && (
                          <><Link2 className="w-3.5 h-3.5" />Ligar "{msg.confirmableAction.taskTitle}" à meta "{msg.confirmableAction.goalTitle}"</>
                        )}
                        {msg.confirmableAction.type === 'create_habit' && (
                          <><Flame className="w-3.5 h-3.5" />Criar hábito: "{msg.confirmableAction.habitTitle}"</>
                        )}
                        {msg.confirmableAction.type === 'create_note' && (
                          <><StickyNote className="w-3.5 h-3.5" />Salvar como nota: "{msg.confirmableAction.noteTitle}"</>
                        )}
                      </button>
                    )}
                  </>
                )}
              </div>
            )}

            {/* F6.1: Automação proposta pela IA */}
            {msg.role === 'assistant' && msg.proposedAutomation && (
              <div className="mt-2.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                {confirmedActionIds.has(msg.id) ? (
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Regra criada
                  </p>
                ) : (
                  <ProposedAutomationCard
                    automation={msg.proposedAutomation}
                    onConfirm={() => onConfirmAutomation?.(msg)}
                  />
                )}
              </div>
            )}

            {/* F4.2: Copy + Regenerate buttons on assistant messages */}
            {msg.role === 'assistant' && msg.id !== streamingMessageId && (
              <div className="mt-1.5 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(stripMarkdownForPlainText(msg.content))}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 p-0.5 rounded transition-colors"
                  title="Copiar resposta"
                >
                  <Copy className="w-3 h-3" />
                </button>
                {msg.id === lastAssistantMsgId && onRegenerate && !isLoading && (
                  <button
                    type="button"
                    onClick={onRegenerate}
                    className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 p-0.5 rounded transition-colors"
                    title="Regenerar resposta"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            {/* F4.2: Retry button on error messages */}
            {msg.role === 'assistant' && msg.content.includes('⚠️') && msg.id === lastAssistantMsgId && onRegenerate && !isLoading && (
              <button
                type="button"
                onClick={onRegenerate}
                className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-[11px] font-medium rounded-md hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors cursor-pointer w-full justify-center"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Tentar novamente
              </button>
            )}

            {msg.role === 'assistant' && msg.id === lastAssistantMsgId && lastContextSnapshot && (
              <ContextChip snapshot={lastContextSnapshot} />
            )}
          </div>
        </div>
      ))}

      {isLoading && (
        <div className="flex justify-start" role="status" aria-live="polite">
          <div className="w-6 h-6 rounded-full bg-violet-600/20 border border-violet-500/30 flex items-center justify-center mr-2 mt-1 shrink-0">
            <Bot className="w-3 h-3 text-violet-400" />
          </div>
          <div className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2 ai-glass">
            <Loader2 className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400 animate-spin" />
            <span className="text-xs text-zinc-500">Pensando...</span>
          </div>        </div>
      )}
      <div ref={messagesEndRef} />
    </>
  );
}
