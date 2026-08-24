/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Task, TaskStatus, ActivityLogEntry, AutomationRule, AutomationActionType,
} from '../types';
import {
  createAutomationRule, updateAutomationRuleEnabled, deleteAutomationRule,
} from '../data/repository';
import { toLocalDateStr, isBeforeDay, normalizeDueDate } from '../data/dateUtils';
import { ActivityEntityType, ActivityAction } from '../types';

interface UseAutomationEngineOptions {
  tasks: Task[];
  automationRules: AutomationRule[];
  activityLog: ActivityLogEntry[];
  activityLogLoading: boolean;
  isDataLoaded: boolean;
  todayStr: string;
  session: Session | null;
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  setAutomationRules: React.Dispatch<React.SetStateAction<AutomationRule[]>>;
  recordActivity: (
    entityType: ActivityEntityType,
    entityId: string,
    entityTitle: string,
    action: ActivityAction,
    details?: string,
  ) => void;
}

/**
 * Motor de automação de tarefas (Fase 3.2 + Fase 11.1).
 *
 * IMPORTANTE: O array de dependências do useEffect de automação é
 * [tasks, automationRules, activityLog, activityLogLoading, isDataLoaded]
 * e está correcto e deliberado — `recordActivity` NÃO está nas deps porque
 * é chamada de forma imperativa dentro do efeito, não como gatilho.
 * A guarda de idempotência usa o activityLog persistido no Supabase (via
 * o tag `#automation:<ruleId>`) para sobreviver a reloads sem duplicar
 * automação. Não modificar esta lógica sem evidência de bug real.
 */
export function useAutomationEngine({
  tasks,
  automationRules,
  activityLog,
  activityLogLoading,
  isDataLoaded,
  todayStr,
  session,
  setTasks,
  setAutomationRules,
  recordActivity,
}: UseAutomationEngineOptions) {
  // Constantes locais (não exportadas — são detalhes de implementação do motor)
  const PRIORITY_ORDER: Task['priority'][] = ['low', 'medium', 'high', 'critical'];
  const automationTag = (ruleId: string) => `#automation:${ruleId}`;

  // ── Motor de Automação (L666-754 do App.tsx original — sem alterações) ──────
  useEffect(() => {
    if (!isDataLoaded || activityLogLoading || automationRules.length === 0) return;

    const activeRules = automationRules.filter(r => r.enabled);
    if (activeRules.length === 0) return;

    type Mutation = {
      taskId: string;
      changes: Partial<Task>;
      logArgs: Parameters<typeof recordActivity>;
    };
    const mutations: Mutation[] = [];

    tasks.forEach(task => {
      if (task.status === 'completed') return;

      // T7 (auditoria Rodada 2): a comparação `task.dueDate < todayStr` (string)
      // e a concatenação `+ 'T12:00:00'` falhavam com dueDate timestamptz.
      // daysOverdue agora normaliza para YYYY-MM-DD antes do cálculo.
      const daysOverdue = task.dueDate && isBeforeDay(task.dueDate, todayStr)
        ? Math.floor(
            (new Date(todayStr + 'T12:00:00').getTime() - new Date((normalizeDueDate(task.dueDate) || todayStr) + 'T12:00:00').getTime())
            / 86400000
          )
        : null;

      const createdDateStr = task.createdAt ? normalizeDueDate(task.createdAt) : null;
      const daysSinceCreated = createdDateStr
        ? Math.floor(
            (new Date(todayStr + 'T12:00:00').getTime() - new Date(createdDateStr + 'T12:00:00').getTime())
            / 86400000
          )
        : null;

      activeRules.forEach(rule => {
        const triggerType = rule.triggerType || 'overdue';

        if (triggerType === 'overdue') {
          if (daysOverdue === null || daysOverdue < rule.triggerDays) return;
        } else if (triggerType === 'stale_in_progress') {
          if (task.status !== 'in_progress') return;
          if (daysSinceCreated === null || daysSinceCreated < rule.triggerDays) return;
        }

        const alreadyAppliedToday = activityLog.some(entry =>
          entry.entityId === task.id &&
          entry.action === 'status_changed' &&
          entry.details?.includes(automationTag(rule.id)) &&
          entry.createdAt.slice(0, 10) === todayStr
        );
        if (alreadyAppliedToday) return;

        if (rule.actionType === 'raise_priority') {
          const currentIndex = PRIORITY_ORDER.indexOf(task.priority);
          if (currentIndex >= PRIORITY_ORDER.length - 1) return;
          const nextPriority = PRIORITY_ORDER[currentIndex + 1];
          mutations.push({
            taskId: task.id,
            changes: { priority: nextPriority },
            logArgs: [
              'task', task.id, task.title, 'status_changed',
              `automação "${rule.name}": prioridade ${task.priority} → ${nextPriority} ${automationTag(rule.id)}`,
            ],
          });
        } else if (
          rule.actionType === 'set_status' &&
          rule.actionValue &&
          rule.actionValue !== task.status
        ) {
          const targetStatus = rule.actionValue;
          mutations.push({
            taskId: task.id,
            changes: { status: targetStatus },
            logArgs: [
              'task', task.id, task.title, 'status_changed',
              `automação "${rule.name}": status ${task.status} → ${targetStatus} ${automationTag(rule.id)}`,
            ],
          });
        } else if (rule.actionType === 'reschedule') {
          const newDate = new Date(todayStr + 'T12:00:00');
          newDate.setDate(newDate.getDate() + rule.triggerDays);
          const newDateStr = toLocalDateStr(newDate);
          if (task.dueDate === newDateStr) return;
          mutations.push({
            taskId: task.id,
            changes: { dueDate: newDateStr },
            logArgs: [
              'task', task.id, task.title, 'rescheduled',
              `automação "${rule.name}": reagendada ${task.dueDate} → ${newDateStr} ${automationTag(rule.id)}`,
            ],
          });
        }
      });
    });

    if (mutations.length === 0) return;

    // Aplica todas as mutações num único setState (A-03 fix)
    setTasks(prev => {
      let next = [...prev];
      mutations.forEach(({ taskId, changes }) => {
        next = next.map(t => (t.id === taskId ? { ...t, ...changes } : t));
      });
      return next;
    });

    // Regista no log após o setState (fire-and-forget)
    mutations.forEach(({ logArgs }) => recordActivity(...logArgs));

  }, [tasks, automationRules, activityLog, activityLogLoading, isDataLoaded]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers de gestão de regras ────────────────────────────────────────────
  const handleCreateRule = useCallback((rule: {
    name: string;
    enabled: boolean;
    triggerType: AutomationRule['triggerType'];
    triggerDays: number;
    actionType: AutomationActionType;
    actionValue?: TaskStatus;
  }) => {
    if (!session?.user?.id) return;
    createAutomationRule(session.user.id, rule).then(created => {
      if (created) setAutomationRules(prev => [...prev, created]);
    });
  }, [session?.user?.id, setAutomationRules]);

  // F6.1 — regra proposta pela IA: reutiliza handleCreateRule com enabled: true
  const handleCreateAutomationRuleFromAI = useCallback((rule: {
    name: string;
    triggerType: AutomationRule['triggerType'];
    triggerDays: number;
    actionType: AutomationActionType;
    actionValue?: TaskStatus;
  }) => {
    handleCreateRule({ ...rule, enabled: true });
  }, [handleCreateRule]);

  const handleToggleRule = useCallback((ruleId: string, enabled: boolean) => {
    setAutomationRules(prev => prev.map(r => (r.id === ruleId ? { ...r, enabled } : r)));
    updateAutomationRuleEnabled(ruleId, enabled);
  }, [setAutomationRules]);

  const handleUpdateRule = useCallback((ruleId: string, updates: Partial<AutomationRule>) => {
    setAutomationRules(prev => prev.map(r => (r.id === ruleId ? { ...r, ...updates } : r)));
  }, [setAutomationRules]);

  const handleDeleteRule = useCallback((ruleId: string) => {
    setAutomationRules(prev => prev.filter(r => r.id !== ruleId));
    deleteAutomationRule(ruleId);
  }, [setAutomationRules]);

  return {
    handleCreateRule,
    handleCreateAutomationRuleFromAI,
    handleToggleRule,
    handleUpdateRule,
    handleDeleteRule,
  };
}
