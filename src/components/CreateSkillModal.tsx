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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="bg-[#1e2024] border border-[#424754] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-[#282a2e]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5417be]/20 border border-[#5417be]/40 flex items-center justify-center">
              <FileCode className="w-5 h-5 text-[#d0bcff]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#e2e2e8]">Criar Nova Skill de IA</h3>
              <p className="text-xs text-[#8c90a0]">Conforme padrão writing-skills / TDD</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#8c90a0] hover:text-[#e2e2e8] p-1.5 rounded-lg hover:bg-[#282a2e] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {/* Info banner */}
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-xs text-[#afc6ff] flex items-start gap-2">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Uma skill orienta a IA com instruções claras de conduta e gatilhos de acionamento específicos.
            </p>
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs font-semibold text-[#c2c6d7] mb-1">
              Nome da Skill <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={newSkillName}
              onChange={e => setNewSkillName(e.target.value)}
              placeholder="Ex: Gerador de Planos de Estudo"
              required
              className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3.5 py-2.5 text-xs text-[#e2e2e8] placeholder:text-[#8c90a0]/40 focus:outline-none"
            />
          </div>

          {/* Description (Gatilho de uso) */}
          <div>
            <label className="block text-xs font-semibold text-[#c2c6d7] mb-1">
              Condição de Ativação (Description / Gatilho) <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={newSkillDesc}
              onChange={e => setNewSkillDesc(e.target.value)}
              placeholder="Usar quando o usuário solicitar um plano de estudos com etapas..."
              required
              className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3.5 py-2.5 text-xs text-[#e2e2e8] placeholder:text-[#8c90a0]/40 focus:outline-none"
            />
            <p className="text-[11px] text-[#8c90a0] mt-1">
              Deve começar com "Usar quando..." especificando os sintomas e gatilhos.
            </p>
          </div>

          {/* System Prompt / Instructions */}
          <div>
            <label className="block text-xs font-semibold text-[#c2c6d7] mb-1">
              Prompt de Instruções (System Prompt) <span className="text-rose-400">*</span>
            </label>
            <textarea
              value={newSkillPrompt}
              onChange={e => setNewSkillPrompt(e.target.value)}
              placeholder="Você é um especialista em educação. Divida o tema do usuário em 4 semanas com objetivos claros..."
              rows={4}
              required
              className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3.5 py-2.5 text-xs text-[#e2e2e8] placeholder:text-[#8c90a0]/40 focus:outline-none font-mono resize-none leading-relaxed"
            />
          </div>

          {/* Context Scope */}
          <div>
            <label className="block text-xs font-semibold text-[#c2c6d7] mb-1">Escopo do Contexto</label>
            <select
              value={newSkillScope}
              onChange={e => setNewSkillScope(e.target.value)}
              className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3 py-2 text-xs text-[#e2e2e8] focus:outline-none"
            >
              <option value="all">Todo o Workspace (Tarefas, Metas, Hábitos)</option>
              <option value="tasks">Apenas Tarefas</option>
              <option value="goals">Apenas Metas</option>
              <option value="habits">Apenas Hábitos</option>
            </select>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#282a2e]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[#8c90a0] hover:text-[#e2e2e8] hover:bg-[#282a2e] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="bg-[#528dff] hover:bg-[#6ba3ff] text-white text-xs font-semibold px-5 py-2 rounded-xl transition-all shadow-md shadow-blue-600/20 flex items-center gap-1.5 cursor-pointer"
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
