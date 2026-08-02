/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Fase 6.5 — Replaneamento de carga de trabalho.
 *
 * Deteção determinística de sobrecarga semanal (mesmo espírito do digest
 * diário da 6.3: cálculo local, sem custo de IA). O produto usa isto para
 * surfar um cartão proativo "semana sobrecarregada" e para afinar o pedido
 * de replaneamento que vai para o LLM (que propõe os movimentos via
 * [[REAGENDAR_LOTE ...]], reutilizando o contrato de ação em lote da F4.1).
 *
 * Funções puras e testáveis — sem dependência de React/Supabase.
 */

export interface WeeklyLoad {
  /** Tarefas não concluídas com prazo dentro da semana corrente. */
  dueThisWeek: number;
  /** Ritmo realista de conclusão: média de concluídas por semana ativa. */
  capacity: number;
  /** dueThisWeek / capacity (arredondado a 2 casas). */
  ratio: number;
  /** true quando há carga acima do limiar com histórico de capacidade. */
  overloaded: boolean;
  /** Quantas tarefas ultrapassam o limiar (excesso a mover). */
  excess: number;
}

export interface WorkloadTask {
  dueDate?: string;
  status?: string;
  completedAt?: string;
}

/** Normaliza para YYYY-MM-DD mesmo quando vem com componente de hora. */
function dateOnly(d?: string): string {
  if (!d) return '';
  return d.includes('T') ? d.split('T')[0] : d;
}

/** Devolve as datas (YYYY-MM-DD) de segunda a domingo da semana corrente. */
export function getCurrentWeekRange(todayStr: string): { start: string; end: string } {
  const base = new Date(todayStr + 'T12:00:00');
  const dow = base.getDay();
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(base);
  monday.setDate(base.getDate() + mondayOffset);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { start: fmt(monday), end: fmt(sunday) };
}

/**
 * Ritmo realista de conclusão: média de tarefas concluídas por semana ativa
 * nas últimas `weeks` semanas (a semana corrente inclui o hoje). Se não há
 * histórico de conclusões, devolve um padrão conservador (5/semana).
 */
export function computeWeeklyCapacity(
  tasks: WorkloadTask[],
  todayStr: string,
  weeks = 4
): number {
  const now = new Date(todayStr + 'T12:00:00');
  now.setHours(0, 0, 0, 0);
  const cutoff = new Date(now);
  cutoff.setDate(now.getDate() - (weeks - 1) * 7);
  cutoff.setHours(0, 0, 0, 0);

  const perWeek: Record<string, number> = {};
  for (const t of tasks) {
    if (t.status !== 'completed') continue;
    const d = dateOnly(t.completedAt);
    if (!d) continue;
    const day = new Date(d + 'T12:00:00');
    day.setHours(0, 0, 0, 0);
    if (day < cutoff || day > now) continue;

    const dow = day.getDay();
    const mondayOffset = dow === 0 ? -6 : 1 - dow;
    const ws = new Date(day);
    ws.setDate(day.getDate() + mondayOffset);
    const key = `${ws.getFullYear()}-${String(ws.getMonth() + 1).padStart(2, '0')}-${String(ws.getDate()).padStart(2, '0')}`;
    perWeek[key] = (perWeek[key] || 0) + 1;
  }

  const counts = Object.values(perWeek);
  if (counts.length === 0) return 5;
  return Math.max(1, Math.round(counts.reduce((a, b) => a + b, 0) / counts.length));
}

/**
 * Detecta sobrecarga da semana corrente: mais tarefas pendentes com prazo do
 * que o ritmo realista sugere, ponderado por `threshold` (1.3 = tolerância de
 * 30%). Só considera sobrecarga quando há tarefas com prazo E histórico.
 */
export function detectWeeklyOverload(
  tasks: WorkloadTask[],
  todayStr: string,
  opts?: { threshold?: number; weeks?: number }
): WeeklyLoad {
  const { start, end } = getCurrentWeekRange(todayStr);
  const threshold = opts?.threshold ?? 1.3;
  const dueThisWeek = tasks.filter(t => {
    const d = dateOnly(t.dueDate);
    return t.status !== 'completed' && !!d && d >= start && d <= end;
  }).length;

  const capacity = computeWeeklyCapacity(tasks, todayStr, opts?.weeks ?? 4);
  const ratio = capacity > 0 ? dueThisWeek / capacity : 0;
  const overloaded = dueThisWeek > 0 && capacity > 0 && ratio > threshold;
  const targetLoad = Math.floor(capacity * threshold);

  return {
    dueThisWeek,
    capacity,
    ratio: Math.round(ratio * 100) / 100,
    overloaded,
    excess: Math.max(0, dueThisWeek - targetLoad),
  };
}
