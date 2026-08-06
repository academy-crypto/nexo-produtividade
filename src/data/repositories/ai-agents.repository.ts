/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/ai-agents.repository.ts
 *
 * Repositório para gestão de Agentes da IA.
 */

import { AIAgent } from '../../types';
import { PRESET_AGENTS } from './ai-skills-constants';

const AGENTS_STORAGE_KEY = 'organiza_hub_ai_agents_v1';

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

export function createCustomAgent(agentData: Partial<AIAgent>): AIAgent {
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

  const current = getStoredAgents();
  const updated = [newAgent, ...current];
  saveAgents(updated);
  return newAgent;
}

export function saveAgents(agents: AIAgent[]): void {
  try {
    localStorage.setItem(AGENTS_STORAGE_KEY, JSON.stringify(agents));
  } catch (e) {
    console.warn('[ai-agents.repository] Erro ao salvar agentes no localStorage:', e);
  }
}
