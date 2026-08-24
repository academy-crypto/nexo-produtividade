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
    case 'flag': return <Flag className={`${className} text-emerald-400`} />;
    case 'monitoring': return <Activity className={`${className} text-purple-400`} />;
    case 'today': return <Calendar className={`${className} text-amber-400`} />;
    case 'auto_stories': return <BookOpen className={`${className} text-cyan-400`} />;
    case 'bolt': return <Zap className={`${className} text-rose-400`} />;
    case 'bar_chart': return <BarChart2 className={`${className} text-indigo-400`} />;
    case 'summarize': return <Sparkles className={`${className} text-[#afc6ff]`} />;
    default: return <Compass className={`${className} text-[#afc6ff]`} />;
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
    <div className="flex items-center gap-1.5 bg-[#5417be]/20 border border-[#5417be]/40 text-[#d0bcff] text-[11px] font-semibold rounded-full px-3 py-1">
      {getSkillIcon(skill.icon, 'w-3.5 h-3.5')}
      <span>{skill.name}</span>
      <button type="button" onClick={onRemove} className="ml-1 text-[#d0bcff]/60 hover:text-[#d0bcff] transition-colors cursor-pointer">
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
      className="absolute bottom-full left-0 mb-2 w-72 bg-[#1e2024] border border-[#424754] rounded-2xl shadow-2xl z-50 overflow-hidden"
    >
      <div className="px-4 pt-3 pb-2 border-b border-[#282a2e]">
        <h4 className="text-xs font-bold text-[#e2e2e8]">Anexar Skill ao Contexto</h4>
        <p className="text-[11px] text-[#8c90a0] mt-0.5">A skill orienta a IA nesta mensagem.</p>
      </div>
      <div className="py-1.5 max-h-64 overflow-y-auto custom-scrollbar">
        {skills.map(skill => {
          const isSelected = attachedSkills.some(s => s.id === skill.id);
          return (
            <button
              key={skill.id}
              type="button"
              onClick={() => onSelect(skill)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[#282a2e] transition-colors cursor-pointer ${isSelected ? 'bg-[#2a2a35]' : ''}`}
            >
              <div className="w-7 h-7 rounded-lg bg-[#282a2e] border border-[#424754]/40 flex items-center justify-center flex-shrink-0">
                {getSkillIcon(skill.icon)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-[#e2e2e8] flex items-center gap-1.5">
                  {skill.name}
                  {isSelected && <Check className="w-3 h-3 text-emerald-400" />}
                </div>
                <p className="text-[11px] text-[#8c90a0] truncate">{skill.description}</p>
              </div>
            </button>
          );
        })}
      </div>
      {onOpenSkills && (
        <div className="px-4 py-2 border-t border-[#282a2e]">
          <button
            type="button"
            onClick={onOpenSkills}
            className="w-full flex items-center justify-between text-[11px] font-medium text-[#afc6ff] hover:text-[#d0bcff] transition-colors cursor-pointer"
          >
            Ver todas as skills
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
