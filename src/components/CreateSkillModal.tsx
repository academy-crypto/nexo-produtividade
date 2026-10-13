/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FileCode, X, Info, Plus } from 'lucide-react';
import { AISkill } from '../types';

interface CreateSkillModalProps {
  open: boolean;
  onClose: () => void;
  onCreateSkill: (skillData: {
    name: string;
    description: string;
    systemPrompt: string;
    defaultContextScope: string;
  }) => void;
}

export default function CreateSkillModal({
  open,
  onClose,
  onCreateSkill,
}: CreateSkillModalProps) {
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillDesc, setNewSkillDesc] = useState('Usar quando...');
  const [newSkillPrompt, setNewSkillPrompt] = useState('');
  const [newSkillScope, setNewSkillScope] = useState('all');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim() || !newSkillPrompt.trim()) return;

    onCreateSkill({
      name: newSkillName,
      description: newSkillDesc,
      systemPrompt: newSkillPrompt,
      defaultContextScope: newSkillScope,
    });

    setNewSkillName('');
    setNewSkillDesc('Usar quando...');
    setNewSkillPrompt('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-strong rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-default">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)]/20 border border-[color:var(--color-primary)]/40 flex items-center justify-center">
              <FileCode className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Criar Nova Skill de IA</h3>
              <p className="text-xs text-ink-soft">Conforme padrão writing-skills / TDD</p>
            </div>
          </div>
          <button aria-label="Fechar"
            type="button"
            onClick={onClose}
            className="text-ink-soft hover-text-ink p-1.5 rounded-lg hover:bg-[var(--color-surface-elevated)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {/* Info banner */}
          <div className="p-3 bg-info-soft border border-[color:var(--color-info)]/20 rounded-xl text-xs text-primary flex items-start gap-2">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Uma skill orienta a IA com instruções claras de conduta e gatilhos de acionamento específicos.
            </p>
          </div>

          {/* Name */}
          <div>
            <label htmlFor="create-skill-modal-nome-da-skill" className="block text-xs font-semibold text-ink-muted mb-1">
              Nome da Skill <span className="text-error">*</span>
            </label>
            <input id="create-skill-modal-nome-da-skill"
              type="text"
              value={newSkillName}
              onChange={e => setNewSkillName(e.target.value)}
              placeholder="Ex: Gerador de Planos de Estudo"
              required
              className="input w-full"
            />
          </div>

          {/* Description (Gatilho de uso) */}
          <div>
            <label htmlFor="create-skill-modal-condicao-de-ativacao-descripti" className="block text-xs font-semibold text-ink-muted mb-1">
              Condição de Ativação (Description / Gatilho) <span className="text-error">*</span>
            </label>
            <input id="create-skill-modal-condicao-de-ativacao-descripti"
              type="text"
              value={newSkillDesc}
              onChange={e => setNewSkillDesc(e.target.value)}
              placeholder="Usar quando o usuário solicitar um plano de estudos com etapas..."
              required
              className="input w-full"
            />
            <p className="text-micro text-ink-soft mt-1">
              Deve começar com "Usar quando..." especificando os sintomas e gatilhos.
            </p>
          </div>

          {/* System Prompt / Instructions */}
          <div>
            <label htmlFor="create-skill-modal-prompt-de-instrucoes-system-pr" className="block text-xs font-semibold text-ink-muted mb-1">
              Prompt de Instruções (System Prompt) <span className="text-error">*</span>
            </label>
            <textarea id="create-skill-modal-prompt-de-instrucoes-system-pr"
              value={newSkillPrompt}
              onChange={e => setNewSkillPrompt(e.target.value)}
              placeholder="Você é um especialista em educação. Divida o tema do usuário em 4 semanas com objetivos claros..."
              rows={4}
              required
              className="textarea w-full font-code resize-none"
            />
          </div>

          {/* Context Scope */}
          <div>
            <label htmlFor="create-skill-modal-escopo-do-contexto" className="block text-xs font-semibold text-ink-muted mb-1">Escopo do Contexto</label>
            <select id="create-skill-modal-escopo-do-contexto"
              value={newSkillScope}
              onChange={e => setNewSkillScope(e.target.value)}
              className="select w-full"
            >
              <option value="all">Todo o Workspace (Tarefas, Metas, Hábitos)</option>
              <option value="tasks">Apenas Tarefas</option>
              <option value="goals">Apenas Metas</option>
              <option value="habits">Apenas Hábitos</option>
            </select>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-default">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm btn-ghost"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-sm btn-primary"
            >
              <Plus className="w-4 h-4" />
              Salvar & Adicionar Skill
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
