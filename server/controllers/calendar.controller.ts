/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/controllers/calendar.controller.ts
 * 
 * Controllers para endpoints de Google Calendar.
 * Separa lógica HTTP (validação, headers, error handling) dos services.
 */

import { Request, Response } from 'express';
import { getAuthenticatedUserId, isSupabaseAdminAvailable } from '../services/auth.service';
import * as CalendarService from '../services/calendar.service';

// ---------------------------------------------------------------------------
// POST /api/auth/google-token — Store Google refresh token
// ---------------------------------------------------------------------------

export async function storeGoogleTokenHandler(req: Request, res: Response) {
  if (!isSupabaseAdminAvailable()) {
    return res.status(501).json({ error: 'Integração Google não configurada no servidor.' });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  const { refreshToken } = req.body as { refreshToken?: string };
  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken ausente.' });
  }

  const success = await CalendarService.storeGoogleRefreshToken(userId, refreshToken);
  
  if (!success) {
    return res.status(500).json({ error: 'Não foi possível guardar a credencial do Google.' });
  }

  res.json({ success: true });
}

// ---------------------------------------------------------------------------
// POST /api/calendar/sync-task — Sync task to Google Calendar
// ---------------------------------------------------------------------------

export async function syncTaskHandler(req: Request, res: Response) {
  if (!isSupabaseAdminAvailable()) {
    return res.status(501).json({ error: 'Integração Google não configurada no servidor.' });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  const { taskId, title, description, dueDate } = req.body as {
    taskId?: string;
    title?: string;
    description?: string;
    dueDate?: string;
  };

  if (!taskId || !title || !dueDate) {
    return res.status(400).json({ error: 'taskId, title e dueDate são obrigatórios.' });
  }

  const result = await CalendarService.syncTaskToCalendar(userId, {
    taskId,
    title,
    description,
    dueDate,
  });

  if (!result.eventId) {
    if (result.error === 'Sem acesso ao Google Calendar') {
      return res.status(409).json({ error: 'Sem acesso ao Google Calendar. Faz login novamente com Google.' });
    }
    return res.status(500).json({ error: result.error || 'Falha ao sincronizar com Google Calendar.' });
  }

  res.json({ googleEventId: result.eventId });
}

// ---------------------------------------------------------------------------
// DELETE /api/calendar/unlink-task — Unlink task from Google Calendar
// ---------------------------------------------------------------------------

export async function unlinkTaskHandler(req: Request, res: Response) {
  if (!isSupabaseAdminAvailable()) {
    return res.status(501).json({ error: 'Integração Google não configurada no servidor.' });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  const { taskId } = req.body as { taskId?: string };
  if (!taskId) {
    return res.status(400).json({ error: 'taskId é obrigatório.' });
  }

  const success = await CalendarService.unlinkTaskFromCalendar(userId, taskId);

  if (!success) {
    return res.status(500).json({ error: 'Falha ao desvincular tarefa.' });
  }

  res.json({ success: true });
}

// ---------------------------------------------------------------------------
// GET /api/calendar/import-events — Import events from Google Calendar
// ---------------------------------------------------------------------------

export async function importEventsHandler(req: Request, res: Response) {
  if (!isSupabaseAdminAvailable()) {
    return res.status(503).json({ error: 'Serviço não disponível (service role não configurada).' });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Utilizador não autenticado.' });
  }

  const daysStr = req.query.days as string | undefined;
  const days = Math.min(90, Math.max(1, parseInt(daysStr || '14', 10) || 14));

  try {
    const events = await CalendarService.importCalendarEvents(userId, days);
    res.json({ events });
  } catch (e) {
    console.warn('[calendar/import-events] Erro ao importar eventos:', e);
    res.json({ events: [] });
  }
}

// ---------------------------------------------------------------------------
// GET /api/calendar/status — Get sync status for tasks
// ---------------------------------------------------------------------------

export async function statusHandler(req: Request, res: Response) {
  if (!isSupabaseAdminAvailable()) {
    return res.status(501).json({ error: 'Integração Google não configurada no servidor.' });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  const taskIdsParam = (req.query.taskIds as string | undefined) || '';
  const taskIds = taskIdsParam.split(',').map(id => id.trim()).filter(Boolean);
  
  if (taskIds.length === 0) {
    return res.json({ links: [] });
  }

  const links = await CalendarService.getTaskCalendarStatus(userId, taskIds);
  res.json({ links });
}
