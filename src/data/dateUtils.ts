/**
 * src/data/dateUtils.ts
 *
 * Utilitário centralizado de datas locais.
 *
 * PROBLEMA RESOLVIDO (E10): `new Date().toISOString().split('T')[0]` retorna
 * a data em UTC, o que significa que perto da meia-noite em fusos negativos
 * (ex: UTC-5) a função devolve "amanhã" em vez de "hoje". Isto corrompe
 * streaks de hábitos, planeamento diário e cálculos de revisão semanal.
 *
 * SOLUÇÃO: usar os métodos locais do objeto Date (getFullYear, getMonth,
 * getDate) que respeitam o fuso do dispositivo do utilizador.
 */

/**
 * Retorna a data local atual no formato YYYY-MM-DD.
 * Usar em substituição de `new Date().toISOString().split('T')[0]`.
 */
export function todayLocalStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Converte um objeto Date para string YYYY-MM-DD em hora local.
 * Usar em substituição de `someDate.toISOString().split('T')[0]`.
 */
export function toLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Converte uma string de data ISO (ex: timestamp com hora) para
 * string YYYY-MM-DD local. Útil para campos `due_date` vindos do Supabase.
 * Usar em substituição de `new Date(isoString).toISOString().split('T')[0]`.
 */
/**
 * Converte uma string de data ISO (ex: timestamp com hora) para
 * string YYYY-MM-DD local. Útil para campos `due_date` vindos do Supabase.
 * Usar em substituição de `new Date(isoString).toISOString().split('T')[0]`.
 */
export function isoToLocalDateStr(isoString: string): string {
  return toLocalDateStr(new Date(isoString));
}

/**
 * Normaliza qualquer formato de dueDate (YYYY-MM-DD ou ISO timestamptz) para YYYY-MM-DD.
 */
export function normalizeDueDate(dueDateStr?: string | null): string | null {
  if (!dueDateStr) return null;
  if (dueDateStr.length === 10 && /^\d{4}-\d{2}-\d{2}$/.test(dueDateStr)) {
    return dueDateStr;
  }
  try {
    const d = new Date(dueDateStr);
    if (isNaN(d.getTime())) return null;
    return toLocalDateStr(d);
  } catch {
    return null;
  }
}

/**
 * Verifica se uma tarefa está atrasada (não concluída e com prazo menor que hoje).
 */
export function isTaskOverdue(dueDate?: string | null, status?: string, todayStr?: string): boolean {
  if (!dueDate || status === 'completed') return false;
  const normalized = normalizeDueDate(dueDate);
  if (!normalized) return false;
  const currentToday = todayStr || todayLocalStr();
  return normalized < currentToday;
}

/**
 * Segunda (local) e domingo da semana atual, formato YYYY-MM-DD.
 * Mesma lógica de `getWeekBounds(0)` do ReviewView, extraída aqui pra ser
 * reaproveitada por outras telas que precisam só da semana atual (sem
 * navegação por offset) — ex.: card de "revisar semana" no Hub de IA.
 */
export function getCurrentWeekBoundsStr(): { start: string; end: string } {
  const today = new Date();
  const day = today.getDay(); // 0=Dom, 1=Seg...
  const distToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(today);
  monday.setDate(today.getDate() + distToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { start: toLocalDateStr(monday), end: toLocalDateStr(sunday) };
}

/**
 * Filtra tarefas não concluídas que estão atrasadas com relação à data informada (ou hoje).
 */
export function getOverdueTasks<T extends { dueDate?: string; status?: string }>(tasks: T[], todayStr?: string): T[] {
  const refDate = todayStr || todayLocalStr();
  return tasks.filter(t => isTaskOverdue(t.dueDate, t.status, refDate));
}

/**
 * T0 (auditoria Rodada 2): compara duas datas ignorando a parte horária.
 * Aceita YYYY-MM-DD ou timestamptz. Usa normalizeDueDate internamente.
 */
export function isSameDay(dateA: string | null | undefined, dateB: string | null | undefined): boolean {
  const a = normalizeDueDate(dateA);
  const b = normalizeDueDate(dateB);
  if (!a || !b) return false;
  return a === b;
}

/**
 * T0 (auditoria Rodada 2): retorna true se dateA é anterior a dateB (ambas
 * normalizadas para YYYY-MM-DD). Aceita timestamptz.
 */
export function isBeforeDay(dateA: string | null | undefined, dateB: string | null | undefined): boolean {
  const a = normalizeDueDate(dateA);
  const b = normalizeDueDate(dateB);
  if (!a || !b) return false;
  return a < b;
}

