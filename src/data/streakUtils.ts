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
 * D3 (auditoria Rodada 2): parâmetro `restDays` — array de números (0=Dom,
 * 1=Seg, ..., 6=Sáb) que representam dias da semana que não contam como falha
 * no streak. Se um dia de descanso não foi marcado, o streak não quebra.
 */
export function calculateStreak(
  history: string[],
  checkDateStr: string,
  frequency: 'daily' | 'weekly' = 'daily',
  weeklyTarget: number = 5,
  restDays: number[] = []
): number {
  const isRestDay = (date: Date): boolean => restDays.includes(date.getDay());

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
        if (isRestDay(d)) continue; // D3: dias de descanso não contam
        if (history.includes(toLocalDateStr(d))) {
          count++;
        }
      }
      // Ajusta weeklyTarget efetivo: subtrai os dias de descanso desta semana
      const effectiveTarget = Math.max(1, weeklyTarget - restDays.length);
      return { count, effectiveTarget };
    };

    const { count: currentWeekCount, effectiveTarget } = countCompletionsInWeek(weekCursor);

    // Se a semana atual ainda não atingiu o alvo, checar se a semana passada atingiu
    if (currentWeekCount < effectiveTarget) {
      const prevMonday = new Date(weekCursor);
      prevMonday.setDate(prevMonday.getDate() - 7);
      if (countCompletionsInWeek(prevMonday).count < effectiveTarget) {
        return 0; // Sequência semanal inativa
      }
      weekCursor = prevMonday;
    }

    while (true) {
      const { count: weekCount } = countCompletionsInWeek(weekCursor);
      if (weekCount >= effectiveTarget) {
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

  // D3: se hoje é dia de descanso, a "âncora" do streak é o último dia não
  // descanso (nesse caso, só verifica o streak a partir de ontem ou antes).
  const findLastNonRestDay = (date: Date): Date => {
    const d = new Date(date);
    while (isRestDay(d)) d.setDate(d.getDate() - 1);
    return d;
  };

  const anchorDate = findLastNonRestDay(currentDate);
  const anchorStr = toLocalDateStr(anchorDate);
  const completedAnchor = history.includes(anchorStr);

  let startDate = anchorDate;
  if (!completedAnchor) {
    const yesterday = new Date(anchorDate);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayNonRest = findLastNonRestDay(yesterday);
    const yesterdayStr = toLocalDateStr(yesterdayNonRest);
    if (history.includes(yesterdayStr)) {
      startDate = yesterdayNonRest;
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
    } else if (isRestDay(currentCheck) || isRestDay(new Date(currentCheck.getTime() + 86400000))) {
      // D3: se o dia seguinte (o que acabamos de pular) é descanso, também
      // consideramos o dia atual como "pulado" — na prática, dias de descanso
      // consecutivos são ignorados. Mas o mais simples: se o dia em que não
      // marcamos é um restDay, permitimos continuar olhando o dia anterior.
      currentCheck.setDate(currentCheck.getDate() - 1);
      continue;
    } else {
      break;
    }
  }
  return streak;
}
