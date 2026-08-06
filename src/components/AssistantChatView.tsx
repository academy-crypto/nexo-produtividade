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
  ArrowUp, Sparkles, Trash2, Edit2, X, Gem, Check,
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

  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-[#111317] text-zinc-900 dark:text-zinc-100 overflow-hidden relative">
      {/* Session Header */}
      <header className="h-14 bg-zinc-100 dark:bg-[#16161a] border-b border-zinc-200 dark:border-[#2a2a2a] px-6 flex items-center justify-between select-none z-10 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center shadow-md">
            <Sparkles className="w-4 h-4 text-white" />
          </div>

          {isEditingTitle ? (
            <div className="flex items-center gap-1 min-w-0">
              <input
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                className="bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-base md:text-sm font-semibold px-2 py-1 rounded border border-blue-500 focus:outline-none"
                autoFocus
              />
              <button
                onClick={handleSaveTitle}
                className="p-2 text-emerald-500 dark:text-emerald-400 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Confirmar nome"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsEditingTitle(false)}
                className="p-2 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Cancelar edição"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">{session.title || 'Conversa'}</h2>
              <button
                onClick={() => setIsEditingTitle(true)}
                className="text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 p-2 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                title="Renomear sessão"
                aria-label="Renomear conversa"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <ModelSelector aiSettings={aiSettings} onChange={onUpdateAiSettings} />
          <button
            onClick={() => onDeleteSession(session.id)}
            className="text-zinc-500 hover:text-rose-500 dark:hover:text-rose-400 p-2 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Excluir conversa"
            aria-label="Excluir esta conversa"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 custom-scrollbar">
        <div className="max-w-4xl mx-auto">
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
      <div className="p-4 bg-zinc-100 dark:bg-[#16161a] border-t border-zinc-200 dark:border-[#2a2a2a] z-20 flex-shrink-0">
        <div className="max-w-4xl mx-auto">
          <div className="w-full p-[1px] rounded-xl bg-gradient-to-r from-blue-500/40 via-purple-500/40 to-amber-500/40 focus-within:from-blue-500 focus-within:via-purple-500 focus-within:to-amber-500 transition-all">
            <div className="bg-white dark:bg-[#1e1e24] rounded-[0.7rem] p-3 flex flex-col">

              {/* Skill Chips (quando uma skill está anexada) */}
              {attachedSkills.length > 0 && (
                <div className="mb-2 flex items-center gap-1.5">
                  {attachedSkills.map(s => (
                    <SkillChip key={s.id} skill={s} onRemove={() => removeSkill(s.id)} />
                  ))}
                  <span className="text-[11px] text-zinc-500 dark:text-[#8c90a0]">· Skill ativa nesta mensagem</span>
                </div>
              )}

              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="bg-transparent border-none text-base md:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 resize-none focus:ring-0 focus:outline-none w-full flex-1 mb-2 min-h-[44px]"
                placeholder={attachedSkills.length > 0 ? `Mensagem com skill "${attachedSkills[0].name}" ativa...` : 'Responda ou faça um novo pedido para a IA...'}
                rows={2}
              />

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2 relative">
                  {/* Botão Skills — abre popover inline, NÃO navega para a página */}
                  <button
                    ref={skillBtnRef}
                    type="button"
                    onClick={togglePopover}
                    className={`rounded-lg px-2.5 py-1 flex items-center gap-1.5 transition-colors text-xs font-medium border cursor-pointer ${
                      showSkillPopover || attachedSkills.length > 0
                        ? 'bg-purple-100 dark:bg-[#5417be]/20 text-purple-700 dark:text-[#d0bcff] border-purple-300 dark:border-[#5417be]/50'
                        : 'bg-zinc-100 dark:bg-zinc-800/80 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700/40'
                    }`}
                    title="Anexar uma skill à mensagem"
                  >
                    <Gem className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                    Skills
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
                  className={`w-11 h-11 rounded-lg flex items-center justify-center transition-all flex-shrink-0 ${
                    input.trim() && !isLoading
                      ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md'
                      : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 cursor-not-allowed'
                  }`}
                  aria-label="Enviar mensagem"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
