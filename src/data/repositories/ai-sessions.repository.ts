/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/ai-sessions.repository.ts
 *
 * AI Sessions and Messages repository.
 * Handles CRUD operations for AI assistant sessions and their messages.
 * 
 * IMPORTANTE: Usa apenas localStorage (tabelas ai_sessions/ai_session_messages não existem no banco)
 */

import type { AISession, AISessionMessage } from '../../types';
import { lsGet, lsSet } from './preferences.repository';

// ═══════════════════════════════════════════════════════════════════════
// AI Sessions
// ═══════════════════════════════════════════════════════════════════════

export async function fetchAISessions(userId: string): Promise<AISession[]> {
  return lsGet<AISession[]>(`ai_sessions_${userId}`, []);
}

export async function createAISession(
  userId: string,
  session: Partial<AISession>
): Promise<AISession> {
  const newSession: AISession = {
    id: session.id || 'sess_' + Math.random().toString(36).substring(2, 9),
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

  const existing = lsGet<AISession[]>(`ai_sessions_${userId}`, []);
  lsSet(`ai_sessions_${userId}`, [newSession, ...existing.filter(s => s.id !== newSession.id)]);
  return newSession;
}

export async function updateAISession(
  sessionId: string,
  updates: Partial<AISession>,
  userId: string
): Promise<void> {
  const existing = lsGet<AISession[]>(`ai_sessions_${userId}`, []);
  const updated = existing.map(s => (s.id === sessionId ? { ...s, ...updates } : s));
  lsSet(`ai_sessions_${userId}`, updated);
}

export async function deleteAISession(sessionId: string, userId: string): Promise<void> {
  const existing = lsGet<AISession[]>(`ai_sessions_${userId}`, []);
  lsSet(`ai_sessions_${userId}`, existing.filter(s => s.id !== sessionId));
  localStorage.removeItem(`ai_messages_${sessionId}`);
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
