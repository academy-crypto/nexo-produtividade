/**
 * Tests for workloadUtils.ts (F6.5 — replaneamento de carga)
 * Cobre a deteção determinística de sobrecarga semanal: range da semana,
 * capacidade histórica de conclusão e o veredicto overloaded/excess.
 */

import { describe, it, expect } from 'vitest';
import { getCurrentWeekRange, computeWeeklyCapacity, detectWeeklyOverload } from '../workloadUtils';

// 2026-08-05 é quarta-feira; semana de 03/08 (segunda) a 09/08 (domingo).
const WED = '2026-08-05';

const makeTask = (overrides: Partial<{ dueDate: string; status: string; completedAt: string }>) => ({
  dueDate: undefined as string | undefined,
  status: 'todo' as string,
  completedAt: undefined as string | undefined,
  ...overrides,
});

describe('getCurrentWeekRange()', () => {
  it('devolve segunda a domingo da semana corrente', () => {
    expect(getCurrentWeekRange(WED)).toEqual({ start: '2026-08-03', end: '2026-08-09' });
  });

  it('num domingo, a semana começa na segunda anterior', () => {
    // 2026-08-09 é domingo
    expect(getCurrentWeekRange('2026-08-09')).toEqual({ start: '2026-08-03', end: '2026-08-09' });
  });
});

describe('computeWeeklyCapacity()', () => {
  it('sem histórico, devolve o padrão conservador de 5', () => {
    expect(computeWeeklyCapacity([], WED)).toBe(5);
  });

  it('média de concluídas por semana ativa', () => {
    const tasks = [
      makeTask({ status: 'completed', completedAt: '2026-08-01' }), // semana 27/07
      makeTask({ status: 'completed', completedAt: '2026-08-04' }), // semana 03/08
      makeTask({ status: 'completed', completedAt: '2026-08-04' }),
    ];
    expect(computeWeeklyCapacity(tasks, WED)).toBe(2); // (1 + 2) / 2 semanas ativas = 1.5 → 2
  });

  it('ignora concluídas fora da janela e não-concluídas', () => {
    const tasks = [
      makeTask({ status: 'completed', completedAt: '2026-01-01' }), // fora da janela
      makeTask({ status: 'todo' }),                                  // não concluída
    ];
    expect(computeWeeklyCapacity(tasks, WED)).toBe(5); // nenhuma conta → default
  });
});

describe('detectWeeklyOverload()', () => {
  it('não sinaliza sobrecarga quando a carga cabe no ritmo', () => {
    const tasks = [
      makeTask({ dueDate: '2026-08-04' }),
      makeTask({ dueDate: '2026-08-05' }),
      makeTask({ dueDate: '2026-08-06' }),
    ];
    const result = detectWeeklyOverload(tasks, WED);
    expect(result.overloaded).toBe(false);
    expect(result.dueThisWeek).toBe(3);
    expect(result.capacity).toBe(5); // sem histórico → default
  });

  it('sinaliza sobrecarga quando há muito mais carga que o ritmo real', () => {
    const history = [
      makeTask({ status: 'completed', completedAt: '2026-08-01' }), // ritmo ~1/semana
    ];
    const load = [
      makeTask({ dueDate: '2026-08-04' }),
      makeTask({ dueDate: '2026-08-05' }),
    ];
    const result = detectWeeklyOverload([...history, ...load], WED);
    expect(result.overloaded).toBe(true);
    expect(result.dueThisWeek).toBe(2);
    expect(result.capacity).toBe(1);
    expect(result.excess).toBe(1); // 2 - floor(1 * 1.3)
  });

  it('ignora tarefas concluídas e prazos fora da semana', () => {
    const tasks = [
      makeTask({ dueDate: '2026-08-04', status: 'completed' }),
      makeTask({ dueDate: '2026-08-20' }), // fora da semana
      makeTask({ dueDate: '2026-07-20' }), // semana passada
    ];
    const result = detectWeeklyOverload(tasks, WED);
    expect(result.dueThisWeek).toBe(0);
    expect(result.overloaded).toBe(false);
  });
});
