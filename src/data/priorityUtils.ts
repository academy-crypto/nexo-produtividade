/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PriorityItem } from '../types';

/**
 * Fase 6.4 — Ligar Planejamento Diário e Revisão Semanal a Tarefas Reais.
 *
 * `priorities` (DailyPlanning) e `focusNextWeek` (WeeklyReview) vivem numa
 * coluna jsonb no Supabase, então não precisou de migration: só mudamos o
 * formato de string pra { text, taskId? }. Essa função normaliza dados
 * salvos antes dessa mudança (strings simples) pro formato novo, sem perder
 * nada que o usuário já tinha escrito.
 */
export function normalizePriorities(raw: unknown): PriorityItem[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item): PriorityItem | null => {
      if (typeof item === 'string') {
        return item.trim() ? { text: item.trim() } : null;
      }
      if (item && typeof item === 'object' && 'text' in item) {
        const text = String((item as { text?: unknown }).text || '').trim();
        if (!text) return null;
        const rawTaskId = (item as { taskId?: unknown }).taskId;
        return { text, taskId: rawTaskId ? String(rawTaskId) : undefined };
      }
      return null;
    })
    .filter((item): item is PriorityItem => item !== null);
}
