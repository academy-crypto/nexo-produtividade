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
              <div className="w-7 h-7 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-[color:var(--color-primary)]/20 ring-1 ring-[color:var(--color-primary)]/30">
                <Zap className="w-3.5 h-3.5 text-on-primary" strokeWidth={2.5} />
              </div>
              <span className="text-micro font-bold tracking-widest text-primary uppercase">NEXO</span>
            </div>
          )}
          <div
            className={`group max-w-[78%] rounded-2xl text-sm leading-relaxed shadow-sm ${
              msg.role === 'user'
                ? 'bg-primary text-on-primary rounded-br-sm px-4 py-2.5 shadow-[color:var(--color-primary)]/20'
                : 'bg-surface text-ink border border-[color:var(--color-border)]/80 rounded-bl-sm px-4 py-3'
            }`}
          >
            {msg.role === 'assistant' ? (
              <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-headings:my-2 prose-headings:text-[color:var(--color-ink-strong)] prose-ul:my-1 prose-li:my-0.5 prose-strong:text-[color:var(--color-ink-strong)]">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {stripActionMarkers(msg.content)}
                </ReactMarkdown>
              </div>
            ) : (
              <span className="whitespace-pre-wrap">{msg.content}</span>
            )}

            {msg.role === 'assistant' && msg.id === streamingMessageId && (
              <>
                <span className="inline-block w-1.5 h-3.5 bg-primary ml-0.5 align-middle animate-pulse rounded-sm" aria-hidden="true" />
                <span aria-live="polite" className="sr-only">A resposta está a ser escrita</span>
              </>
            )}

            {msg.role === 'assistant' && msg.provider && (
              <p className="mt-2 text-micro font-mono uppercase tracking-widest text-ink-soft flex items-center gap-1">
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
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-warning-soft text-micro font-mono text-warning border border-[color:var(--color-warning)]/30"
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
                      ? 'text-success bg-success-soft'
                      : 'text-ink-soft hover-text-success hover-bg-success-soft'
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
                      ? 'text-error bg-error-soft'
                      : 'text-ink-soft hover-text-error hover-bg-error-soft'
                    }`}
                >
                  <ThumbsDown className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Timestamp */}
            <p className="mt-1 text-micro text-ink-soft opacity-0 group-hover:opacity-100 transition-opacity">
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
                <p className="text-xs font-bold text-primary uppercase tracking-wide font-mono">
                  📊 Revisão Semanal Gerada
                </p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  <span className="font-semibold text-ink">Bem-estar:</span>{' '}
                  {'★'.repeat(msg.compositeAction.wellbeingScore)}{'☆'.repeat(5 - msg.compositeAction.wellbeingScore)}
                </p>
                {msg.compositeAction.focusNextWeek.length > 0 && (
                  <p className="text-xs text-ink-muted">
                    <span className="font-semibold text-ink">Focos:</span>{' '}
                    {msg.compositeAction.focusNextWeek.map((f) => f.text).join(' · ')}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => onSaveReview(msg.compositeAction as CompositeReviewAction)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-success-soft hover-bg-success-soft text-success text-micro font-medium rounded-md transition-colors cursor-pointer w-full justify-center mt-1"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  Salvar Revisão Semanal
                </button>
              </ChatActionCardWrapper>
            )}

            {/* Ação confirmável */}
            {msg.role === 'assistant' && msg.confirmableAction && (
              <div className="mt-2.5 pt-2 border-t border-default">
                {confirmedActionIds.has(msg.id) ? (
                  <div className="space-y-1.5">
                    <p className="flex items-center gap-1.5 text-micro font-medium text-success">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Feito
                    </p>
                    {undoableIds.has(msg.id) && onUndo && (
                      <button
                        type="button"
                        onClick={() => onUndo(msg.id)}
                        className="btn btn-sm btn-secondary"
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
                        className="btn btn-sm btn-primary w-full"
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
              <div className="mt-2.5 pt-2 border-t border-default">
                {confirmedActionIds.has(msg.id) ? (
                  <p className="flex items-center gap-1.5 text-micro font-medium text-success">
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
                  className="text-ink-soft hover-text-ink-muted p-0.5 rounded transition-colors"
                  title="Copiar resposta"
                >
                  <Copy className="w-3 h-3" />
                </button>
                {msg.id === lastAssistantMsgId && onRegenerate && !isLoading && (
                  <button
                    type="button"
                    onClick={onRegenerate}
                    className="text-ink-soft hover-text-ink-muted p-0.5 rounded transition-colors"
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
                className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 bg-warning-soft border border-[color:var(--color-warning)]/30 text-warning text-micro font-medium rounded-md hover:bg-[var(--color-warning-soft)] transition-colors cursor-pointer w-full justify-center"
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
          <div className="w-6 h-6 rounded-full bg-primary-soft border border-[color:var(--color-primary)]/30 flex items-center justify-center mr-2 mt-1 shrink-0">
            <Bot className="w-3 h-3 text-primary" />
          </div>
          <div className="bg-surface-sunken border border-default rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2 ai-glass">
            <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
            <span className="text-xs text-ink-muted">Pensando...</span>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </>
  );
}
