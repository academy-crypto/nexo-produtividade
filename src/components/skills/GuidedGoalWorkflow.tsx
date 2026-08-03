/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Flag, Plus } from 'lucide-react';

type GoalCategory = 'Trabalho' | 'Pessoal' | 'Saúde' | 'Finanças' | 'Estudos';

interface GuidedGoalWorkflowProps {
  onCreateGoal: (goalTitle: string, goalCategory: GoalCategory) => void;
  onLaunchSkillPrompt: (text: string) => void;
}

export default function GuidedGoalWorkflow({ onCreateGoal, onLaunchSkillPrompt }: GuidedGoalWorkflowProps) {
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategory, setGoalCategory] = useState<GoalCategory>('Trabalho');

  const handleSubmit = () => {
    if (goalTitle.trim()) {
      onCreateGoal(goalTitle.trim(), goalCategory);
    } else {
      onLaunchSkillPrompt(`Quero criar uma meta guiada com o título: Nova Meta`);
    }
  };

  return (
    <div className="bg-[#1e2024] border border-[#282a2e] rounded-2xl p-6 space-y-4">
      <h3 className="text-sm font-semibold text-[#e2e2e8] flex items-center gap-2">
        <Flag className="w-4 h-4 text-emerald-400" />
        Gerador Interativo de Metas com Marcos
      </h3>

      <div className="space-y-3">
        <div>
          <label className="block text-xs text-[#c2c6d7] font-medium mb-1">Título da Meta</label>
          <input
            type="text"
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            placeholder="Ex: Lançar novo portfólio profissional em 90 dias"
            className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3.5 py-2 text-xs text-[#e2e2e8] placeholder:text-[#8c90a0]/40 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs text-[#c2c6d7] font-medium mb-1">Categoria</label>
          <select
            value={goalCategory}
            onChange={(e) => setGoalCategory(e.target.value as GoalCategory)}
            className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3 py-2 text-xs text-[#e2e2e8] focus:outline-none"
          >
            <option value="Trabalho">Trabalho</option>
            <option value="Pessoal">Pessoal</option>
            <option value="Saúde">Saúde</option>
            <option value="Finanças">Finanças</option>
            <option value="Estudos">Estudos</option>
          </select>
        </div>
      </div>

      <button
        onClick={handleSubmit}
        disabled={!goalTitle.trim()}
        className={`w-full text-xs font-semibold px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
          goalTitle.trim()
            ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md'
            : 'bg-[#282a2e] text-[#8c90a0] cursor-not-allowed'
        }`}
      >
        <Plus className="w-4 h-4" />
        Criar Meta e Tarefas Associadas no Banco de Dados
      </button>
    </div>
  );
}
