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
      const response = await fetch('/api/gemini/generate-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
          <h2 className="text-lg font-bold text-ink-strong leading-none">
            Revisão Semanal e Planejamento Estratégico
          </h2>
          <p className="text-xs text-ink-muted mt-1.5">
            Analise de forma analítica o seu progresso da semana, avalie seu bem-estar e planeje a próxima semana.
          </p>
        </div>

        {!isCreatingNew && (
          <button
            id="btn-start-review"
            onClick={startNewReview}
            className="btn btn-sm btn-primary self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Iniciar Nova Revisão
          </button>
        )}
      </div>

      {/* 2. Review Form or Review List Display */}
      {isCreatingNew ? (
        <div className="bg-surface border border-default rounded-lg p-5 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-strong">
            <div className="flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-primary shrink-0" />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWeekOffset(prev => prev - 1)}
                  className="btn btn-sm btn-secondary"
                  title="Semana anterior"
                >
                  ◀
                </button>
                <h3 className="text-xs font-bold text-ink uppercase tracking-wider font-sans">
                  {(() => { const b = getWeekBounds(weekOffset); return `Retrospectiva Semanal (${b.start.slice(8)}/${b.start.slice(5, 7)} - ${b.end.slice(8)}/${b.end.slice(5, 7)})`; })()}
                </h3>
                <button
                  type="button"
                  onClick={() => setWeekOffset(prev => Math.min(0, prev + 1))}
                  disabled={weekOffset >= 0}
                  className="btn btn-sm btn-secondary"
                  title="Próxima semana"
                >
                  ▶
                </button>
              </div>
            </div>

            <button aria-label="Cancelar nova revisão"
              onClick={() => setIsCreatingNew(false)}
              className="p-1 rounded hover-bg-sunken text-ink-soft hover-text-ink"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Automatic Stats column */}
            <div className="space-y-4 bg-surface-sunken p-4 rounded-lg border border-default">
              <h4 className="text-micro font-bold text-ink-muted font-mono uppercase tracking-wider mb-2">
                Estatísticas Automatizadas da Semana
              </h4>

              {/* Tasks completed stats + A3 Week-over-week Diff */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-success" />
                    <span className="text-xs font-bold text-ink">
                      {completedTasksThisWeek.length} tarefas concluídas nesta semana:
                    </span>
                  </div>
                  {/* A3: Comparação com a semana anterior */}
                  <span className={`text-micro font-mono font-bold px-1.5 py-0.5 rounded ${taskCountDiff >= 0
                    ? 'bg-success-soft text-success'
                    : 'bg-warning-soft text-warning'
                    }`}>
                    {taskCountDiff >= 0 ? `+${taskCountDiff}` : taskCountDiff} ({taskDiffPercent >= 0 ? `+${taskDiffPercent}%` : `${taskDiffPercent}%`} vs semana passada)
                  </span>
                </div>
                <div className="pl-3.5 space-y-1 max-h-[140px] overflow-y-auto">
                  {completedTasksThisWeek.map((t) => (
                    <p key={t.id} className="text-xs text-ink truncate">
                      • {t.title}
                    </p>
                  ))}
                  {completedTasksThisWeek.length === 0 && (
                    <p className="text-xs text-ink-soft italic">Nenhuma tarefa concluída nesta semana ainda.</p>
                  )}
                </div>
              </div>

              {/* A3: série histórica de 8 semanas */}
              <div className="space-y-1.5 pt-3 border-t border-default">
                <span className="text-micro font-bold text-ink-muted font-mono uppercase tracking-wider">
                  Últimas 8 semanas (tarefas concluídas)
                </span>
                <div className="flex items-end gap-1.5 h-16 pt-1">
                  {eightWeekSeries.map((w, i) => (
                    <div key={w.weekStart} className="flex-1 flex flex-col items-center gap-1" title={`Semana de ${w.weekStart}: ${w.count} concluídas`}>
                      <div
                        className={`w-full rounded-t ${i === 7 ? 'bg-primary' : 'bg-primary-soft'}`}
                        style={{ height: `${Math.max(4, (w.count / eightWeekMax) * 48)}px` }}
                      />
                      <span className="text-micro text-ink-soft font-mono">{w.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* F8: bem-estar semanal (waterIntake/mood) */}
              {(avgWaterIntake !== null || dominantMood) && (
                <div className="flex items-center gap-4 pt-3 border-t border-default">
                  <span className="text-micro font-bold text-ink-muted font-mono uppercase tracking-wider">
                    Bem-estar da semana
                  </span>
                  {avgWaterIntake !== null && (
                    <span className="text-xs text-ink">
                      💧 {avgWaterIntake} copos/dia (média)
                    </span>
                  )}
                  {dominantMood && (
                    <span className="text-xs text-ink">
                      {MOOD_LABEL[dominantMood] || dominantMood}
                    </span>
                  )}
                </div>
              )}

              {/* Tasks pending stats */}
              <div className="space-y-2 pt-3 border-t border-default">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-error" />
                  <span className="text-xs font-bold text-ink">
                    {pendingTasksThisWeek.length} tarefas pendentes da semana:
                  </span>
                </div>
                <div className="pl-3.5 space-y-1 max-h-[100px] overflow-y-auto">
                  {pendingTasksThisWeek.map((t) => (
                    <p key={t.id} className="text-xs text-ink truncate">
                      • {t.title}
                    </p>
                  ))}
                  {pendingTasksThisWeek.length === 0 && (
                    <p className="text-xs text-ink-soft italic">Nenhuma tarefa pendente para esta semana!</p>
                  )}
                </div>
              </div>

              {/* Advanced goals stats */}
              <div className="space-y-2 pt-3 border-t border-default">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-graphic" />
                  <span className="text-xs font-bold text-ink">
                    {advancedGoals.length} objetivos estratégicos em evolução:
                  </span>
                </div>
                <div className="pl-3.5 space-y-1">
                  {advancedGoals.map((g) => (
                    <p key={g.id} className="text-xs text-ink">
                      • {g.title} ({g.progress}% de progresso)
                    </p>
                  ))}
                  {advancedGoals.length === 0 && (
                    <p className="text-xs text-ink-soft italic">Nenhum objetivo atualizado.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Reflection Inputs Column */}
            <form onSubmit={handleSaveReview} className="space-y-4">

              {/* AI Draft Suggestion Button */}
              <div className="bg-primary-soft border border-[color:var(--color-primary)]/40 p-3.5 rounded-lg flex flex-col gap-3 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-bold text-ink flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-warning fill-[var(--color-warning)] animate-pulse" />
                      Rascunho Inteligente IA
                    </h4>
                    <p className="text-micro text-ink font-mono">
                      Gere aprendizados e sugestões de focos com base em tarefas, metas e hábitos reais.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateAIDraft}
                    disabled={isGeneratingDraft}
                    className="btn btn-sm btn-primary self-start sm:self-auto shrink-0"
                  >
                    {isGeneratingDraft ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Gerando...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-warning" />
                        <span>Gerar com IA</span>
                      </>
                    )}
                  </button>
                </div>
                {draftError && (
                  <p className="text-micro font-mono font-bold text-error">
                    ⚠️ {draftError}
                  </p>
                )}
              </div>

              {/* Lessons Learned */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-ink block">
                  Principais Aprendizados e Insights *
                </label>
                <textarea
                  id="review-lessons-input"
                  required
                  rows={3}
                  value={lessonsLearned}
                  onChange={(e) => setLessonsLearned(e.target.value)}
                  placeholder="Ex: percebi que focar de manhã rende o dobro... ou preciso dormir 8h para treinar melhor..."
                  className="textarea w-full"
                />
              </div>

              {/* Wellbeing score */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-ink block">
                  Nota de Bem-estar / Energia da Semana
                </label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((score) => (
                    <button
                      key={score}
                      id={`wellbeing-score-btn-${score}`}
                      type="button"
                      onClick={() => setWellbeingScore(score)}
                      className={`w-9 h-9 rounded-md border text-xs font-bold transition-all cursor-pointer ${wellbeingScore === score
                        ? 'bg-primary text-on-primary border-primary shadow-sm'
                        : 'border-default bg-surface hover-bg-sunken text-ink-muted'
                        }`}
                    >
                      {score}
                    </button>
                  ))}
                </div>
                <span className="text-micro text-ink-soft font-mono mt-1 block">
                  {wellbeingScore === 1 ? '⚡ Extremamente esgotado' : wellbeingScore === 2 ? '⚡ Cansado e desfocado' : wellbeingScore === 3 ? '⚡ Estável e produtivo' : wellbeingScore === 4 ? '⚡ Altamente focado e equilibrado' : '⚡ Máxima performance e saúde'}
                </span>
              </div>

              {/* Next week priorities */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-ink block">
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
                      className="input flex-1"
                    />
                    <select aria-label="Vincular foco prioritário 1 a uma tarefa"
                      value={p1.taskId || ''}
                      onChange={(e) => handleLinkFocusTask(setP1, e.target.value)}
                      title="Vincular a uma tarefa"
                      className="select shrink-0 w-9 px-1 bg-none"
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
                      className="input flex-1"
                    />
                    <select aria-label="Vincular foco prioritário 2 a uma tarefa"
                      value={p2.taskId || ''}
                      onChange={(e) => handleLinkFocusTask(setP2, e.target.value)}
                      title="Vincular a uma tarefa"
                      className="select shrink-0 w-9 px-1 bg-none"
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
                      className="input flex-1"
                    />
                    <select aria-label="Vincular foco prioritário 3 a uma tarefa"
                      value={p3.taskId || ''}
                      onChange={(e) => handleLinkFocusTask(setP3, e.target.value)}
                      title="Vincular a uma tarefa"
                      className="select shrink-0 w-9 px-1 bg-none"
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
              <div className="pt-4 border-t border-soft flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreatingNew(false)}
                  className="btn btn-sm btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  id="submit-review-form"
                  type="submit"
                  className="btn btn-sm btn-primary"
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
          <div className="lg:col-span-4 bg-surface border border-default rounded-lg p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-ink-strong uppercase tracking-wider font-sans">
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
                      ? 'bg-primary text-on-primary font-semibold'
                      : 'text-ink hover-bg-sunken'
                      }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Semana {r.weekStartDate.split('-')[2]}/{r.weekStartDate.split('-')[1]} a {r.weekEndDate.split('-')[2]}/{r.weekEndDate.split('-')[1]}</span>
                    </div>
                    <span className={`text-micro font-semibold font-mono px-1.5 py-0.5 rounded-full ${isActive ? 'bg-[var(--color-on-primary)]/15 text-on-primary' : 'bg-surface-sunken text-ink-muted'}`}>
                      Score: {r.wellbeingScore}/5
                    </span>
                  </button>
                );
              })}

              {reviews.length === 0 && (
                <p className="text-xs text-ink-soft py-6 text-center italic">Nenhuma revisão cadastrada ainda.</p>
              )}
            </div>
          </div>

          {/* Right panel: Active review display (span 8) */}
          <div className="lg:col-span-8 bg-surface border border-default rounded-lg p-5 shadow-sm">
            {activeReview ? (
              <div className="space-y-6">

                {/* Active review header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-default gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-ink-strong leading-tight">
                      Relatório de Planejamento e Revisão Semanal
                    </h3>
                    <p className="text-micro text-ink-muted font-mono mt-1">
                      Período de {activeReview.weekStartDate} até {activeReview.weekEndDate}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 bg-primary-soft px-3 py-1 rounded-md border border-[color:var(--color-primary)]/30 shrink-0">
                    <ThumbsUp className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs font-bold text-primary font-sans">
                      Energia Geral: {activeReview.wellbeingScore}/5
                    </span>
                  </div>
                </div>

                {/* Grid items */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  {/* Highlights */}
                  <div className="space-y-2 bg-success-soft p-3 rounded-md border border-[color:var(--color-success)]/30">
                    <div className="flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-success" />
                      <h4 className="text-xs font-bold text-success uppercase tracking-wider font-sans">
                        Conquistas e Concluídos
                      </h4>
                    </div>
                    <ul className="space-y-1 pl-1">
                      {activeReview.completedHighlights && activeReview.completedHighlights.length > 0 ? (
                        activeReview.completedHighlights.map((item, idx) => (
                          <li key={idx} className="text-xs text-ink leading-relaxed font-medium">
                            ✓ {item}
                          </li>
                        ))
                      ) : (
                        <p className="text-xs text-ink-soft italic">Nenhum item marcado.</p>
                      )}
                    </ul>
                  </div>

                  {/* Pending items */}
                  <div className="space-y-2 bg-surface-sunken p-3 rounded-md border border-default">
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-ink-muted" />
                      <h4 className="text-xs font-bold text-ink uppercase tracking-wider font-sans">
                        Pendências e Adiados
                      </h4>
                    </div>
                    <ul className="space-y-1 pl-1">
                      {activeReview.pendingItems && activeReview.pendingItems.length > 0 ? (
                        activeReview.pendingItems.map((item, idx) => (
                          <li key={idx} className="text-xs text-ink-muted leading-relaxed">
                            • {item}
                          </li>
                        ))
                      ) : (
                        <p className="text-xs text-ink-soft italic">Sem pendências para reportar.</p>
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
                        className="mt-2 inline-flex items-center gap-1 text-micro font-semibold text-warning hover:underline cursor-pointer"
                        title="Move todas as tarefas pendentes desta revisão para a próxima semana"
                      >
                        <RefreshCw className="w-3 h-3" /> Mover pendentes para próxima semana
                      </button>
                    )}
                  </div>

                </div>

                {/* Lessons learned */}
                <div className="space-y-2 p-4 bg-surface-sunken rounded-md border border-default">
                  <h4 className="text-xs font-bold text-ink uppercase tracking-wider font-sans">
                    Lições Aprendidas e Retrospectiva
                  </h4>
                  <p className="text-xs text-ink-muted leading-relaxed italic">
                    "{activeReview.lessonsLearned}"
                  </p>
                </div>

                {/* Next week strategic focuses & A4: Check de focos da revisão anterior */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-ink-strong uppercase tracking-wider font-sans">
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
                            ? 'bg-success-soft border-[color:var(--color-success)]/30'
                            : 'bg-surface-sunken border-default'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-micro text-ink-soft font-mono font-bold uppercase">
                              FOCO {idx + 1}{focus.taskId ? ' 🔗' : ''}
                            </span>
                            {linkedTask && (
                              <span className={`text-micro font-mono font-bold px-1 rounded ${isCompleted
                                ? 'bg-success-soft text-success'
                                : 'bg-border text-ink'
                                }`}>
                                {isCompleted ? 'Cumprido ✓' : 'Pendente'}
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-bold text-ink leading-snug">{focus.text}</span>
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
                              className="mt-2 inline-flex items-center gap-1 text-micro font-semibold text-primary hover:underline cursor-pointer"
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
              <div className="py-20 text-center text-ink-soft">
                <ClipboardCheck className="w-12 h-12 mx-auto stroke-1 text-ink-soft mb-2" />
                <p className="text-xs">Inicie uma nova revisão no botão do topo ou selecione uma existente no histórico ao lado.</p>
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
