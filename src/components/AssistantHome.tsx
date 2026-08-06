/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Bot, ArrowUp, FileText, Lightbulb, Search, Flag, Gem } from 'lucide-react';
import ModelSelector from './ModelSelector';
import { useSkillAttachment, SkillAttachPopover, SkillChip } from './SkillAttachControl';
import { AISettings, AISkill } from '../types';

interface AssistantHomeProps {
  onSendPrompt: (prompt: string, skill?: AISkill) => void;
  aiSettings: AISettings;
  onUpdateAiSettings: (settings: AISettings) => void;
  onOpenSkills: () => void;
  onSelectAgentTab: () => void;
  availableSkills?: AISkill[];
}

const suggestionCards = [
  {
    title: 'Resumir Semana',
    subtitle: 'Avaliar conquistas e aprendizados',
    promptText: 'Faça uma revisão da minha semana com base nas tarefas e hábitos do workspace.',
    icon: <FileText className="w-3.5 h-3.5" />,
    color: 'text-blue-400',
  },
  {
    title: 'Planejar Meta',
    subtitle: 'Criar meta com marcos e tarefas',
    promptText: 'Quero criar uma meta guiada para os próximos 3 meses com marcos e tarefas acionáveis.',
    icon: <Flag className="w-3.5 h-3.5" />,
    color: 'text-emerald-400',
  },
  {
    title: 'Brainstorm de Tarefas',
    subtitle: 'Gerar plano de ação rápido',
    promptText: 'Brainstorming de tarefas para organizar meus projetos de alta prioridade.',
    icon: <Lightbulb className="w-3.5 h-3.5" />,
    color: 'text-amber-400',
  },
  {
    title: 'Tarefas Atrasadas',
    subtitle: 'Buscar e reagendar pendências',
    promptText: 'Quais são as minhas tarefas atrasadas e como posso espalhar melhor os prazos?',
    icon: <Search className="w-3.5 h-3.5" />,
    color: 'text-purple-400',
  },
];

export default function AssistantHome({
  onSendPrompt,
  aiSettings,
  onUpdateAiSettings,
  onOpenSkills,
  onSelectAgentTab,
  availableSkills = [],
}: AssistantHomeProps) {
  const [prompt, setPrompt] = useState('');
  const [activeTab, setActiveTab] = useState<'ask' | 'agents'>('ask');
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

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [prompt]);

  const handleSubmit = () => {
    if (!prompt.trim()) return;
    onSendPrompt(prompt.trim(), attachedSkills[0] ?? undefined);
    setPrompt('');
    clearSkills();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="relative flex-1 flex flex-col items-center justify-center px-6 py-10 overflow-y-auto select-none">
      {/* Ambient radial glow — fiel à referência */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% 20%, rgba(59,130,246,0.07) 0%, rgba(139,92,246,0.04) 40%, transparent 70%)',
        }}
      />

      {/* Brand */}
      <div className="flex items-center justify-center gap-3 mb-9 z-10">
        <Sparkles
          className="w-8 h-8 text-blue-500 dark:text-[#afc6ff]"
          style={{ fill: 'currentColor', filter: 'drop-shadow(0 0 8px rgba(59,130,246,0.4))' }}
        />
        <h1 className="text-4xl font-bold text-zinc-900 dark:text-[#e2e2e8] tracking-tight">NEXO AI</h1>
      </div>

      {/* Prompt area */}
      <div className="w-full max-w-[720px] mx-auto flex flex-col items-center z-10">

        {/* Tabs */}
        <div className="flex gap-1.5 mb-0 self-start">
          <button
            onClick={() => setActiveTab('ask')}
            className={`text-sm px-5 py-2.5 rounded-t-2xl flex items-center gap-2 font-medium transition-all ${
              activeTab === 'ask'
                ? 'bg-white dark:bg-[#1e2024] text-zinc-900 dark:text-[#e2e2e8] border-b-2 border-blue-600 dark:border-[#528dff]'
                : 'bg-zinc-100 dark:bg-[#1a1c20] text-zinc-600 dark:text-[#8c90a0] hover:bg-white dark:hover:bg-[#1e2024] hover:text-zinc-900 dark:hover:text-[#e2e2e8]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-500 dark:text-[#afc6ff]" style={{ fill: activeTab === 'ask' ? 'currentColor' : 'none' }} />
            Faça uma pergunta
          </button>
          <button
            onClick={() => { setActiveTab('agents'); onSelectAgentTab(); }}
            className={`text-sm px-5 py-2.5 rounded-t-2xl flex items-center gap-2 transition-all ${
              activeTab === 'agents'
                ? 'bg-white dark:bg-[#1e2024] text-zinc-900 dark:text-[#e2e2e8] border-b-2 border-blue-600 dark:border-[#528dff] font-medium'
                : 'bg-zinc-100 dark:bg-[#1a1c20] text-zinc-600 dark:text-[#8c90a0] hover:bg-white dark:hover:bg-[#1e2024] hover:text-zinc-900 dark:hover:text-[#e2e2e8]'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-purple-500 dark:text-[#d0bcff]" />
            Agentes
          </button>
        </div>

        {/* Gradient border input box */}
        <div className="w-full gradient-border-nexo shadow-2xl">
          <div className="bg-white dark:bg-[#1e2024] rounded-[1.4rem] p-4 flex flex-col" style={{ minHeight: 128 }}>
            <textarea
              ref={textareaRef}
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              className="bg-transparent border-none text-base text-zinc-900 dark:text-[#e2e2e8] placeholder:text-zinc-400 dark:placeholder:text-[#8c90a0]/60 resize-none focus:ring-0 focus:outline-none w-full flex-1 mb-3 leading-relaxed"
              placeholder="Digite sua solicitação, e eu vou procurar, responder ou criar para você."
              rows={3}
              style={{ minHeight: 72 }}
            />

            {/* Skill Chips */}
            {attachedSkills.length > 0 && (
              <div className="flex items-center gap-1.5 mb-2">
                {attachedSkills.map(s => (
                  <SkillChip key={s.id} skill={s} onRemove={() => removeSkill(s.id)} />
                ))}
                <span className="text-[11px] text-zinc-500 dark:text-[#8c90a0]">· Skill ativa nesta mensagem</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-[#282a2e]">
              {/* Left */}
              <div className="flex items-center gap-2 relative">
                <button
                  ref={skillBtnRef}
                  type="button"
                  onClick={togglePopover}
                  className={`rounded-full px-3 py-1.5 flex items-center gap-1.5 transition-colors text-xs font-medium border cursor-pointer ${
                    showSkillPopover || attachedSkills.length > 0
                      ? 'bg-purple-100 dark:bg-[#5417be]/20 text-purple-700 dark:text-[#d0bcff] border-purple-300 dark:border-[#5417be]/50'
                      : 'bg-zinc-100 dark:bg-[#282a2e] hover:bg-zinc-200 dark:hover:bg-[#333539] text-zinc-700 dark:text-[#c2c6d7] hover:text-zinc-900 dark:hover:text-[#e2e2e8] border-zinc-300 dark:border-[#424754]/60'
                  }`}
                  title="Anexar skill à conversa"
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
                  onOpenSkills={onOpenSkills}
                />
              </div>

              {/* Right */}
              <div className="flex items-center gap-2">
                <ModelSelector aiSettings={aiSettings} onChange={onUpdateAiSettings} />
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!prompt.trim()}
                  className={`w-11 h-11 rounded-full flex items-center justify-center transition-all flex-shrink-0 ${
                    prompt.trim()
                      ? 'bg-blue-600 dark:bg-[#528dff] hover:bg-blue-700 dark:hover:bg-[#6ba3ff] text-white shadow-lg shadow-blue-600/30'
                      : 'bg-zinc-200 dark:bg-[#282a2e] text-zinc-400 dark:text-[#424754] cursor-not-allowed'
                  }`}
                  aria-label="Enviar mensagem"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Suggestion cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 w-full mt-6">
          {suggestionCards.map((card, idx) => (
            <button
              key={idx}
              onClick={() => onSendPrompt(card.promptText)}
              className="bg-white dark:bg-[#1a1c20] hover:bg-zinc-50 dark:hover:bg-[#1e2024] border border-zinc-200 dark:border-[#282a2e] hover:border-zinc-300 dark:hover:border-[#424754] rounded-xl p-3 text-left transition-all group flex flex-col items-start gap-1 min-h-[60px]"
            >
              <span className={`${card.color} opacity-70 group-hover:opacity-100 transition-opacity`}>
                {card.icon}
              </span>
              <div className="mt-0.5 w-full">
                <div className="text-xs font-semibold text-zinc-900 dark:text-[#e2e2e8] truncate group-hover:text-blue-600 dark:group-hover:text-[#afc6ff] transition-colors">
                  {card.title}
                </div>
                <div className="text-xs text-zinc-500 dark:text-[#8c90a0]/70 truncate mt-0.5">
                  {card.subtitle}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Global CSS for gradient border — injected once */}
      <style>{`
        .gradient-border-nexo {
          position: relative;
          border-radius: 1.5rem;
          z-index: 1;
        }
        .gradient-border-nexo::before {
          content: "";
          position: absolute;
          inset: -1.5px;
          border-radius: 1.55rem;
          background: linear-gradient(90deg, #3b82f6, #8b5cf6, #f97316);
          z-index: -1;
          opacity: 0.55;
          filter: blur(2px);
        }
      `}</style>
    </div>
  );
}
