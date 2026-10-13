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
    icon: <Sparkles className="w-4 h-4 text-info" />,
    placeholder: 'Ex: Agente de Organização Semanal',
    required: true,
  },
  {
    id: 'description',
    label: 'Descrição',
    description: 'Resumo do papel e contexto do agente.',
    icon: <FileText className="w-4 h-4 text-primary" />,
    placeholder: 'Ex: Responsável por organizar prioridades semanais...',
    multiline: true,
    rows: 2,
  },
  {
    id: 'goal',
    label: 'Objetivo Central',
    description: 'O que este agente deve alcançar de forma autônoma?',
    icon: <Target className="w-4 h-4 text-success" />,
    placeholder: 'Ex: Manter as tarefas da semana revisadas e priorizadas...',
    multiline: true,
    rows: 2,
    required: true,
  },
  {
    id: 'systemPrompt',
    label: 'System Prompt',
    description: 'Instruções de conduta, restrições e tom do agente.',
    icon: <Lock className="w-4 h-4 text-warning" />,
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
        <button aria-label="Voltar"
          type="button"
          onClick={onCancel}
          className="text-ink-muted hover-text-ink p-1.5 rounded-lg hover-bg-border transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h2 className="text-xl font-semibold text-ink-strong">Configurar Superagente</h2>
          <p className="text-sm text-ink-muted mt-0.5">
            Defina o comportamento, objetivo e restrições do agente.
          </p>
        </div>
      </div>

      <div className="space-y-5">
        {wizardFields.map(field => (
          <div key={field.id} className="bg-surface border border-default hover-border-strong rounded-xl p-4 transition-all">
            <div className="flex items-center gap-2.5 mb-1">
              {field.icon}
              <label className="text-sm font-semibold text-ink-strong">
                {field.label}
                {field.required && <span className="text-error ml-0.5">*</span>}
              </label>
            </div>
            <p className="text-xs text-ink-muted mb-3">{field.description}</p>
            {field.multiline ? (
              <textarea aria-label={field.label}
                value={values[field.id]}
                onChange={e => setValue(field.id, e.target.value)}
                placeholder={field.placeholder}
                rows={field.rows || 2}
                required={field.required}
                className={`w-full bg-surface-sunken border border-default rounded-lg px-3 py-2.5 text-sm text-ink-strong placeholder:text-[color:var(--color-ink-soft)] resize-none transition-colors ${field.mono ? 'font-mono text-xs' : ''}`}
              />
            ) : (
              <input aria-label={field.label}
                type="text"
                value={values[field.id]}
                onChange={e => setValue(field.id, e.target.value)}
                placeholder={field.placeholder}
                required={field.required}
                className="input w-full"
              />
            )}
          </div>
        ))}
      </div>

      {/* Scope notice */}
      <div className="mt-4 p-3 bg-success-soft border border-[color:var(--color-success)]/30 rounded-xl flex items-start gap-2.5">
        <Shield className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
        <p className="text-xs text-ink leading-relaxed">
          <span className="font-semibold text-success">Confirmação explícita ativa:</span>{' '}
          Este agente nunca executará ações destrutivas sem confirmação manual do usuário.
        </p>
      </div>

      {/* Footer buttons */}
      <div className="flex justify-end gap-3 mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="btn btn-md btn-ghost"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="bg-info-soft hover:bg-[var(--color-info-soft)] text-info text-sm font-semibold px-6 py-2 rounded-lg transition-all shadow-lg shadow-[color:var(--color-info)]/20 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Salvar Agente
        </button>
      </div>
    </form>
  );
}
