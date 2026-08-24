/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Goal, Task, Habit, ProgressMode } from '../types';

/**
 * Fase 6.1 & Fase 2 (B4/Q4) — Progresso de Meta Derivado de Milestones, Tarefas e Hábitos.
 *
 * O progresso é a média ponderada entre todas as fontes de dados vinculadas
 * (milestones, tarefas com goalId e hábitos com goalId).
 *
 * D2 (auditoria Rodada 2): se a meta tem um progressMode explícito, o cálculo
 * respeita esse modo em vez de sempre calcular a média de todas as fontes:
 * - 'milestones' (padrão): média de milestones + tasks + habits (retrocompatível)
 * - 'tasks':       só tarefas vinculadas
 * - 'numeric':     currentValue / targetValue * 100
 * - 'manual':      goal.progress (definido manualmente pelo usuário)
 */
export function computeGoalProgress(goal: Goal, linkedTasks: Task[] = [], linkedHabits: Habit[] = []): number {
  const mode: ProgressMode = goal.progressMode || 'milestones';

  // -- Modo 'manual': o progresso é o que o usuário definiu diretamente --
  if (mode === 'manual') {
    return goal.progress ?? 0;
  }

  // -- Modo 'numeric': calcula a partir de currentValue / targetValue --
  if (mode === 'numeric') {
    if (goal.targetValue && goal.targetValue > 0 && goal.currentValue !== undefined) {
      return Math.round((goal.currentValue / goal.targetValue) * 100);
    }
    return goal.progress ?? 0;
  }

  // -- Modo 'tasks' (derivado de tarefas vinculadas) --
  if (mode === 'tasks') {
    if (linkedTasks.length > 0) {
      return Math.round((linkedTasks.filter(t => t.status === 'completed').length / linkedTasks.length) * 100);
    }
    return 0;
  }

  // -- Modo 'milestones' (padrão): média de milestones + tarefas + hábitos --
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
