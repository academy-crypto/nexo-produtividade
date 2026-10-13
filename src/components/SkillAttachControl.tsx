/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Fase 4 — Componente/hook compartilhado de "anexar skill". Antes a lógica
 * (estado, clique-fora, popover, chip) era duplicada entre `AssistantHome.tsx`
 * e `AssistantChatView.tsx` — exatamente o padrão de risco que já causou bug
 * de divergência em outros lugares (corrige num, esquece no outro). Agora há
 * uma única fonte da verdade.
 *
 * Fase 4.3 — o modelo de dados já usa um ARRAY (`attachedSkills`), pronto para
 * múltiplas skills; por ora a UX mantém UMA seleção (escolher outra substitui
 * a primeira), então o comportamento visível não muda.
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AISkill } from '../types';
import {
  Check, X, Flag, Activity, Calendar, BookOpen, Zap, BarChart2, Sparkles, Compass, ChevronRight,
} from 'lucide-react';

export function getSkillIcon(iconName: string, className = 'w-4 h-4') {
  switch (iconName) {
    case 'flag': return <Flag className={`${className} text-success`} />;
    case 'monitoring': return <Activity className={`${className} text-primary`} />;
    case 'today': return <Calendar className={`${className} text-warning`} />;
    case 'auto_stories': return <BookOpen className={`${className} text-info`} />;
    case 'bolt': return <Zap className={`${className} text-error`} />;
    case 'bar_chart': return <BarChart2 className={`${className} text-primary`} />;
    case 'summarize': return <Sparkles className={`${className} text-primary`} />;
    default: return <Compass className={`${className} text-primary`} />;
  }
}

export function useSkillAttachment() {
  const [attachedSkills, setAttachedSkills] = useState<AISkill[]>([]);
  const [showSkillPopover, setShowSkillPopover] = useState(false);
  const skillPopoverRef = useRef<HTMLDivElement>(null);
  const skillBtnRef = useRef<HTMLButtonElement>(null);

  // Fechar popover ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        skillPopoverRef.current && !skillPopoverRef.current.contains(e.target as Node) &&
        skillBtnRef.current && !skillBtnRef.current.contains(e.target as Node)
      ) {
        setShowSkillPopover(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const togglePopover = useCallback(() => setShowSkillPopover(v => !v), []);
  const selectSkill = useCallback((skill: AISkill) => {
    // Fase 4.3: array no modelo, UX de 1 seleção por ora.
    setAttachedSkills([skill]);
    setShowSkillPopover(false);
  }, []);
  const removeSkill = useCallback((skillId: string) => {
    setAttachedSkills(prev => prev.filter(s => s.id !== skillId));
  }, []);
  const clearSkills = useCallback(() => setAttachedSkills([]), []);

  return {
    attachedSkills,
    showSkillPopover,
    skillPopoverRef,
    skillBtnRef,
    togglePopover,
    selectSkill,
    removeSkill,
    clearSkills,
  };
}

export function SkillChip({ skill, onRemove }: { skill: AISkill; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-1.5 bg-[var(--color-primary)]/20 border border-[color:var(--color-primary)]/40 text-primary text-micro font-semibold rounded-full px-3 py-1">
      {getSkillIcon(skill.icon, 'w-3.5 h-3.5')}
      <span>{skill.name}</span>
      <button aria-label="Remover skill" type="button" onClick={onRemove} className="ml-1 text-[color:var(--color-primary-ink)]/60 hover-text-primary transition-colors cursor-pointer">
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}

interface SkillAttachPopoverProps {
  open: boolean;
  skills: AISkill[];
  attachedSkills: AISkill[];
  onSelect: (skill: AISkill) => void;
  popoverRef: React.RefObject<HTMLDivElement | null>;
  /** Fase 4.2 — link opcional "Ver todas as skills →" no rodapé do popover. */
  onOpenSkills?: () => void;
}

export function SkillAttachPopover({
  open,
  skills,
  attachedSkills,
  onSelect,
  popoverRef,
  onOpenSkills,
}: SkillAttachPopoverProps) {
  if (!open || skills.length === 0) return null;

  return (
    <div
      ref={popoverRef}
      className="absolute bottom-full left-0 mb-2 w-72 bg-surface border border-strong rounded-2xl shadow-2xl z-50 overflow-hidden"
    >
      <div className="px-4 pt-3 pb-2 border-b border-default">
        <h4 className="text-xs font-bold text-ink">Anexar Skill ao Contexto</h4>
        <p className="text-micro text-ink-soft mt-0.5">A skill orienta a IA nesta mensagem.</p>
      </div>
      <div className="py-1.5 max-h-64 overflow-y-auto custom-scrollbar">
        {skills.map(skill => {
          const isSelected = attachedSkills.some(s => s.id === skill.id);
          return (
            <button
              key={skill.id}
              type="button"
              onClick={() => onSelect(skill)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[var(--color-surface-elevated)] transition-colors cursor-pointer ${isSelected ? 'bg-surface-sunken' : ''}`}
            >
              <div className="w-7 h-7 rounded-lg bg-surface-elevated border border-[color:var(--color-border-strong)]/40 flex items-center justify-center flex-shrink-0">
                {getSkillIcon(skill.icon)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
                  {skill.name}
                  {isSelected && <Check className="w-3 h-3 text-success" />}
                </div>
                <p className="text-micro text-ink-soft truncate">{skill.description}</p>
              </div>
            </button>
          );
        })}
      </div>
      {onOpenSkills && (
        <div className="px-4 py-2 border-t border-default">
          <button
            type="button"
            onClick={onOpenSkills}
            className="w-full flex items-center justify-between text-micro font-medium text-primary hover-text-primary transition-colors cursor-pointer"
          >
            Ver todas as skills
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
