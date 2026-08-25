/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Fase 6.3 — Briefing diário proativo.
 *
 * Card do Dashboard que traz o mesmo cálculo determinístico do digest diário
 * (tarefas de hoje, atrasadas, hábitos em risco de quebrar a sequência) para
 * DENTRO do produto — mas com ações confirmáveis (concluir/reagendar/marcar
 * hábito) em vez do texto estático do email. O "toque humano" do NEXO é uma
 * chamada de IA opcional, disparada por botão, para não custar em todo load.
 */

import React, { useMemo, useState } from 'react';
import { Sparkles, CalendarClock, Flame, Check } from 'lucide-react';
import { ActiveTab, Priority, Category, AISettings, Task, Habit } from '../types';
import { todayLocalStr } from '../data/dateUtils';

interface BriefingTask {
  id: string;
  title: string;
  priority: string;
  dueDate?: string;
}

interface DailyBriefingData {
  todayStr: string;
  dueToday: BriefingTask[];
  overdue: BriefingTask[];
  habitsAtRisk: { id: string; title: string; streak: number }[];
}

interface AITouchResult {
  message: string;
  suggestedTask?: { title: string; priority: string; category: string } | null;
  provider?: string;
}

interface DailyBriefingCardProps {
  aiSettings?: AISettings;
  tasks: Task[];
  habits: Habit[];
  toggleTaskStatus: (id: string) => void;
  toggleHabitForDate: (id: string, date: string) => void;
  onRescheduleTask?: (id: string, newDate: string) => void;
  onCreateQuickTask: (title: string, priority: Priority, category: Category) => void;
  setActiveTab: (tab: ActiveTab) => void;
}

const PRIORITY_LABEL: Record<string, string> = {
  critical: 'Crítica',
  high: 'Alta',
  medium: 'Média',
  low: 'Baixa',
};

export default function DailyBriefingCard({
  aiSettings,
  tasks,
  habits,
  toggleTaskStatus,
  toggleHabitForDate,
  onRescheduleTask,
  onCreateQuickTask,
  setActiveTab,
}: DailyBriefingCardProps) {
  const todayStr = todayLocalStr();
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestedTask, setAiSuggestedTask] = useState<AITouchResult['suggestedTask']>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Mesmo cálculo determinístico do digest do servidor (buildDailyBriefing),
  // feito em memória a partir do estado local — funciona também em modo
  // offline/dev e evita depender de autenticação Supabase no servidor.
  const briefing: DailyBriefingData | null = useMemo(() => {
    const dueDateOnly = (d?: string | null): string => (d || '').slice(0, 10);
    const dueToday: BriefingTask[] = tasks
      .filter(t => t.status !== 'completed' && dueDateOnly(t.dueDate) === todayStr)
      .map(t => ({ id: t.id, title: t.title, priority: t.priority || 'medium' }));
    const overdue: BriefingTask[] = tasks
      .filter(t => {
        const due = dueDateOnly(t.dueDate);
        return t.status !== 'completed' && !!due && due < todayStr;
      })
      .map(t => ({ id: t.id, title: t.title, priority: t.priority || 'medium', dueDate: dueDateOnly(t.dueDate) }));
    const habitsAtRisk = habits
      .filter(h => h.frequency === 'daily' && (h.streak || 0) > 0 && !h.history.includes(todayStr))
      .map(h => ({ id: h.id, title: h.title, streak: h.streak || 0 }));
    return { todayStr, dueToday, overdue, habitsAtRisk };
  }, [tasks, habits, todayStr]);

  const handleAITouch = async () => {
    setAiLoading(true);
    setAiError(null);
    setAiMessage(null);
    setAiSuggestedTask(null);
    try {
      const provider = aiSettings?.provider;
      const apiKey = aiSettings?.apiKey;
      const body: Record<string, unknown> = {
        briefing,
      };
      if (provider && provider !== 'integrated' && apiKey) {
        body.userProvider = provider;
        body.userApiKey = apiKey;
        body.userModel = aiSettings?.model || undefined;
      }
      const response = await fetch('/api/digest/today/ai-touch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (response.ok) {
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          setAiError('Servidor de API indisponível (resposta não-JSON). Confirma que o servidor está a correr.');
          return;
        }
        const data = await response.json() as AITouchResult;
        setAiMessage(data.message || '');
        setAiSuggestedTask(data.suggestedTask || null);
      } else {
        setAiError('Não consegui gerar o resumo agora. Tenta de novo em instantes.');
      }
    } catch (e) {
      console.error('[briefing] Erro no toque IA:', e);
      setAiError('Erro de ligação ao gerar o resumo.');
    } finally {
      setAiLoading(false);
    }
  };

  const totalCount = (briefing?.dueToday.length || 0) + (briefing?.overdue.length || 0) + (briefing?.habitsAtRisk.length || 0);
  const nothingToShow = briefing && totalCount === 0;

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
            <CalendarClock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-[11px] uppercase font-bold text-zinc-600 dark:text-zinc-300 tracking-wider font-sans">
              Briefing de Hoje
            </h3>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 font-mono">
              {new Date(todayStr + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleAITouch}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-[11px] font-bold rounded-md transition-colors cursor-pointer"
          >
            <Sparkles className={`w-3 h-3 ${aiLoading ? 'animate-spin' : ''}`} />
            {aiLoading ? 'A pensar...' : 'Resumo do NEXO'}
          </button>
        </div>
      </div>

      {/* Empty / error states */}
      {nothingToShow && (
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          Dia claro: sem tarefas para hoje, sem atrasadas e com todos os hábitos já marcados. ✨
        </p>
      )}

      {/* Body: actionable lists */}
      {briefing && (briefing.dueToday.length > 0 || briefing.overdue.length > 0) && (
        <div className="space-y-2">
          {briefing.dueToday.length > 0 && (
            <div>
              <p className="text-[11px] uppercase font-bold text-indigo-500 dark:text-indigo-400 tracking-wider font-mono mb-1">
                Tarefas para hoje ({briefing.dueToday.length})
              </p>
              <div className="space-y-1">
                {briefing.dueToday.map(t => (
                  <div key={t.id} className="flex items-center justify-between gap-2 p-1.5 rounded-md bg-zinc-50 dark:bg-zinc-950/50">
                    <span className="text-[11px] text-zinc-700 dark:text-zinc-300 truncate flex-1">{t.title}</span>
                    <span className={`text-[11px] font-mono font-bold shrink-0 ${t.priority === 'critical' ? 'text-red-600 dark:text-red-400' : t.priority === 'high' ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400'}`}>
                      {PRIORITY_LABEL[t.priority] || t.priority}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleTaskStatus(t.id)}
                      title="Concluir"
                      className="w-5 h-5 rounded border border-zinc-300 dark:border-zinc-700 flex items-center justify-center shrink-0 hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                    >
                      <Check className="w-3 h-3 text-emerald-500" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {briefing.overdue.length > 0 && (
            <div>
              <p className="text-[11px] uppercase font-bold text-red-500 dark:text-red-400 tracking-wider font-mono mb-1">
                Atrasadas ({briefing.overdue.length})
              </p>
              <div className="space-y-1">
                {briefing.overdue.slice(0, 4).map(t => (
                  <div key={t.id} className="flex items-center justify-between gap-2 p-1.5 rounded-md bg-red-50/40 dark:bg-red-950/20">
                    <span className="text-[11px] text-zinc-700 dark:text-zinc-300 truncate flex-1">{t.title}</span>
                    <button
                      type="button"
                      onClick={() => onRescheduleTask ? onRescheduleTask(t.id, todayStr) : setActiveTab('tasks')}
                      className="text-[11px] font-semibold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded px-1.5 py-0.5 hover:bg-red-100 dark:hover:bg-red-950/40 transition-colors shrink-0 cursor-pointer"
                    >
                      {onRescheduleTask ? 'Adiar para hoje' : 'Ver'}
                    </button>
                  </div>
                ))}
                {briefing.overdue.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('tasks')}
                    className="text-[11px] text-red-500 dark:text-red-400 font-mono hover:underline"
                  >
                    +{briefing.overdue.length - 4} mais...
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {briefing && briefing.habitsAtRisk.length > 0 && (
        <div>
          <p className="text-[11px] uppercase font-bold text-orange-500 dark:text-orange-400 tracking-wider font-mono mb-1">
            Hábitos em risco ({briefing.habitsAtRisk.length})
          </p>
          <div className="space-y-1">
            {briefing.habitsAtRisk.slice(0, 3).map(h => (
              <div key={h.id} className="flex items-center justify-between gap-2 p-1.5 rounded-md bg-orange-50/40 dark:bg-orange-950/20">
                <span className="text-[11px] text-zinc-700 dark:text-zinc-300 truncate flex-1">
                  <Flame className="w-3 h-3 inline mr-1 text-orange-500 fill-orange-500" />
                  {h.title} <span className="text-zinc-400 font-mono">({h.streak}d)</span>
                </span>
                <button
                  type="button"
                  onClick={() => toggleHabitForDate(h.id, todayStr)}
                  title="Marcar como feito hoje"
                  className="w-5 h-5 rounded-full border border-orange-300 dark:border-orange-800 flex items-center justify-center shrink-0 hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-orange-950/40 transition-colors cursor-pointer"
                >
                  <Check className="w-3 h-3 text-orange-500" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI touch message */}
      {aiMessage && (
        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
          <div className="p-3 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40">
            <p className="text-[11px] text-zinc-700 dark:text-zinc-300 leading-relaxed italic">
              {aiMessage}
            </p>
          </div>
          {aiSuggestedTask && (
            <button
              type="button"
              onClick={() => onCreateQuickTask(
                aiSuggestedTask.title,
                (aiSuggestedTask.priority as Priority) || 'medium',
                (aiSuggestedTask.category as Category) || 'Pessoal'
              )}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-md transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              Criar tarefa sugerida
            </button>
          )}
          <p className="text-[11px] text-zinc-400 font-mono uppercase tracking-wide text-right">
            NEXO AI
          </p>
        </div>
      )}

      {aiError && <p className="text-[11px] text-red-600 dark:text-red-400 font-mono" role="alert">{aiError}</p>}
    </div>
  );
}
