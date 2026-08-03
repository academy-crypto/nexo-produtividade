/**
 * Tests for cascade.ts (Fase 6.2 — Exclusão em Cascata).
 * Cobre as quatro funções puras de desvinculação usadas quando uma Goal ou
 * Task é apagada. O que importa aqui é que só o item que apontava pro id
 * apagado é tocado, o resto do array continua com a mesma referência de
 * objeto (sem re-render desnecessário) e nenhum outro campo é alterado.
 */

import { describe, it, expect } from 'vitest';
import {
  unlinkTasksFromGoal,
  unlinkNotesFromGoal,
  unlinkPlansFromGoal,
  unlinkNotesFromTask,
} from '../cascade';
import { Task, Note, Plan } from '../../types';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'Tarefa',
    priority: 'medium',
    status: 'todo',
    dueDate: '2026-01-01',
    category: 'Trabalho',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: 'n1',
    title: 'Nota',
    content: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makePlan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: 'p1',
    title: 'Plano',
    description: '',
    category: 'Pessoal',
    duration: 'Curto Prazo',
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('unlinkTasksFromGoal()', () => {
  it('remove o goalId só das tarefas vinculadas à meta apagada', () => {
    const tasks = [
      makeTask({ id: 't1', goalId: 'g1' }),
      makeTask({ id: 't2', goalId: 'g2' }),
      makeTask({ id: 't3' }),
    ];
    const result = unlinkTasksFromGoal(tasks, 'g1');
    expect(result[0].goalId).toBeUndefined();
    expect(result[1].goalId).toBe('g2');
    expect(result[2].goalId).toBeUndefined();
  });

  it('não mexe em nenhum outro campo da tarefa desvinculada', () => {
    const tasks = [makeTask({ id: 't1', goalId: 'g1', title: 'Título original', status: 'completed' })];
    const [result] = unlinkTasksFromGoal(tasks, 'g1');
    expect(result.title).toBe('Título original');
    expect(result.status).toBe('completed');
  });

  it('devolve o mesmo objeto (referência) pras tarefas não afetadas', () => {
    const untouched = makeTask({ id: 't2', goalId: 'g2' });
    const tasks = [makeTask({ id: 't1', goalId: 'g1' }), untouched];
    const result = unlinkTasksFromGoal(tasks, 'g1');
    expect(result[1]).toBe(untouched);
  });

  it('devolve as tarefas inalteradas quando nenhuma aponta pra essa meta', () => {
    const tasks = [makeTask({ id: 't1', goalId: 'g2' })];
    const result = unlinkTasksFromGoal(tasks, 'g1');
    expect(result[0].goalId).toBe('g2');
  });

  it('lida com array vazio', () => {
    expect(unlinkTasksFromGoal([], 'g1')).toEqual([]);
  });
});

describe('unlinkNotesFromGoal()', () => {
  it('remove o linkedGoalId só das notas vinculadas à meta apagada', () => {
    const notes = [
      makeNote({ id: 'n1', linkedGoalId: 'g1' }),
      makeNote({ id: 'n2', linkedGoalId: 'g2' }),
    ];
    const result = unlinkNotesFromGoal(notes, 'g1');
    expect(result[0].linkedGoalId).toBeUndefined();
    expect(result[1].linkedGoalId).toBe('g2');
  });

  it('preserva linkedTaskId de uma nota que também está ligada a uma tarefa', () => {
    const notes = [makeNote({ id: 'n1', linkedGoalId: 'g1', linkedTaskId: 't9' })];
    const [result] = unlinkNotesFromGoal(notes, 'g1');
    expect(result.linkedGoalId).toBeUndefined();
    expect(result.linkedTaskId).toBe('t9');
  });
});

describe('unlinkPlansFromGoal()', () => {
  it('remove o goalId só dos planos vinculados à meta apagada', () => {
    const plans = [
      makePlan({ id: 'p1', goalId: 'g1' }),
      makePlan({ id: 'p2', goalId: 'g2' }),
      makePlan({ id: 'p3' }),
    ];
    const result = unlinkPlansFromGoal(plans, 'g1');
    expect(result.map(p => p.goalId)).toEqual([undefined, 'g2', undefined]);
  });
});

describe('unlinkNotesFromTask()', () => {
  it('remove o linkedTaskId só das notas vinculadas à tarefa apagada', () => {
    const notes = [
      makeNote({ id: 'n1', linkedTaskId: 't1' }),
      makeNote({ id: 'n2', linkedTaskId: 't2' }),
    ];
    const result = unlinkNotesFromTask(notes, 't1');
    expect(result[0].linkedTaskId).toBeUndefined();
    expect(result[1].linkedTaskId).toBe('t2');
  });

  it('preserva linkedGoalId de uma nota que também está ligada a uma meta', () => {
    const notes = [makeNote({ id: 'n1', linkedTaskId: 't1', linkedGoalId: 'g5' })];
    const [result] = unlinkNotesFromTask(notes, 't1');
    expect(result.linkedTaskId).toBeUndefined();
    expect(result.linkedGoalId).toBe('g5');
  });
});
