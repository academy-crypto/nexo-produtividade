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
    <div className="bg-surface border border-default rounded-2xl p-6 space-y-4">
      <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
        <BarChart2 className="w-4 h-4 text-primary" />
        Diagnóstico Automático da Semana
      </h3>
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="bg-canvas p-3 rounded-xl border border-default">
          <div className="text-lg font-bold text-success">{completedTasks.length}</div>
          <div className="text-micro text-ink-soft">Tarefas Concluídas</div>
        </div>
        <div className="bg-canvas p-3 rounded-xl border border-default">
          <div className="text-lg font-bold text-primary">{pendingTasks.length}</div>
          <div className="text-micro text-ink-soft">Tarefas Pendentes</div>
        </div>
        <div className="bg-canvas p-3 rounded-xl border border-default">
          <div className="text-lg font-bold text-warning">{goals.length}</div>
          <div className="text-micro text-ink-soft">Metas Ativas</div>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          onClick={onSaveReviewDraft}
          className="btn btn-md btn-primary flex-1"
        >
          <CheckCircle2 className="w-4 h-4" />
          Salvar Rascunho de Revisão Semanal no Sistema
        </button>
        <button
          onClick={() => onLaunchSkillPrompt('Faça uma análise detalhada da minha semana em formato de chat.')}
          className="bg-surface-elevated hover:bg-[var(--color-surface-elevated)] text-ink text-xs font-semibold px-4 py-2.5 rounded-xl border border-[color:var(--color-border-strong)]/60 transition-colors cursor-pointer"
        >
          Analisar via Chat →
        </button>
      </div>
    </div>
  );
}
