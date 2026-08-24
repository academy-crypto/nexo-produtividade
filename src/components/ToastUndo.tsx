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
      className="fixed bottom-6 left-6 z-50 flex flex-col bg-zinc-900 text-white rounded-lg shadow-xl overflow-hidden border border-zinc-800 animate-slide-up min-w-[280px]"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
        <span className="truncate">{message}</span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              onUndo();
              onClose();
            }}
            className="inline-flex items-center gap-1 font-bold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Desfazer
          </button>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-300 transition-colors p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div
        className="h-1 bg-indigo-500 transition-all ease-linear"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
