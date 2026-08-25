/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Info } from 'lucide-react';

export interface ContextSnapshot {
  tasksCount: number;
  goalsCount: number;
  habitsCount: number;
  notesCount: number;
  plansCount: number;
  messagesCount: number;
}

interface ContextSnapshotChipProps {
  snapshot: ContextSnapshot;
}

export default function ContextSnapshotChip({ snapshot }: ContextSnapshotChipProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mt-1">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors cursor-pointer"
      >
        <Info className="w-2.5 h-2.5" />
        baseado em {snapshot.tasksCount} tarefas · {snapshot.goalsCount} metas · {snapshot.messagesCount} msgs
      </button>
      {expanded && (
        <div className="mt-1 px-2 py-1 rounded-md bg-zinc-50 dark:bg-zinc-800/50 text-[11px] text-zinc-400 dark:text-zinc-500 space-y-0.5">
          <p>{snapshot.tasksCount} tarefas pendentes · {snapshot.goalsCount} metas ativas</p>
          <p>{snapshot.habitsCount} hábitos · {snapshot.notesCount} notas · {snapshot.plansCount} planos</p>
          <p>janela de {snapshot.messagesCount} mensagens</p>
        </div>
      )}
    </div>
  );
}
