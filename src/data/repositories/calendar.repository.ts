/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/calendar.repository.ts
 *
 * Google Calendar integration repository (Fase 8).
 * Handles sync between tasks and Google Calendar events.
 */

import { supabase } from '../../supabaseClient';

// ═══════════════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════════════

export interface CalendarSyncResult {
  success: boolean;
  googleEventId?: string;
  error?: string;
}

export interface CalendarLinkStatus {
  taskId: string;
  syncedDueDate: string;
}

export interface GoogleCalendarEvent {
  id: string;
  title: string;
  startDate: string | null;
  endDate: string | null;
  startDateTime: string | null;
  endDateTime: string | null;
  isAllDay: boolean;
}

// ═══════════════════════════════════════════════════════════════════════
// Google Calendar Functions
// ═══════════════════════════════════════════════════════════════════════

/**
 * Saves the provider_refresh_token from Google to the backend right after
 * a new login. Without this, the backend can't renew access to Calendar
 * after the original short-lived token expires.
 */
export async function saveGoogleRefreshToken(
  accessToken: string,
  refreshToken: string
): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/google-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.warn(`[calendar] saveGoogleRefreshToken falhou: HTTP ${res.status} ${body.slice(0, 200)}`);
    }
    return res.ok;
  } catch (error) {
    console.error('[calendar] saveGoogleRefreshToken error:', error);
    return false;
  }
}

/**
 * Creates or updates the Google Calendar event corresponding to a task.
 * The backend decides whether it's creation or update (by checking the
 * persisted link) — the client just sends what the task is today.
 * Fails silently from the caller's perspective: the task never stops
 * existing in Organiza just because Calendar didn't respond.
 */
export async function syncTaskToGoogleCalendar(task: {
  id: string;
  title: string;
  description?: string;
  dueDate: string;
}): Promise<CalendarSyncResult> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) return { success: false, error: 'Sessão não encontrada.' };

  try {
    const res = await fetch('/api/calendar/sync-task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        taskId: task.id,
        title: task.title,
        description: task.description,
        dueDate: task.dueDate,
      }),
    });

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, error: body?.error || 'Falha ao sincronizar com o Google Calendar.' };
    }
    return { success: true, googleEventId: body.googleEventId };
  } catch (error) {
    console.error('[calendar] syncTaskToGoogleCalendar error:', error);
    return { success: false, error: 'Erro de conexão com o Google Calendar.' };
  }
}

/**
 * Deletes the Google Calendar event corresponding to a deleted task.
 * Receives only the taskId — the backend checks its own link to know if
 * there's an event to delete, so it's safe to call even without knowing
 * if this task ever synced.
 */
export async function deleteTaskFromGoogleCalendar(taskId: string): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) return false;

  try {
    const res = await fetch('/api/calendar/delete-task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ taskId }),
    });
    return res.ok;
  } catch (error) {
    console.error('[calendar] deleteTaskFromGoogleCalendar error:', error);
    return false;
  }
}

/**
 * Queries, in batch, the real sync links with Google Calendar for the
 * passed tasks. Returns only those that have a link — the caller crosses
 * with each task's dueDate to know if it's synced, pending or outdated.
 * Replaces the fixed "📅 GCal" badge that didn't check anything before (E14/S11).
 */
export async function fetchCalendarSyncStatus(taskIds: string[]): Promise<CalendarLinkStatus[]> {
  if (taskIds.length === 0) return [];

  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) return [];

  try {
    const res = await fetch(`/api/calendar/status?taskIds=${encodeURIComponent(taskIds.join(','))}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const body = await res.json().catch(() => ({ links: [] }));
    const links = (body?.links || []) as Array<{ task_id: string; synced_due_date: string }>;
    return links.map(l => ({ taskId: l.task_id, syncedDueDate: l.synced_due_date }));
  } catch (error) {
    console.error('[calendar] fetchCalendarSyncStatus error:', error);
    return [];
  }
}

/**
 * Imports events from the user's Google Calendar (read-only).
 * @param days - number of days to import events for (default 14, max 90)
 */
export async function fetchGoogleCalendarEvents(days = 14): Promise<GoogleCalendarEvent[]> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) return [];

  try {
    const res = await fetch(`/api/calendar/import-events?days=${days}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const body = await res.json().catch(() => ({ events: [] }));
    return (body?.events || []) as GoogleCalendarEvent[];
  } catch (error) {
    console.error('[calendar] fetchGoogleCalendarEvents error:', error);
    return [];
  }
}
