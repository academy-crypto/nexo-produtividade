/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Prende o foco do teclado dentro de um container enquanto `active` for true
 * (modal aberto, drawer mobile aberto). Sem isto, Tab escapa pro resto da
 * página por trás do overlay, o que é o gap de acessibilidade mais comum em
 * modais feitos à mão: dá pra abrir um diálogo e continuar tabulando em
 * botões que estão visualmente cobertos por ele.
 *
 * Também devolve o foco pro elemento que abriu o modal quando ele fecha,
 * porque sem isso o foco cai pro <body> e o usuário de teclado/leitor de
 * tela perde a posição.
 */
export function useFocusTrap<T extends HTMLElement = HTMLElement>(active: boolean) {
  const containerRef = useRef<T>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!active) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;

    const container = containerRef.current;
    if (!container) return;

    const focusables = (): HTMLElement[] =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));

    // Foca o primeiro elemento focável do container ao abrir, se nada dentro
    // dele já tiver foco (ex: um input com autoFocus próprio).
    if (!container.contains(document.activeElement)) {
      focusables()[0]?.focus();
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused.current?.focus();
    };
  }, [active]);

  return containerRef;
}
