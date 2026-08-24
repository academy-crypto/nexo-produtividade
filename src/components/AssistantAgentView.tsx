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
    <div className="bg-white dark:bg-[#1e2024] border border-zinc-200 dark:border-[#282a2e] hover:border-zinc-300 dark:hover:border-[#424754] rounded-xl p-5 flex flex-col justify-between transition-all group">
      <div>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-[#282a2e] border border-zinc-200 dark:border-[#424754]/40 flex items-center justify-center flex-shrink-0">
              <Bot className="w-5 h-5 text-blue-600 dark:text-[#afc6ff]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#e2e2e8] group-hover:text-blue-600 dark:group-hover:text-[#afc6ff] transition-colors">
                {agent.name}
              </h3>
              <span className={`text-[10px] font-semibold uppercase tracking-wider ${isOwned ? 'text-emerald-500 dark:text-emerald-400' : 'text-zinc-500 dark:text-[#8c90a0]/60'}`}>
                {isOwned ? 'Criado por você' : 'Agente nativo'}
              </span>
            </div>
          </div>
          {isOwned && (
            <button
              onClick={() => onDelete(agent.id)}
              className="text-zinc-400 dark:text-[#8c90a0]/40 hover:text-rose-500 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-[#282a2e] transition-colors opacity-0 group-hover:opacity-100"
              title="Excluir agente"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <p className="text-xs text-zinc-600 dark:text-[#8c90a0] leading-relaxed mb-3">{agent.description}</p>

        <div className="bg-zinc-50 dark:bg-[#111317] border border-zinc-200 dark:border-[#282a2e] rounded-lg p-3 text-xs mb-3">
          <span className="font-semibold text-blue-600 dark:text-[#afc6ff] block mb-1 flex items-center gap-1">
            <Target className="w-3 h-3" />
            Objetivo
          </span>
          <span className="text-zinc-700 dark:text-[#c2c6d7] leading-relaxed">{agent.goal}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-zinc-200 dark:border-[#282a2e] flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-[#8c90a0]/60">
          <Shield className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
          <span>Confirmação explícita</span>
        </div>
        <button
          onClick={() => onRun(agent)}
          className="bg-blue-50 dark:bg-[#528dff]/10 hover:bg-blue-600 dark:hover:bg-[#528dff] text-blue-600 dark:text-[#afc6ff] hover:text-white border border-blue-200 dark:border-[#528dff]/30 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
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
      <div className="flex-1 p-6 md:p-8 bg-zinc-50 dark:bg-[#111317] text-zinc-900 dark:text-[#e2e2e8] overflow-y-auto custom-scrollbar">
        <CreateAgentForm
          onCreateAgent={(data) => { onCreateAgent(data); setShowCreate(false); }}
          onCancel={() => setShowCreate(false)}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 p-6 md:p-8 bg-zinc-50 dark:bg-[#111317] text-zinc-900 dark:text-[#e2e2e8] overflow-y-auto custom-scrollbar">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-8">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-[#282a2e] border border-zinc-200 dark:border-[#424754]/50 flex items-center justify-center flex-shrink-0">
              {activeFilter === 'my_agents' ? (
                <User className="w-5 h-5 text-blue-600 dark:text-[#afc6ff]" />
              ) : (
                <Users className="w-5 h-5 text-blue-600 dark:text-[#afc6ff]" />
              )}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-[#e2e2e8]">{viewTitle}</h2>
              <p className="text-sm text-zinc-600 dark:text-[#8c90a0] mt-0.5">{viewDesc}</p>
            </div>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="bg-blue-600 dark:bg-[#528dff] hover:bg-blue-700 dark:hover:bg-[#6ba3ff] text-white text-sm font-semibold px-4 py-2 rounded-lg flex items-center gap-2 transition-all shadow-md shadow-blue-600/20 flex-shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Criar Agente
          </button>
        </div>

        {/* Grid */}
        {filteredAgents.length === 0 ? (
          <div className="text-center py-20 flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#1e2024] border border-zinc-200 dark:border-[#282a2e] flex items-center justify-center">
              <Bot className="w-7 h-7 text-zinc-400 dark:text-[#424754]" />
            </div>
            <p className="text-sm text-zinc-600 dark:text-[#8c90a0]">
              {activeFilter === 'my_agents' ? 'Você ainda não criou nenhum agente.' : 'Nenhum agente disponível.'}
            </p>
            <button
              onClick={() => setShowCreate(true)}
              className="mt-2 text-sm font-semibold text-blue-600 dark:text-[#afc6ff] hover:text-blue-700 dark:hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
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
