/**
 * Teste de regressÃ£o â€” parentTaskId (Lote 2 do loop de implementaÃ§Ã£o).
 *
 * Verifica o ciclo de ida e volta:
 *  - LOAD: fetchUserData mapeia a coluna parent_task_id â†’ Task.parentTaskId
 *  - UPSERT: saveUserData grava Task.parentTaskId â†’ coluna parent_task_id
 *
 * Sem rede: o mÃ³dulo supabaseClient Ã© mockado com uma fake chainable
 * (select/eq/in/not/limit/order/upsert/delete) que devolve dados canÃ¡rios.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchUserData, saveUserData } from '../repositories/core.repository';
import type { Task } from '../../types';

// vi.hoisted: variÃ¡veis compartilhadas entre o factory do mock e os testes
const { tasksUpsertPayloads, cannedTask } = vi.hoisted(() => {
  const tasksUpsertPayloads: unknown[][] = [];
  const cannedTask = {
    id: 't1',
    title: 'Tarefa recorrente',
    user_id: 'user-1',
    goal_id: null,
    description: null,
    category: 'Trabalho',
    priority: 'medium',
    status: 'todo',
    due_date: '2026-01-01T00:00:00.000Z',
    recurrence: 'weekly',
    parent_task_id: 'pai-1',
    created_at: '2026-01-01T00:00:00.000Z',
    completed_at: null,
  };
  return { tasksUpsertPayloads, cannedTask };
});

type QueryResult = { data: unknown[]; error: null };

function makeChain(result: QueryResult, table: string): unknown {
  const chainable: Record<string, unknown> = {
    select: () => chainable,
    eq: () => chainable,
    in: () => chainable,
    not: () => chainable,
    limit: () => chainable,
    order: () => chainable,
    maybeSingle: () => Promise.resolve({ data: result.data[0] ?? null, error: null }),
    upsert: (payload: unknown) => {
      if (table === 'tasks') tasksUpsertPayloads.push(payload as unknown[]);
      return Promise.resolve({ error: null });
    },
    delete: () => chainable,
    then: (resolve: (v: QueryResult) => void) => resolve(result),
  };
  return chainable;
}

vi.mock('../../supabaseClient', () => ({
  supabase: {
    from: (table: string) =>
      table === 'tasks'
        ? makeChain({ data: [cannedTask], error: null }, 'tasks')
        : makeChain({ data: [], error: null }, table),
  },
}));

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'Tarefa recorrente',
    priority: 'medium',
    status: 'todo',
    dueDate: '2026-01-01',
    category: 'Trabalho',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

const EMPTY_STATE = {
  tasks: [] as Task[],
  goals: [],
  habits: [],
  planning: { date: '', mainFocus: '', priorities: [], quickNotes: '', waterIntake: 0, mood: 'balanced' as const },
  reviews: [],
  plans: [],
  notes: [],
  taskTemplates: [],
};

beforeEach(() => {
  tasksUpsertPayloads.length = 0;
});

describe('parentTaskId â€” ciclo de persistÃªncia', () => {
  it('LOAD: fetchUserData mapeia parent_task_id â†’ parentTaskId', async () => {
    const data = await fetchUserData('user-1');
    expect(data).not.toBeNull();
    expect(data?.tasks[0].id).toBe('t1');
    expect(data?.tasks[0].parentTaskId).toBe('pai-1');
  });

  it('UPSERT: saveUserData grava parentTaskId â†’ parent_task_id', async () => {
    const task = makeTask({ recurrence: 'weekly', parentTaskId: 'pai-1' });
    await saveUserData('user-1', { ...EMPTY_STATE, tasks: [task] });

    const payload = tasksUpsertPayloads[0] as Array<Record<string, unknown>>;
    expect(payload).toBeDefined();
    expect(payload[0].id).toBe('t1');
    expect(payload[0].parent_task_id).toBe('pai-1');
  });

  it('UPSERT: tarefa sem parentTaskId grava null (nÃ£o undefined)', async () => {
    const task = makeTask();
    await saveUserData('user-1', { ...EMPTY_STATE, tasks: [task] });

    const payload = tasksUpsertPayloads[0] as Array<Record<string, unknown>>;
    expect(payload[0].parent_task_id).toBeNull();
  });
});
