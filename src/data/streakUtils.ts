/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { toLocalDateStr } from './dateUtils';

/**
 * Calcula a sequência (streak) de um hábito a partir do seu histórico de
 * datas concluídas, de forma "científica": pra hábitos diários, conta dias
 * consecutivos terminando hoje ou ontem (uma folga de um dia, pra não zerar
 * a sequência só porque ainda não passou o dia); pra hábitos semanais, conta
 * semanas consecutivas em que o número de conclusões bateu a meta semanal
 * (`weeklyTarget`), com a mesma folga de uma semana pra semana corrente
 * ainda em andamento.
 *
 * Extraído de App.tsx (era uma função inline, não testável isoladamente).
 */
export function calculateStreak(
  history: string[],
  checkDateStr: string,
  frequency: 'daily' | 'weekly' = 'daily',
  weeklyTarget: number = 5
): number {
  if (frequency === 'weekly') {
    let streakWeeks = 0;
    const refDate = new Date(checkDateStr + 'T12:00:00');
    const day = refDate.getDay();
    const distToMonday = day === 0 ? -6 : 1 - day;
    const currentMonday = new Date(refDate);
    currentMonday.setDate(refDate.getDate() + distToMonday);

    let weekCursor = new Date(currentMonday);

    const countCompletionsInWeek = (monday: Date) => {
      let count = 0;
      for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        if (history.includes(toLocalDateStr(d))) {
          count++;
        }
      }
      return count;
    };

    const currentWeekCount = countCompletionsInWeek(weekCursor);

    // Se a semana atual ainda não atingiu o alvo, checar se a semana passada atingiu
    if (currentWeekCount < weeklyTarget) {
      const prevMonday = new Date(weekCursor);
      prevMonday.setDate(prevMonday.getDate() - 7);
      if (countCompletionsInWeek(prevMonday) < weeklyTarget) {
        return 0; // Sequência semanal inativa
      }
      weekCursor = prevMonday;
    }

    while (true) {
      if (countCompletionsInWeek(weekCursor) >= weeklyTarget) {
        streakWeeks++;
        weekCursor.setDate(weekCursor.getDate() - 7);
      } else {
        break;
      }
    }
    return streakWeeks;
  }

  // Frequência Diária
  let streak = 0;
  const currentDate = new Date(checkDateStr + 'T12:00:00');

  const todayStrFormatted = toLocalDateStr(currentDate);
  const completedToday = history.includes(todayStrFormatted);

  let startDate = currentDate;
  if (!completedToday) {
    const yesterday = new Date(currentDate);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = toLocalDateStr(yesterday);
    if (history.includes(yesterdayStr)) {
      startDate = yesterday;
    } else {
      return 0; // Sem streak ativo
    }
  }

  const currentCheck = new Date(startDate);
  while (true) {
    const checkStr = toLocalDateStr(currentCheck);
    if (history.includes(checkStr)) {
      streak++;
      currentCheck.setDate(currentCheck.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}
