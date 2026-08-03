/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AIAgent } from '../types';
import { Bot, Users, User, Play, Trash2, Shield, ChevronRight, Sparkles, Target, FileText, Lock, Plus, ArrowLeft } from 'lucide-react';

interface AssistantAgentViewProps {
  agents: AIAgent[];
  activeFilter: 'all_agents' | 'my_agents' | 'create_agent';
  onRunAgent: (agent: AIAgent) => void;
  onCreateAgent: (agentData: Partial<AIAgent>) => void;
  onDeleteAgent: (agentId: string) => void;
}

// ─── Create Agent Wizard ────────────────────────────────────────────────────

interface WizardField {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  placeholder: string;
  multiline?: boolean;
  rows?: number;
  mono?: boolean;
  required?: boolean;
}

const wizardFields: WizardField[] = [
  {
    id: 'name',
    label: 'Nome do Agente',
    description: 'Escolha um nome claro e descritivo.',
    icon: <Sparkles className="w-4 h-4 text-[#afc6ff]" />,
    placeholder: 'Ex: Agente de Organização Semanal',
    required: true,
  },
  {
    id: 'description',
    label: 'Descrição',
    description: 'Resumo do papel e contexto do agente.',
    icon: <FileText className="w-4 h-4 text-[#d0bcff]" />,
    placeholder: 'Ex: Responsável por organizar prioridades semanais...',
    multiline: true,
    rows: 2,
  },
  {
    id: 'goal',
    label: 'Objetivo Central',
    description: 'O que este agente deve alcançar de forma autônoma?',
    icon: <Target className="w-4 h-4 text-emerald-400" />,
    placeholder: 'Ex: Manter as tarefas da semana revisadas e priorizadas...',
    multiline: true,
    rows: 2,
    required: true,
  },
  {
    id: 'systemPrompt',
    label: 'System Prompt',
    description: 'Instruções de conduta, restrições e tom do agente.',
    icon: <Lock className="w-4 h-4 text-amber-400" />,
    placeholder: 'Você é um agente de produtividade. Sempre pergunte antes de criar ou excluir itens...',
    multiline: true,
    rows: 4,
    mono: true,
  },
];

function CreateAgentForm({ onCreateAgent, onCancel }: { onCreateAgent: (d: Partial<AIAgent>) => void; onCancel: () => void }) {
  const [values, setValues] = useState<Record<string, string>>({
    name: '', description: '', goal: '', systemPrompt: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.name.trim() || !values.goal.trim()) return;
    onCreateAgent({
      name: values.name.trim(),
      description: values.description.trim() || 'Superagente de produtividade.',
      goal: values.goal.trim(),
      systemPrompt: values.systemPrompt.trim() || `Você é o agente ${values.name.trim()}. Objetivo: ${values.goal.trim()}`,
      defaultModel: 'gemini-1.5-flash',
    });
  };

  const setValue = (id: string, val: string) => setValues(prev => ({ ...prev, [id]: val }));

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <button
          type="button"
          onClick={onCancel}
          className="text-[#8c90a0] hover:text-[#e2e2e8] p-1.5 rounded-lg hover:bg-[#282a2e] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h2 className="text-xl font-semibold text-[#e2e2e8]">Configurar Superagente</h2>
          <p className="text-sm text-[#8c90a0] mt-0.5">
            Defina o comportamento, objetivo e restrições do agente.
          </p>
        </div>
      </div>

      <div className="space-y-5">
        {wizardFields.map(field => (
          <div key={field.id} className="bg-[#1e2024] border border-[#282a2e] hover:border-[#424754] rounded-xl p-4 transition-all">
            <div className="flex items-center gap-2.5 mb-1">
              {field.icon}
              <label className="text-sm font-semibold text-[#e2e2e8]">
                {field.label}
                {field.required && <span className="text-rose-400 ml-0.5">*</span>}
              </label>
            </div>
            <p className="text-xs text-[#8c90a0] mb-3">{field.description}</p>
            {field.multiline ? (
              <textarea
                value={values[field.id]}
                onChange={e => setValue(field.id, e.target.value)}
                placeholder={field.placeholder}
                rows={field.rows || 2}
                required={field.required}
                className={`w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-lg px-3 py-2.5 text-sm text-[#e2e2e8] placeholder:text-[#8c90a0]/50 focus:outline-none resize-none transition-colors ${field.mono ? 'font-mono text-xs' : ''}`}
              />
            ) : (
              <input
                type="text"
                value={values[field.id]}
                onChange={e => setValue(field.id, e.target.value)}
                placeholder={field.placeholder}
                required={field.required}
                className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-lg px-3 py-2.5 text-sm text-[#e2e2e8] placeholder:text-[#8c90a0]/50 focus:outline-none transition-colors"
              />
            )}
          </div>
        ))}
      </div>

      {/* Scope notice */}
      <div className="mt-4 p-3 bg-emerald-400/5 border border-emerald-400/15 rounded-xl flex items-start gap-2.5">
        <Shield className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-[#8c90a0] leading-relaxed">
          <span className="font-semibold text-emerald-400">Confirmação explícita ativa:</span>{' '}
          Este agente nunca executará ações destrutivas sem confirmação manual do usuário.
        </p>
      </div>

      {/* Footer buttons */}
      <div className="flex justify-end gap-3 mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg text-sm font-medium text-[#8c90a0] hover:text-[#e2e2e8] hover:bg-[#282a2e] transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="bg-[#528dff] hover:bg-[#6ba3ff] text-white text-sm font-semibold px-6 py-2 rounded-lg transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Salvar Agente
        </button>
      </div>
    </form>
  );
}

// ─── Agent Card ─────────────────────────────────────────────────────────────

function AgentCard({ agent, onRun, onDelete }: { agent: AIAgent; onRun: (a: AIAgent) => void; onDelete: (id: string) => void }) {
  const isOwned = agent.userId && agent.userId !== 'system';
  return (
    <div className="bg-[#1e2024] border border-[#282a2e] hover:border-[#424754] rounded-xl p-5 flex flex-col justify-between transition-all group">
      <div>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#282a2e] border border-[#424754]/40 flex items-center justify-center flex-shrink-0">
              <Bot className="w-5 h-5 text-[#afc6ff]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#e2e2e8] group-hover:text-[#afc6ff] transition-colors">
                {agent.name}
              </h3>
              <span className={`text-[10px] font-semibold uppercase tracking-wider ${isOwned ? 'text-emerald-400' : 'text-[#8c90a0]/60'}`}>
                {isOwned ? 'Criado por você' : 'Agente nativo'}
              </span>
            </div>
          </div>
          {isOwned && (
            <button
              onClick={() => onDelete(agent.id)}
              className="text-[#8c90a0]/40 hover:text-rose-400 p-1.5 rounded-lg hover:bg-[#282a2e] transition-colors opacity-0 group-hover:opacity-100"
              title="Excluir agente"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <p className="text-xs text-[#8c90a0] leading-relaxed mb-3">{agent.description}</p>

        <div className="bg-[#111317] border border-[#282a2e] rounded-lg p-3 text-xs mb-3">
          <span className="font-semibold text-[#afc6ff] block mb-1 flex items-center gap-1">
            <Target className="w-3 h-3" />
            Objetivo
          </span>
          <span className="text-[#c2c6d7] leading-relaxed">{agent.goal}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-[#282a2e] flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] text-[#8c90a0]/60">
          <Shield className="w-3 h-3 text-emerald-400" />
          <span>Confirmação explícita</span>
        </div>
        <button
          onClick={() => onRun(agent)}
          className="bg-[#528dff]/10 hover:bg-[#528dff] text-[#afc6ff] hover:text-white border border-[#528dff]/30 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all"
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
      <div className="flex-1 p-6 md:p-8 bg-[#111317] text-[#e2e2e8] overflow-y-auto custom-scrollbar">
        <CreateAgentForm
          onCreateAgent={(data) => { onCreateAgent(data); setShowCreate(false); }}
          onCancel={() => setShowCreate(false)}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 p-6 md:p-8 bg-[#111317] text-[#e2e2e8] overflow-y-auto custom-scrollbar">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-8">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#282a2e] border border-[#424754]/50 flex items-center justify-center flex-shrink-0">
              {activeFilter === 'my_agents' ? (
                <User className="w-5 h-5 text-[#afc6ff]" />
              ) : (
                <Users className="w-5 h-5 text-[#afc6ff]" />
              )}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-[#e2e2e8]">{viewTitle}</h2>
              <p className="text-sm text-[#8c90a0] mt-0.5">{viewDesc}</p>
            </div>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="bg-[#528dff] hover:bg-[#6ba3ff] text-white text-sm font-semibold px-4 py-2 rounded-lg flex items-center gap-2 transition-all shadow-md shadow-blue-600/20 flex-shrink-0"
          >
            <Plus className="w-4 h-4" />
            Criar Agente
          </button>
        </div>

        {/* Grid */}
        {filteredAgents.length === 0 ? (
          <div className="text-center py-20 flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-[#1e2024] border border-[#282a2e] flex items-center justify-center">
              <Bot className="w-7 h-7 text-[#424754]" />
            </div>
            <p className="text-sm text-[#8c90a0]">
              {activeFilter === 'my_agents' ? 'Você ainda não criou nenhum agente.' : 'Nenhum agente disponível.'}
            </p>
            <button
              onClick={() => setShowCreate(true)}
              className="mt-2 text-sm font-semibold text-[#afc6ff] hover:text-white flex items-center gap-1.5 transition-colors"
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
