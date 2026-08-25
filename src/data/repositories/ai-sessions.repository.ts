/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/ai-sessions.repository.ts
 *
 * AI Sessions and Messages repository.
 * Handles CRUD operations for AI assistant sessions and their messages,
 * syncing with Supabase API (/api/ai/sessions) with local fallback.
 */

import type { AISession, AISessionMessage } from '../../types';
import { lsGet, lsSet } from './preferences.repository';
import { supabase } from '../../supabaseClient';

// Busca o access_token da sessão Supabase atual (mesmo padrão usado por
// calendar.repository.ts e account.repository.ts). Retorna null quando o
// usuário não está logado, para o chamador cair no fallback local.
async function getAuthToken(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}


// ═══════════════════════════════════════════════════════════════════════
// AI Sessions (API + LocalStorage Sync)
// ═══════════════════════════════════════════════════════════════════════

export async function fetchAISessions(userId: string): Promise<AISession[]> {
  const token = await getAuthToken();
  if (!token) return lsGet<AISession[]>(`ai_sessions_${userId}`, []);

  try {
    const res = await fetch('/api/ai/sessions', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.sessions)) {
        // Normaliza campos vindos do backend (snake_case -> camelCase)
        const sessions: AISession[] = data.sessions.map((s: any) => ({
          id: s.id,
          userId: s.user_id,
          title: s.title,
          summary: s.summary || '',
          mode: s.mode || 'ask',
          provider: s.provider || 'integrated',
          model: s.model || '',
          skillId: s.skill_id,
          agentId: s.agent_id,
          lastMessageAt: s.last_message_at,
          createdAt: s.created_at,
        }));
        lsSet(`ai_sessions_${userId}`, sessions);
        return sessions;
      }
    }
  } catch (err) {
    console.warn('[ai-sessions.repository] Falha ao buscar sessões da API, usando cache local:', err);
  }
  return lsGet<AISession[]>(`ai_sessions_${userId}`, []);
}

export async function createAISession(
  userId: string,
  session: Partial<AISession>
): Promise<AISession> {
  const localSession: AISession = {
    // R5 [RLS-03]: RNG criptográfico (browser) em vez de Math.random.
    id: session.id || 'sess_' + crypto.randomUUID(),
    userId,
    title: session.title || 'Nova conversa',
    summary: session.summary || '',
    mode: session.mode || 'ask',
    provider: session.provider || 'integrated',
    model: session.model || '',
    skillId: session.skillId,
    agentId: session.agentId,
    lastMessageAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };

  const token = await getAuthToken();

  if (token) {
    try {
      const res = await fetch('/api/ai/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: localSession.title,
          mode: localSession.mode,
          provider: localSession.provider,
          model: localSession.model,
          skillId: localSession.skillId,
          agentId: localSession.agentId,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.session) {
          localSession.id = data.session.id;
        }
      }
    } catch (err) {
      console.warn('[ai-sessions.repository] Falha ao criar sessão na API, salvando localmente:', err);
    }
  }

  const existing = lsGet<AISession[]>(`ai_sessions_${userId}`, []);
  lsSet(`ai_sessions_${userId}`, [localSession, ...existing.filter(s => s.id !== localSession.id)]);
  return localSession;
}

export async function updateAISession(
  sessionId: string,
  updates: Partial<AISession>,
  userId: string
): Promise<void> {
  // Atualiza cache local
  const existing = lsGet<AISession[]>(`ai_sessions_${userId}`, []);
  const updated = existing.map(s => (s.id === sessionId ? { ...s, ...updates } : s));
  lsSet(`ai_sessions_${userId}`, updated);

  const token = await getAuthToken();

  if (token) {
    try {
      await fetch(`/api/ai/sessions/${sessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(updates),
      });
    } catch (err) {
      console.warn('[ai-sessions.repository] Falha ao atualizar sessão na API:', err);
    }
  }
}

export async function deleteAISession(sessionId: string, userId: string): Promise<void> {
  const existing = lsGet<AISession[]>(`ai_sessions_${userId}`, []);
  lsSet(`ai_sessions_${userId}`, existing.filter(s => s.id !== sessionId));
  localStorage.removeItem(`ai_messages_${sessionId}`);

  const token = await getAuthToken();

  if (token) {
    try {
      await fetch(`/api/ai/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {
      console.warn('[ai-sessions.repository] Falha ao excluir sessão na API:', err);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════
// AI Session Messages
// ═══════════════════════════════════════════════════════════════════════

export async function fetchAISessionMessages(sessionId: string): Promise<AISessionMessage[]> {
  return lsGet<AISessionMessage[]>(`ai_messages_${sessionId}`, []);
}

export async function saveAISessionMessage(message: AISessionMessage): Promise<void> {
  const existing = lsGet<AISessionMessage[]>(`ai_messages_${message.sessionId}`, []);
  lsSet(`ai_messages_${message.sessionId}`, [...existing, message]);
}
