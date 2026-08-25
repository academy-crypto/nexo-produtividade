/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/services/calendar.service.ts
 * 
 * Lógica de negócio para integração com Google Calendar.
 * Orquestra autenticação, sincronização e gestão de vínculos.
 */

import { getSupabaseAdmin } from './auth.service';
import * as GoogleCalendar from '../integrations/google/calendar';
import { env } from '../config/env';

/**
 * Obtém as credenciais OAuth do Google dinamicamente do env centralizado.
 * Evita o problema de ESM hoisting onde constantes de nível de módulo eram
 * avaliadas antes do dotenv.config() popular process.env.
 * C5 (auditoria Rodada 2): migrado de process.env direto para env.ts.
 */
function getGoogleCredentials() {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  return { clientId, clientSecret };
}

/**
 * Obtém um access_token válido do Google para um usuário.
 * Lê o refresh_token da tabela google_tokens e renova via OAuth.
 * 
 * @param userId - ID do usuário autenticado
 * @returns access_token válido ou null se sem permissão
 */
export async function getGoogleAccessToken(userId: string): Promise<string | null> {
  const supabaseAdmin = getSupabaseAdmin();
  const { clientId, clientSecret } = getGoogleCredentials();

  if (!supabaseAdmin) {
    console.warn('[calendar-service] Supabase Admin não configurado.');
    return null;
  }

  if (!clientId || !clientSecret) {
    console.warn(
      `[calendar-service] GOOGLE_CLIENT_ID (${clientId ? 'OK' : 'ausente'}) ou GOOGLE_CLIENT_SECRET (${clientSecret ? 'OK' : 'ausente'}) não estão definidos em process.env.`
    );
    return null;
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('google_tokens')
      .select('refresh_token')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('[calendar-service] Erro na query de google_tokens:', error);
      return null;
    }

    if (!data?.refresh_token) {
      // S6/R5: nunca logar userId completo.
      console.warn(`[calendar-service] Nenhum refresh_token encontrado em google_tokens (usuário ${userId.slice(0, 8)}...). O usuário fez login com Google?`);
      return null;
    }

    const accessToken = await GoogleCalendar.refreshAccessToken(
      data.refresh_token,
      clientId,
      clientSecret
    );

    if (!accessToken) {
      console.warn(`[calendar-service] Falha ao renovar access_token junto ao Google para o usuário atual. Token pode ter sido revogado.`);
    } else {
      // S6 (auditoria Rodada 2): não logar userId completo em produção.
      console.log(`[calendar-service] access_token renovado com sucesso (usuário ${userId.slice(0, 8)}...).`);
    }

    return accessToken;
  } catch (e) {
    console.warn('[calendar-service] Falha ao obter access_token:', e);
    return null;
  }
}

/**
 * Guarda ou atualiza o refresh_token do Google após login.
 * 
 * @param userId - ID do usuário autenticado
 * @param refreshToken - Refresh token do Google OAuth
 * @returns true se sucesso, false se erro
 */
export async function storeGoogleRefreshToken(
  userId: string,
  refreshToken: string
): Promise<boolean> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    console.warn('[calendar-service] Supabase Admin indisponível para guardar refresh_token.');
    return false;
  }

  try {
    const { error } = await supabaseAdmin
      .from('google_tokens')
      .upsert({
        user_id: userId,
        refresh_token: refreshToken,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      console.error('[calendar-service] Falha ao guardar refresh_token no Supabase:', error);
      return false;
    }

    // S6 (auditoria R2) + R5 [API-02]: nunca logar o userId completo.
    console.log(`[calendar-service] refresh_token guardado com sucesso (usuário ${userId.slice(0, 8)}...).`);
    return true;
  } catch (e) {
    console.warn('[calendar-service] Erro ao guardar refresh_token:', e);
    return false;
  }
}

/**
 * Sincroniza uma task com o Google Calendar (cria ou atualiza evento).
 * 
 * Lógica:
 * 1. Verifica se task já tem vínculo (google_event_id)
 * 2. Se sim → atualiza evento existente
 * 3. Se evento foi apagado (404) → apaga vínculo e cria novo
 * 4. Se não → cria novo evento
 * 5. Guarda/atualiza vínculo
 * 
 * @param userId - ID do usuário autenticado
 * @param taskData - Dados da task (id, title, description, dueDate)
 * @returns google_event_id ou null se erro
 */
export async function syncTaskToCalendar(
  userId: string,
  taskData: {
    taskId: string;
    title: string;
    description?: string;
    dueDate: string;
  }
): Promise<{ eventId: string | null; error?: string }> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return { eventId: null, error: 'Supabase não configurado' };
  }

  // Obter access token
  const accessToken = await getGoogleAccessToken(userId);
  if (!accessToken) {
    return { eventId: null, error: 'Sem acesso ao Google Calendar' };
  }

  // Verificar vínculo existente
  const { data: existingLink } = await supabaseAdmin
    .from('task_calendar_links')
    .select('google_event_id')
    .eq('user_id', userId)
    .eq('task_id', taskData.taskId)
    .maybeSingle();

  const existingEventId = existingLink?.google_event_id;

  // Preparar dados do evento (dia inteiro)
  const eventBody = {
    summary: taskData.title,
    description: taskData.description || undefined,
    start: { date: taskData.dueDate },
    end: { date: taskData.dueDate },
  };

  let googleEventId: string | null = null;

  if (existingEventId) {
    // Tentar atualizar evento existente
    const updateResult = await GoogleCalendar.updateEvent(
      accessToken,
      existingEventId,
      eventBody
    );

    if (updateResult.success) {
      googleEventId = existingEventId;
    } else if (updateResult.notFound) {
      // Evento foi apagado manualmente no Google → apagar vínculo e criar novo
      await supabaseAdmin
        .from('task_calendar_links')
        .delete()
        .eq('user_id', userId)
        .eq('task_id', taskData.taskId);

      // Criar novo evento
      googleEventId = await GoogleCalendar.createEvent(accessToken, eventBody);
    } else {
      return { eventId: null, error: 'Falha ao atualizar evento' };
    }
  } else {
    // Criar novo evento
    googleEventId = await GoogleCalendar.createEvent(accessToken, eventBody);
  }

  if (!googleEventId) {
    return { eventId: null, error: 'Falha ao criar evento no Google' };
  }

  // Guardar/atualizar vínculo
  const { error: linkError } = await supabaseAdmin
    .from('task_calendar_links')
    .upsert({
      user_id: userId,
      task_id: taskData.taskId,
      google_event_id: googleEventId,
      synced_due_date: taskData.dueDate,
    });

  if (linkError) {
    console.error('[calendar-service] Falha ao guardar vínculo:', linkError);
    return { eventId: null, error: 'Falha ao guardar vínculo' };
  }

  return { eventId: googleEventId };
}

/**
 * Remove o vínculo entre uma task e um evento do Google Calendar.
 * Também remove o evento do Google Calendar se existir.
 * 
 * @param userId - ID do usuário autenticado
 * @param taskId - ID da task
 * @returns true se sucesso, false se erro
 */
export async function unlinkTaskFromCalendar(
  userId: string,
  taskId: string
): Promise<boolean> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return false;

  try {
    // Buscar vínculo para obter google_event_id
    const { data: link } = await supabaseAdmin
      .from('task_calendar_links')
      .select('google_event_id')
      .eq('user_id', userId)
      .eq('task_id', taskId)
      .maybeSingle();

    // Apagar evento do Google se existir
    if (link?.google_event_id) {
      const accessToken = await getGoogleAccessToken(userId);
      if (accessToken) {
        await GoogleCalendar.deleteEvent(accessToken, link.google_event_id);
      }
    }

    // Apagar vínculo
    const { error } = await supabaseAdmin
      .from('task_calendar_links')
      .delete()
      .eq('user_id', userId)
      .eq('task_id', taskId);

    if (error) {
      console.error('[calendar-service] Falha ao apagar vínculo:', error);
      return false;
    }

    return true;
  } catch (e) {
    console.warn('[calendar-service] Erro ao desvincular task:', e);
    return false;
  }
}

/**
 * Importa eventos do Google Calendar num intervalo de tempo.
 * 
 * @param userId - ID do usuário autenticado
 * @param days - Número de dias futuros (1-90, default: 14)
 * @returns Array de eventos ou array vazio
 */
export async function importCalendarEvents(
  userId: string,
  days: number = 14
): Promise<Array<{
  id: string;
  title: string;
  startDate: string | null;
  endDate: string | null;
  startDateTime: string | null;
  endDateTime: string | null;
  isAllDay: boolean;
}>> {
  const accessToken = await getGoogleAccessToken(userId);
  if (!accessToken) return [];

  // Limitar entre 1 e 90 dias
  const daysToImport = Math.min(90, Math.max(1, days));

  const timeMin = new Date();
  timeMin.setHours(0, 0, 0, 0);
  
  const timeMax = new Date();
  timeMax.setDate(timeMax.getDate() + daysToImport);
  timeMax.setHours(23, 59, 59, 999);

  const events = await GoogleCalendar.listEvents(
    accessToken,
    timeMin.toISOString(),
    timeMax.toISOString()
  );

  return events.map(ev => ({
    id: ev.id,
    title: ev.summary,
    startDate: ev.startDate,
    endDate: ev.endDate,
    startDateTime: ev.startDateTime,
    endDateTime: ev.endDateTime,
    isAllDay: ev.isAllDay,
  }));
}

/**
 * Obtém o status de sincronização de múltiplas tasks.
 * 
 * @param userId - ID do usuário autenticado
 * @param taskIds - Array de IDs de tasks
 * @returns Array de vínculos (task_id + synced_due_date)
 */
export async function getTaskCalendarStatus(
  userId: string,
  taskIds: string[]
): Promise<Array<{ task_id: string; synced_due_date: string }>> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || taskIds.length === 0) return [];

  try {
    const { data, error } = await supabaseAdmin
      .from('task_calendar_links')
      .select('task_id, synced_due_date')
      .eq('user_id', userId)
      .in('task_id', taskIds);

    if (error) {
      console.error('[calendar-service] Falha ao consultar vínculos:', error);
      return [];
    }

    return data ?? [];
  } catch (e) {
    console.warn('[calendar-service] Erro ao consultar status:', e);
    return [];
  }
}
