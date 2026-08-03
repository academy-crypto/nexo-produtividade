/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ChatMessage, Goal } from '../../types';
import { todayLocalStr } from '../../data/dateUtils';
import ChatActionCardWrapper from './ChatActionCardWrapper';

const CATEGORY_OPTIONS = ['Trabalho', 'Pessoal', 'Saúde', 'Finanças', 'Estudos'] as const;

interface SuggestedTaskEditorCardProps {
  task: NonNullable<ChatMessage['suggestedTask']>;
  goals: Goal[];
  onQuickCreateTask: (title: string, priority?: string, category?: string, dueDate?: string, goalId?: string) => void;
}

export default function SuggestedTaskEditorCard({
  task,
  goals,
  onQuickCreateTask,
}: SuggestedTaskEditorCardProps) {
  const [dueDate, setDueDate] = useState(task.dueDate || todayLocalStr());
  const [category, setCategory] = useState(task.category);
  const [goalId, setGoalId] = useState(task.goalId || '');
  const activeGoals = goals.filter((g) => g.status !== 'completed');

  return (
    <ChatActionCardWrapper>
      <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 leading-snug">
        "{task.title}"
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <label className="text-[10px] text-zinc-500 dark:text-zinc-400">Data:</label>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="px-1.5 py-0.5 text-[11px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded font-mono focus:outline-none focus:ring-1 focus:ring-violet-500 text-zinc-800 dark:text-zinc-200"
        />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <label className="text-[10px] text-zinc-500 dark:text-zinc-400">Categoria:</label>
        <div className="flex flex-wrap gap-1">
          {CATEGORY_OPTIONS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-1.5 py-0.5 rounded text-[10px] font-medium border transition-colors cursor-pointer ${
                category === c
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:border-violet-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {activeGoals.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <label className="text-[10px] text-zinc-500 dark:text-zinc-400">Meta:</label>
          <select
            value={goalId}
            onChange={(e) => setGoalId(e.target.value)}
            className="px-1.5 py-0.5 text-[11px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded focus:outline-none focus:ring-1 focus:ring-violet-500 text-zinc-800 dark:text-zinc-200 max-w-[160px]"
          >
            <option value="">Nenhuma</option>
            {activeGoals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </div>
      )}
      <button
        type="button"
        onClick={() => onQuickCreateTask(task.title, task.priority, category, dueDate, goalId || undefined)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-medium rounded-md transition-colors cursor-pointer w-full justify-center mt-1"
      >
        ⚡ Criar tarefa
      </button>
    </ChatActionCardWrapper>
  );
}
