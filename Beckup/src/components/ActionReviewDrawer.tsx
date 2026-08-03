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
            <p className="text-xs text-zinc-400">Deseja marcar a seguinte tarefa como concluída?</p>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-emerald-400" />
              {action.taskTitle}
            </div>
          </div>
        );

      case 'reschedule_task':
        return (
          <div className="space-y-2">
            <p className="text-xs text-zinc-400">Deseja alterar a data limite desta tarefa?</p>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-sm font-semibold text-zinc-100 flex items-center justify-between">
              <span>{action.taskTitle}</span>
              <span className="text-xs bg-blue-500/20 text-blue-300 font-mono px-2 py-0.5 rounded border border-blue-500/30">
                {action.newDueDate}
              </span>
            </div>
          </div>
        );

      case 'link_task_goal':
        return (
          <div className="space-y-2">
            <p className="text-xs text-zinc-400">Deseja associar a tarefa à meta?</p>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-1">
              <div className="text-xs text-zinc-400">Tarefa: <span className="font-semibold text-zinc-200">{action.taskTitle}</span></div>
              <div className="text-xs text-zinc-400">Meta: <span className="font-semibold text-emerald-400">{action.goalTitle}</span></div>
            </div>
          </div>
        );

      case 'reschedule_batch':
        return (
          <div className="space-y-3">
            <p className="text-xs text-zinc-400">
              Reagendar <span className="font-bold text-zinc-200">{action.taskTitles.length} tarefas</span> para{' '}
              <span className="font-mono text-blue-400 font-bold">{action.newDueDate}</span>:
            </p>
            <div className="max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
              {action.taskTitles.map((title, idx) => (
                <div key={idx} className="bg-zinc-900 border border-zinc-800/80 rounded-lg p-2 text-xs font-medium text-zinc-200 flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-blue-400" />
                  <span className="truncate">{title}</span>
                </div>
              ))}
            </div>
          </div>
        );

      case 'complete_batch':
        return (
          <div className="space-y-3">
            <p className="text-xs text-zinc-400">
              Concluir em lote <span className="font-bold text-zinc-200">{action.taskTitles.length} tarefas</span>:
            </p>
            <div className="max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
              {action.taskTitles.map((title, idx) => (
                <div key={idx} className="bg-zinc-900 border border-zinc-800/80 rounded-lg p-2 text-xs font-medium text-zinc-200 flex items-center gap-2">
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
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
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#16161a] border border-[#2a2a2a] rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800 mb-4">
          <div className="flex items-center gap-2 text-amber-400">
            <ShieldAlert className="w-5 h-5" />
            <h3 className="text-base font-bold text-zinc-100">Confirmação de Ação da IA</h3>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 p-1 rounded-lg hover:bg-zinc-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        {renderContent()}

        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-zinc-800">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-xl transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-5 py-2 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-emerald-600/20"
          >
            <Check className="w-4 h-4" />
            Confirmar e Executar
          </button>
        </div>
      </div>
    </div>
  );
}
