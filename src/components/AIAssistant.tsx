/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState, useMemo } from 'react';
import { Bot, X, RotateCcw, Download } from 'lucide-react';
import { CompositeReviewAction, ActiveTab } from '../types';
import { useAIChatContext } from './AIChatProvider';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { todayLocalStr } from '../data/dateUtils';
import { detectWeeklyOverload } from '../data/workloadUtils';
import { exportConversationAsMarkdown } from '../data/chatExport';
import AIChatMessages from './AIChatMessages';
import AIChatComposer from './AIChatComposer';
import AIAssistantEmptyState from './AIAssistantEmptyState';
import ConfirmDialog from './ConfirmDialog';

interface AIAssistantProps {
  onNavigateTab?: (tab: ActiveTab) => void;
  onQuickCreateTask?: (title: string, priority?: string, category?: string, dueDate?: string, goalId?: string) => void;
  onSaveReview?: (action: CompositeReviewAction) => void;
  /** Estado controlado pelo App — permite fechar o painel quando outro modal abre (Captura Rápida). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export default function AIAssistant({
  onNavigateTab: _onNavigateTab,
  onQuickCreateTask,
  onSaveReview,
  open: externalOpen,
  onOpenChange,
}: AIAssistantProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  // Controlado externamente quando o App fornece `open`
  const isOpen = externalOpen !== undefined ? externalOpen : internalOpen;
  const setIsOpen = (next: boolean | ((o: boolean) => boolean)) => {
    const val = typeof next === 'function' ? next(isOpen) : next;
    if (externalOpen !== undefined) {
      onOpenChange?.(val);
    } else {
      setInternalOpen(val);
    }
  };
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // useFocusTrap substitui os 22 linhas de focus-trap inline (L131-153 anteriores)
  const panelRef = useFocusTrap<HTMLDivElement>(isOpen);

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

  // Sugestões dinâmicas baseadas no estado real (F5.2 + F6.5)
  const suggestions = useMemo(() => {
    const s: string[] = [];
    const today = todayLocalStr();
    const overdue = tasks.filter((t) => t.status !== 'completed' && t.dueDate && t.dueDate < today);
    const dueToday = tasks.filter((t) => t.status !== 'completed' && t.dueDate === today);
    const habitsWithStreak = habits.filter((h) => (h.streak || 0) > 0);
    const load = detectWeeklyOverload(tasks, today);
    if (load.overloaded) s.push(`Replanear a semana (${load.dueThisWeek} tarefas)`);
    if (overdue.length > 0) s.push(`Reagendar ${overdue.length} tarefa(s) atrasada(s)`);
    if (dueToday.length > 0) s.push(`Organizar tarefas de hoje (${dueToday.length})`);
    if (habitsWithStreak.length > 5) s.push('Ver sequências de hábitos');
    return s.slice(0, 3);
  }, [tasks, habits]);

  // Entidades para autocomplete de @menção (F5.3)
  const mentionEntities = useMemo(() => {
    const list: { id: string; title: string; type: 'task' | 'goal' | 'note' }[] = [];
    for (const t of tasks) if (t.status !== 'completed') list.push({ id: t.id, title: t.title, type: 'task' });
    for (const g of goals) if (g.progress < 100) list.push({ id: g.id, title: g.title, type: 'goal' });
    for (const n of notes) if (n.title) list.push({ id: n.id, title: n.title, type: 'note' });
    return list.slice(0, 40);
  }, [tasks, goals, notes]);

  const getLastUserMessage = () => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') return messages[i].content;
    }
    return '';
  };

  // Auto-scroll para a última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Foca o input quando o painel abre
  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  // Esc fecha o painel (F5.4)
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen]);

  // Ctrl/Cmd+K abre/fecha o assistente (F5.4)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-violet-500 to-violet-700 hover:from-violet-500 hover:to-violet-600 text-white shadow-lg shadow-violet-500/40 flex items-center justify-center transition-all hover:scale-105 active:scale-95 ai-glow-strong cursor-pointer"
        title="Abrir NEXO AI (Ctrl+K)"
        aria-label="Abrir assistente NEXO AI (Ctrl+K)"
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

          {/* Panel — panelRef vem do useFocusTrap */}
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
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-500">{modelLabel}</span>
                    </span>
                  </h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Assistente de Produtividade</p>
                </div>
              </div>

              <div className="flex items-center gap-1 relative">
                {messages.length > 0 && (
                  <button
                    onClick={() => setShowClearConfirm(true)}
                    title="Limpar histórico da conversa"
                    className="text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages area */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {messages.length === 0 && (
                <AIAssistantEmptyState onSendMessage={sendMessage} />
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

            {/* Composer */}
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
              {/* Item 5 (Auditoria) — Aviso de privacidade */}
              <p className="text-[11px] text-zinc-400 dark:text-zinc-500 text-center leading-relaxed mt-2">
                Suas tarefas, metas, habitos e notas sao enviados como contexto ao modelo de IA.
                {aiSettings.provider !== 'integrated' && ' Com chave propria, os dados sao processados diretamente pelo seu provedor.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Confirm: limpar histórico */}
      <ConfirmDialog
        open={showClearConfirm}
        title="Limpar histórico"
        message="Tem a certeza? Esta ação apaga todas as mensagens da conversa atual."
        confirmLabel="Limpar"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={() => { handleClearHistory(); setShowClearConfirm(false); }}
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
