/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/integrations/google/calendar.ts
 * 
 * Integração com Google Calendar API.
 * Todas as chamadas HTTP diretas à API do Google.
 */

const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';

/**
 * Troca um refresh_token por um novo access_token via OAuth 2.0.
 * 
 * @param refreshToken - Refresh token guardado no login
 * @param clientId - Google OAuth Client ID
 * @param clientSecret - Google OAuth Client Secret
 * @returns access_token ou null em caso de erro
 */
export async function refreshAccessToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string
): Promise<string | null> {
  try {
    const response = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      // R5: timeout em todas as chamadas ao Google — uma pendência não pode
      // prender a rota/função serverless (mesmo padrão dos providers LLM).
      signal: AbortSignal.timeout(10000),
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });

    if (!response.ok) {
      console.warn('[google/calendar] Falha ao renovar access_token:', await response.text());
      return null;
    }

    const json = (await response.json()) as { access_token?: string };
    return json.access_token || null;
  } catch (e) {
    console.warn('[google/calendar] Erro de rede ao renovar access_token:', e);
    return null;
  }
}

/**
 * Cria um novo evento no Google Calendar.
 * 
 * @param accessToken - Access token válido
 * @param eventData - Dados do evento (summary, description, start, end)
 * @returns google_event_id ou null em caso de erro
 */
export async function createEvent(
  accessToken: string,
  eventData: {
    summary: string;
    description?: string;
    start: { date: string } | { dateTime: string };
    end: { date: string } | { dateTime: string };
  }
): Promise<string | null> {
  try {
    const response = await fetch(`${GOOGLE_CALENDAR_API_BASE}/calendars/primary/events`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify(eventData),
    });

    if (!response.ok) {
      console.warn('[google/calendar] Falha ao criar evento:', await response.text());
      return null;
    }

    const json = (await response.json()) as { id?: string };
    return json.id || null;
  } catch (e) {
    console.warn('[google/calendar] Erro ao criar evento:', e);
    return null;
  }
}

/**
 * Atualiza um evento existente no Google Calendar.
 * 
 * @param accessToken - Access token válido
 * @param eventId - ID do evento no Google Calendar
 * @param eventData - Dados atualizados do evento
 * @returns true se sucesso, false se erro (incluindo 404)
 */
export async function updateEvent(
  accessToken: string,
  eventId: string,
  eventData: {
    summary: string;
    description?: string;
    start: { date: string } | { dateTime: string };
    end: { date: string } | { dateTime: string };
  }
): Promise<{ success: boolean; notFound?: boolean }> {
  try {
    const response = await fetch(
      // R5: eventId codificado — defesa em profundidade contra path traversal
      // caso um valor contaminado algum dia chegue ao banco de vínculos.
      `${GOOGLE_CALENDAR_API_BASE}/calendars/primary/events/${encodeURIComponent(eventId)}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify(eventData),
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return { success: false, notFound: true };
      }
      console.warn('[google/calendar] Falha ao atualizar evento:', await response.text());
      return { success: false };
    }

    return { success: true };
  } catch (e) {
    console.warn('[google/calendar] Erro ao atualizar evento:', e);
    return { success: false };
  }
}

/**
 * Remove um evento do Google Calendar.
 * 
 * @param accessToken - Access token válido
 * @param eventId - ID do evento no Google Calendar
 * @returns true se sucesso, false se erro
 */
export async function deleteEvent(
  accessToken: string,
  eventId: string
): Promise<boolean> {
  try {
    const response = await fetch(
      // R5: eventId codificado (mesma defesa do updateEvent).
      `${GOOGLE_CALENDAR_API_BASE}/calendars/primary/events/${encodeURIComponent(eventId)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        signal: AbortSignal.timeout(10000),
      }
    );

    // 204 No Content ou 410 Gone (já apagado) são ambos sucesso
    if (response.status === 204 || response.status === 410) {
      return true;
    }

    if (!response.ok) {
      console.warn('[google/calendar] Falha ao apagar evento:', await response.text());
      return false;
    }

    return true;
  } catch (e) {
    console.warn('[google/calendar] Erro ao apagar evento:', e);
    return false;
  }
}

/**
 * Lista eventos do Google Calendar num intervalo de tempo.
 * 
 * @param accessToken - Access token válido
 * @param timeMin - Data/hora mínima (ISO 8601)
 * @param timeMax - Data/hora máxima (ISO 8601)
 * @param maxResults - Número máximo de eventos (default: 500)
 * @returns Array de eventos ou array vazio em caso de erro
 */
export async function listEvents(
  accessToken: string,
  timeMin: string,
  timeMax: string,
  maxResults: number = 500
): Promise<Array<{
  id: string;
  summary: string;
  startDate: string | null;
  endDate: string | null;
  startDateTime: string | null;
  endDateTime: string | null;
  isAllDay: boolean;
}>> {
  try {
    const url = `${GOOGLE_CALENDAR_API_BASE}/calendars/primary/events`
      + `?timeMin=${encodeURIComponent(timeMin)}`
      + `&timeMax=${encodeURIComponent(timeMax)}`
      + `&maxResults=${maxResults}`
      + '&singleEvents=true'
      + '&orderBy=startTime';

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.warn('[google/calendar] Falha ao listar eventos:', await response.text());
      return [];
    }

    const json = await response.json();
    const events = (json.items || []).map((ev: any) => ({
      id: ev.id,
      summary: ev.summary || '(sem título)',
      startDate: ev.start?.date || ev.start?.dateTime?.slice(0, 10) || null,
      endDate: ev.end?.date || ev.end?.dateTime?.slice(0, 10) || null,
      startDateTime: ev.start?.dateTime || null,
      endDateTime: ev.end?.dateTime || null,
      isAllDay: !ev.start?.dateTime,
    }));

    return events;
  } catch (e) {
    console.warn('[google/calendar] Erro ao listar eventos:', e);
    return [];
  }
}
