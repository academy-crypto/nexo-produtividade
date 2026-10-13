/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ConfirmableAIAction } from '../types';
import { CheckSquare, Calendar, Link2, X, Check, ShieldAlert } from 'lucide-react';

interface ActionReviewDrawerProps {
  open: boolean;
  action: ConfirmableAIAction | null;
  onClose: () => void;
  onConfirm: (selectedItemIds?: string[]) => void;
}

export default function ActionReviewDrawer({
  open,
  action,
  onClose,
  onConfirm,
}: ActionReviewDrawerProps) {
  if (!open || !action) return null;

  const renderContent = () => {
    switch (action.type) {
      case 'complete_task':
        return (
          <div className="space-y-2">
            <p className="text-xs text-ink-soft">Deseja marcar a seguinte tarefa como concluída?</p>
            <div className="bg-surface border border-default rounded-xl p-3 text-sm font-semibold text-ink flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-success" />
              {action.taskTitle}
            </div>
          </div>
        );

      case 'reschedule_task':
        return (
          <div className="space-y-2">
            <p className="text-xs text-ink-soft">Deseja alterar a data limite desta tarefa?</p>
            <div className="bg-surface border border-default rounded-xl p-3 text-sm font-semibold text-ink flex items-center justify-between">
              <span>{action.taskTitle}</span>
              <span className="badge badge-info">
                {action.newDueDate}
              </span>
            </div>
          </div>
        );

      case 'link_task_goal':
        return (
          <div className="space-y-2">
            <p className="text-xs text-ink-soft">Deseja associar a tarefa à meta?</p>
            <div className="bg-surface border border-default rounded-xl p-3 space-y-1">
              <div className="text-xs text-ink-soft">Tarefa: <span className="font-semibold text-ink">{action.taskTitle}</span></div>
              <div className="text-xs text-ink-soft">Meta: <span className="font-semibold text-success">{action.goalTitle}</span></div>
            </div>
          </div>
        );

      case 'reschedule_batch':
        return (
          <div className="space-y-3">
            <p className="text-xs text-ink-soft">
              Reagendar <span className="font-bold text-ink">{action.taskTitles.length} tarefas</span> para{' '}
              <span className="font-mono text-info font-bold">{action.newDueDate}</span>:
            </p>
            <div className="max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
              {action.taskTitles.map((title, idx) => (
                <div key={idx} className="bg-surface border border-[color:var(--color-border)]/80 rounded-lg p-2 text-xs font-medium text-ink flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-info" />
                  <span className="truncate">{title}</span>
                </div>
              ))}
            </div>
          </div>
        );

      case 'complete_batch':
        return (
          <div className="space-y-3">
            <p className="text-xs text-ink-soft">
              Concluir em lote <span className="font-bold text-ink">{action.taskTitles.length} tarefas</span>:
            </p>
            <div className="max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
              {action.taskTitles.map((title, idx) => (
                <div key={idx} className="bg-surface border border-[color:var(--color-border)]/80 rounded-lg p-2 text-xs font-medium text-ink flex items-center gap-2">
                  <CheckSquare className="w-3.5 h-3.5 text-success" />
                  <span className="truncate">{title}</span>
                </div>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-overlay backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-surface border border-default rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-3 border-b border-default mb-4">
          <div className="flex items-center gap-2 text-warning">
            <ShieldAlert className="w-5 h-5" />
            <h3 className="text-base font-bold text-ink">Confirmação de Ação da IA</h3>
          </div>
          <button aria-label="Fechar painel de revisão" onClick={onClose} className="text-ink-muted hover:text-[color:var(--color-ink-soft)] p-1 rounded-lg hover:bg-[var(--color-surface-elevated)]">
            <X className="w-4 h-4" />
          </button>
        </div>

        {renderContent()}

        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-default">
          <button
            onClick={onClose}
            className="btn btn-sm btn-ghost"
          >
            Cancelar
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="bg-success-soft hover-bg-success-soft text-success text-xs font-semibold px-5 py-2 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-[color:var(--color-success)]/20"
          >
            <Check className="w-4 h-4" />
            Confirmar e Executar
          </button>
        </div>
      </div>
    </div>
  );
}
