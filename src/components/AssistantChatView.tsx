/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { AISession, ChatMessage, CompositeReviewAction, Goal, AISettings, AISkill } from '../types';
import AIChatMessages from './AIChatMessages';
import ModelSelector from './ModelSelector';
import { useSkillAttachment, SkillAttachPopover, SkillChip } from './SkillAttachControl';
import {
  ArrowUp, Sparkles, Trash2, Edit2, X, Gem, Check, Zap,
} from 'lucide-react';

interface AssistantChatViewProps {
  session: AISession;
  messages: ChatMessage[];
  isLoading: boolean;
  streamingMessageId: string | null;
  confirmedActionIds: Set<string>;
  onSendMessage: (content: string, skillSystemPrompt?: string) => void | Promise<void>;
  onQuickCreateTask?: (title: string, priority?: string, category?: string, dueDate?: string, goalId?: string) => void;
  onSaveReview?: (action: CompositeReviewAction) => void;
  onConfirmAction: (msg: ChatMessage, filteredIds?: string[]) => void;
  onConfirmAutomation?: (msg: ChatMessage) => void;
  onUndo?: (msgId: string) => void;
  onRegenerate?: () => void;
  onRateMessage?: (msgId: string, rating: 'up' | 'down') => void;
  undoableIds?: ReadonlySet<string>;
  goals?: Goal[];
  aiSettings: AISettings;
  onUpdateAiSettings: (settings: AISettings) => void;
  onRenameSession: (sessionId: string, newTitle: string) => void;
  onDeleteSession: (sessionId: string) => void;
  availableSkills?: AISkill[];
}

export default function AssistantChatView({
  session,
  messages,
  isLoading,
  streamingMessageId,
  confirmedActionIds,
  onSendMessage,
  onQuickCreateTask,
  onSaveReview,
  onConfirmAction,
  onConfirmAutomation,
  onUndo,
  onRegenerate,
  onRateMessage,
  undoableIds,
  goals = [],
  aiSettings,
  onUpdateAiSettings,
  onRenameSession,
  onDeleteSession,
  availableSkills = [],
}: AssistantChatViewProps) {
  const [input, setInput] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [sessionTitle, setSessionTitle] = useState(session.title || 'Conversa');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const {
    attachedSkills,
    showSkillPopover,
    skillPopoverRef,
    skillBtnRef,
    togglePopover,
    selectSkill,
    removeSkill,
    clearSkills,
  } = useSkillAttachment();

  useEffect(() => {
    setSessionTitle(session.title || 'Conversa');
  }, [session.title]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;

    // IA-08: a skill viaja como system prompt (via workspace → backend),
    // nunca mais prefixada na mensagem de usuário.
    onSendMessage(text, attachedSkills[0]?.systemPrompt);
    clearSkills();
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSaveTitle = () => {
    if (sessionTitle.trim()) {
      onRenameSession(session.id, sessionTitle.trim());
    }
    setIsEditingTitle(false);
  };

  // Auto-scroll to bottom on new messages or streaming
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, streamingMessageId]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [input]);

  return (
    <div className="flex-1 flex flex-col h-full bg-surface text-ink-strong overflow-hidden relative">
      {/* Session Header — NEXO AI Branded */}
      <header className="h-14 bg-surface border-b border-default px-4 md:px-6 flex items-center justify-between select-none z-10 flex-shrink-0 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          {/* NEXO AI Logo */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-md shadow-[color:var(--color-primary)]/20 ring-1 ring-[color:var(--color-primary)]/20">
              <Zap className="w-4 h-4 text-on-primary" strokeWidth={2.5} />
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="text-micro font-black tracking-widest text-primary uppercase leading-none">NEXO</span>
              <span className="text-micro text-ink-soft leading-none mt-0.5">AI Copilot</span>
            </div>
          </div>

          <div className="w-px h-5 bg-border shrink-0" />

          {isEditingTitle ? (
            <div className="flex items-center gap-1 min-w-0">
              <input aria-label="Título da conversa"
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                className="input w-48"
                autoFocus
              />
              <button
                onClick={handleSaveTitle}
                className="p-1.5 text-success hover-bg-success-soft rounded-lg transition-colors"
                aria-label="Confirmar nome"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsEditingTitle(false)}
                className="p-1.5 text-ink-soft hover-bg-sunken rounded-lg transition-colors"
                aria-label="Cancelar edição"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="text-sm font-medium text-ink truncate max-w-[180px] sm:max-w-xs">
                {session.title || 'Conversa'}
              </h2>
              <button
                onClick={() => setIsEditingTitle(true)}
                className="text-ink-soft hover-text-ink-muted p-1 rounded-lg hover-bg-sunken transition-colors opacity-0 group-hover:opacity-100"
                title="Renomear sessão"
                aria-label="Renomear conversa"
              >
                <Edit2 className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <ModelSelector aiSettings={aiSettings} onChange={onUpdateAiSettings} />
          <button
            onClick={() => onDeleteSession(session.id)}
            className="text-ink-soft hover-text-error p-2 rounded-lg hover-bg-error-soft transition-colors"
            title="Excluir conversa"
            aria-label="Excluir esta conversa"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6 custom-scrollbar bg-gradient-to-b from-[var(--color-surface-sunken)]/50 to-[var(--color-surface)]">
        <div className="max-w-3xl mx-auto space-y-4">
          <AIChatMessages
            messages={messages}
            isLoading={isLoading}
            streamingMessageId={streamingMessageId}
            confirmedActionIds={confirmedActionIds}
            onQuickCreateTask={onQuickCreateTask}
            onSaveReview={onSaveReview}
            onConfirmAction={onConfirmAction}
            onConfirmAutomation={onConfirmAutomation}
            onUndo={onUndo}
            onRegenerate={onRegenerate}
            onRateMessage={onRateMessage}
            undoableIds={undoableIds}
            messagesEndRef={messagesEndRef}
            goals={goals}
          />
        </div>
      </div>

      {/* Input Composer Footer */}
      <div className="p-3 md:p-4 bg-surface border-t border-default z-20 flex-shrink-0 elev-md">
        <div className="max-w-3xl mx-auto">
          <div className="w-full p-[1.5px] rounded-2xl bg-[var(--color-border-strong)] focus-within:bg-[var(--color-primary)] transition-all duration-300">
            <div className="bg-surface rounded-[0.85rem] px-4 pt-3 pb-3 flex flex-col gap-2">

              {/* Skill Chips (quando uma skill está anexada) */}
              {attachedSkills.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {attachedSkills.map(s => (
                    <SkillChip key={s.id} skill={s} onRemove={() => removeSkill(s.id)} />
                  ))}
                  <span className="text-micro text-ink-soft">· Skill ativa nesta mensagem</span>
                </div>
              )}

              <textarea aria-label="Mensagem para o assistente"
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="textarea resize-none w-full min-h-[40px]"
                placeholder={attachedSkills.length > 0 ? `Mensagem com skill "${attachedSkills[0].name}" ativa...` : 'Mensagem para o NEXO... (Enter para enviar, Shift+Enter para nova linha)'}
                rows={1}
              />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 relative">
                  <button
                    ref={skillBtnRef}
                    type="button"
                    onClick={togglePopover}
                    className={`rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 transition-colors text-xs font-medium border cursor-pointer ${
                      showSkillPopover || attachedSkills.length > 0
                        ? 'bg-primary-soft text-primary border-[color:var(--color-primary)]/30'
                        : 'bg-surface-sunken hover-bg-border text-ink-muted border-default'
                    }`}
                    title="Anexar uma skill à mensagem"
                  >
                    <Gem className="w-3.5 h-3.5 text-info" />
                    <span className="hidden sm:inline">Skills</span>
                  </button>

                  <SkillAttachPopover
                    open={showSkillPopover}
                    skills={availableSkills}
                    attachedSkills={attachedSkills}
                    onSelect={selectSkill}
                    popoverRef={skillPopoverRef}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!input.trim() || isLoading}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all flex-shrink-0 ${
                    input.trim() && !isLoading
                      ? 'bg-primary hover-bg-primary text-on-primary shadow-lg shadow-[color:var(--color-primary)]/25 hover:shadow-[color:var(--color-primary)]/40 hover:scale-105 active:scale-95'
                      : 'bg-surface-sunken text-ink-soft cursor-not-allowed'
                  }`}
                  aria-label="Enviar mensagem"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Footer hint */}
          <p className="text-center text-micro text-ink-soft mt-2 tracking-wide">
            NEXO AI · Organiza Hub · <span className="font-medium">Sempre em português</span>
          </p>
        </div>
      </div>
    </div>
  );
}
