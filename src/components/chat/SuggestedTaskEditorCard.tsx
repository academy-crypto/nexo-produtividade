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
      <p className="text-xs font-medium text-ink leading-snug">
        "{task.title}"
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <label htmlFor="suggested-task-editor-card-data" className="text-micro text-ink-muted">Data:</label>
        <input id="suggested-task-editor-card-data"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="input font-code"
        />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <label className="text-micro text-ink-muted">Categoria:</label>
        <div className="flex flex-wrap gap-1">
          {CATEGORY_OPTIONS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-1.5 py-0.5 rounded text-micro font-medium border transition-colors cursor-pointer ${
                category === c
                  ? 'bg-primary border-primary text-on-primary'
                  : 'bg-surface border-default text-ink-muted hover:border-[color:var(--color-primary)]/30'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {activeGoals.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <label htmlFor="suggested-task-editor-card-meta" className="text-micro text-ink-muted">Meta:</label>
          <select id="suggested-task-editor-card-meta"
            value={goalId}
            onChange={(e) => setGoalId(e.target.value)}
            className="select max-w-[160px]"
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
        className="btn btn-sm btn-primary w-full mt-1"
      >
        ⚡ Criar tarefa
      </button>
    </ChatActionCardWrapper>
  );
}
