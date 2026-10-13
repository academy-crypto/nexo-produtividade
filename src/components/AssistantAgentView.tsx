/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AIAgent } from '../types';
import CreateAgentForm from './CreateAgentForm';
import { Bot, Users, User, Play, Trash2, Shield, Target, Plus } from 'lucide-react';

interface AssistantAgentViewProps {
  agents: AIAgent[];
  activeFilter: 'all_agents' | 'my_agents' | 'create_agent';
  onRunAgent: (agent: AIAgent) => void;
  onCreateAgent: (agentData: Partial<AIAgent>) => void;
  onDeleteAgent: (agentId: string) => void;
}

// ─── Agent Card ─────────────────────────────────────────────────────────────

function AgentCard({ agent, onRun, onDelete }: { agent: AIAgent; onRun: (a: AIAgent) => void; onDelete: (id: string) => void }) {
  const isOwned = agent.userId && agent.userId !== 'system';
  return (
    <div className="bg-surface border border-default hover-border-strong rounded-xl p-5 flex flex-col justify-between transition-all group">
      <div>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface-sunken border border-default flex items-center justify-center flex-shrink-0">
              <Bot className="w-5 h-5 text-info" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink-strong group-hover:text-[color:var(--color-info-ink)] transition-colors">
                {agent.name}
              </h3>
              <span className={`text-micro font-semibold uppercase tracking-wider ${isOwned ? 'text-success' : 'text-ink-muted'}`}>
                {isOwned ? 'Criado por você' : 'Agente nativo'}
              </span>
            </div>
          </div>
          {isOwned && (
            <button
              onClick={() => onDelete(agent.id)}
              className="text-ink-soft hover-text-error p-1.5 rounded-lg hover-bg-sunken transition-colors opacity-0 group-hover:opacity-100"
              title="Excluir agente"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <p className="text-xs text-ink-muted leading-relaxed mb-3">{agent.description}</p>

        <div className="bg-surface-sunken border border-default rounded-lg p-3 text-xs mb-3">
          <span className="font-semibold text-info block mb-1 flex items-center gap-1">
            <Target className="w-3 h-3" />
            Objetivo
          </span>
          <span className="text-ink leading-relaxed">{agent.goal}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-default flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-micro text-ink-muted">
          <Shield className="w-3 h-3 text-success" />
          <span>Confirmação explícita</span>
        </div>
        <button
          onClick={() => onRun(agent)}
          className="bg-info-soft hover:border-[color:var(--color-info)] text-info border border-[color:var(--color-info)]/30 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <Play className="w-3 h-3" />
          Iniciar
        </button>
      </div>
    </div>
  );
}

// ─── Main View ───────────────────────────────────────────────────────────────

export default function AssistantAgentView({
  agents,
  activeFilter,
  onRunAgent,
  onCreateAgent,
  onDeleteAgent,
}: AssistantAgentViewProps) {
  const [showCreate, setShowCreate] = useState(activeFilter === 'create_agent');

  useEffect(() => {
    setShowCreate(activeFilter === 'create_agent');
  }, [activeFilter]);

  const filteredAgents = activeFilter === 'my_agents'
    ? agents.filter(a => a.userId && a.userId !== 'system')
    : agents;

  const viewTitle = activeFilter === 'my_agents' ? 'Meus Agentes' : 'Todos os Agentes';
  const viewDesc = activeFilter === 'my_agents'
    ? 'Agentes criados e personalizados por você.'
    : 'Catálogo completo de superagentes disponíveis no sistema.';

  if (showCreate) {
    return (
      <div className="flex-1 p-6 md:p-8 bg-surface-sunken text-ink-strong overflow-y-auto custom-scrollbar">
        <CreateAgentForm
          onCreateAgent={(data) => { onCreateAgent(data); setShowCreate(false); }}
          onCancel={() => setShowCreate(false)}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 p-6 md:p-8 bg-surface-sunken text-ink-strong overflow-y-auto custom-scrollbar">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-8">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-surface-sunken border border-default flex items-center justify-center flex-shrink-0">
              {activeFilter === 'my_agents' ? (
                <User className="w-5 h-5 text-info" />
              ) : (
                <Users className="w-5 h-5 text-info" />
              )}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-ink-strong">{viewTitle}</h2>
              <p className="text-sm text-ink-muted mt-0.5">{viewDesc}</p>
            </div>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="bg-info-soft hover:bg-[var(--color-info-soft)] text-info text-sm font-semibold px-4 py-2 rounded-lg flex items-center gap-2 transition-all shadow-md shadow-[color:var(--color-info)]/20 flex-shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Criar Agente
          </button>
        </div>

        {/* Grid */}
        {filteredAgents.length === 0 ? (
          <div className="text-center py-20 flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-surface border border-default flex items-center justify-center">
              <Bot className="w-7 h-7 text-ink-soft" />
            </div>
            <p className="text-sm text-ink-muted">
              {activeFilter === 'my_agents' ? 'Você ainda não criou nenhum agente.' : 'Nenhum agente disponível.'}
            </p>
            <button
              onClick={() => setShowCreate(true)}
              className="mt-2 text-sm font-semibold text-info hover:text-[color:var(--color-info-ink)] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Criar primeiro agente
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAgents.map(agent => (
              <AgentCard
                key={agent.id}
                agent={agent}
                onRun={onRunAgent}
                onDelete={onDeleteAgent}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
