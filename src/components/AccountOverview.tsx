/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Flame, CheckCircle2, StickyNote, History } from 'lucide-react';
import { Task, Habit, Note } from '../types';

interface AccountOverviewProps {
  userName: string;
  userEmail: string;
  tasks: Task[];
  habits: Habit[];
  notes: Note[];
  onGoToHistory: () => void;
}

export default function AccountOverview({
  userName,
  userEmail,
  tasks,
  habits,
  notes,
  onGoToHistory,
}: AccountOverviewProps) {
  const tasksCompleted = tasks.filter(t => t.status === 'completed').length;
  // bestStreak = maior valor entre bestStreak histórico e streak atual (fallback)
  const bestStreak = habits.reduce((max, h) => Math.max(max, h.bestStreak ?? h.streak ?? 0), 0);
  const notesCount = notes.length;

  const initials = userName
    ? userName.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase()
    : 'UP';

  const stats = [
    { icon: CheckCircle2, label: 'Tarefas concluídas', value: tasksCompleted, color: 'text-emerald-500' },
    { icon: Flame, label: 'Melhor sequência (recorde)', value: `${bestStreak} dias`, color: 'text-orange-500' },
    { icon: StickyNote, label: 'Notas criadas', value: notesCount, color: 'text-indigo-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Profile card */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center font-bold text-base text-zinc-700 dark:text-zinc-300 uppercase shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-base font-bold text-zinc-900 dark:text-white truncate">
              {userName || 'Usuário'}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{userEmail}</p>
          </div>
        </div>
      </div>

      {/* Progress stats */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xs">
        <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider mb-4">
          Seu Progresso
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-100 dark:divide-zinc-800">
          {stats.map((stat, i) => (
            <div key={stat.label} className={`py-3 sm:py-0 ${i > 0 ? 'sm:pl-5' : ''} ${i < stats.length - 1 ? 'sm:pr-5' : ''}`}>
              <p className="text-xl font-bold text-zinc-900 dark:text-white leading-none tabular-nums">{stat.value}</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1.5 flex items-center gap-1">
                <stat.icon className={`w-3 h-3 shrink-0 ${stat.color}`} />
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Link to full activity history */}
      <button
        onClick={onGoToHistory}
        className="w-full flex items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
            <History className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Ver histórico completo</p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Toda a atividade da tua conta, com filtros por tipo</p>
          </div>
        </div>
        <span className="text-zinc-400 shrink-0">→</span>
      </button>
    </div>
  );
}
