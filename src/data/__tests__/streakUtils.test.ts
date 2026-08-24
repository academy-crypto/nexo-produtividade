/**
 * Tests for calculateStreak() (streakUtils.ts)
 * Cobre frequência diária (com folga de um dia) e semanal (com folga de
 * uma semana), incluindo os casos de sequência quebrada e recém-começada.
 */

import { describe, it, expect } from 'vitest';
import { calculateStreak } from '../streakUtils';

describe('calculateStreak() — frequência diária', () => {
  it('retorna 0 quando o histórico está vazio', () => {
    expect(calculateStreak([], '2026-07-29')).toBe(0);
  });

  it('conta 1 quando só hoje foi concluído', () => {
    expect(calculateStreak(['2026-07-29'], '2026-07-29')).toBe(1);
  });

  it('conta dias consecutivos terminando hoje', () => {
    const history = ['2026-07-27', '2026-07-28', '2026-07-29'];
    expect(calculateStreak(history, '2026-07-29')).toBe(3);
  });

  it('mantém a sequência com folga de um dia quando hoje ainda não foi marcado', () => {
    // Concluiu ontem e anteontem, mas ainda não marcou hoje — sequência
    // continua ativa (dá o benefício da dúvida até o fim do dia).
    const history = ['2026-07-27', '2026-07-28'];
    expect(calculateStreak(history, '2026-07-29')).toBe(2);
  });

  it('zera quando falta o dia de hoje e o de ontem', () => {
    const history = ['2026-07-25', '2026-07-26'];
    expect(calculateStreak(history, '2026-07-29')).toBe(0);
  });

  it('para de contar no primeiro buraco do histórico', () => {
    // Concluiu 29 e 28, falhou 27, concluiu 26 — a sequência para no buraco.
    const history = ['2026-07-26', '2026-07-28', '2026-07-29'];
    expect(calculateStreak(history, '2026-07-29')).toBe(2);
  });

  it('ignora datas fora de ordem no array de histórico', () => {
    const history = ['2026-07-29', '2026-07-27', '2026-07-28'];
    expect(calculateStreak(history, '2026-07-29')).toBe(3);
  });
});

describe('calculateStreak() — frequência semanal', () => {
  // 2026-07-29 é uma quarta-feira; a semana corrente começa em 2026-07-27 (segunda).
  it('retorna 0 quando nenhuma semana bateu a meta', () => {
    const history: string[] = [];
    expect(calculateStreak(history, '2026-07-29', 'weekly', 3)).toBe(0);
  });

  it('conta a semana atual quando já bateu a meta, mesmo incompleta no calendário', () => {
    // Semana de 27/07 (seg) a 29/07 (qua, data de checagem): 3 conclusões, meta 3.
    const history = ['2026-07-27', '2026-07-28', '2026-07-29'];
    expect(calculateStreak(history, '2026-07-29', 'weekly', 3)).toBe(1);
  });

  it('usa a semana passada como base quando a atual ainda não bateu a meta', () => {
    // Semana atual (27–29/07) só tem 1 conclusão, meta é 3 — mas a semana
    // anterior completa bateu a meta, então a sequência continua ativa.
    const history = ['2026-07-27', '2026-07-20', '2026-07-21', '2026-07-22'];
    expect(calculateStreak(history, '2026-07-29', 'weekly', 3)).toBe(1);
  });

  it('zera quando nem a semana atual nem a passada bateram a meta', () => {
    const history = ['2026-07-27']; // só 1 conclusão na semana atual, nenhuma na passada
    expect(calculateStreak(history, '2026-07-29', 'weekly', 3)).toBe(0);
  });

  it('conta múltiplas semanas consecutivas que bateram a meta', () => {
    const history = [
      '2026-07-27', '2026-07-28', '2026-07-29', // semana atual (27/07 seg)
      '2026-07-20', '2026-07-21', '2026-07-22', // semana anterior (20/07 seg)
      '2026-07-13', '2026-07-14', '2026-07-15', // duas semanas atrás (13/07 seg)
    ];
    expect(calculateStreak(history, '2026-07-29', 'weekly', 3)).toBe(3);
  });
});

describe('calculateStreak() — restDays (D3)', () => {
  // 2026-08-01 é sábado (getDay() = 6)
  it('não quebra streak diário em dia de descanso não marcado (sábado)', () => {
    // Marcou 29 (qua), 30 (qui), 31 (sex). Sábado (01/08) é restDay.
    // Não marcou sábado — streak não deve quebrar.
    const history = ['2026-07-29', '2026-07-30', '2026-07-31'];
    expect(calculateStreak(history, '2026-08-01', 'daily', 5, [6])).toBe(3);
  });

  it('não quebra streak diário quando sábado e domingo são descanso consecutivos', () => {
    // 2026-08-01 sábado (restDay=6), 2026-08-02 domingo (restDay=0)
    // Marcou 31 (sex). Não marcou sáb nem dom — streak continua.
    const history = ['2026-07-31'];
    expect(calculateStreak(history, '2026-08-02', 'daily', 5, [0, 6])).toBe(1);
  });

  it('semanal: dias de descanso reduzem a meta efetiva da semana', () => {
    // 2026-07-29 quarta. Semana começa 27/07 (seg). restDays=[0,6] (sab/dom).
    // Meta 5, mas efetiva = 5-2 = 3. 3 conclusões (seg/ter/qua) = bateu.
    const history = ['2026-07-27', '2026-07-28', '2026-07-29'];
    expect(calculateStreak(history, '2026-07-29', 'weekly', 5, [0, 6])).toBe(1);
  });
});
