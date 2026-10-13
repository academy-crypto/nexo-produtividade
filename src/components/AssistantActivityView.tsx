/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Activity,
  CheckCircle,
  MessageSquare,
  Zap,
  Compass,
  Bot,
  AlertTriangle,
  Clock,
} from 'lucide-react';

interface ActivityEntry {
  id: string;
  type: 'response' | 'action' | 'automation' | 'skill' | 'agent' | 'warning';
  title: string;
  detail?: string;
  time: string;
  provider?: string;
}

// Mock data — estruturalmente pronto para dados reais via logAIActivity
const mockActivities: ActivityEntry[] = [
  {
    id: '1',
    type: 'response',
    title: 'Resposta gerada',
    detail: 'Revisão semanal com base em 12 tarefas e 3 hábitos concluídos.',
    time: 'Há 10 min',
    provider: 'Groq · Llama 3.1 8B',
  },
  {
    id: '2',
    type: 'action',
    title: 'Ação confirmada — Tarefa criada',
    detail: 'Nova tarefa "Revisar relatório Q3" adicionada com prioridade Alta.',
    time: 'Há 23 min',
  },
  {
    id: '3',
    type: 'skill',
    title: 'Skill ativado',
    detail: 'Skill "Revisão Semanal" executado com sucesso.',
    time: 'Há 1h',
    provider: 'Gemini Flash',
  },
  {
    id: '4',
    type: 'automation',
    title: 'Automação proposta',
    detail: 'Proposta de regra: reagendar tarefas de Marketing ao fim do expediente às sextas.',
    time: 'Há 2h',
  },
  {
    id: '5',
    type: 'response',
    title: 'Resposta gerada',
    detail: 'Análise de padrões detectou 4 tarefas recorrentemente atrasadas na categoria Saúde.',
    time: 'Ontem, 22:14',
    provider: 'Groq · Llama 3.1 8B',
  },
  {
    id: '6',
    type: 'agent',
    title: 'Superagente iniciado',
    detail: 'Sessão com agente "Assistente de Metas" aberta.',
    time: 'Ontem, 19:45',
  },
  {
    id: '7',
    type: 'action',
    title: 'Ação confirmada — Meta criada',
    detail: 'Meta "Terminar curso de TypeScript" criada com 3 marcos.',
    time: 'Ontem, 17:02',
  },
  {
    id: '8',
    type: 'warning',
    title: 'Aviso de confirmação',
    detail: 'Ação destrutiva bloqueada: exclusão de 5 tarefas requer confirmação explícita.',
    time: 'Há 2 dias',
  },
];

const typeConfig: Record<ActivityEntry['type'], { icon: React.ReactNode; color: string; bg: string }> = {
  response: {
    icon: <MessageSquare className="w-3.5 h-3.5" />,
    color: 'text-info',
    bg: 'bg-info-soft border-[color:var(--color-info)]/20',
  },
  action: {
    icon: <CheckCircle className="w-3.5 h-3.5" />,
    color: 'text-success',
    bg: 'bg-success-soft border-[color:var(--color-success)]/20',
  },
  automation: {
    icon: <Zap className="w-3.5 h-3.5" />,
    color: 'text-warning',
    bg: 'bg-warning-soft border-[color:var(--color-warning)]/20',
  },
  skill: {
    icon: <Compass className="w-3.5 h-3.5" />,
    color: 'text-primary',
    bg: 'bg-primary-soft border-[color:var(--color-primary)]/20',
  },
  agent: {
    icon: <Bot className="w-3.5 h-3.5" />,
    color: 'text-primary',
    bg: 'bg-primary-soft border-[color:var(--color-primary)]/20',
  },
  warning: {
    icon: <AlertTriangle className="w-3.5 h-3.5" />,
    color: 'text-error',
    bg: 'bg-error-soft border-[color:var(--color-error)]/20',
  },
};

export default function AssistantActivityView() {
  return (
    <div className="flex-1 p-6 md:p-8 bg-surface-sunken text-ink-strong overflow-y-auto custom-scrollbar">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="flex items-start gap-4 mb-8">
          <div className="w-10 h-10 rounded-xl bg-surface-sunken border border-default flex items-center justify-center flex-shrink-0">
            <Activity className="w-5 h-5 text-info" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-ink-strong">Atividade da IA</h2>
            <p className="text-sm text-ink-muted mt-0.5">
              Histórico de respostas, ações confirmadas, automações e skills do NEXO AI.
            </p>
          </div>
        </div>

        {/* Activity list */}
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-[19px] top-0 bottom-0 w-px bg-border" />

          <div className="space-y-1">
            {mockActivities.map((entry, i) => {
              const cfg = typeConfig[entry.type];
              return (
                <div key={entry.id} className="relative flex gap-4 pl-11 pb-5 group">
                  {/* Icon bubble on timeline */}
                  <div
                    className={`absolute left-0 top-0.5 w-[38px] h-[38px] rounded-full border flex items-center justify-center flex-shrink-0 ${cfg.color} ${cfg.bg} z-10`}
                  >
                    {cfg.icon}
                  </div>

                  {/* Content card */}
                  <div className="flex-1 bg-surface border border-default group-hover-border-strong rounded-xl p-4 transition-all">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-ink-strong leading-snug">{entry.title}</p>
                        {entry.detail && (
                          <p className="text-xs text-ink-muted mt-1 leading-relaxed">{entry.detail}</p>
                        )}
                      </div>
                      <div className="flex-shrink-0 text-right">
                        <span className="flex items-center gap-1 text-micro text-ink-muted">
                          <Clock className="w-3 h-3" />
                          {entry.time}
                        </span>
                      </div>
                    </div>
                    {entry.provider && (
                      <div className="mt-2 pt-2 border-t border-default">
                        <span className="text-micro text-ink-muted font-mono">{entry.provider}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* End of log note */}
        <div className="text-center py-6 text-xs text-ink-soft">
          Fim do histórico recente — atividades são mantidas por 30 dias
        </div>
      </div>
    </div>
  );
}
