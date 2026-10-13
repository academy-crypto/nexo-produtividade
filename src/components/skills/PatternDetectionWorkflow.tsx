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
    <div className="bg-surface border border-default rounded-2xl p-6 space-y-4">
      <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
        <Activity className="w-4 h-4 text-primary" />
        Scanner de Gargalos do Workspace
      </h3>

      <div className="p-4 bg-canvas rounded-xl border border-default text-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-ink-soft">Tarefas Atrasadas:</span>
          <span className="font-bold text-warning">{overdueTasks.length} pendentes</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-ink-soft">Hábitos Ativos:</span>
          <span className="font-bold text-success">{habits.length} em acompanhamento</span>
        </div>
      </div>

      <button
        onClick={onExecute}
        className="btn btn-md btn-primary w-full"
      >
        <Zap className="w-4 h-4" />
        Executar Resolução Automática de Gargalos
      </button>
    </div>
  );
}
