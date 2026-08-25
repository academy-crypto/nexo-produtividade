/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Loader2,
  ClipboardCheck,
  CheckCircle2,
  CalendarClock,
  Link2,
  Flame,
  StickyNote,
  Copy,
  RotateCcw,
  Undo2,
  ThumbsUp,
  ThumbsDown,
  Zap,
  Bot,
} from 'lucide-react';
import { ChatMessage, CompositeReviewAction, Goal, ActiveTab, ReferencedEntity } from '../types';
import { stripActionMarkers, stripMarkdownForPlainText } from '../data/cleanText';
import ContextSnapshotChip, { ContextSnapshot } from './chat/ContextSnapshotChip';
import SuggestedTaskEditorCard from './chat/SuggestedTaskEditorCard';
import BatchActionCard from './chat/BatchActionCard';
import ProposedAutomationCard from './chat/ProposedAutomationCard';
import ChatActionCardWrapper from './chat/ChatActionCardWrapper';
import ReferencedEntitiesChips from './chat/ReferencedEntitiesChips';

function formatDatePtShort(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('pt-BR', { hour: '2-digit', minute: '2-digit' });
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
  onConfirmAutomation?: (msg: ChatMessage) => void;
  onUndo?: (msgId: string) => void;
  onRegenerate?: () => void;
  onRateMessage?: (msgId: string, rating: 'up' | 'down') => void;
  undoableIds?: ReadonlySet<string>;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  goals?: Goal[];
  /** Item 9 (Auditoria) — navegação para entidades referenciadas pela IA */
  setActiveTab?: (tab: ActiveTab) => void;
  setSelectedTaskId?: (id: string | null) => void;
  setPrefillGoalId?: (id: string | null) => void;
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
  setActiveTab,
  setSelectedTaskId,
  setPrefillGoalId,
}: AIChatMessagesProps) {
  const lastAssistantMsgId = messages.reduce<string | null>(
    (last, m) => (m.role === 'assistant' ? m.id : last),
    null
  );

  return (
    <>
      {messages.map((msg) => (
        <div key={msg.id} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
          {/* NEXO AI Avatar */}
          {msg.role === 'assistant' && (
            <div className="flex flex-col items-center gap-0.5 shrink-0 mb-0.5">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-blue-600 via-violet-600 to-purple-700 flex items-center justify-center shadow-lg shadow-violet-500/20 ring-1 ring-violet-500/30">
                <Zap className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
              </div>
              <span className="text-[11px] font-bold tracking-widest text-violet-500 dark:text-violet-400 uppercase">NEXO</span>
            </div>
          )}
          <div
            className={`group max-w-[78%] rounded-2xl text-sm leading-relaxed shadow-sm ${
              msg.role === 'user'
                ? 'bg-gradient-to-br from-violet-600 to-blue-600 text-white rounded-br-sm px-4 py-2.5 shadow-violet-500/20'
                : 'bg-white dark:bg-[#1a1d23] text-zinc-800 dark:text-zinc-100 border border-zinc-200/80 dark:border-zinc-700/60 rounded-bl-sm px-4 py-3'
            }`}
          >
            {msg.role === 'assistant' ? (
              <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-headings:my-2 prose-headings:text-zinc-900 dark:prose-headings:text-zinc-100 prose-ul:my-1 prose-li:my-0.5 prose-strong:text-zinc-900 dark:prose-strong:text-zinc-100">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {stripActionMarkers(msg.content)}
                </ReactMarkdown>
              </div>
            ) : (
              <span className="whitespace-pre-wrap">{msg.content}</span>
            )}

            {msg.role === 'assistant' && msg.id === streamingMessageId && (
              <>
                <span className="inline-block w-1.5 h-3.5 bg-violet-500 ml-0.5 align-middle animate-pulse rounded-sm" aria-hidden="true" />
                <span aria-live="polite" className="sr-only">A resposta está a ser escrita</span>
              </>
            )}

            {msg.role === 'assistant' && msg.provider && (
              <p className="mt-2 text-[11px] font-mono uppercase tracking-widest text-zinc-300 dark:text-zinc-600 flex items-center gap-1">
                <Zap className="w-2.5 h-2.5" /> NEXO · via {msg.provider}
              </p>
            )}

            {/* Item 9 (Auditoria) — chips clicaveis para entidades referenciadas */}
            {msg.role === 'assistant' && msg.referencedEntities && msg.referencedEntities.length > 0 && setActiveTab && (
              <ReferencedEntitiesChips
                entities={msg.referencedEntities}
                setActiveTab={setActiveTab}
                setSelectedTaskId={setSelectedTaskId}
                setPrefillGoalId={setPrefillGoalId}
              />
            )}

            {/* Fontes citadas */}
            {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {msg.sources.map((s, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/30 text-[11px] font-mono text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/40"
                  >
                    <StickyNote className="w-3 h-3 shrink-0" />
                    <span className="max-w-[180px] truncate">{s.title}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Feedback 👍/👎 */}
            {msg.role === 'assistant' && msg.id !== streamingMessageId && onRateMessage && (
              <div className="mt-1.5 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onRateMessage(msg.id, 'up')}
                  title="Resposta útil"
                  aria-pressed={msg.feedback === 'up'}
                  className={`p-1 rounded transition-colors cursor-pointer ${msg.feedback === 'up'
                      ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
                      : 'text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20'
                    }`}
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
                      : 'text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20'
                    }`}
                >
                  <ThumbsDown className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Timestamp */}
            <p className="mt-1 text-[11px] text-zinc-400 dark:text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity">
              {formatTimestamp(msg.timestamp)}
            </p>

            {/* Tarefa sugerida */}
            {msg.role === 'assistant' && msg.suggestedTask && onQuickCreateTask && (
              <SuggestedTaskEditorCard
                task={msg.suggestedTask}
                goals={goals}
                onQuickCreateTask={onQuickCreateTask}
              />
            )}

            {/* Revisão semanal */}
            {msg.role === 'assistant' && msg.compositeAction?.type === 'save_weekly_review' && onSaveReview && (
              <ChatActionCardWrapper>
                <p className="text-xs font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wide font-mono">
                  📊 Revisão Semanal Gerada
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  <span className="font-semibold text-zinc-700 dark:text-zinc-300">Bem-estar:</span>{' '}
                  {'★'.repeat(msg.compositeAction.wellbeingScore)}{'☆'.repeat(5 - msg.compositeAction.wellbeingScore)}
                </p>
                {msg.compositeAction.focusNextWeek.length > 0 && (
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">Focos:</span>{' '}
                    {msg.compositeAction.focusNextWeek.map((f) => f.text).join(' · ')}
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
              </ChatActionCardWrapper>
            )}

            {/* Ação confirmável */}
            {msg.role === 'assistant' && msg.confirmableAction && (
              <div className="mt-2.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                {confirmedActionIds.has(msg.id) ? (
                  <div className="space-y-1.5">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Feito
                    </p>
                    {undoableIds.has(msg.id) && onUndo && (
                      <button
                        type="button"
                        onClick={() => onUndo(msg.id)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        <Undo2 className="w-3 h-3" />
                        Desfazer
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {msg.confirmableAction.type === 'reschedule_batch' || msg.confirmableAction.type === 'complete_batch' ? (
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

            {/* Automação proposta */}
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

            {/* Copy + Regenerate */}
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

            {/* Retry button no erro */}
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
              <ContextSnapshotChip snapshot={lastContextSnapshot} />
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
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </>
  );
}
