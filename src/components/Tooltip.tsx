/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Tooltip.tsx — Item 1 da Auditoria.
 *
 * SRP: renderizar um tooltip posicionado via Portal, com delay ao hover,
 * suporte a long-press em touch, e animacao de entrada.
 * Substitui o `title` nativo (latencia ~1s, nao aparece em touch).
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';

// ─── Types ───────────────────────────────────────────────────────────────────

interface TooltipProps {
  content: string;
  position?: 'top' | 'right' | 'bottom';
  delay?: number; // ms antes de aparecer (default 300)
  children: React.ReactNode;
}

// ─── Posicionamento ──────────────────────────────────────────────────────────

const OFFSET = 8; // px de distancia do elemento alvo

function calcPosition(
  triggerRect: DOMRect,
  tooltipRect: DOMRect,
  position: 'top' | 'right' | 'bottom'
): { top: number; left: number } {
  switch (position) {
    case 'right':
      return {
        top: triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2,
        left: triggerRect.right + OFFSET,
      };
    case 'bottom':
      return {
        top: triggerRect.bottom + OFFSET,
        left: triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2,
      };
    case 'top':
    default:
      return {
        top: triggerRect.top - tooltipRect.height - OFFSET,
        left: triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2,
      };
  }
}

// ─── Componente ──────────────────────────────────────────────────────────────

export default function Tooltip({ content, position = 'right', delay = 300, children }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const show = useCallback(() => {
    timerRef.current = setTimeout(() => setVisible(true), delay);
  }, [delay]);

  const hide = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    setVisible(false);
  }, []);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const tooltip = tooltipRef.current;
    if (!trigger || !tooltip) return;
    const tRect = trigger.getBoundingClientRect();
    const tpRect = tooltip.getBoundingClientRect();
    setCoords(calcPosition(tRect, tpRect, position));
  }, [position]);

  // ── Long-press em touch ──────────────────────────────────────────────────
  useEffect(() => {
    const el = triggerRef.current;
    if (!el) return;
    let pressTimer: ReturnType<typeof setTimeout> | null = null;
    const onTouchStart = () => { pressTimer = setTimeout(() => setVisible(true), 500); };
    const onTouchEnd = () => { if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; } setVisible(false); };
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      if (pressTimer) clearTimeout(pressTimer);
    };
  }, []);

  // ── Atualiza posicao quando visivel ──────────────────────────────────────
  useEffect(() => {
    if (visible) updatePosition();
  }, [visible, updatePosition]);

  // ── Cleanup ──────────────────────────────────────────────────────────────
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  return (
    <>
      {/* Wrapper que recebe os eventos de hover/touch */}
      <div
        ref={triggerRef}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        className="inline-flex"
      >
        {children}
      </div>

      {/* Tooltip renderizado via Portal no document.body */}
      {visible &&
        createPortal(
          <div
            ref={tooltipRef}
            role="tooltip"
            className="fixed z-[200] px-2.5 py-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[11px] font-medium leading-tight shadow-lg pointer-events-none animate-in fade-in zoom-in-95 transition-opacity duration-150"
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              maxWidth: '220px',
            }}
          >
            {content}
            {/* Seta */}
            <div
              className={`absolute w-2 h-2 rotate-45 bg-zinc-900 dark:bg-zinc-100 ${
                position === 'right' ? 'left-[-4px] top-1/2 -translate-y-1/2' :
                position === 'bottom' ? 'top-[-4px] left-1/2 -translate-x-1/2' :
                'bottom-[-4px] left-1/2 -translate-x-1/2'
              }`}
            />
          </div>,
          document.body
        )}
    </>
  );
}