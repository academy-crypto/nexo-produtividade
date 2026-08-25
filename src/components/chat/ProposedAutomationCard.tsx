/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ProposedAutomation, TaskStatus } from '../../types';
import ChatActionCardWrapper from './ChatActionCardWrapper';

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'A Fazer',
  in_progress: 'Em Andamento',
  completed: 'Concluído',
  postponed: 'Adiado',
};

interface ProposedAutomationCardProps {
  automation: ProposedAutomation;
  onConfirm: () => void;
}

export default function ProposedAutomationCard({
  automation,
  onConfirm,
}: ProposedAutomationCardProps) {
  const triggerLabel =
    automation.triggerType === 'stale_in_progress'
      ? `tarefa ficar "Em Andamento" há ${automation.triggerDays} dia${automation.triggerDays === 1 ? '' : 's'} sem concluir`
      : `tarefa atrasar ${automation.triggerDays} dia${automation.triggerDays === 1 ? '' : 's'}`;

  const actionLabel =
    automation.actionType === 'raise_priority'
      ? 'elevar a prioridade'
      : `mudar o status para "${STATUS_LABEL[automation.actionValue || 'postponed']}"`;

  return (
    <ChatActionCardWrapper>
      <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wide font-mono">
        ⚡ Automação proposta
      </p>
      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 italic">Prévia — nada foi criado ainda</p>
      <p className="text-[11px] font-medium text-zinc-800 dark:text-zinc-200">"{automation.name}"</p>
      <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
        Se a {triggerLabel} → {actionLabel}
      </p>
      <button
        type="button"
        onClick={onConfirm}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-medium rounded-md transition-colors cursor-pointer w-full justify-center"
      >
        ⚡ Criar regra de automação
      </button>
      <p className="text-[11px] text-zinc-400 dark:text-zinc-600">
        A regra fica gerida na vista Automação — podes desativar ou apagar quando quiseres.
      </p>
    </ChatActionCardWrapper>
  );
}
