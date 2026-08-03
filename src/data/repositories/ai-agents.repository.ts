/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/ai-agents.repository.ts
 *
 * AI Agents repository.
 * Handles CRUD operations for AI assistant agents (both preset and custom).
 * 
 * IMPORTANTE: Usa apenas localStorage (tabela ai_agents não existe no banco)
 * Retorna sempre PRESET_AGENTS + agents customizados do localStorage
 */

import type { AIAgent } from '../../types';
import { lsGet, lsSet } from './preferences.repository';
import { PRESET_AGENTS } from './ai-skills-constants';

export async function fetchAIAgents(userId: string): Promise<AIAgent[]> {
  const custom = lsGet<AIAgent[]>(`ai_custom_agents_${userId}`, []);
  return [...PRESET_AGENTS, ...custom];
}

export async function createAIAgent(userId: string, agentData: Partial<AIAgent>): Promise<AIAgent> {
  const newAgent: AIAgent = {
    id: 'agent_' + Math.random().toString(36).substring(2, 9),
    userId,
    name: agentData.name || 'Novo Superagente',
    description: agentData.description || 'Superagente configurável de produtividade.',
    goal: agentData.goal || 'Auxiliar em rotinas automatizadas.',
    systemPrompt: agentData.systemPrompt || 'Você é um assistente especializado.',
    allowedActions: agentData.allowedActions || [],
    defaultModel: agentData.defaultModel || 'gemini-1.5-flash',
    status: 'active',
    icon: agentData.icon || 'smart_toy',
    createdAt: new Date().toISOString(),
  };

  const custom = lsGet<AIAgent[]>(`ai_custom_agents_${userId}`, []);
  lsSet(`ai_custom_agents_${userId}`, [newAgent, ...custom]);

  return newAgent;
}

export async function deleteAIAgent(agentId: string, userId: string): Promise<void> {
  const custom = lsGet<AIAgent[]>(`ai_custom_agents_${userId}`, []);
  lsSet(`ai_custom_agents_${userId}`, custom.filter(a => a.id !== agentId));
}
