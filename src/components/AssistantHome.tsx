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
    color: 'text-info',
  },
  {
    title: 'Planejar Meta',
    subtitle: 'Criar meta com marcos e tarefas',
    promptText: 'Quero criar uma meta guiada para os próximos 3 meses com marcos e tarefas acionáveis.',
    icon: <Flag className="w-3.5 h-3.5" />,
    color: 'text-success',
  },
  {
    title: 'Brainstorm de Tarefas',
    subtitle: 'Gerar plano de ação rápido',
    promptText: 'Brainstorming de tarefas para organizar meus projetos de alta prioridade.',
    icon: <Lightbulb className="w-3.5 h-3.5" />,
    color: 'text-warning',
  },
  {
    title: 'Tarefas Atrasadas',
    subtitle: 'Buscar e reagendar pendências',
    promptText: 'Quais são as minhas tarefas atrasadas e como posso espalhar melhor os prazos?',
    icon: <Search className="w-3.5 h-3.5" />,
    color: 'text-primary',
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
            'radial-gradient(ellipse 80% 50% at 50% 20%, color-mix(in srgb, var(--color-primary) 8%, transparent) 0%, color-mix(in srgb, var(--color-primary) 4%, transparent) 40%, transparent 70%)',
        }}
      />

      {/* Brand */}
      <div className="flex items-center justify-center gap-3 mb-9 z-10">
        <Sparkles
          className="w-8 h-8 text-info"
          style={{ fill: 'currentColor', filter: 'drop-shadow(0 0 8px color-mix(in srgb, var(--color-primary) 40%, transparent))' }}
        />
        <h1 className="text-4xl font-bold text-ink-strong tracking-tight">NEXO AI</h1>
      </div>

      {/* Prompt area */}
      <div className="w-full max-w-[720px] mx-auto flex flex-col items-center z-10">

        {/* Tabs */}
        <div className="flex gap-1.5 mb-0 self-start">
          <button
            onClick={() => setActiveTab('ask')}
            className={`text-sm px-5 py-2.5 rounded-t-2xl flex items-center gap-2 font-medium transition-all ${
              activeTab === 'ask'
                ? 'bg-surface text-ink-strong border-b-2 border-info'
                : 'bg-surface-sunken text-ink-muted hover-bg-surface hover-text-ink-strong'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-info" style={{ fill: activeTab === 'ask' ? 'currentColor' : 'none' }} />
            Faça uma pergunta
          </button>
          <button
            onClick={() => { setActiveTab('agents'); onSelectAgentTab(); }}
            className={`text-sm px-5 py-2.5 rounded-t-2xl flex items-center gap-2 transition-all ${
              activeTab === 'agents'
                ? 'bg-surface text-ink-strong border-b-2 border-info font-medium'
                : 'bg-surface-sunken text-ink-muted hover-bg-surface hover-text-ink-strong'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-primary" />
            Agentes
          </button>
        </div>

        {/* Gradient border input box */}
        <div className="w-full gradient-border-nexo shadow-2xl">
          <div className="bg-surface rounded-[1.4rem] p-4 flex flex-col" style={{ minHeight: 128 }}>
            <textarea aria-label="Digite sua solicitação, e eu vou procurar, responder ou criar para você."
              ref={textareaRef}
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              className="textarea resize-none w-full flex-1 mb-3"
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
                <span className="text-micro text-ink-muted">· Skill ativa nesta mensagem</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-default">
              {/* Left */}
              <div className="flex items-center gap-2 relative">
                <button
                  ref={skillBtnRef}
                  type="button"
                  onClick={togglePopover}
                  className={`rounded-full px-3 py-1.5 flex items-center gap-1.5 transition-colors text-xs font-medium border cursor-pointer ${
                    showSkillPopover || attachedSkills.length > 0
                      ? 'bg-primary-soft text-primary border-[color:var(--color-primary)]/30'
                      : 'bg-surface-sunken hover-bg-border text-ink hover-text-ink-strong border-strong'
                  }`}
                  title="Anexar skill à conversa"
                >
                  <Gem className="w-3.5 h-3.5 text-info" />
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
                      ? 'bg-info-soft hover:bg-[var(--color-info-soft)] text-info shadow-lg shadow-[color:var(--color-info)]/30'
                      : 'bg-border text-ink-soft cursor-not-allowed'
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
              className="bg-surface hover-bg-sunken border border-default hover-border-strong rounded-xl p-3 text-left transition-all group flex flex-col items-start gap-1 min-h-[60px]"
            >
              <span className={`${card.color} opacity-70 group-hover:opacity-100 transition-opacity`}>
                {card.icon}
              </span>
              <div className="mt-0.5 w-full">
                <div className="text-xs font-semibold text-ink-strong truncate group-hover:text-[color:var(--color-info-ink)] transition-colors">
                  {card.title}
                </div>
                <div className="text-xs text-ink-muted truncate mt-0.5">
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
          background: linear-gradient(90deg, var(--color-primary), var(--color-accent-plum), var(--color-warning));
          z-index: -1;
          opacity: 0.55;
          filter: blur(2px);
        }
      `}</style>
    </div>
  );
}
