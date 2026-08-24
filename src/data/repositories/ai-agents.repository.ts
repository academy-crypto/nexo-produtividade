/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/ai-agents.repository.ts
 *
 * Repositório para gestão de Agentes da IA (Supabase API + local fallback).
 */

import { AIAgent } from '../../types';
import { PRESET_AGENTS } from './ai-skills-constants';
import { supabase } from '../../supabaseClient';

const AGENTS_STORAGE_KEY = 'organiza_hub_ai_agents_v1';

async function getAuthToken(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

export async function fetchAIAgents(): Promise<AIAgent[]> {
  const token = await getAuthToken();

  if (token) {
    try {
      const res = await fetch('/api/ai/agents', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.agents) && data.agents.length > 0) {
          const dbAgents: AIAgent[] = data.agents.map((a: any) => ({
            id: a.id,
            name: a.name,
            description: a.description || '',
            goal: a.goal,
            systemPrompt: a.system_prompt,
            allowedActions: a.allowed_actions || [],
            defaultModel: a.default_model || 'gemini-2.0-flash',
            status: a.status || 'active',
            icon: a.icon || 'smart_toy',
            createdAt: a.created_at,
          }));
          const combined = [...dbAgents, ...PRESET_AGENTS];
          saveAgents(combined);
          return combined;
        }
      }
    } catch (err) {
      console.warn('[ai-agents.repository] Erro ao buscar agentes da API, usando cache local:', err);
    }
  }

  return getStoredAgents();
}

export const fetchStoredAgents = fetchAIAgents;

export function getStoredAgents(): AIAgent[] {
  try {
    const data = localStorage.getItem(AGENTS_STORAGE_KEY);
    if (!data) return PRESET_AGENTS;
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : PRESET_AGENTS;
  } catch (e) {
    console.warn('[ai-agents.repository] Erro ao ler agentes do localStorage:', e);
    return PRESET_AGENTS;
  }
}

export async function createAIAgent(agentData: Partial<AIAgent>): Promise<AIAgent> {
  const newAgent: AIAgent = {
    id: `agent_custom_${Date.now()}`,
    name: agentData.name || 'Novo Agente',
    description: agentData.description || 'Superagente configurável de produtividade.',
    goal: agentData.goal || 'Auxiliar em rotinas automatizadas.',
    systemPrompt: agentData.systemPrompt || 'Você é um assistente especializado.',
    allowedActions: agentData.allowedActions || [],
    defaultModel: agentData.defaultModel || 'gemini-2.0-flash',
    status: 'active',
    icon: agentData.icon || 'smart_toy',
    createdAt: new Date().toISOString(),
  };

  const token = await getAuthToken();

  if (token) {
    try {
      const res = await fetch('/api/ai/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: newAgent.name,
          description: newAgent.description,
          goal: newAgent.goal,
          systemPrompt: newAgent.systemPrompt,
          allowedActions: newAgent.allowedActions,
          defaultModel: newAgent.defaultModel,
          icon: newAgent.icon,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.agent) {
          newAgent.id = data.agent.id;
        }
      }
    } catch (err) {
      console.warn('[ai-agents.repository] Erro ao criar agente na API:', err);
    }
  }

  const current = getStoredAgents();
  const updated = [newAgent, ...current];
  saveAgents(updated);
  return newAgent;
}

export const createCustomAgent = createAIAgent;

export async function deleteAIAgent(agentId: string): Promise<void> {
  // D5 (auditoria Rodada 2): antes só removia do localStorage e o agente
  // criado no banco "reaparecia" no próximo fetch. Agora chama a API DELETE
  // quando há sessão, além de atualizar o cache local.
  const token = await getAuthToken();

  if (token) {
    try {
      const res = await fetch(`/api/ai/agents/${encodeURIComponent(agentId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        console.warn(`[ai-agents.repository] Falha ao excluir agente na API (status ${res.status}); cache local atualizado mesmo assim.`);
      }
    } catch (err) {
      console.warn('[ai-agents.repository] Erro de rede ao excluir agente na API:', err);
    }
  }

  const current = getStoredAgents();
  const updated = current.filter(a => a.id !== agentId);
  saveAgents(updated);
}

export function saveAgents(agents: AIAgent[]): void {
  try {
    localStorage.setItem(AGENTS_STORAGE_KEY, JSON.stringify(agents));
  } catch (e) {
    console.warn('[ai-agents.repository] Erro ao salvar agentes no localStorage:', e);
  }
}
