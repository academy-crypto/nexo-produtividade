/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Activity, Zap } from 'lucide-react';
import { Task, Habit } from '../../types';

interface PatternDetectionWorkflowProps {
  tasks: Task[];
  habits: Habit[];
  today: string;
  onExecute: () => void;
}

export default function PatternDetectionWorkflow({
  tasks,
  habits,
  today,
  onExecute,
}: PatternDetectionWorkflowProps) {
  const overdueTasks = tasks.filter((t) => t.status !== 'completed' && t.dueDate && t.dueDate < today);

  return (
    <div className="bg-[#1e2024] border border-[#282a2e] rounded-2xl p-6 space-y-4">
      <h3 className="text-sm font-semibold text-[#e2e2e8] flex items-center gap-2">
        <Activity className="w-4 h-4 text-purple-400" />
        Scanner de Gargalos do Workspace
      </h3>

      <div className="p-4 bg-[#111317] rounded-xl border border-[#282a2e] text-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[#8c90a0]">Tarefas Atrasadas:</span>
          <span className="font-bold text-amber-400">{overdueTasks.length} pendentes</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#8c90a0]">Hábitos Ativos:</span>
          <span className="font-bold text-emerald-400">{habits.length} em acompanhamento</span>
        </div>
      </div>

      <button
        onClick={onExecute}
        className="w-full bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
      >
        <Zap className="w-4 h-4" />
        Executar Resolução Automática de Gargalos
      </button>
    </div>
  );
}
