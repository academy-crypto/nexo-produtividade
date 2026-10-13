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
      <p className="text-micro font-bold text-warning uppercase tracking-wide font-mono">
        ⚡ Automação proposta
      </p>
      <p className="text-micro text-ink-muted italic">Prévia — nada foi criado ainda</p>
      <p className="text-micro font-medium text-ink">"{automation.name}"</p>
      <p className="text-micro text-ink-muted leading-relaxed">
        Se a {triggerLabel} → {actionLabel}
      </p>
      <button
        type="button"
        onClick={onConfirm}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-warning-soft hover:bg-[var(--color-warning-soft)] text-warning text-micro font-medium rounded-md transition-colors cursor-pointer w-full justify-center"
      >
        ⚡ Criar regra de automação
      </button>
      <p className="text-micro text-ink-soft">
        A regra fica gerida na vista Automação — podes desativar ou apagar quando quiseres.
      </p>
    </ChatActionCardWrapper>
  );
}
