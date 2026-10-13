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
      <p className="text-micro font-bold text-primary uppercase tracking-wide font-mono">
        {isReschedule ? '📅 Reagendar em lote' : '✅ Concluir em lote'}
      </p>
      <p className="text-micro text-ink-muted">
        {isReschedule ? `Nova data: ${formatDatePtShort(action.newDueDate)}` : `${ids.length} tarefa(s)`}
      </p>
      <div className="space-y-1 max-h-32 overflow-y-auto">
        {titles.map((title, i) => (
          <label
            key={i}
            className={`flex items-center gap-2 px-2 py-1 rounded text-micro transition-colors cursor-pointer ${
              selected.has(i)
                ? 'bg-surface-sunken text-ink'
                : 'text-ink-soft line-through'
            }`}
          >
            <input
              type="checkbox"
              checked={selected.has(i)}
              onChange={() => toggleItem(i)}
              className="checkbox"
            />
            {title}
          </label>
        ))}
      </div>
      <button
        type="button"
        onClick={handleConfirmBatch}
        disabled={selected.size === 0}
        className="btn btn-sm btn-primary w-full"
      >
        <ListChecks className="w-3.5 h-3.5" />
        {isReschedule
          ? `Reagendar ${selected.size} para ${formatDatePtShort(action.newDueDate)}`
          : `Concluir ${selected.size} tarefa(s)`}
      </button>
    </ChatActionCardWrapper>
  );
}
