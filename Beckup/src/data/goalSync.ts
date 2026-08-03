/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Goal, Task, Habit } from '../types';

/**
 * Fase 6.1 & Fase 2 (B4/Q4) — Progresso de Meta Derivado de Milestones, Tarefas e Hábitos.
 *
 * O progresso é a média ponderada entre todas as fontes de dados vinculadas
 * (milestones, tarefas com goalId e hábitos com goalId).
 */
export function computeGoalProgress(goal: Goal, linkedTasks: Task[] = [], linkedHabits: Habit[] = []): number {
  const milestones = goal.milestones || [];
  const milestonePercent = milestones.length > 0
    ? (milestones.filter(m => m.completed).length / milestones.length) * 100
    : null;

  const taskPercent = linkedTasks.length > 0
    ? (linkedTasks.filter(t => t.status === 'completed').length / linkedTasks.length) * 100
    : null;

  // B4 / Q4: Progresso de hábito baseado no streak relativo ou nas conclusões recentes
  const habitPercent = linkedHabits.length > 0
    ? (linkedHabits.reduce((acc, h) => acc + Math.min(100, (h.streak / (h.weeklyTarget || 5)) * 100), 0) / linkedHabits.length)
    : null;

  const activeComponents = [milestonePercent, taskPercent, habitPercent].filter((val): val is number => val !== null);

  if (activeComponents.length > 0) {
    const sum = activeComponents.reduce((a, b) => a + b, 0);
    return Math.round(sum / activeComponents.length);
  }

  // Se a meta foi explicitamente esvaziada de milestones, tarefas e hábitos, reseta para 0
  if (milestones.length === 0 && linkedTasks.length === 0 && linkedHabits.length === 0 && goal.progress > 0) {
    return 0;
  }

  return goal.progress;
}
