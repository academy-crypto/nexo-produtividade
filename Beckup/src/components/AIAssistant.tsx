import React, { useRef, useEffect, useState, useMemo } from 'react';
import { Bot, X, Sparkles, RotateCcw, Download } from 'lucide-react';
import { CompositeReviewAction, ActiveTab } from '../types';
import { useAIChatContext } from './AIChatProvider';
import { QUICK_PROMPTS } from '../constants/aiQuickPrompts';
import { todayLocalStr } from '../data/dateUtils';
import { detectWeeklyOverload } from '../data/workloadUtils';
import { exportConversationAsMarkdown } from '../data/chatExport';
import AIChatMessages from './AIChatMessages';
import AIChatComposer from './AIChatComposer';
import ConfirmDialog from './ConfirmDialog';

interface AIAssistantProps {
  onNavigateTab?: (tab: ActiveTab) => void;
  onQuickCreateTask?: (title: string, priority?: string, category?: string, dueDate?: string, goalId?: string) => void;
  onSaveReview?: (action: CompositeReviewAction) => void;
}

export default function AIAssistant({
  onNavigateTab: _onNavigateTab,
  onQuickCreateTask,
  onSaveReview,
}: AIAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const {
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
    tasks,
    habits,
    goals,
    notes,
    undoableIds,
    aiSettings,
  } = useAIChatContext();

  const modelLabel = aiSettings.model
    ? (aiSettings.model.split('/').pop() || aiSettings.model)
    : (aiSettings.provider === 'integrated' ? 'NEXO-1' : aiSettings.provider);

  // F5.2: Sugestões dinâmicas baseadas no estado real
  // F6.5: sobrecarga semanal entra nas sugestões (deteção determinística local)
  const suggestions = useMemo(() => {
    const s: string[] = [];
    const today = todayLocalStr();
    const overdue = tasks.filter(t => t.status !== 'completed' && t.dueDate && t.dueDate < today);
    const dueToday = tasks.filter(t => t.status !== 'completed' && t.dueDate === today);
    const habitsToday = habits.filter(h => (h.streak || 0) > 0);
    const load = detectWeeklyOverload(tasks, today);
    if (load.overloaded) s.push(`Replanear a semana (${load.dueThisWeek} tarefas)`);
    if (overdue.length > 0) s.push(`Reagendar ${overdue.length} tarefa(s) atrasada(s)`);
    if (dueToday.length > 0) s.push(`Organizar tarefas de hoje (${dueToday.length})`);
    if (habitsToday.length > 5) s.push('Ver sequências de hábitos');
    return s.slice(0, 3);
  }, [tasks, habits]);

  // F5.3: Entidades para autocomplete de @menção
  const mentionEntities = useMemo(() => {
    const list: { id: string; title: string; type: 'task' | 'goal' | 'note' }[] = [];
    for (const t of tasks) {
      if (t.status !== 'completed') list.push({ id: t.id, title: t.title, type: 'task' as const });
    }
    for (const g of goals) {
      if (g.progress < 100) list.push({ id: g.id, title: g.title, type: 'goal' as const });
    }
    for (const n of notes) {
      if (n.title) list.push({ id: n.id, title: n.title, type: 'note' as const });
    }
    return list.slice(0, 40);
  }, [tasks, goals, notes]);

  const getLastUserMessage = () => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') return messages[i].content;
    }
    return '';
  };

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // F5.4: Esc fecha o modal
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen]);

  // F5.4: Atalho global Ctrl/Cmd+K abre o assistente
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen(o => !o);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  // F5.4: Focus trap no modal — Tab cicla dentro do painel, nunca sai pro fundo
  useEffect(() => {
    if (!isOpen) return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusables = panel.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    panel.addEventListener('keydown', handler);
    return () => panel.removeEventListener('keydown', handler);
  }, [isOpen]);

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-violet-500 to-violet-700 hover:from-violet-500 hover:to-violet-600 text-white shadow-lg shadow-violet-500/40 flex items-center justify-center transition-all hover:scale-105 active:scale-95 ai-glow-strong"
        title="Abrir NEXO AI"
      >
        <Bot className="w-6 h-6" />
      </button>

      {/* Chat Panel */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-end p-0 sm:p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />

          {/* Panel */}
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Assistente NEXO AI"
            className="relative w-full sm:w-[420px] h-[90vh] sm:h-[680px] flex flex-col bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800/80 rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden"
          >

            {/* Header */}
            <div className="relative flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800/80">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-16 bg-violet-600/20 blur-2xl rounded-full pointer-events-none" />
              <div className="flex items-center gap-2.5 relative">
                <div className="w-8 h-8 rounded-full bg-violet-600/20 border border-violet-500/30 flex items-center justify-center ai-glow">
                  <Bot className="w-4 h-4 text-violet-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white leading-none flex items-center gap-1.5">
                    NEXO AI
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-[3px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 ai-status-dot" />
                      <span className="text-[9px] font-semibold uppercase tracking-wider text-emerald-500">{modelLabel}</span>
                    </span>
                  </h3>
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-500 mt-0.5">Assistente de Produtividade</p>
                </div>
              </div>
              <div className="flex items-center gap-1 relative">
                {messages.length > 0 && (
                  <button
                    onClick={() => setShowClearConfirm(true)}
                    title="Limpar histórico da conversa"
                    className="text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages area */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center pb-4">
                  <div className="w-24 h-24 rounded-full bg-violet-600/10 border border-violet-500/20 flex items-center justify-center mb-5 ai-glow">
                    <Sparkles className="w-10 h-10 text-violet-400" />
                  </div>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6 max-w-xs leading-relaxed">
                    Pergunte sobre produtividade, peça análises ou use os atalhos abaixo.
                  </p>

                  {/* Quick prompts */}
                  <div className="grid grid-cols-2 gap-2 w-full max-w-xs">
                    {QUICK_PROMPTS.map(p => {
                      const Icon = p.icon;
                      return (
                        <button
                          key={p.label}
                          onClick={() => sendMessage(p.text)}
                          className="flex flex-col items-start gap-2 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 hover:border-violet-400/60 dark:hover:border-violet-500/60 hover:shadow-lg hover:shadow-violet-500/10 text-left transition-all group"
                        >
                          <div className="flex items-center gap-1.5">
                            <Icon className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
                            <span className="text-[9px] font-bold text-violet-500 dark:text-violet-400 tracking-wider">{p.label}</span>
                          </div>
                          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-300 leading-tight line-clamp-2">{p.text}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <AIChatMessages
                messages={messages}
                isLoading={isLoading}
                streamingMessageId={streamingMessageId}
                confirmedActionIds={confirmedActionIds}
                lastContextSnapshot={lastContextSnapshot}
                onQuickCreateTask={onQuickCreateTask}
                onSaveReview={onSaveReview}
                onConfirmAction={handleConfirmAction}
                onConfirmAutomation={handleConfirmAutomation}
                onUndo={handleUndo}
                onRegenerate={handleRegenerate}
                onRateMessage={rateMessage}
                undoableIds={undoableIds}
                messagesEndRef={messagesEndRef}
                goals={goals}
              />
            </div>

            {/* Input area */}
            <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950">
              <AIChatComposer
                input={input}
                setInput={setInput}
                onSend={sendMessage}
                onEditSend={(text) => sendMessage(text, true)}
                isLoading={isLoading}
                onStop={abort}
                onEditLastMessage={getLastUserMessage}
                inputRef={inputRef}
                suggestions={suggestions}
                entities={mentionEntities}
              />
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showClearConfirm}
        title="Limpar histórico"
        message="Tem a certeza? Esta ação apaga todas as mensagens da conversa atual."
        confirmLabel="Limpar"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={() => {
          handleClearHistory();
          setShowClearConfirm(false);
        }}
        onCancel={() => setShowClearConfirm(false)}
      >
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => exportConversationAsMarkdown(messages)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar conversa (.md)
          </button>
        )}
      </ConfirmDialog>
    </>
  );
}
