/**
 * Tests for computeGoalProgress() (goalSync.ts)
 * Verifica a lógica de média entre milestones e tarefas ligadas.
 */

import { describe, it, expect } from 'vitest';
import { computeGoalProgress } from '../goalSync';
import type { Goal, Task } from '../../types';

const makeGoal = (overrides: Partial<Goal> = {}): Goal => ({
  id: 'g1',
  title: 'Meta de Teste',
  description: '',
  category: 'Trabalho',
  progress: 0,
  targetDate: '2025-12-31',
  milestones: [],
  timeFrame: 'medium',
  ...overrides,
});

const makeTask = (status: 'todo' | 'completed' | 'in_progress' | 'postponed'): Task => ({
  id: 't_' + Math.random().toString(36).slice(2),
  title: 'Tarefa',
  description: '',
  category: 'Trabalho',
  priority: 'medium',
  status,
  dueDate: '2025-06-01',
  createdAt: new Date().toISOString(),
  recurrence: 'none',
  subtasks: [],
  goalId: 'g1',
});

describe('computeGoalProgress()', () => {
  it('returns manual progress when no milestones and no tasks and progress is 0', () => {
    const goal = makeGoal({ progress: 0 });
    expect(computeGoalProgress(goal, [])).toBe(0);
  });

  it('returns 0 when milestones are cleared and no tasks', () => {
    // Meta que tinha milestones mas todos foram removidos
    const goal = makeGoal({ milestones: [], progress: 60 });
    // Sem tarefas ligadas e sem milestones → reseta para 0
    expect(computeGoalProgress(goal, [])).toBe(0);
  });

  it('calculates 100% from milestones when all completed', () => {
    const goal = makeGoal({
      milestones: [
        { id: 'm1', title: 'A', completed: true },
        { id: 'm2', title: 'B', completed: true },
      ],
    });
    expect(computeGoalProgress(goal, [])).toBe(100);
  });

  it('calculates 50% from milestones when half completed', () => {
    const goal = makeGoal({
      milestones: [
        { id: 'm1', title: 'A', completed: true },
        { id: 'm2', title: 'B', completed: false },
      ],
    });
    expect(computeGoalProgress(goal, [])).toBe(50);
  });

  it('calculates 100% from tasks when all completed', () => {
    const goal = makeGoal();
    const tasks = [makeTask('completed'), makeTask('completed')];
    expect(computeGoalProgress(goal, tasks)).toBe(100);
  });

  it('calculates 0% from tasks when none completed', () => {
    const goal = makeGoal();
    const tasks = [makeTask('todo'), makeTask('in_progress')];
    expect(computeGoalProgress(goal, tasks)).toBe(0);
  });

  it('averages milestones and tasks when both exist', () => {
    // 100% milestones + 0% tarefas → média = 50%
    const goal = makeGoal({
      milestones: [{ id: 'm1', title: 'A', completed: true }],
    });
    const tasks = [makeTask('todo')];
    expect(computeGoalProgress(goal, tasks)).toBe(50);
  });

  it('averages to 75% (100% milestones + 50% tasks)', () => {
    const goal = makeGoal({
      milestones: [{ id: 'm1', title: 'A', completed: true }],
    });
    const tasks = [makeTask('completed'), makeTask('todo')];
    expect(computeGoalProgress(goal, tasks)).toBe(75);
  });

  it('includes habits in the goal progress calculation (B4/Q4)', () => {
    const goal = makeGoal();
    const habits = [{
      id: 'h1',
      title: 'Beber Água',
      category: 'Saúde' as const,
      streak: 5,
      history: [],
      frequency: 'daily' as const,
      weeklyTarget: 5,
      goalId: 'g1'
    }];
    expect(computeGoalProgress(goal, [], habits)).toBe(100);
  });
});
