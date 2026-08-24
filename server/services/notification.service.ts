/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabaseAdmin } from '../config/supabase';
// C5 (auditoria Rodada 2): acesso a env centralizado em server/config/env.ts.
import { env } from '../config/env';

const RESEND_API_KEY = env.RESEND_API_KEY;
const RESEND_FROM_EMAIL = env.RESEND_FROM_EMAIL;
export const DIGEST_HOUR_UTC = env.DIGEST_HOUR_UTC;

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  if (!RESEND_API_KEY) {
    console.warn(`[notifications] RESEND_API_KEY não configurada — email "${subject}" para ${to} não foi enviado (apenas logado).`);
    return false;
  }
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ from: RESEND_FROM_EMAIL, to, subject, html }),
    });
    if (!response.ok) {
      console.error(`[notifications] Falha ao enviar email via Resend: ${response.status} ${await response.text()}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[notifications] Erro de conexão ao enviar email:', e);
    return false;
  }
}

export async function alreadySentToday(userId: string, notificationType: string, todayStr: string): Promise<boolean> {
  if (!supabaseAdmin) return true;
  const { data } = await supabaseAdmin
    .from('notification_log')
    .select('id')
    .eq('user_id', userId)
    .eq('notification_type', notificationType)
    .eq('sent_for_date', todayStr)
    .maybeSingle();
  return !!data;
}

export async function markSent(userId: string, notificationType: string, todayStr: string): Promise<void> {
  if (!supabaseAdmin) return;
  const { error } = await supabaseAdmin
    .from('notification_log')
    .insert({ user_id: userId, notification_type: notificationType, sent_for_date: todayStr });
  if (error) console.error('[notifications] Falha ao registar envio no notification_log:', error);
}

export interface NotificationPrefRow {
  user_id: string;
  email: string | null;
  email_enabled: boolean;
  daily_digest: boolean;
  streak_risk_alert: boolean;
}

export async function buildDigestForUser(userId: string, todayStr: string): Promise<{ subject: string; html: string } | null> {
  if (!supabaseAdmin) return null;

  const [{ data: tasks }, { data: habits }, { data: todayEntries }] = await Promise.all([
    supabaseAdmin.from('tasks').select('title, status, due_date, priority').eq('user_id', userId),
    supabaseAdmin.from('habits').select('id, name, streak, frequency').eq('user_id', userId).eq('frequency', 'daily'),
    supabaseAdmin.from('habit_entries').select('habit_id').eq('user_id', userId).eq('entry_date', todayStr),
  ]);

  const doneToday = new Set((todayEntries || []).map(e => e.habit_id));
  const dueDateOf = (t: { due_date: string | null }) => (t.due_date || '').slice(0, 10);
  const dueToday = (tasks || []).filter(t => t.status !== 'completed' && dueDateOf(t) === todayStr);
  const overdue = (tasks || []).filter(t => t.status !== 'completed' && dueDateOf(t) && dueDateOf(t) < todayStr);
  const habitsAtRisk = (habits || []).filter(h => (h.streak || 0) > 0 && !doneToday.has(h.id));

  if (dueToday.length === 0 && overdue.length === 0 && habitsAtRisk.length === 0) {
    return null;
  }

  const listItem = (t: string) => `<li style="margin:2px 0;">${t}</li>`;

  const sections: string[] = [];
  if (dueToday.length > 0) {
    sections.push(`<p><strong>Tarefas para hoje (${dueToday.length}):</strong></p><ul>${dueToday.map(t => listItem(t.title)).join('')}</ul>`);
  }
  if (overdue.length > 0) {
    sections.push(`<p><strong>Tarefas atrasadas (${overdue.length}):</strong></p><ul>${overdue.map(t => listItem(t.title)).join('')}</ul>`);
  }
  if (habitsAtRisk.length > 0) {
    sections.push(`<p><strong>Sequências de hábito em risco hoje (${habitsAtRisk.length}):</strong></p><ul>${habitsAtRisk.map(h => listItem(`${h.name} (sequência de ${h.streak} dias)`)).join('')}</ul>`);
  }

  return {
    subject: `Organiza — seu resumo do dia (${todayStr})`,
    html: `<div style="font-family:sans-serif;font-size:14px;color:#222;">${sections.join('')}<p style="color:#888;font-size:12px;">Você recebeu este email porque ativou o resumo diário nas Configurações do Organiza.</p></div>`,
  };
}

export interface DailyBriefingData {
  todayStr: string;
  dueToday: { id: string; title: string; priority: string }[];
  overdue: { id: string; title: string; priority: string; dueDate: string }[];
  habitsAtRisk: { id: string; title: string; streak: number }[];
}

export async function buildDailyBriefing(userId: string, todayStr: string): Promise<DailyBriefingData | null> {
  if (!supabaseAdmin) return null;

  const [{ data: tasks }, { data: habits }, { data: todayEntries }] = await Promise.all([
    supabaseAdmin.from('tasks').select('id, title, status, due_date, priority').eq('user_id', userId),
    supabaseAdmin.from('habits').select('id, name, streak, frequency').eq('user_id', userId).eq('frequency', 'daily'),
    supabaseAdmin.from('habit_entries').select('habit_id').eq('user_id', userId).eq('entry_date', todayStr),
  ]);

  const doneToday = new Set((todayEntries || []).map(e => e.habit_id));
  const dueDateOf = (t: { due_date: string | null }) => (t.due_date || '').slice(0, 10);
  const dueToday = (tasks || [])
    .filter(t => t.status !== 'completed' && dueDateOf(t) === todayStr)
    .map(t => ({ id: t.id, title: t.title, priority: t.priority || 'medium' }));
  const overdue = (tasks || [])
    .filter(t => t.status !== 'completed' && dueDateOf(t) && dueDateOf(t) < todayStr)
    .map(t => ({ id: t.id, title: t.title, priority: t.priority || 'medium', dueDate: dueDateOf(t) }));
  const habitsAtRisk = (habits || [])
    .filter(h => (h.streak || 0) > 0 && !doneToday.has(h.id))
    .map(h => ({ id: h.id, title: h.name, streak: h.streak || 0 }));

  return { todayStr, dueToday, overdue, habitsAtRisk };
}

export async function runDigestCycle(): Promise<void> {
  if (!supabaseAdmin) return;

  const currentUtcHour = new Date().getUTCHours();
  if (currentUtcHour !== DIGEST_HOUR_UTC) return;

  const todayStr = new Date().toISOString().slice(0, 10);

  const { data: prefs, error } = await supabaseAdmin
    .from('notification_preferences')
    .select('user_id, email, email_enabled, daily_digest, streak_risk_alert')
    .eq('email_enabled', true)
    .eq('daily_digest', true)
    .not('email', 'is', null);

  if (error) {
    console.error('[notifications] Falha ao buscar notification_preferences:', error);
    return;
  }

  for (const pref of (prefs || []) as NotificationPrefRow[]) {
    if (!pref.email) continue;
    try {
      if (await alreadySentToday(pref.user_id, 'daily_digest', todayStr)) continue;

      const digest = await buildDigestForUser(pref.user_id, todayStr);
      if (!digest) continue;

      const sent = await sendEmail(pref.email, digest.subject, digest.html);
      if (sent) await markSent(pref.user_id, 'daily_digest', todayStr);
    } catch (e) {
      console.error(`[notifications] Falha ao processar digest do usuário ${pref.user_id}:`, e);
    }
  }
}
