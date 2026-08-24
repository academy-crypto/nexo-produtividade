/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabaseAdmin } from '../config/supabase';

export interface AIAgentDB {
  id: string;
  user_id: string;
  name: string;
  description: string;
  goal: string;
  system_prompt: string;
  allowed_actions: string[];
  default_model: string;
  status: string;
  icon: string;
  created_at: string;
}

export async function listAgentsService(userId: string | null): Promise<AIAgentDB[]> {
  if (!userId || !supabaseAdmin) return [];
  try {
    const { data, error } = await supabaseAdmin
      .from('ai_agents')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []) as AIAgentDB[];
  } catch (err) {
    console.error('[agent.service] Erro ao buscar ai_agents:', err);
    return [];
  }
}

export async function createAgentService(
  userId: string | null,
  body: {
    name: string;
    description?: string;
    goal: string;
    systemPrompt: string;
    allowedActions?: string[];
    defaultModel?: string;
    icon?: string;
  }
): Promise<AIAgentDB | null> {
  if (!userId || !supabaseAdmin) return null;

  const newAgent = {
    user_id: userId,
    name: body.name,
    description: body.description || '',
    goal: body.goal,
    system_prompt: body.systemPrompt,
    allowed_actions: body.allowedActions || [],
    default_model: body.defaultModel || 'gemini-2.0-flash',
    status: 'active',
    icon: body.icon || 'smart_toy',
  };

  try {
    const { data, error } = await supabaseAdmin
      .from('ai_agents')
      .insert(newAgent)
      .select('*')
      .single();

    if (error) throw error;
    return data as AIAgentDB;
  } catch (err) {
    console.error('[agent.service] Erro ao criar ai_agent:', err);
    return null;
  }
}

/**
 * D5 (auditoria Rodada 2): exclui um agente do usuário no banco.
 * Retorna true se alguma linha foi removida (ou se o agente não existia —
 * idempotente); false só se o Supabase falhar.
 */
export async function deleteAgentService(userId: string, agentId: string): Promise<boolean> {
  if (!userId || !supabaseAdmin) return false;
  try {
    const { error } = await supabaseAdmin
      .from('ai_agents')
      .delete()
      .eq('id', agentId)
      .eq('user_id', userId);
    if (error) throw error;
    return true;
  } catch (err) {
    console.error('[agent.service] Erro ao excluir ai_agent:', err);
    return false;
  }
}
