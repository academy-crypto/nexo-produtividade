/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/utils/dates.ts
 * 
 * Helpers de manipulação de datas (YYYY-MM-DD).
 * Move de server.ts para reutilização em services.
 */

const WEEKDAYS_PT = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

/**
 * Retorna o nome do dia da semana em português para uma data YYYY-MM-DD.
 */
export function weekdayPt(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return WEEKDAYS_PT[date.getDay()];
}

/**
 * Diferença em dias entre duas datas YYYY-MM-DD.
 * Calculada em UTC para não sofrer deslocamento de fuso horário.
 * Retorna > 0 se `fromStr` é no passado em relação a `toStr`.
 */
export function daysBetween(fromStr: string, toStr: string): number {
  const [fy, fm, fd] = fromStr.split('-').map(Number);
  const [ty, tm, td] = toStr.split('-').map(Number);
  const fromUtc = Date.UTC(fy, (fm || 1) - 1, fd || 1);
  const toUtc = Date.UTC(ty, (tm || 1) - 1, td || 1);
  return Math.round((toUtc - fromUtc) / 86400000);
}

/**
 * Traduz uma dueDate em estado legível para o modelo de IA.
 * Ex: "vence hoje", "vence em 3 dias", "ATRASADA há 2 dias".
 */
export function describeDueDate(dueDate: string | undefined, todayStr: string): string {
  if (!dueDate) return 'sem prazo';
  if (dueDate === todayStr) return 'vence hoje';

  const diff = daysBetween(dueDate, todayStr); // > 0 se dueDate é no passado
  if (diff > 0) {
    return `ATRASADA há ${diff} dia${diff === 1 ? '' : 's'}`;
  }

  const diasRestantes = -diff;
  return `vence em ${diasRestantes} dia${diasRestantes === 1 ? '' : 's'}`;
}

/**
 * Soma dias a uma data YYYY-MM-DD sem depender de fuso horário.
 * Usa meio-dia UTC para evitar bugs de mudança de dia perto da meia-noite.
 */
export function addDaysToDateStr(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
