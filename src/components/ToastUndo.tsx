/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';

interface ToastUndoProps {
  message: string;
  onUndo: () => void;
  onClose: () => void;
  durationSeconds?: number;
}

export default function ToastUndo({
  message,
  onUndo,
  onClose,
  durationSeconds = 5,
}: ToastUndoProps) {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    const intervalTime = (durationSeconds * 1000) / 100;
    const timer = setInterval(() => {
      setProgress(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [durationSeconds, onClose]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-6 z-50 flex flex-col bg-surface-elevated text-ink border border-strong radius-md elev-lg overflow-hidden animate-slide-up min-w-[280px]"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-2 text-body-sm">
        <span className="truncate">{message}</span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              onUndo();
              onClose();
            }}
            className="btn btn-sm btn-ghost weight-bold text-primary"
          >
            <RotateCcw className="icon-sm" aria-hidden="true" />
            Desfazer
          </button>
          <button
            onClick={onClose}
            className="btn btn-sm btn-ghost btn-icon"
            aria-label="Fechar aviso"
          >
            <X className="icon-sm" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div
        className="h-1 bg-primary transition-all ease-linear"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
