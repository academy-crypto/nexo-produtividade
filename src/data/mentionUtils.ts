/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Task, Goal, Note } from '../types';

export interface MentionParseResult {
  anchoredTasks: Task[];
  anchoredGoals: Goal[];
  anchoredNotes: Note[];
}

// F5.3 — resolve menções "@Título" no texto contra as entidades reais,
// devolvendo os objetos ancorados pra forçá-los no contexto, mesmo que não
// estivessem no top-N por relevância. Comparação case-insensitive e a menção
// "perfeita" (o @ fica no texto pro modelo ver o alvo nomeado).
export function parseMentions(
  text: string,
  tasks: Task[],
  goals: Goal[],
  notes: Note[]
): MentionParseResult {
  const lower = text.toLowerCase();
  const anchoredTasks: Task[] = [];
  const anchoredGoals: Goal[] = [];
  const anchoredNotes: Note[] = [];

  const seenTasks = new Set<string>();
  for (const t of tasks) {
    if (t.title && !seenTasks.has(t.id) && lower.includes('@' + t.title.toLowerCase())) {
      anchoredTasks.push(t);
      seenTasks.add(t.id);
    }
  }
  const seenGoals = new Set<string>();
  for (const g of goals) {
    if (g.title && !seenGoals.has(g.id) && lower.includes('@' + g.title.toLowerCase())) {
      anchoredGoals.push(g);
      seenGoals.add(g.id);
    }
  }
  const seenNotes = new Set<string>();
  for (const n of notes) {
    if (n.title && !seenNotes.has(n.id) && lower.includes('@' + n.title.toLowerCase())) {
      anchoredNotes.push(n);
      seenNotes.add(n.id);
    }
  }

  return { anchoredTasks, anchoredGoals, anchoredNotes };
}
