/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Fase 3.1 — Histórico e Auditoria.
 *
 * Lista as entradas de `activity_log`, mais recentes primeiro. O App.tsx
 * busca a lista uma vez (via fetchActivityLog) quando o usuário entra nesta
 * aba — não fica em polling nem sincroniza em tempo real, porque histórico
 * não precisa disso.
 *
 * Nem toda ação do app grava aqui — só as centralizadas no App.tsx (criar
 * tarefa rápida, concluir, mudar status pelo Kanban, apagar tarefa/meta/nota,
 * marcar hábito, e — Fase 18 — concluir/reagendar/ligar a meta uma tarefa via
 * assistente de IA). Edição de campos e criação dentro das telas de detalhe
 * (TasksView, GoalsView etc.) ainda não passam por um handler central, então
 * não aparecem aqui — fica registado como pendência pra uma próxima fase.
 */

import { useMemo, useState } from 'react';
import { CheckCircle2, PlusCircle, Trash2, ArrowRightLeft, ListFilter, History as HistoryIcon, CalendarClock, Link2 } from 'lucide-react';
import { ActivityLogEntry, ActivityEntityType } from '../types';

interface HistoryViewProps {
  entries: ActivityLogEntry[];
  loading: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
}

const ENTITY_LABEL: Record<ActivityEntityType, string> = {
  task: 'Tarefa',
  goal: 'Meta',
  habit: 'Hábito',
  note: 'Nota',
  plan: 'Plano',
};

const ACTION_CONFIG = {
  created: { label: 'criada', icon: PlusCircle, style: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30' },
  completed: { label: 'concluída', icon: CheckCircle2, style: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30' },
  status_changed: { label: 'mudou de status', icon: ArrowRightLeft, style: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30' },
  deleted: { label: 'apagada', icon: Trash2, style: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30' },
  // Fase 18 — ações confirmáveis do assistente de IA. `details` já carrega
  // a marcação "(via assistente de IA)" gravada em App.tsx, então aqui só
  // precisa de ícone e rótulo próprios pra não cair no genérico "mudou de status".
  rescheduled: { label: 'reagendada', icon: CalendarClock, style: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30' },
  linked_to_goal: { label: 'ligada a uma meta', icon: Link2, style: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/30' },
} as const;

function formatWhen(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'agora mesmo';
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `há ${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 7) return `há ${diffD}d`;
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

type HistoryFilter = ActivityEntityType | 'All' | 'ai';

// F6.2 — "ações da IA": o `details` gravado em App.tsx para ações vindas do
// assistente carrega sempre a marcação "assistente de IA" (concluir, reagendar,
// ligar a meta, criar nota/hábito, onboarding guiado). É a forma estável de
// isolar o que a IA tocou sem depender de um campo novo no schema.
function isAIAction(entry: ActivityLogEntry): boolean {
  return entry.details?.includes('assistente de IA') ?? false;
}

export default function HistoryView({ entries, loading, onLoadMore, hasMore }: HistoryViewProps) {
  const [entityFilter, setEntityFilter] = useState<HistoryFilter>('All');

  const filtered = useMemo(() => {
    if (entityFilter === 'All') return entries;
    if (entityFilter === 'ai') return entries.filter(isAIAction);
    return entries.filter(e => e.entityType === entityFilter);
  }, [entries, entityFilter]);

  return (
    <div className="space-y-5" id="history-view">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Histórico</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Registo das últimas ações no app.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ListFilter className="w-4 h-4 text-zinc-400 shrink-0" />
          <select
            id="history-entity-filter"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value as HistoryFilter)}
            className="text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <option value="All">Todas as entidades</option>
            <option value="ai">🤖 Só ações da IA</option>
            {Object.entries(ENTITY_LABEL).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl divide-y divide-zinc-100 dark:divide-zinc-800/80">
        {loading && (
          <p className="text-sm text-zinc-400 text-center py-10">Carregando histórico...</p>
        )}

        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center py-14 text-center px-4">
            <HistoryIcon className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mb-2" />
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {entries.length === 0 ? 'Ainda não há nada registado.' : 'Nada por aqui com esse filtro.'}
            </p>
          </div>
        )}

        {!loading && filtered.length > 0 && entries.length > 0 && onLoadMore && entityFilter === 'All' && (
          <div className="px-4 py-3 flex justify-center border-t border-zinc-100 dark:border-zinc-800/80">
            <button
              onClick={onLoadMore}
              disabled={!hasMore}
              className={`text-xs font-semibold px-4 py-1.5 rounded-lg transition-colors ${hasMore
                ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-950/50'
                : 'text-zinc-400 dark:text-zinc-600 cursor-not-allowed'}`}
            >
              {hasMore ? 'Carregar mais' : 'Fim do histórico'}
            </button>
          </div>
        )}

        {!loading && filtered.map(entry => {
          const config = ACTION_CONFIG[entry.action];
          const Icon = config.icon;
          return (
            <div key={entry.id} className="flex items-start gap-3 px-4 py-3">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${config.style}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-zinc-700 dark:text-zinc-300">
                  <span className="font-semibold text-zinc-900 dark:text-white">{ENTITY_LABEL[entry.entityType]}</span>
                  {' '}
                  <span className="text-zinc-500 dark:text-zinc-400">{config.label}:</span>
                  {' '}
                  <span className="truncate">{entry.entityTitle}</span>
                </p>
                {entry.details && (
                  <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5 font-mono">
                    {/* Fase 11.1: remove a marcação interna #automation:<ruleId> usada só pra
                        idempotência do motor (D3) — não é informação útil pro usuário. */}
                    {entry.details.replace(/\s*#automation:\S+/, '')}
                  </p>
                )}
              </div>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-600 shrink-0 whitespace-nowrap mt-0.5">
                {formatWhen(entry.createdAt)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}