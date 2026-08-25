/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ClipboardCheck,
  Sparkles,
  Award,
  AlertTriangle,
  Plus,
  Save,
  Calendar,
  ThumbsUp,
  X,
  RefreshCw
} from 'lucide-react';
import { WeeklyReview, Task, Goal, Habit, PriorityItem } from '../types';
import { toLocalDateStr } from '../data/dateUtils';
import { getAuthHeaders } from '../supabaseClient';

/** Calcula a segunda-feira e domingo de uma semana deslocada por `offsetWeeks` (ISO week, Seg–Dom). */
function getWeekBounds(offsetWeeks: number = 0): { start: string; end: string } {
  const today = new Date();
  today.setDate(today.getDate() + offsetWeeks * 7);
  const day = today.getDay(); // 0=Dom, 1=Seg...
  const distToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(today);
  monday.setDate(today.getDate() + distToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d: Date) => toLocalDateStr(d);
  return { start: fmt(monday), end: fmt(sunday) };
}

interface ReviewViewProps {
  reviews: WeeklyReview[];
  setReviews: React.Dispatch<React.SetStateAction<WeeklyReview[]>>;
  tasks: Task[];
  setTasks?: React.Dispatch<React.SetStateAction<Task[]>>;
  goals: Goal[];
  habits: Habit[];
  /** F8: histórico recente de planejamento diário (waterIntake/mood), pro card de bem-estar semanal. */
  recentPlanningEntries?: { date: string; waterIntake: number; mood: string }[];
}

export default function ReviewView({
  reviews,
  setReviews,
  tasks,
  goals,
  habits,
  recentPlanningEntries = [],
  setTasks,
}: ReviewViewProps) {
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [activeReviewId, setActiveReviewId] = useState<string | null>(reviews[0]?.id || null);
  const [weekOffset, setWeekOffset] = useState<number>(0);

  // Form states for creating a new review
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [wellbeingScore, setWellbeingScore] = useState<number>(4);
  const [p1, setP1] = useState<PriorityItem>({ text: '' });
  const [p2, setP2] = useState<PriorityItem>({ text: '' });
  const [p3, setP3] = useState<PriorityItem>({ text: '' });

  // Fase 6.4 — tarefas pendentes disponíveis pra vincular a um foco da próxima semana
  const pendingTasksForFocus = tasks.filter(t => t.status !== 'completed');

  const handleLinkFocusTask = (setter: React.Dispatch<React.SetStateAction<PriorityItem>>, taskId: string) => {
    if (!taskId) {
      setter(prev => ({ text: prev.text, taskId: undefined }));
      return;
    }
    const task = tasks.find(t => t.id === taskId);
    setter({ text: task ? task.title : '', taskId });
  };

  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);

  const handleGenerateAIDraft = async () => {
    setIsGeneratingDraft(true);
    setDraftError(null);
    try {
      const authHeaders = await getAuthHeaders();
      const response = await fetch('/api/gemini/generate-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ tasks, goals, habits })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.lessonsLearned) setLessonsLearned(data.lessonsLearned);
        if (data.p1) setP1({ text: data.p1 });
        if (data.p2) setP2({ text: data.p2 || '' });
        if (data.p3) setP3({ text: data.p3 || '' });
      } else {
        setDraftError('Não consegui gerar o rascunho inteligente com IA.');
      }
    } catch (e) {
      console.error(e);
      setDraftError('Erro na conexão para gerar o rascunho com IA.');
    } finally {
      setIsGeneratingDraft(false);
    }
  };

  // 1. Compile automatic stats from live data using completedAt (A2) & Week Offset (A1)
  const currentWeekBounds = getWeekBounds(weekOffset);
  const prevWeekBounds = getWeekBounds(weekOffset - 1);

  // A2: Usa completedAt se existir, com fallback para dueDate em tarefas legadas
  const isCompletedInBounds = (t: Task, start: string, end: string) => {
    if (t.status !== 'completed') return false;
    const dateStr = t.completedAt ? toLocalDateStr(new Date(t.completedAt)) : t.dueDate;
    return dateStr >= start && dateStr <= end;
  };

  const completedTasksThisWeek = tasks.filter(t => isCompletedInBounds(t, currentWeekBounds.start, currentWeekBounds.end));
  const completedTasksPrevWeek = tasks.filter(t => isCompletedInBounds(t, prevWeekBounds.start, prevWeekBounds.end));

  // Comparação percentual entre semanas (A3)
  const taskCountDiff = completedTasksThisWeek.length - completedTasksPrevWeek.length;
  const taskDiffPercent = completedTasksPrevWeek.length > 0
    ? Math.round((taskCountDiff / completedTasksPrevWeek.length) * 100)
    : completedTasksThisWeek.length > 0 ? 100 : 0;

  // A3 (série histórica): antes só existia a comparação semana atual vs.
  // anterior. Aqui calculamos as últimas 8 semanas (a mais recente sempre
  // relativa a `weekOffset`, pra a série acompanhar a navegação) e o total
  // de tarefas concluídas em cada uma, pra alimentar um mini-gráfico.
  const eightWeekSeries = Array.from({ length: 8 }, (_, i) => {
    const offset = weekOffset - (7 - i);
    const bounds = getWeekBounds(offset);
    const count = tasks.filter(t => isCompletedInBounds(t, bounds.start, bounds.end)).length;
    return { weekStart: bounds.start, count };
  });
  const eightWeekMax = Math.max(1, ...eightWeekSeries.map(w => w.count));

  // F8: waterIntake e mood eram coletados todo dia no Planejamento e nunca
  // apareciam em nenhum insight. Resumo simples da semana atual: hidratação
  // média (em copos de 250ml) e o humor mais frequente registado.
  const wellbeingThisWeek = recentPlanningEntries.filter(
    e => e.date >= currentWeekBounds.start && e.date <= currentWeekBounds.end
  );
  const avgWaterIntake = wellbeingThisWeek.length > 0
    ? Math.round((wellbeingThisWeek.reduce((sum, e) => sum + e.waterIntake, 0) / wellbeingThisWeek.length) * 10) / 10
    : null;
  const moodCounts = wellbeingThisWeek.reduce<Record<string, number>>((acc, e) => {
    acc[e.mood] = (acc[e.mood] || 0) + 1;
    return acc;
  }, {});
  const dominantMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const MOOD_LABEL: Record<string, string> = {
    productive: 'Produtivo(a) 💪',
    focused: 'Focado(a) 🎯',
    balanced: 'Equilibrado(a) ⚖️',
    tired: 'Cansado(a) 😴',
    stressed: 'Estressado(a) 😖',
    happy: 'Feliz 😊',
  };

  const pendingTasksThisWeek = tasks.filter(t =>
    t.status !== 'completed' &&
    t.dueDate >= currentWeekBounds.start &&
    t.dueDate <= currentWeekBounds.end
  );

  const advancedGoals = goals.filter(g => g.progress > 0);

  const startNewReview = () => {
    setLessonsLearned('');
    setWellbeingScore(4);
    setP1({ text: '' });
    setP2({ text: '' });
    setP3({ text: '' });
    setIsCreatingNew(true);
  };

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();

    const weekBounds = getWeekBounds(weekOffset);
    const existingIndex = reviews.findIndex(
      r => r.weekStartDate === weekBounds.start && r.weekEndDate === weekBounds.end
    );

    const reviewData: WeeklyReview = {
      id: existingIndex >= 0 ? reviews[existingIndex].id : 'r_' + Math.random().toString(36).substr(2, 9),
      weekStartDate: weekBounds.start,
      weekEndDate: weekBounds.end,
      completedHighlights: completedTasksThisWeek.map(t => t.title).slice(0, 15),
      pendingItems: pendingTasksThisWeek.map(t => t.title).slice(0, 15),
      lessonsLearned: lessonsLearned.trim() || 'Sem observações adicionais.',
      focusNextWeek: [p1, p2, p3]
        .map(p => ({ text: p.text.trim(), taskId: p.taskId }))
        .filter(p => p.text.length > 0),
      wellbeingScore: wellbeingScore,
    };

    let updated: WeeklyReview[];
    if (existingIndex >= 0) {
      updated = reviews.map((r, idx) => (idx === existingIndex ? reviewData : r));
    } else {
      updated = [reviewData, ...reviews];
    }

    setReviews(updated);
    setActiveReviewId(reviewData.id);
    setIsCreatingNew(false);
  };

  const activeReview = reviews.find(r => r.id === activeReviewId);

  return (
    <div className="space-y-6">

      {/* 1. Header toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-white leading-none">
            Revisão Semanal e Planejamento Estratégico
          </h2>
          <p className="text-xs text-zinc-500 mt-1.5">
            Analise de forma analítica o seu progresso da semana, avalie seu bem-estar e planeje a próxima semana.
          </p>
        </div>

        {!isCreatingNew && (
          <button
            id="btn-start-review"
            onClick={startNewReview}
            className="inline-flex items-center justify-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-md text-xs transition-colors self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Iniciar Nova Revisão
          </button>
        )}
      </div>

      {/* 2. Review Form or Review List Display */}
      {isCreatingNew ? (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-stone-300 dark:border-zinc-800">
            <div className="flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWeekOffset(prev => prev - 1)}
                  className="px-2 py-0.5 rounded border border-gray-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer"
                  title="Semana anterior"
                >
                  ◀
                </button>
                <h3 className="text-xs font-bold text-stone-800 dark:text-zinc-200 uppercase tracking-wider font-sans">
                  {(() => { const b = getWeekBounds(weekOffset); return `Retrospectiva Semanal (${b.start.slice(8)}/${b.start.slice(5, 7)} - ${b.end.slice(8)}/${b.end.slice(5, 7)})`; })()}
                </h3>
                <button
                  type="button"
                  onClick={() => setWeekOffset(prev => Math.min(0, prev + 1))}
                  disabled={weekOffset >= 0}
                  className="px-2 py-0.5 rounded border border-gray-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 disabled:opacity-30 cursor-pointer"
                  title="Próxima semana"
                >
                  ▶
                </button>
              </div>
            </div>

            <button
              onClick={() => setIsCreatingNew(false)}
              className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Automatic Stats column */}
            <div className="space-y-4 bg-[#F8F9FA] dark:bg-zinc-950/40 p-4 rounded-lg border border-gray-200 dark:border-zinc-800/60">
              <h4 className="text-[11px] font-bold text-zinc-500 font-mono uppercase tracking-wider mb-2">
                Estatísticas Automatizadas da Semana
              </h4>

              {/* Tasks completed stats + A3 Week-over-week Diff */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                      {completedTasksThisWeek.length} tarefas concluídas nesta semana:
                    </span>
                  </div>
                  {/* A3: Comparação com a semana anterior */}
                  <span className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded ${taskCountDiff >= 0
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                    }`}>
                    {taskCountDiff >= 0 ? `+${taskCountDiff}` : taskCountDiff} ({taskDiffPercent >= 0 ? `+${taskDiffPercent}%` : `${taskDiffPercent}%`} vs semana passada)
                  </span>
                </div>
                <div className="pl-3.5 space-y-1 max-h-[140px] overflow-y-auto">
                  {completedTasksThisWeek.map((t) => (
                    <p key={t.id} className="text-xs text-zinc-550 dark:text-zinc-450 truncate">
                      • {t.title}
                    </p>
                  ))}
                  {completedTasksThisWeek.length === 0 && (
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 italic">Nenhuma tarefa concluída nesta semana ainda.</p>
                  )}
                </div>
              </div>

              {/* A3: série histórica de 8 semanas */}
              <div className="space-y-1.5 pt-3 border-t border-gray-200 dark:border-zinc-800/80">
                <span className="text-[11px] font-bold text-zinc-500 font-mono uppercase tracking-wider">
                  Últimas 8 semanas (tarefas concluídas)
                </span>
                <div className="flex items-end gap-1.5 h-16 pt-1">
                  {eightWeekSeries.map((w, i) => (
                    <div key={w.weekStart} className="flex-1 flex flex-col items-center gap-1" title={`Semana de ${w.weekStart}: ${w.count} concluídas`}>
                      <div
                        className={`w-full rounded-t ${i === 7 ? 'bg-indigo-600' : 'bg-indigo-200 dark:bg-indigo-900/60'}`}
                        style={{ height: `${Math.max(4, (w.count / eightWeekMax) * 48)}px` }}
                      />
                      <span className="text-[11px] text-zinc-400 dark:text-zinc-600 font-mono">{w.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* F8: bem-estar semanal (waterIntake/mood) */}
              {(avgWaterIntake !== null || dominantMood) && (
                <div className="flex items-center gap-4 pt-3 border-t border-gray-200 dark:border-zinc-800/80">
                  <span className="text-[11px] font-bold text-zinc-500 font-mono uppercase tracking-wider">
                    Bem-estar da semana
                  </span>
                  {avgWaterIntake !== null && (
                    <span className="text-xs text-zinc-700 dark:text-zinc-300">
                      💧 {avgWaterIntake} copos/dia (média)
                    </span>
                  )}
                  {dominantMood && (
                    <span className="text-xs text-zinc-700 dark:text-zinc-300">
                      {MOOD_LABEL[dominantMood] || dominantMood}
                    </span>
                  )}
                </div>
              )}

              {/* Tasks pending stats */}
              <div className="space-y-2 pt-3 border-t border-gray-200 dark:border-zinc-800/80">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                    {pendingTasksThisWeek.length} tarefas pendentes da semana:
                  </span>
                </div>
                <div className="pl-3.5 space-y-1 max-h-[100px] overflow-y-auto">
                  {pendingTasksThisWeek.map((t) => (
                    <p key={t.id} className="text-xs text-zinc-550 dark:text-zinc-450 truncate">
                      • {t.title}
                    </p>
                  ))}
                  {pendingTasksThisWeek.length === 0 && (
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 italic">Nenhuma tarefa pendente para esta semana!</p>
                  )}
                </div>
              </div>

              {/* Advanced goals stats */}
              <div className="space-y-2 pt-3 border-t border-gray-200 dark:border-zinc-800/80">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                  <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                    {advancedGoals.length} objetivos estratégicos em evolução:
                  </span>
                </div>
                <div className="pl-3.5 space-y-1">
                  {advancedGoals.map((g) => (
                    <p key={g.id} className="text-xs text-zinc-550 dark:text-zinc-450">
                      • {g.title} ({g.progress}% de progresso)
                    </p>
                  ))}
                  {advancedGoals.length === 0 && (
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 italic">Nenhum objetivo atualizado.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Reflection Inputs Column */}
            <form onSubmit={handleSaveReview} className="space-y-4">

              {/* AI Draft Suggestion Button */}
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-zinc-950/60 dark:to-zinc-900/40 border border-indigo-100/40 dark:border-zinc-800 p-3.5 rounded-lg flex flex-col gap-3 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-500 animate-pulse" />
                      Rascunho Inteligente IA
                    </h4>
                    <p className="text-[11px] text-zinc-550 dark:text-zinc-400 font-mono">
                      Gere aprendizados e sugestões de focos com base em tarefas, metas e hábitos reais.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateAIDraft}
                    disabled={isGeneratingDraft}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-650 hover:bg-indigo-700 disabled:opacity-50 text-white text-[11px] font-bold uppercase tracking-wider rounded-md transition-colors cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    {isGeneratingDraft ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Gerando...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>Gerar com IA</span>
                      </>
                    )}
                  </button>
                </div>
                {draftError && (
                  <p className="text-[11px] font-mono font-bold text-red-600 dark:text-red-400">
                    ⚠️ {draftError}
                  </p>
                )}
              </div>

              {/* Lessons Learned */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block">
                  Principais Aprendizados e Insights *
                </label>
                <textarea
                  id="review-lessons-input"
                  required
                  rows={3}
                  value={lessonsLearned}
                  onChange={(e) => setLessonsLearned(e.target.value)}
                  placeholder="Ex: percebi que focar de manhã rende o dobro... ou preciso dormir 8h para treinar melhor..."
                  className="w-full px-3 py-2 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                />
              </div>

              {/* Wellbeing score */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block">
                  Nota de Bem-estar / Energia da Semana
                </label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((score) => (
                    <button
                      key={score}
                      id={`wellbeing-score-btn-${score}`}
                      type="button"
                      onClick={() => setWellbeingScore(score)}
                      className={`w-9 h-9 rounded-md border text-xs font-bold transition-all focus:outline-none cursor-pointer ${wellbeingScore === score
                        ? 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-600 dark:text-white shadow-sm'
                        : 'border-zinc-200 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/30 text-zinc-600 dark:text-zinc-400'
                        }`}
                    >
                      {score}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-zinc-400 font-mono mt-1 block">
                  {wellbeingScore === 1 ? '⚡ Extremamente esgotado' : wellbeingScore === 2 ? '⚡ Cansado e desfocado' : wellbeingScore === 3 ? '⚡ Estável e produtivo' : wellbeingScore === 4 ? '⚡ Altamente focado e equilibrado' : '⚡ Máxima performance e saúde'}
                </span>
              </div>

              {/* Next week priorities */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block">
                  Principais Focos para a Próxima Semana
                </label>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <input
                      id="review-next-p1"
                      type="text"
                      required
                      value={p1.text}
                      onChange={(e) => setP1(prev => ({ ...prev, text: e.target.value }))}
                      placeholder="Foco prioritário 1 *"
                      className="flex-1 px-3 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <select
                      value={p1.taskId || ''}
                      onChange={(e) => handleLinkFocusTask(setP1, e.target.value)}
                      title="Vincular a uma tarefa"
                      className="shrink-0 w-9 px-1 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-[11px] text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="">🔗</option>
                      {pendingTasksForFocus.map(t => (
                        <option key={t.id} value={t.id}>{t.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="review-next-p2"
                      type="text"
                      value={p2.text}
                      onChange={(e) => setP2(prev => ({ ...prev, text: e.target.value }))}
                      placeholder="Foco prioritário 2 (opcional)"
                      className="flex-1 px-3 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <select
                      value={p2.taskId || ''}
                      onChange={(e) => handleLinkFocusTask(setP2, e.target.value)}
                      title="Vincular a uma tarefa"
                      className="shrink-0 w-9 px-1 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-[11px] text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="">🔗</option>
                      {pendingTasksForFocus.map(t => (
                        <option key={t.id} value={t.id}>{t.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="review-next-p3"
                      type="text"
                      value={p3.text}
                      onChange={(e) => setP3(prev => ({ ...prev, text: e.target.value }))}
                      placeholder="Foco prioritário 3 (opcional)"
                      className="flex-1 px-3 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <select
                      value={p3.taskId || ''}
                      onChange={(e) => handleLinkFocusTask(setP3, e.target.value)}
                      title="Vincular a uma tarefa"
                      className="shrink-0 w-9 px-1 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-[11px] text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="">🔗</option>
                      {pendingTasksForFocus.map(t => (
                        <option key={t.id} value={t.id}>{t.title}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Save actions */}
              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreatingNew(false)}
                  className="px-3 py-1.5 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-md text-xs font-semibold text-zinc-600 dark:text-zinc-400 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  id="submit-review-form"
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-xs font-semibold cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Salvar Revisão
                </button>
              </div>

            </form>

          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Left panel: past reviews sidebar (span 4) */}
          <div className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
              Histórico de Revisões ({reviews.length})
            </h3>

            <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
              {reviews.map((r) => {
                const isActive = r.id === activeReviewId;
                return (
                  <button
                    key={r.id}
                    id={`past-review-item-${r.id}`}
                    onClick={() => setActiveReviewId(r.id)}
                    className={`w-full text-left p-2.5 rounded-md text-xs transition-all flex items-center justify-between gap-2 cursor-pointer ${isActive
                      ? 'bg-indigo-600 text-white font-semibold'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-[#F8F9FA] dark:hover:bg-zinc-800/50'
                      }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Semana {r.weekStartDate.split('-')[2]}/{r.weekStartDate.split('-')[1]} a {r.weekEndDate.split('-')[2]}/{r.weekEndDate.split('-')[1]}</span>
                    </div>
                    <span className={`text-[11px] font-semibold font-mono px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'}`}>
                      Score: {r.wellbeingScore}/5
                    </span>
                  </button>
                );
              })}

              {reviews.length === 0 && (
                <p className="text-xs text-zinc-400 py-6 text-center italic">Nenhuma revisão cadastrada ainda.</p>
              )}
            </div>
          </div>

          {/* Right panel: Active review display (span 8) */}
          <div className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5 shadow-sm">
            {activeReview ? (
              <div className="space-y-6">

                {/* Active review header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800 gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-950 dark:text-white leading-tight">
                      Relatório de Planejamento e Revisão Semanal
                    </h3>
                    <p className="text-[11px] text-zinc-500 font-mono mt-1">
                      Período de {activeReview.weekStartDate} até {activeReview.weekEndDate}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 bg-indigo-50/50 dark:bg-indigo-950/20 px-3 py-1 rounded-md border border-indigo-100 dark:border-indigo-950/30 shrink-0">
                    <ThumbsUp className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span className="text-xs font-bold text-indigo-900 dark:text-indigo-300 font-sans">
                      Energia Geral: {activeReview.wellbeingScore}/5
                    </span>
                  </div>
                </div>

                {/* Grid items */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  {/* Highlights */}
                  <div className="space-y-2 bg-emerald-50/10 dark:bg-emerald-950/10 p-3 rounded-md border border-emerald-100 dark:border-emerald-900/20">
                    <div className="flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-450" />
                      <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-300 uppercase tracking-wider font-sans">
                        Conquistas e Concluídos
                      </h4>
                    </div>
                    <ul className="space-y-1 pl-1">
                      {activeReview.completedHighlights && activeReview.completedHighlights.length > 0 ? (
                        activeReview.completedHighlights.map((item, idx) => (
                          <li key={idx} className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed font-medium">
                            ✓ {item}
                          </li>
                        ))
                      ) : (
                        <p className="text-xs text-zinc-400 italic">Nenhum item marcado.</p>
                      )}
                    </ul>
                  </div>

                  {/* Pending items */}
                  <div className="space-y-2 bg-[#F8F9FA] dark:bg-zinc-950/30 p-3 rounded-md border border-gray-200 dark:border-zinc-800/80">
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-zinc-500" />
                      <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider font-sans">
                        Pendências e Adiados
                      </h4>
                    </div>
                    <ul className="space-y-1 pl-1">
                      {activeReview.pendingItems && activeReview.pendingItems.length > 0 ? (
                        activeReview.pendingItems.map((item, idx) => (
                          <li key={idx} className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                            • {item}
                          </li>
                        ))
                      ) : (
                        <p className="text-xs text-zinc-400 italic">Sem pendências para reportar.</p>
                      )}
                    </ul>
                    {/* Carry-over: move pending tasks to next week */}
                    {activeReview.pendingItems && activeReview.pendingItems.length > 0 && setTasks && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextWeek = getWeekBounds(1);
                          const daysToAdd = Math.ceil((new Date(nextWeek.start + 'T12:00:00').getTime() - new Date().getTime()) / 86400000);
                          setTasks(prev => prev.map(t => {
                            if (t.status !== 'completed' && activeReview.pendingItems?.includes(t.title)) {
                              const newDate = new Date();
                              newDate.setDate(newDate.getDate() + Math.max(1, daysToAdd));
                              return { ...t, dueDate: toLocalDateStr(newDate) };
                            }
                            return t;
                          }));
                        }}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                        title="Move todas as tarefas pendentes desta revisão para a próxima semana"
                      >
                        <RefreshCw className="w-3 h-3" /> Mover pendentes para próxima semana
                      </button>
                    )}
                  </div>

                </div>

                {/* Lessons learned */}
                <div className="space-y-2 p-4 bg-[#F8F9FA] dark:bg-zinc-950/40 rounded-md border border-gray-200 dark:border-zinc-800">
                  <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider font-sans">
                    Lições Aprendidas e Retrospectiva
                  </h4>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed italic">
                    "{activeReview.lessonsLearned}"
                  </p>
                </div>

                {/* Next week strategic focuses & A4: Check de focos da revisão anterior */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
                    Planejamento Estratégico Próxima Semana
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {activeReview.focusNextWeek && activeReview.focusNextWeek.map((focus, idx) => {
                      const linkedTask = focus.taskId ? tasks.find(t => t.id === focus.taskId) : null;
                      const isCompleted = linkedTask?.status === 'completed';
                      return (
                        <div
                          key={idx}
                          className={`p-3 border rounded-md text-center transition-all ${isCompleted
                            ? 'bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/40'
                            : 'bg-[#F8F9FA] dark:bg-zinc-950 border-gray-200 dark:border-zinc-800'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-[11px] text-zinc-400 font-mono font-bold uppercase">
                              FOCO {idx + 1}{focus.taskId ? ' 🔗' : ''}
                            </span>
                            {linkedTask && (
                              <span className={`text-[11px] font-mono font-bold px-1 rounded ${isCompleted
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                                : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                                }`}>
                                {isCompleted ? 'Cumprido ✓' : 'Pendente'}
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 leading-snug">{focus.text}</span>
                          {/* Create task from focus if not linked to an existing task */}
                          {!focus.taskId && setTasks && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextWeek = getWeekBounds(1);
                                setTasks(prev => [...prev, {
                                  id: 't_rev_' + Math.random().toString(36).substr(2, 9),
                                  title: focus.text,
                                  priority: 'high' as const,
                                  status: 'todo' as const,
                                  dueDate: nextWeek.start,
                                  category: 'Pessoal' as const,
                                  createdAt: new Date().toISOString(),
                                }]);
                              }}
                              className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                              title="Cria uma tarefa com este foco para a próxima semana"
                            >
                              <Plus className="w-3 h-3" /> Criar tarefa
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            ) : (
              <div className="py-20 text-center text-zinc-400 dark:text-zinc-500">
                <ClipboardCheck className="w-12 h-12 mx-auto stroke-1 text-zinc-300 dark:text-zinc-700 mb-2" />
                <p className="text-xs">Inicie uma nova revisão no botão do topo ou selecione uma existente no histórico ao lado.</p>
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
