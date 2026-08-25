/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabaseAdmin } from '../config/supabase';
import { AutomationRuleRow } from '../types/automation';
import { DIGEST_HOUR_UTC } from './notification.service';

const PRIORITY_ORDER = ['low', 'medium', 'high', 'critical'];

export async function runAutomationForUser(userId: string, todayStr: string): Promise<{ applied: number; details: string[] }> {
  if (!supabaseAdmin) return { applied: 0, details: [] };

  const { data: rules } = await supabaseAdmin
    .from('automation_rules')
    .select('*')
    .eq('user_id', userId)
    .eq('enabled', true);

  if (!rules || rules.length === 0) return { applied: 0, details: [] };

  const { data: tasks } = await supabaseAdmin
    .from('tasks')
    .select('id, title, status, due_date, priority, created_at')
    .eq('user_id', userId)
    .neq('status', 'completed');

  if (!tasks || tasks.length === 0) return { applied: 0, details: [] };

  let applied = 0;
  const details: string[] = [];

  for (const rule of rules as AutomationRuleRow[]) {
    const triggerType = rule.trigger_type || 'overdue';

    for (const task of tasks) {
      let eligible = false;
      if (triggerType === 'overdue') {
        if (task.due_date && task.due_date < todayStr) {
          const daysOverdue = Math.floor(
            (new Date(todayStr + 'T12:00:00').getTime() - new Date(task.due_date + 'T12:00:00').getTime()) / 86400000
          );
          eligible = daysOverdue >= rule.trigger_days;
        }
      } else if (triggerType === 'stale_in_progress') {
        if (task.status === 'in_progress' && task.created_at) {
          const createdDate = task.created_at.slice(0, 10);
          const daysSince = Math.floor(
            (new Date(todayStr + 'T12:00:00').getTime() - new Date(createdDate + 'T12:00:00').getTime()) / 86400000
          );
          eligible = daysSince >= rule.trigger_days;
        }
      }

      if (!eligible) continue;

      const { data: existingRun } = await supabaseAdmin
        .from('automation_runs')
        .select('id')
        .eq('user_id', userId)
        .eq('rule_id', rule.id)
        .eq('task_id', task.id)
        .eq('run_date', todayStr)
        .maybeSingle();

      if (existingRun) continue;

      let mutation: Record<string, unknown> | null = null;
      let logAction = 'status_changed';
      let logDetails = '';

      if (rule.action_type === 'raise_priority') {
        const currentIdx = PRIORITY_ORDER.indexOf(task.priority);
        if (currentIdx >= PRIORITY_ORDER.length - 1) continue;
        const nextPriority = PRIORITY_ORDER[currentIdx + 1];
        mutation = { priority: nextPriority };
        logDetails = `automação "${rule.name}": prioridade ${task.priority} → ${nextPriority}`;
      } else if (rule.action_type === 'set_status' && rule.action_value && rule.action_value !== task.status) {
        mutation = { status: rule.action_value };
        logDetails = `automação "${rule.name}": status ${task.status} → ${rule.action_value}`;
      } else if (rule.action_type === 'reschedule') {
        const newDate = new Date(todayStr + 'T12:00:00');
        newDate.setDate(newDate.getDate() + rule.trigger_days);
        const newDateStr = newDate.toISOString().slice(0, 10);
        if (task.due_date === newDateStr) continue;
        mutation = { due_date: newDateStr };
        logAction = 'rescheduled';
        logDetails = `automação "${rule.name}": reagendada ${task.due_date} → ${newDateStr}`;
      }

      if (!mutation) continue;

      const { error: runError } = await supabaseAdmin
        .from('automation_runs')
        .insert({ user_id: userId, rule_id: rule.id, task_id: task.id, run_date: todayStr });

      if (runError) continue;

      const { error: updateError } = await supabaseAdmin
        .from('tasks')
        .update(mutation)
        .eq('id', task.id)
        .eq('user_id', userId);

      if (updateError) {
        console.error(`[automation] Falha ao aplicar regra "${rule.name}" na tarefa "${task.title}":`, updateError);
        continue;
      }

      await supabaseAdmin.from('activity_log').insert({
        user_id: userId,
        entity_type: 'task',
        entity_id: task.id,
        entity_title: task.title,
        action: logAction,
        details: logDetails,
      });

      applied++;
      details.push(`${task.title}: ${logDetails}`);
    }
  }

  return { applied, details };
}

export async function runAutomationCycle(): Promise<void> {
  if (!supabaseAdmin) return;

  const currentUtcHour = new Date().getUTCHours();
  if (currentUtcHour !== DIGEST_HOUR_UTC) return;

  const todayStr = new Date().toISOString().slice(0, 10);

  const { data: activeUsers } = await supabaseAdmin
    .from('automation_rules')
    .select('user_id')
    .eq('enabled', true);

  if (!activeUsers || activeUsers.length === 0) return;

  const uniqueUsers = [...new Set(activeUsers.map(r => r.user_id))];
  let totalApplied = 0;

  for (const userId of uniqueUsers) {
    try {
      const { applied } = await runAutomationForUser(userId, todayStr);
      totalApplied += applied;
    } catch (e) {
      console.error(`[automation] Falha ao processar regras do utilizador ${userId.slice(0, 8)}...:`, e);
    }
  }

  if (totalApplied > 0) {
    console.log(`[automation] Ciclo concluído: ${totalApplied} mutações aplicadas em ${uniqueUsers.length} utilizadores.`);
  }
}
