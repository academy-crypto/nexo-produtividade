/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AlertTriangle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'default';
  /** Se definido, o botão de confirmar só ativa quando o usuário digitar
   *  exatamente esse texto no campo — pra ações irreversíveis sem período
   *  de graça (ex: excluir conta), onde um clique isolado é pouca fricção. */
  typeToConfirm?: string;
  /** Conteúdo extra renderizado no corpo do diálogo (ex.: botão "Exportar
   *  antes de limpar" no fluxo de limpar histórico). */
  children?: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Diálogo de confirmação genérico, pra substituir window.confirm() em ações
 * sensíveis (logout, exclusões, resets) por algo consistente com o visual
 * do app em vez do popup padrão do browser.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'default',
  typeToConfirm,
  children,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [typedValue, setTypedValue] = useState('');
  const dialogRef = useFocusTrap<HTMLDivElement>(open);

  const handleCancel = () => {
    setTypedValue('');
    onCancel();
  };

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCancel();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const isDanger = variant === 'danger';
  const isConfirmLocked = !!typeToConfirm && typedValue !== typeToConfirm;

  const handleConfirm = () => {
    if (isConfirmLocked) return;
    setTypedValue('');
    onConfirm();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={handleCancel}
      role="presentation"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center ${
              isDanger
                ? 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400'
                : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0 pt-0.5">
            <h3 id="confirm-dialog-title" className="text-sm font-bold text-zinc-900 dark:text-white">
              {title}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        {typeToConfirm && (
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              Digita <span className="font-mono text-red-600 dark:text-red-400">{typeToConfirm}</span> pra confirmar
            </label>
            <input
              type="text"
              value={typedValue}
              onChange={(e) => setTypedValue(e.target.value)}
              autoFocus
              className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs font-mono text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
        )}

        {children && (
          <div className="pt-1">{children}</div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleCancel}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isConfirmLocked}
            autoFocus={!typeToConfirm}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              isDanger
                ? 'bg-red-600 hover:bg-red-700 disabled:hover:bg-red-600'
                : 'bg-indigo-600 hover:bg-indigo-700 disabled:hover:bg-indigo-600'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
