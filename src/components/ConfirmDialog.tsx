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
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-overlay backdrop-blur-[2px]"
      onClick={handleCancel}
      role="presentation"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-sm bg-surface-elevated border border-default radius-lg elev-xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center ${
              isDanger
                ? 'bg-error-soft text-error'
                : 'bg-primary-softer text-primary'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0 pt-0.5">
            <h3 id="confirm-dialog-title" className="text-body-sm weight-bold text-ink-strong">
              {title}
            </h3>
            <p id="confirm-dialog-message" className="text-caption mt-1">
              {message}
            </p>
          </div>
        </div>

        {typeToConfirm && (
          <div className="field">
            <label className="label" htmlFor="confirm-dialog-typed">
              Digita <span className="font-code text-error">{typeToConfirm}</span> pra confirmar
            </label>
            <input
              id="confirm-dialog-typed"
              type="text"
              value={typedValue}
              onChange={(e) => setTypedValue(e.target.value)}
              autoFocus
              className="input font-code"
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
            className="btn btn-sm btn-ghost"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isConfirmLocked}
            autoFocus={!typeToConfirm}
            className={`btn btn-sm ${isDanger ? 'btn-danger' : 'btn-primary'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
