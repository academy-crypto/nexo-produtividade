/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ChatMessage } from '../../types';
import { ListChecks } from 'lucide-react';
import ChatActionCardWrapper from './ChatActionCardWrapper';

function formatDatePtShort(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

interface BatchActionCardProps {
  action: NonNullable<ChatMessage['confirmableAction']>;
  onConfirm: (filteredIds: string[]) => void;
}

export default function BatchActionCard({ action, onConfirm }: BatchActionCardProps) {
  if (action.type !== 'reschedule_batch' && action.type !== 'complete_batch') return null;

  const ids = action.taskIds;
  const titles = action.taskTitles;
  const isReschedule = action.type === 'reschedule_batch';

  const [selected, setSelected] = useState<Set<number>>(new Set(ids.map((_, i) => i)));

  const toggleItem = (index: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const handleConfirmBatch = () => {
    const selectedIndices = Array.from(selected).sort((a, b) => a - b);
    if (selectedIndices.length === 0) return;
    const selectedIds = selectedIndices.map((i) => ids[i]);
    onConfirm(selectedIds);
  };

  return (
    <ChatActionCardWrapper>
      <p className="text-[10px] font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wide font-mono">
        {isReschedule ? '📅 Reagendar em lote' : '✅ Concluir em lote'}
      </p>
      <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
        {isReschedule ? `Nova data: ${formatDatePtShort(action.newDueDate)}` : `${ids.length} tarefa(s)`}
      </p>
      <div className="space-y-1 max-h-32 overflow-y-auto">
        {titles.map((title, i) => (
          <label
            key={i}
            className={`flex items-center gap-2 px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${
              selected.has(i)
                ? 'bg-zinc-50 dark:bg-zinc-800/50 text-zinc-800 dark:text-zinc-200'
                : 'text-zinc-400 dark:text-zinc-500 line-through'
            }`}
          >
            <input
              type="checkbox"
              checked={selected.has(i)}
              onChange={() => toggleItem(i)}
              className="w-3 h-3 rounded border-zinc-300 dark:border-zinc-600 text-violet-600 focus:ring-violet-500 cursor-pointer"
            />
            {title}
          </label>
        ))}
      </div>
      <button
        type="button"
        onClick={handleConfirmBatch}
        disabled={selected.size === 0}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-[11px] font-medium rounded-md transition-colors cursor-pointer w-full justify-center"
      >
        <ListChecks className="w-3.5 h-3.5" />
        {isReschedule
          ? `Reagendar ${selected.size} para ${formatDatePtShort(action.newDueDate)}`
          : `Concluir ${selected.size} tarefa(s)`}
      </button>
    </ChatActionCardWrapper>
  );
}
