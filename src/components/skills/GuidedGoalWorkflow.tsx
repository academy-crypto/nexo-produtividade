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
    <div className="bg-surface border border-default rounded-2xl p-6 space-y-4">
      <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
        <Flag className="w-4 h-4 text-success" />
        Gerador Interativo de Metas com Marcos
      </h3>

      <div className="space-y-3">
        <div>
          <label htmlFor="guided-goal-workflow-titulo-da-meta" className="block text-xs text-ink-muted font-medium mb-1">Título da Meta</label>
          <input id="guided-goal-workflow-titulo-da-meta"
            type="text"
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            placeholder="Ex: Lançar novo portfólio profissional em 90 dias"
            className="input w-full"
          />
        </div>

        <div>
          <label htmlFor="guided-goal-workflow-categoria" className="block text-xs text-ink-muted font-medium mb-1">Categoria</label>
          <select id="guided-goal-workflow-categoria"
            value={goalCategory}
            onChange={(e) => setGoalCategory(e.target.value as GoalCategory)}
            className="select w-full"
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
            ? 'bg-success-soft hover-bg-success-soft text-success shadow-md'
            : 'bg-surface-elevated text-ink-soft cursor-not-allowed'
        }`}
      >
        <Plus className="w-4 h-4" />
        Criar Meta e Tarefas Associadas no Banco de Dados
      </button>
    </div>
  );
}
