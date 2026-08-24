/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Task, Note, Plan } from '../types';

/**
 * Fase 6.2 — Exclusão em Cascata.
 * Funções puras que limpam referências órfãs quando uma Goal, Task ou Note
 * é apagada. Não mexem em anexos — isso fica a cargo do App.tsx, porque
 * anexos exigem uma pergunta ao usuário (apagar o ficheiro ou só desvincular)
 * e uma chamada assíncrona ao Storage, o que não cabe numa função pura.
 */

/** Ao apagar uma Goal: desliga o goalId das tarefas que apontavam pra ela. */
export function unlinkTasksFromGoal(tasks: Task[], goalId: string): Task[] {
  return tasks.map(t => (t.goalId === goalId ? { ...t, goalId: undefined } : t));
}

/** Ao apagar uma Goal: desliga o linkedGoalId das notas que apontavam pra ela. */
export function unlinkNotesFromGoal(notes: Note[], goalId: string): Note[] {
  return notes.map(n => (n.linkedGoalId === goalId ? { ...n, linkedGoalId: undefined } : n));
}

/** Ao apagar uma Goal: desliga o goalId dos planos que apontavam pra ela (Fase 6.5). */
export function unlinkPlansFromGoal(plans: Plan[], goalId: string): Plan[] {
  return plans.map(p => (p.goalId === goalId ? { ...p, goalId: undefined } : p));
}

/** Ao apagar uma Task: desliga o linkedTaskId das notas que apontavam pra ela. */
export function unlinkNotesFromTask(notes: Note[], taskId: string): Note[] {
  return notes.map(n => (n.linkedTaskId === taskId ? { ...n, linkedTaskId: undefined } : n));
}
