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
    color: 'text-blue-400',
    bg: 'bg-blue-400/10 border-blue-400/20',
  },
  action: {
    icon: <CheckCircle className="w-3.5 h-3.5" />,
    color: 'text-emerald-400',
    bg: 'bg-emerald-400/10 border-emerald-400/20',
  },
  automation: {
    icon: <Zap className="w-3.5 h-3.5" />,
    color: 'text-amber-400',
    bg: 'bg-amber-400/10 border-amber-400/20',
  },
  skill: {
    icon: <Compass className="w-3.5 h-3.5" />,
    color: 'text-purple-400',
    bg: 'bg-purple-400/10 border-purple-400/20',
  },
  agent: {
    icon: <Bot className="w-3.5 h-3.5" />,
    color: 'text-indigo-400',
    bg: 'bg-indigo-400/10 border-indigo-400/20',
  },
  warning: {
    icon: <AlertTriangle className="w-3.5 h-3.5" />,
    color: 'text-rose-400',
    bg: 'bg-rose-400/10 border-rose-400/20',
  },
};

export default function AssistantActivityView() {
  return (
    <div className="flex-1 p-6 md:p-8 bg-zinc-50 dark:bg-[#111317] text-zinc-900 dark:text-[#e2e2e8] overflow-y-auto custom-scrollbar">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="flex items-start gap-4 mb-8">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-[#282a2e] border border-zinc-200 dark:border-[#424754]/50 flex items-center justify-center flex-shrink-0">
            <Activity className="w-5 h-5 text-blue-600 dark:text-[#afc6ff]" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-[#e2e2e8]">Atividade da IA</h2>
            <p className="text-sm text-zinc-600 dark:text-[#8c90a0] mt-0.5">
              Histórico de respostas, ações confirmadas, automações e skills do NEXO AI.
            </p>
          </div>
        </div>

        {/* Activity list */}
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-[19px] top-0 bottom-0 w-px bg-zinc-200 dark:bg-[#282a2e]" />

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
                  <div className="flex-1 bg-white dark:bg-[#1e2024] border border-zinc-200 dark:border-[#282a2e] group-hover:border-zinc-300 dark:group-hover:border-[#424754] rounded-xl p-4 transition-all">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-zinc-900 dark:text-[#e2e2e8] leading-snug">{entry.title}</p>
                        {entry.detail && (
                          <p className="text-xs text-zinc-600 dark:text-[#8c90a0] mt-1 leading-relaxed">{entry.detail}</p>
                        )}
                      </div>
                      <div className="flex-shrink-0 text-right">
                        <span className="flex items-center gap-1 text-[10px] text-zinc-500 dark:text-[#8c90a0]/60">
                          <Clock className="w-3 h-3" />
                          {entry.time}
                        </span>
                      </div>
                    </div>
                    {entry.provider && (
                      <div className="mt-2 pt-2 border-t border-zinc-200 dark:border-[#282a2e]">
                        <span className="text-[10px] text-zinc-500 dark:text-[#8c90a0]/50 font-mono">{entry.provider}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* End of log note */}
        <div className="text-center py-6 text-xs text-zinc-400 dark:text-[#8c90a0]/40">
          Fim do histórico recente — atividades são mantidas por 30 dias
        </div>
      </div>
    </div>
  );
}
