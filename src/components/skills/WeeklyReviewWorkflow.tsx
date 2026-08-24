/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BarChart2, CheckCircle2 } from 'lucide-react';
import { Task, Goal, Habit } from '../../types';

interface WeeklyReviewWorkflowProps {
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  today: string;
  onSaveReviewDraft: () => void;
  onLaunchSkillPrompt: (text: string) => void;
}

export default function WeeklyReviewWorkflow({
  tasks,
  goals,
  onSaveReviewDraft,
  onLaunchSkillPrompt,
}: WeeklyReviewWorkflowProps) {
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const pendingTasks   = tasks.filter((t) => t.status !== 'completed');

  return (
    <div className="bg-[#1e2024] border border-[#282a2e] rounded-2xl p-6 space-y-4">
      <h3 className="text-sm font-semibold text-[#e2e2e8] flex items-center gap-2">
        <BarChart2 className="w-4 h-4 text-[#afc6ff]" />
        Diagnóstico Automático da Semana
      </h3>
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="bg-[#111317] p-3 rounded-xl border border-[#282a2e]">
          <div className="text-lg font-bold text-emerald-400">{completedTasks.length}</div>
          <div className="text-[10px] text-[#8c90a0]">Tarefas Concluídas</div>
        </div>
        <div className="bg-[#111317] p-3 rounded-xl border border-[#282a2e]">
          <div className="text-lg font-bold text-[#afc6ff]">{pendingTasks.length}</div>
          <div className="text-[10px] text-[#8c90a0]">Tarefas Pendentes</div>
        </div>
        <div className="bg-[#111317] p-3 rounded-xl border border-[#282a2e]">
          <div className="text-lg font-bold text-amber-400">{goals.length}</div>
          <div className="text-[10px] text-[#8c90a0]">Metas Ativas</div>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          onClick={onSaveReviewDraft}
          className="flex-1 bg-[#528dff] hover:bg-[#6ba3ff] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          Salvar Rascunho de Revisão Semanal no Sistema
        </button>
        <button
          onClick={() => onLaunchSkillPrompt('Faça uma análise detalhada da minha semana em formato de chat.')}
          className="bg-[#282a2e] hover:bg-[#333539] text-[#e2e2e8] text-xs font-semibold px-4 py-2.5 rounded-xl border border-[#424754]/60 transition-colors cursor-pointer"
        >
          Analisar via Chat →
        </button>
      </div>
    </div>
  );
}
