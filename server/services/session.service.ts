/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabaseAdmin } from '../config/supabase';
import { randomUUID } from 'node:crypto';

export interface AISession {
  id: string;
  user_id: string;
  title: string;
  mode: string;
  provider: string;
  model: string;
  skill_id?: string | null;
  agent_id?: string | null;
  last_message_at: string;
  created_at: string;
  summary?: string;
  archived_at?: string | null;
}

export async function listSessionsService(userId: string | null): Promise<AISession[]> {
  if (!userId || !supabaseAdmin) return [];
  try {
    const { data, error } = await supabaseAdmin
      .from('ai_sessions')
      .select('*')
      .eq('user_id', userId)
      .is('archived_at', null)
      .order('last_message_at', { ascending: false });

    if (error) throw error;
    return (data || []) as AISession[];
  } catch (err) {
    console.error('[session.service] Erro ao buscar ai_sessions:', err);
    return [];
  }
}

export async function createSessionService(
  userId: string | null,
  body: { title?: string; mode?: string; provider?: string; model?: string; skillId?: string; agentId?: string }
): Promise<AISession> {
  // R5 [RLS-03]: id de sessão gerado com RNG criptográfico em vez de
  // Math.random (previsível). Sessões já são sempre consultadas com
  // .eq('user_id'), então isto é defesa em profundidade, não correção de bypass.
  const id = 'sess_' + randomUUID();
  const newSession: AISession = {
    id,
    user_id: userId || 'anonymous',
    title: body.title || 'Nova conversa',
    mode: body.mode || 'ask',
    provider: body.provider || 'integrated',
    model: body.model || '',
    skill_id: body.skillId || null,
    agent_id: body.agentId || null,
    last_message_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };

  if (userId && supabaseAdmin) {
    try {
      await supabaseAdmin.from('ai_sessions').insert(newSession);
    } catch (e) {
      console.warn('[session.service] Falha ao inserir em ai_sessions no BD:', e);
    }
  }

  return newSession;
}

export async function updateSessionService(
  userId: string | null,
  sessionId: string,
  body: { title?: string; summary?: string; archivedAt?: string }
): Promise<boolean> {
  if (userId && supabaseAdmin) {
    const payload: Record<string, unknown> = {};
    if (body.title !== undefined) payload.title = body.title;
    if (body.summary !== undefined) payload.summary = body.summary;
    if (body.archivedAt !== undefined) payload.archived_at = body.archivedAt;

    try {
      await supabaseAdmin.from('ai_sessions').update(payload).eq('id', sessionId).eq('user_id', userId);
    } catch (e) {
      console.warn('[session.service] Falha ao atualizar ai_sessions:', e);
    }
  }
  return true;
}

export async function deleteSessionService(userId: string | null, sessionId: string): Promise<boolean> {
  if (userId && supabaseAdmin) {
    try {
      // S7 (auditoria Rodada 2): as mensagens eram apagadas apenas por
      // session_id — um usuário autenticado podia apagar mensagens de sessão
      // de outro usuário conhecendo o sessionId. Agora filtra por user_id.
      await supabaseAdmin
        .from('ai_session_messages')
        .delete()
        .eq('session_id', sessionId)
        .eq('user_id', userId);
      await supabaseAdmin.from('ai_sessions').delete().eq('id', sessionId).eq('user_id', userId);
    } catch (e) {
      console.warn('[session.service] Falha ao excluir ai_sessions:', e);
    }
  }
  return true;
}

export function getAICatalogService() {
  return [
    { id: 'skill_revisao_semanal', slug: 'revisao-semanal', name: 'Revisão Semanal', description: 'Analisa conquistas da semana e projeta os próximos focos.', icon: 'summarize', enabled: true },
    { id: 'skill_meta_guiada', slug: 'meta-guiada', name: 'Meta Guiada com Marcos', description: 'Cria meta estruturada com marcos e tarefas.', icon: 'flag', enabled: true },
    { id: 'skill_detectar_padroes', slug: 'detectar-padroes', name: 'Detectar Padrões', description: 'Identifica gargalos e hábitos interrompidos.', icon: 'monitoring', enabled: true, isBeta: true },
    { id: 'skill_planejar_dia', slug: 'planejar-dia', name: 'Planejar o Dia', description: 'Organiza prioridades e agenda do dia.', icon: 'today', enabled: true },
    { id: 'skill_resumo_contexto', slug: 'resumo-contexto', name: 'Resumir Workspace', description: 'Panorama geral do workspace.', icon: 'auto_stories', enabled: true },
    { id: 'skill_criar_automacao', slug: 'criar-automacao', name: 'Propor Automação', description: 'Cria regras automáticas por estagnação.', icon: 'bolt', enabled: true },
  ];
}
