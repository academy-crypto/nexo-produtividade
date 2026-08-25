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
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-[#111317] text-zinc-900 dark:text-zinc-100 overflow-hidden relative">
      {/* Session Header — NEXO AI Branded */}
      <header className="h-14 bg-white dark:bg-[#13141a] border-b border-zinc-200 dark:border-zinc-800/60 px-4 md:px-6 flex items-center justify-between select-none z-10 flex-shrink-0 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          {/* NEXO AI Logo */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 via-violet-600 to-purple-700 flex items-center justify-center shadow-md shadow-violet-500/20 ring-1 ring-violet-500/20">
              <Zap className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="text-[11px] font-black tracking-widest text-transparent bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text uppercase leading-none">NEXO</span>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500 leading-none mt-0.5">AI Copilot</span>
            </div>
          </div>

          <div className="w-px h-5 bg-zinc-200 dark:bg-zinc-700/60 shrink-0" />

          {isEditingTitle ? (
            <div className="flex items-center gap-1 min-w-0">
              <input
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                className="bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm font-medium px-2 py-1 rounded-lg border border-blue-500 focus:outline-none w-48"
                autoFocus
              />
              <button
                onClick={handleSaveTitle}
                className="p-1.5 text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-lg transition-colors"
                aria-label="Confirmar nome"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsEditingTitle(false)}
                className="p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                aria-label="Cancelar edição"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 truncate max-w-[180px] sm:max-w-xs">
                {session.title || 'Conversa'}
              </h2>
              <button
                onClick={() => setIsEditingTitle(true)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors opacity-0 group-hover:opacity-100"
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
            className="text-zinc-400 hover:text-rose-500 dark:hover:text-rose-400 p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
            title="Excluir conversa"
            aria-label="Excluir esta conversa"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6 custom-scrollbar bg-gradient-to-b from-zinc-50/50 to-white dark:from-[#111317] dark:to-[#0e1014]">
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
      <div className="p-3 md:p-4 bg-white dark:bg-[#13141a] border-t border-zinc-200 dark:border-zinc-800/60 z-20 flex-shrink-0 shadow-[0_-4px_24px_0_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_24px_0_rgba(0,0,0,0.3)]">
        <div className="max-w-3xl mx-auto">
          <div className="w-full p-[1.5px] rounded-2xl bg-gradient-to-r from-blue-500/30 via-violet-500/30 to-purple-500/30 focus-within:from-blue-500 focus-within:via-violet-500 focus-within:to-purple-500 transition-all duration-300">
            <div className="bg-white dark:bg-[#1a1d23] rounded-[0.85rem] px-4 pt-3 pb-3 flex flex-col gap-2">

              {/* Skill Chips (quando uma skill está anexada) */}
              {attachedSkills.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {attachedSkills.map(s => (
                    <SkillChip key={s.id} skill={s} onRemove={() => removeSkill(s.id)} />
                  ))}
                  <span className="text-[11px] text-zinc-400 dark:text-zinc-500">· Skill ativa nesta mensagem</span>
                </div>
              )}

              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="bg-transparent border-none text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 resize-none focus:ring-0 focus:outline-none w-full min-h-[40px] max-h-40 overflow-y-auto leading-relaxed"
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
                        ? 'bg-violet-100 dark:bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-300 dark:border-violet-500/30'
                        : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700/50'
                    }`}
                    title="Anexar uma skill à mensagem"
                  >
                    <Gem className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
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
                      ? 'bg-gradient-to-br from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 hover:scale-105 active:scale-95'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-300 dark:text-zinc-600 cursor-not-allowed'
                  }`}
                  aria-label="Enviar mensagem"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Footer hint */}
          <p className="text-center text-[11px] text-zinc-300 dark:text-zinc-600 mt-2 tracking-wide">
            NEXO AI · Organiza Hub · <span className="font-medium">Sempre em português</span>
          </p>
        </div>
      </div>
    </div>
  );
}
