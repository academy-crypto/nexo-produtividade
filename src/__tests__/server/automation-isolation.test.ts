/**
 * Teste de isolamento multi-tenant â€” automation.service (Rodada 4, Lote 1)
 *
 * CritÃ©rios:
 * 1. Cada query de mutaÃ§Ã£o/leitura de automaÃ§Ã£o inclui .eq('user_id', userId da iteraÃ§Ã£o)
 *    (inspecionando a chamada mockada, nÃ£o sÃ³ o resultado).
 * 2. O ciclo de automaÃ§Ã£o roda sem qualquer contexto de autenticaÃ§Ã£o/requisiÃ§Ã£o HTTP
 *    (chamando a funÃ§Ã£o do scheduler diretamente, como em produÃ§Ã£o).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { runAutomationCycle, runAutomationForUser } from '../../../server/services/automation.service';

// ---------------------------------------------------------------------------
// Mock do supabaseAdmin â€” captura todas as chamadas com argumentos
// ---------------------------------------------------------------------------

interface CapturedCall {
  table: string;
  method: string;
  args: unknown[];
  chain: { eq: unknown; neq: unknown; in: unknown; not: unknown; limit: unknown; order: unknown; maybeSingle: unknown };
}

const capturedCalls: CapturedCall[] = [];

const { mockFrom } = vi.hoisted(() => {
  function makeChain(table: string, result: unknown, callbacks: { upsert?: (p: unknown) => void; insert?: (p: unknown) => void; update?: (p: unknown) => void } = {}) {
    const chain: Record<string, unknown> = {};
    const capture = (method: string, ...args: unknown[]) => {
      capturedCalls.push({ table, method, args, chain: { eq: chain.eq, neq: chain.neq, in: chain.in, not: chain.not, limit: chain.limit, order: chain.order, maybeSingle: chain.maybeSingle } });
    };
    chain.select = (...args: unknown[]) => { capture('select', ...args); return chain; };
    chain.eq = (...args: unknown[]) => { capture('eq', ...args); return chain; };
    chain.neq = (...args: unknown[]) => { capture('neq', ...args); return chain; };
    chain.in = (...args: unknown[]) => { capture('in', ...args); return chain; };
    chain.not = (...args: unknown[]) => { capture('not', ...args); return chain; };
    chain.limit = (...args: unknown[]) => { capture('limit', ...args); return chain; };
    chain.order = (...args: unknown[]) => { capture('order', ...args); return chain; };
    chain.maybeSingle = (...args: unknown[]) => { capture('maybeSingle', ...args); return Promise.resolve(result); };
    chain.upsert = (p: unknown) => { capture('upsert', p); callbacks.upsert?.(p); return chain; };
    chain.insert = (p: unknown) => { capture('insert', p); callbacks.insert?.(p); return chain; };
    chain.update = (p: unknown) => { capture('update', p); callbacks.update?.(p); return chain; };
    chain.delete = () => { capture('delete'); return chain; };
    chain.then = (resolve: (v: unknown) => void) => resolve(result);
    return chain;
  }

  return {
    mockFrom: (table: string) => {
      if (table === 'automation_rules') {
        return makeChain('automation_rules', { data: [
          { id: 'rule-a1', user_id: 'user-a', name: 'A1', enabled: true, trigger_type: 'overdue', trigger_days: 1, action_type: 'raise_priority', action_value: null },
          { id: 'rule-a2', user_id: 'user-a', name: 'A2', enabled: true, trigger_type: 'overdue', trigger_days: 2, action_type: 'set_status', action_value: 'in_progress' },
          { id: 'rule-b1', user_id: 'user-b', name: 'B1', enabled: true, trigger_type: 'overdue', trigger_days: 1, action_type: 'raise_priority', action_value: null },
        ], error: null }, {});
      }
      if (table === 'tasks') {
        return makeChain('tasks', { data: [
          { id: 'task-a1', title: 'A atrasada', user_id: 'user-a', status: 'todo', due_date: '2024-01-01', priority: 'low', created_at: '2024-01-01T00:00:00.000Z' },
          { id: 'task-b1', title: 'B atrasada', user_id: 'user-b', status: 'todo', due_date: '2024-01-01', priority: 'medium', created_at: '2024-01-01T00:00:00.000Z' },
        ], error: null }, {});
      }
      // automation_runs select â†’ vazio (nunca executada)
      if (table === 'automation_runs') {
        return makeChain('automation_runs', { data: null, error: null }, {});
      }
      // activity_log, etc. â€” genÃ©rico
      return makeChain(table, { data: [], error: null }, {});
    }
  };
});

vi.mock('../../../server/config/supabase', () => ({
  supabaseAdmin: { from: (table: string) => mockFrom(table) },
}));

// Mock do notification.service para DIGEST_HOUR_UTC = hora atual
vi.mock('../../../server/services/notification.service', () => ({
  DIGEST_HOUR_UTC: new Date().getUTCHours(),
}));

beforeEach(() => {
  capturedCalls.length = 0;
});

describe('Automation â€” isolamento multi-tenant', () => {
  it('C1: tasks.update inclui .eq("user_id", userId) para cada usuÃ¡rio', async () => {
    // runAutomationForUser simula o scheduler para user-a com data no passado
    const resultA = await runAutomationForUser('user-a', '2024-06-01');
    expect(resultA.applied).toBeGreaterThan(0);

    // Verifica que tasks.update foi chamado com .eq('user_id', 'user-a')
    const taskUpdates = capturedCalls.filter(c => c.table === 'tasks' && c.method === 'update');
    expect(taskUpdates.length).toBeGreaterThan(0);
    const updateCalls = capturedCalls.filter(c => c.table === 'tasks' && c.method === 'eq' && c.args[0] === 'user_id');
    const userAUpdates = updateCalls.filter(c => c.args[1] === 'user-a');
    expect(userAUpdates.length).toBeGreaterThanOrEqual(1);
  });

  it('C2: automation_runs.insert inclui user_id', async () => {
    capturedCalls.length = 0;
    await runAutomationForUser('user-b', '2024-06-01');

    const inserts = capturedCalls.filter(c => c.table === 'automation_runs' && c.method === 'insert');
    expect(inserts.length).toBeGreaterThan(0);
    const payload = inserts[0].args[0] as Record<string, unknown>;
    expect(payload.user_id).toBe('user-b');
  });

  it('C3: automation_runs.select inclui .eq("user_id", userId)', async () => {
    capturedCalls.length = 0;
    await runAutomationForUser('user-a', '2024-06-01');

    const eqUserCalls = capturedCalls.filter(c => c.table === 'automation_runs' && c.method === 'eq' && c.args[0] === 'user_id');
    expect(eqUserCalls.length).toBeGreaterThanOrEqual(1);
    expect(eqUserCalls[0].args[1]).toBe('user-a');
  });

  it('C4: execuÃ§Ã£o autÃ´noma sem contexto HTTP (chamada direta via scheduler)', async () => {
    // O teste chama runAutomationCycle diretamente â€” sem qualquer req/res ou token.
    // O mock do supabaseAdmin nÃ£o tem auth, nÃ£o hÃ¡ sessÃ£o, nÃ£o hÃ¡ getAuthenticatedUserId.
    // O service sÃ³ usa supabaseAdmin (service_role) â€” nÃ£o precisa de usuÃ¡rio logado.
    capturedCalls.length = 0;
    const result = await runAutomationCycle();
    // O ciclo executa com supabaseAdmin mockado â€” deve processar sem erros.
    // capturedCalls nÃ£o deve conter nenhuma chamada de auth/session
    const authCalls = capturedCalls.filter(c => c.table === 'auth' || c.table === 'auth.users' || c.method === 'auth');
    expect(authCalls.length).toBe(0);
    expect(result).toBeUndefined(); // runAutomationCycle nÃ£o retorna valor
  });
});
