/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/automations.repository.ts
 *
 * Automations and Notifications repository (Fase 3.2, 11.2, 12.1).
 * Handles automation rules, runs tracking, and notification preferences.
 */

import { supabase } from '../../supabaseClient';
import type { 
  AutomationRule, 
  AutomationActionType, 
  TaskStatus, 
  NotificationPreferences 
} from '../../types';

// ═══════════════════════════════════════════════════════════════════════
// Automation Rules (Fase 3.2)
// ═══════════════════════════════════════════════════════════════════════

export async function fetchAutomationRules(userId: string): Promise<AutomationRule[]> {
  const { data, error } = await supabase
    .from('automation_rules')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[automations] fetchAutomationRules error:', error);
    return [];
  }

  return (data || []).map(row => ({
    id: row.id,
    name: row.name,
    enabled: row.enabled,
    // Fase 11.1 (D1): trigger_type pode não existir ainda em bases que não rodaram
    // a migration — default 'overdue' preserva o comportamento anterior.
    triggerType: (row.trigger_type as AutomationRule['triggerType']) || 'overdue',
    triggerDays: row.trigger_days,
    actionType: row.action_type as AutomationActionType,
    actionValue: (row.action_value as TaskStatus) || undefined,
    createdAt: row.created_at,
  }));
}

export async function createAutomationRule(
  userId: string,
  rule: { 
    name: string; 
    enabled: boolean; 
    triggerType: AutomationRule['triggerType']; 
    triggerDays: number; 
    actionType: AutomationActionType; 
    actionValue?: TaskStatus 
  }
): Promise<AutomationRule | null> {
  const { data, error } = await supabase
    .from('automation_rules')
    .insert({
      user_id: userId,
      name: rule.name,
      enabled: rule.enabled,
      trigger_type: rule.triggerType,
      trigger_days: rule.triggerDays,
      action_type: rule.actionType,
      action_value: rule.actionValue || null,
    })
    .select()
    .single();

  if (error || !data) {
    console.error('[automations] createAutomationRule error:', error);
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    enabled: data.enabled,
    triggerType: (data.trigger_type as AutomationRule['triggerType']) || 'overdue',
    triggerDays: data.trigger_days,
    actionType: data.action_type as AutomationActionType,
    actionValue: (data.action_value as TaskStatus) || undefined,
    createdAt: data.created_at,
  };
}

export async function updateAutomationRuleEnabled(ruleId: string, enabled: boolean): Promise<boolean> {
  const { error } = await supabase.from('automation_rules').update({ enabled }).eq('id', ruleId);
  if (error) {
    console.error('[automations] updateAutomationRuleEnabled error:', error);
    return false;
  }
  return true;
}

export async function deleteAutomationRule(ruleId: string): Promise<boolean> {
  const { error } = await supabase.from('automation_rules').delete().eq('id', ruleId);
  if (error) {
    console.error('[automations] deleteAutomationRule error:', error);
    return false;
  }
  return true;
}

// ═══════════════════════════════════════════════════════════════════════
// Automation Runs (Fase 12.1)
// ═══════════════════════════════════════════════════════════════════════

export interface AutomationRun {
  id: string;
  ruleId: string;
  taskId: string;
  runDate: string;
  createdAt: string;
}

/** Regista que uma regra foi aplicada a uma tarefa hoje. Retorna false se houver conflito (já aplicada). */
export async function recordAutomationRun(ruleId: string, taskId: string): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10);
  const { error } = await supabase
    .from('automation_runs')
    .insert({ rule_id: ruleId, task_id: taskId, run_date: today });

  if (error) {
    // 23505 = unique violation → já aplicada hoje
    if (error.code === '23505') return false;
    console.error('[automations] recordAutomationRun error:', error);
    return false;
  }
  return true;
}

/** Verifica se uma regra já foi aplicada a uma tarefa hoje. */
export async function hasAutomationRunToday(ruleId: string, taskId: string): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from('automation_runs')
    .select('id')
    .eq('rule_id', ruleId)
    .eq('task_id', taskId)
    .eq('run_date', today)
    .maybeSingle();

  if (error) {
    console.error('[automations] hasAutomationRunToday error:', error);
    return false;
  }
  return !!data;
}

/** Busca as runs de uma regra específica (últimos 30 dias). */
export async function fetchAutomationRuns(ruleId: string, days = 30): Promise<AutomationRun[]> {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data, error } = await supabase
    .from('automation_runs')
    .select('*')
    .eq('rule_id', ruleId)
    .gte('run_date', since.toISOString().slice(0, 10))
    .order('run_date', { ascending: false });

  if (error || !data) return [];

  return data.map(row => ({
    id: row.id,
    ruleId: row.rule_id,
    taskId: row.task_id,
    runDate: row.run_date,
    createdAt: row.created_at,
  }));
}

// ═══════════════════════════════════════════════════════════════════════
// Notification Preferences (Fase 11.2)
// ═══════════════════════════════════════════════════════════════════════

const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  email: '',
  emailEnabled: false,
  dailyDigest: true,
  streakRiskAlert: true,
  weeklyReviewReminder: true,
};

export async function fetchNotificationPreferences(userId: string): Promise<NotificationPreferences> {
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('[automations] fetchNotificationPreferences error:', error);
    return DEFAULT_NOTIFICATION_PREFS;
  }
  if (!data) return DEFAULT_NOTIFICATION_PREFS;

  return {
    email: data.email || '',
    emailEnabled: !!data.email_enabled,
    dailyDigest: data.daily_digest ?? true,
    streakRiskAlert: data.streak_risk_alert ?? true,
    weeklyReviewReminder: data.weekly_review_reminder ?? true,
  };
}

export async function saveNotificationPreferences(userId: string, prefs: NotificationPreferences): Promise<boolean> {
  const { error } = await supabase.from('notification_preferences').upsert({
    user_id: userId,
    email: prefs.email || null,
    email_enabled: prefs.emailEnabled,
    daily_digest: prefs.dailyDigest,
    streak_risk_alert: prefs.streakRiskAlert,
    weekly_review_reminder: prefs.weeklyReviewReminder,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    console.error('[automations] saveNotificationPreferences error:', error);
    return false;
  }
  return true;
}
