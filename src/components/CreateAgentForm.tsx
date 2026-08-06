/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AIAgent } from '../types';
import { Sparkles, FileText, Target, Lock, Shield, ArrowLeft, Plus } from 'lucide-react';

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
    icon: <Sparkles className="w-4 h-4 text-blue-500 dark:text-[#afc6ff]" />,
    placeholder: 'Ex: Agente de Organização Semanal',
    required: true,
  },
  {
    id: 'description',
    label: 'Descrição',
    description: 'Resumo do papel e contexto do agente.',
    icon: <FileText className="w-4 h-4 text-purple-500 dark:text-[#d0bcff]" />,
    placeholder: 'Ex: Responsável por organizar prioridades semanais...',
    multiline: true,
    rows: 2,
  },
  {
    id: 'goal',
    label: 'Objetivo Central',
    description: 'O que este agente deve alcançar de forma autônoma?',
    icon: <Target className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />,
    placeholder: 'Ex: Manter as tarefas da semana revisadas e priorizadas...',
    multiline: true,
    rows: 2,
    required: true,
  },
  {
    id: 'systemPrompt',
    label: 'System Prompt',
    description: 'Instruções de conduta, restrições e tom do agente.',
    icon: <Lock className="w-4 h-4 text-amber-500 dark:text-amber-400" />,
    placeholder: 'Você é um agente de produtividade. Sempre pergunte antes de criar ou excluir itens...',
    multiline: true,
    rows: 4,
    mono: true,
  },
];

interface CreateAgentFormProps {
  onCreateAgent: (agentData: Partial<AIAgent>) => void;
  onCancel: () => void;
}

export default function CreateAgentForm({ onCreateAgent, onCancel }: CreateAgentFormProps) {
  const [values, setValues] = useState<Record<string, string>>({
    name: '',
    description: '',
    goal: '',
    systemPrompt: '',
  });

  const setValue = (id: string, value: string) => {
    setValues(prev => ({ ...prev, [id]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.name.trim() || !values.goal.trim()) return;
    onCreateAgent({
      name: values.name.trim(),
      description: values.description.trim() || 'Superagente de produtividade.',
      goal: values.goal.trim(),
      systemPrompt: values.systemPrompt.trim() || `Você é o agente ${values.name.trim()}. Objetivo: ${values.goal.trim()}`,
      defaultModel: 'gemini-2.0-flash',
    });
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <button
          type="button"
          onClick={onCancel}
          className="text-zinc-500 dark:text-[#8c90a0] hover:text-zinc-700 dark:hover:text-[#e2e2e8] p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-[#282a2e] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-[#e2e2e8]">Configurar Superagente</h2>
          <p className="text-sm text-zinc-600 dark:text-[#8c90a0] mt-0.5">
            Defina o comportamento, objetivo e restrições do agente.
          </p>
        </div>
      </div>

      <div className="space-y-5">
        {wizardFields.map(field => (
          <div key={field.id} className="bg-white dark:bg-[#1e2024] border border-zinc-200 dark:border-[#282a2e] hover:border-zinc-300 dark:hover:border-[#424754] rounded-xl p-4 transition-all">
            <div className="flex items-center gap-2.5 mb-1">
              {field.icon}
              <label className="text-sm font-semibold text-zinc-900 dark:text-[#e2e2e8]">
                {field.label}
                {field.required && <span className="text-rose-500 dark:text-rose-400 ml-0.5">*</span>}
              </label>
            </div>
            <p className="text-xs text-zinc-600 dark:text-[#8c90a0] mb-3">{field.description}</p>
            {field.multiline ? (
              <textarea
                value={values[field.id]}
                onChange={e => setValue(field.id, e.target.value)}
                placeholder={field.placeholder}
                rows={field.rows || 2}
                required={field.required}
                className={`w-full bg-zinc-50 dark:bg-[#111317] border border-zinc-200 dark:border-[#282a2e] focus:border-blue-500 dark:focus:border-[#528dff] rounded-lg px-3 py-2.5 text-sm text-zinc-900 dark:text-[#e2e2e8] placeholder:text-zinc-400 dark:placeholder:text-[#8c90a0]/50 focus:outline-none resize-none transition-colors ${field.mono ? 'font-mono text-xs' : ''}`}
              />
            ) : (
              <input
                type="text"
                value={values[field.id]}
                onChange={e => setValue(field.id, e.target.value)}
                placeholder={field.placeholder}
                required={field.required}
                className="w-full bg-zinc-50 dark:bg-[#111317] border border-zinc-200 dark:border-[#282a2e] focus:border-blue-500 dark:focus:border-[#528dff] rounded-lg px-3 py-2.5 text-sm text-zinc-900 dark:text-[#e2e2e8] placeholder:text-zinc-400 dark:placeholder:text-[#8c90a0]/50 focus:outline-none transition-colors"
              />
            )}
          </div>
        ))}
      </div>

      {/* Scope notice */}
      <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-400/5 border border-emerald-200 dark:border-emerald-400/15 rounded-xl flex items-start gap-2.5">
        <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-zinc-700 dark:text-[#8c90a0] leading-relaxed">
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">Confirmação explícita ativa:</span>{' '}
          Este agente nunca executará ações destrutivas sem confirmação manual do usuário.
        </p>
      </div>

      {/* Footer buttons */}
      <div className="flex justify-end gap-3 mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg text-sm font-medium text-zinc-600 dark:text-[#8c90a0] hover:text-zinc-900 dark:hover:text-[#e2e2e8] hover:bg-zinc-100 dark:hover:bg-[#282a2e] transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="bg-blue-600 dark:bg-[#528dff] hover:bg-blue-700 dark:hover:bg-[#6ba3ff] text-white text-sm font-semibold px-6 py-2 rounded-lg transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Salvar Agente
        </button>
      </div>
    </form>
  );
}
