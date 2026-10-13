/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Flame,
  CalendarDays,
  CheckCircle2,
  X,
  Sparkles,
  BarChart4
} from 'lucide-react';
import { Habit, Category, Goal, HabitStatus } from '../types';
import HabitHeatmap from './HabitHeatmap';
import { todayLocalStr } from '../data/dateUtils';
import { prefs } from '../data/repository';
import ConfirmDialog from './ConfirmDialog';
import EmptyState from './EmptyState';

interface HabitsViewProps {
  habits: Habit[];
  setHabits: React.Dispatch<React.SetStateAction<Habit[]>>;
  toggleHabitForDate: (id: string, date: string) => void;
  goals?: Goal[];
}

export default function HabitsView({
  habits,
  setHabits,
  toggleHabitForDate,
  goals = [],
}: HabitsViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deletingHabitId, setDeletingHabitId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('Saúde');
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');
  const [weeklyTarget, setWeeklyTarget] = useState(5);
  const [goalId, setGoalId] = useState<string>('');
  // A2 — hábitos quantitativos e dias de descanso
  const [targetPerDay, setTargetPerDay] = useState<number>(0);
  const [unit, setUnit] = useState<string>('');
  const [restDays, setRestDays] = useState<number[]>([]);
  const [expandedHeatmaps, setExpandedHeatmaps] = useState<Record<string, boolean>>({});
  const [habitStatusFilter, setHabitStatusFilter] = useState<HabitStatus | 'all'>('active');

  // Define current week dates dynamically (Monday to Sunday around the real today)
  const getWeekDays = () => {
    const days = [];
    const today = new Date();
    const currentDay = today.getDay();
    const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;

    const monday = new Date(today);
    monday.setDate(today.getDate() + distanceToMonday);

    const weekdayNames = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

    for (let i = 0; i < 7; i++) {
      const dayDate = new Date(monday);
      dayDate.setDate(monday.getDate() + i);
      const year = dayDate.getFullYear();
      const month = String(dayDate.getMonth() + 1).padStart(2, '0');
      const dayVal = String(dayDate.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${dayVal}`;
      days.push({
        name: weekdayNames[i],
        dateStr,
        label: String(dayDate.getDate())
      });
    }
    return days;
  };

  const currentWeekDays = getWeekDays();

  const handleOpenModal = () => {
    setTitle('');
    setCategory('Saúde');
    setFrequency('daily');
    setWeeklyTarget(5);
    setGoalId('');
    setTargetPerDay(0);
    setUnit('');
    setRestDays([]);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newHabit: Habit = {
      id: 'h_' + Math.random().toString(36).substr(2, 9),
      title: title.trim(),
      category,
      streak: 0,
      history: [],
      frequency,
      weeklyTarget,
      goalId: goalId || undefined,
      targetPerDay: targetPerDay > 0 ? targetPerDay : undefined,
      unit: unit.trim() || undefined,
      restDays: restDays.length > 0 ? restDays : undefined,
    };

    setHabits([...habits, newHabit]);
    handleCloseModal();
  };

  const handleDeleteHabit = (id: string) => {
    setDeletingHabitId(id);
  };

  // Helper to check if habit completed on a specific day
  const isCompleted = (habit: Habit, dateStr: string) => {
    return habit.history.includes(dateStr);
  };

  // Calculate consistency of habit for current week
  const getWeeklyConsistency = (habit: Habit) => {
    const completionsThisWeek = currentWeekDays.filter(day => habit.history.includes(day.dateStr)).length;
    if (habit.frequency === 'weekly') {
      return completionsThisWeek >= habit.weeklyTarget ? 100 : Math.round((completionsThisWeek / habit.weeklyTarget) * 100);
    }
    // M-02 fix: Hábitos diários comparam sempre com 7 dias na semana
    const target = 7;
    return Math.round(Math.min((completionsThisWeek / target) * 100, 100));
  };

  return (
    <div className="space-y-6">

      {/* 1. Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-ink-strong leading-none">
            Rastreador de Hábitos Diários e Semanais
          </h2>
          <p className="text-xs text-ink-muted mt-1.5">
            Mapeie sua consistência. Clique nos dias da semana para registrar seu progresso instantaneamente.
          </p>
        </div>

        <button
          id="btn-new-habit"
          onClick={handleOpenModal}
          className="btn btn-sm btn-primary self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Novo Hábito
        </button>
      </div>

      {/* 2. Visual Week Banner */}
      <div className="bg-surface-sunken border border-default rounded-lg p-3 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-surface rounded-md text-primary border border-default shrink-0">
            <CalendarDays className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-ink-strong">Semana de Monitoramento</h3>
            <p className="text-micro text-ink-muted font-mono mt-0.5">
              {currentWeekDays[0]?.dateStr.split('-').reverse().join('/')} a {currentWeekDays[6]?.dateStr.split('-').reverse().join('/')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs text-ink-muted">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-primary-graphic inline-block" />
            <span>Hoje ({new Date().toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric' })})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-success fill-[var(--color-success)]/10" />
            <span>Hábitos Ativos: {habits.filter(h => (h.habitStatus ?? 'active') === 'active').length}</span>
          </div>
        </div>

        {/* Status filter tabs */}
        <div className="flex bg-surface-sunken p-0.5 rounded-md border border-default gap-0.5 self-start">
          {(['all', 'active', 'paused', 'archived'] as const).map(s => (
            <button
              key={s}
              onClick={() => setHabitStatusFilter(s)}
              className={`px-2.5 py-1 rounded text-micro font-bold transition-all ${habitStatusFilter === s
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-ink-muted hover-text-ink-strong'
                }`}
            >
              {s === 'all' ? 'Todas' : s === 'active' ? 'Ativas' : s === 'paused' ? 'Pausadas' : 'Arquivadas'}
            </button>
          ))}
        </div>
      </div>

      {/* Consolidated Heatmap of All Habits */}
      {habits.length > 0 && (
        <HabitHeatmap
          history={habits.flatMap(h => h.history)}
          title="Mapa de Consistência Consolidado (Todos os Hábitos)"
          colorClass="indigo"
        />
      )}

      {/* 3. Habit Grid Cards */}
      {habitStatusFilter !== 'all' && (
        <div className="flex items-center gap-2 text-micro text-ink-muted font-mono">
          <span className="font-bold">Filtrando:</span>
          <span>{habitStatusFilter === 'active' ? 'Ativos' : habitStatusFilter === 'paused' ? 'Pausados' : 'Arquivados'}</span>
          <span className="text-ink-soft">•</span>
          <span>{habits.filter(h => (h.habitStatus ?? 'active') === habitStatusFilter).length} hábitos</span>
        </div>
      )}
      <div className="space-y-4">
        {habits.length > 0 ? (
          habits
            .filter(h => habitStatusFilter === 'all' || (h.habitStatus ?? 'active') === habitStatusFilter)
            .map((habit) => {
              const consistency = getWeeklyConsistency(habit);
              const completionsThisWeek = currentWeekDays.filter(day => habit.history.includes(day.dateStr)).length;
              const showHeatmap = !!expandedHeatmaps[habit.id];

              return (
                <div
                  key={habit.id}
                  className="bg-surface border border-default rounded-lg p-3.5 shadow-sm space-y-4"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                    {/* Col 1: Title and Category (span 4) */}
                    <div className="lg:col-span-4 min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-micro font-bold text-ink-muted font-mono uppercase tracking-wider">
                        <span>{habit.category} • {habit.frequency === 'daily' ? 'Diário' : 'Semanal'}</span>
                        {habit.habitStatus && habit.habitStatus !== 'active' && (
                          <span className={`px-1 py-0.5 rounded text-micro font-bold ${habit.habitStatus === 'paused'
                            ? 'bg-warning-soft text-warning'
                            : 'bg-surface-sunken text-ink-muted'
                            }`}>
                            {habit.habitStatus === 'paused' ? '⏸ Pausado' : '📁 Arquivado'}
                          </span>
                        )}
                      </span>
                      <h3 className="text-sm font-bold text-ink-strong mt-1 leading-tight truncate">
                        {habit.title}
                      </h3>

                      {/* Streak banner */}
                      <div className="flex items-center gap-4 mt-2">
                        {(() => {
                          const isMilestone = habit.streak > 0 && ([3, 7, 14, 21, 30, 45, 60, 90, 100, 365].includes(habit.streak) || (habit.streak > 30 && habit.streak % 30 === 0));
                          return (
                            <span className="badge badge-warning inline-flex">
                              <Flame className="w-3.5 h-3.5 fill-[var(--color-warning)] stroke-[var(--color-warning)]" />
                              <span className="tabular-nums">{habit.streak} dias de sequência</span>
                              {isMilestone && (
                                <span className="absolute -top-0.5 -right-0.5 flex h-1.5 w-1.5">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-warning opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-warning pulse-dot"></span>
                                </span>
                              )}
                            </span>
                          );
                        })()}
                        <span className="text-micro text-ink-soft font-mono font-bold">
                          Meta: <span className="tabular-nums">{habit.weeklyTarget}</span>x/sem
                        </span>
                      </div>
                    </div>

                    {/* Col 2: 7 Days Checkboxes Grid (span 5) */}
                    <div className="lg:col-span-5 flex justify-between items-center bg-surface-sunken p-2.5 rounded-lg border border-default">
                      {currentWeekDays.map((day) => {
                        const done = isCompleted(habit, day.dateStr);
                        const isToday = day.dateStr === todayLocalStr();
                        return (
                          <button
                            key={day.dateStr}
                            id={`habit-cell-${habit.id}-${day.dateStr}`}
                            onClick={() => toggleHabitForDate(habit.id, day.dateStr)}
                            className={`flex flex-col items-center p-1 rounded transition-all cursor-pointer ${isToday
                              ? 'ring-1 ring-[color:var(--color-primary)] bg-primary-soft'
                              : 'hover-bg-sunken'
                              }`}
                          >
                            <span className="text-micro text-ink-muted font-bold mb-1 uppercase font-mono leading-none">
                              {day.name}
                            </span>

                            <div className={`w-7 h-7 rounded-md flex items-center justify-center font-bold text-xs transition-all border ${done
                              ? 'bg-success-soft border-success text-success shadow-xs'
                              : 'border-strong hover-border-primary text-ink-muted bg-surface'
                              }`}>
                              {done ? '✓' : day.label}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Col 3: Metrics / Deletion (span 3) */}
                    <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-3 border-t lg:border-t-0 pt-3 lg:pt-0 border-soft">

                      {/* Consistency Progress Gauge */}
                      <div className="flex flex-col items-end flex-1 lg:flex-initial">
                        <div className="flex items-center gap-1 text-micro text-ink-soft font-mono mb-1 leading-none font-bold">
                          <BarChart4 className="w-3.5 h-3.5" />
                          <span>
                            <span className="tabular-nums">{completionsThisWeek}</span> de <span className="tabular-nums">{habit.weeklyTarget}</span> (<span className="tabular-nums">{consistency}%</span>)
                          </span>
                        </div>
                        <div className="w-32 bg-surface-sunken h-1.5 rounded-full relative">
                          <div
                            className="bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-success)] h-full transition-all duration-300 relative rounded-full"
                            style={{ width: `${consistency}%` }}
                          >
                            {consistency > 0 && (
                              <div
                                className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-success rounded-full"
                                style={{ boxShadow: '0 0 8px 3px color-mix(in srgb, var(--color-primary) 55%, transparent)' }}
                              />
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setExpandedHeatmaps(prev => ({ ...prev, [habit.id]: !prev[habit.id] }))}
                          className={`p-1.5 rounded-md border transition-all text-ink-muted hover-text-ink-strong cursor-pointer ${showHeatmap
                            ? 'border-[color:var(--color-primary)]/30 bg-primary-soft text-primary'
                            : 'border-default hover-bg-sunken'
                            }`}
                          title="Ver mapa de consistência detalhado"
                        >
                          <CalendarDays className="w-4 h-4" />
                        </button>

                        {(habit.habitStatus ?? 'active') === 'active' ? (
                          <button
                            onClick={() => setHabits(habits.map(h => h.id === habit.id ? { ...h, habitStatus: 'paused' } : h))}
                            className="p-1.5 rounded-md hover-bg-sunken text-ink-soft hover:text-[color:var(--color-warning-ink)] transition-colors cursor-pointer"
                            title="Pausar Hábito"
                          >
                            <span className="text-xs font-bold">⏸</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => setHabits(habits.map(h => h.id === habit.id ? { ...h, habitStatus: 'active' } : h))}
                            className="p-1.5 rounded-md hover-bg-sunken text-ink-soft hover-text-success transition-colors cursor-pointer"
                            title={habit.habitStatus === 'paused' ? 'Reativar' : 'Restaurar'}
                          >
                            <span className="text-xs font-bold">{habit.habitStatus === 'paused' ? '▶' : '↩'}</span>
                          </button>
                        )}
                        <button
                          id={`delete-habit-btn-${habit.id}`}
                          onClick={() => handleDeleteHabit(habit.id)}
                          className="p-1.5 rounded-md hover-bg-sunken text-ink-soft hover-text-error transition-colors cursor-pointer"
                          title="Excluir Hábito"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </div>

                    </div>
                  </div>

                  {showHeatmap && (
                    <div className="pt-3 border-t border-soft">
                      <HabitHeatmap
                        history={habit.history}
                        title={`Mapa de Consistência Anual para "${habit.title}"`}
                        colorClass="emerald"
                      />
                    </div>
                  )}
                </div>
              );
            })
        ) : (
          <EmptyState
            icon={Flame}
            title="Nenhum hábito ainda"
            subtitle="Adiciona o teu primeiro hábito e começa a medir a tua consistência semanal."
            actionLabel="+ Novo Hábito"
            onAction={() => setIsModalOpen(true)}
          />
        )}
      </div>

      {/* 4. Habit Creation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-overlay backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-default rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">

            {/* Modal Header */}
            <div className="h-14 px-6 border-b border-soft flex items-center justify-between">
              <h3 className="font-semibold text-sm text-ink-strong">
                Cadastrar Novo Hábito
              </h3>
              <button aria-label="Fechar"
                onClick={handleCloseModal}
                className="p-1 rounded-md hover-bg-sunken text-ink-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">

              {/* Title */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-ink">
                  Nome do Hábito *
                </label>
                <input
                  id="habit-title-input"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Ler 15 páginas, Meditar, Beber água..."
                  className="input w-full"
                />
              </div>

              {/* Category */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-ink">
                  Categoria
                </label>
                <select
                  id="habit-category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                  className="select w-full"
                >
                  <option value="Saúde">Saúde</option>
                  <option value="Trabalho">Trabalho</option>
                  <option value="Pessoal">Pessoal</option>
                  <option value="Finanças">Finanças</option>
                  <option value="Estudos">Estudos</option>
                </select>
              </div>

              {/* Freq and Targets */}
              <div className="grid grid-cols-2 gap-4">

                {/* Freq */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">
                    Frequência
                  </label>
                  <select
                    id="habit-freq-select"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as any)}
                    className="select w-full"
                  >
                    <option value="daily">Diário</option>
                    <option value="weekly">Semanal</option>
                  </select>
                </div>

                {/* Target */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">
                    Meta de Dias/Semana
                  </label>
                  <input
                    id="habit-target-input"
                    type="number"
                    min={1}
                    max={7}
                    value={weeklyTarget}
                    onChange={(e) => setWeeklyTarget(parseInt(e.target.value) || 5)}
                    className="input w-full"
                  />
                </div>

              </div>

              {/* A2 — Hábito Quantitativo */}
              <div className="space-y-2 pt-2 border-t border-soft">
                <label className="text-xs font-semibold text-ink">
                  Meta Quantitativa (Opcional)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="habits-view-meta-dia" className="text-micro font-semibold text-ink-muted">Meta/Dia</label>
                    <input id="habits-view-meta-dia"
                      type="number"
                      min={0}
                      value={targetPerDay}
                      onChange={(e) => setTargetPerDay(Math.max(0, Number(e.target.value)))}
                      placeholder="0"
                      className="input w-full"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="habits-view-unidade" className="text-micro font-semibold text-ink-muted">Unidade</label>
                    <input id="habits-view-unidade"
                      type="text"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      placeholder="copos, min, km"
                      className="input w-full"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-micro font-semibold text-ink-muted">Descanso</label>
                    <div className="flex flex-wrap gap-0.5">
                      {[
                        { day: 6, label: 'S' },
                        { day: 0, label: 'D' },
                      ].map(({ day, label }) => {
                        const active = restDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => setRestDays(active ? restDays.filter(d => d !== day) : [...restDays, day])}
                            className={`w-7 h-6 rounded text-micro font-bold transition-all ${active
                              ? 'bg-warning-soft text-warning'
                              : 'bg-surface-sunken text-ink-soft hover-bg-border'
                              }`}
                            title={day === 0 ? 'Domingo' : 'Sábado'}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <p className="text-micro text-ink-soft">
                  {targetPerDay > 0 && unit ? `${targetPerDay} ${unit}/dia` : 'Deixa 0 para hábito binário (feito/não).'} • Dias de descanso não contam como falha.
                </p>
              </div>

              {/* B4: Linked Goal Selector */}
              {goals.length > 0 && (
                <div className="space-y-1">
                  <label htmlFor="habits-view-meta-estrategica-vinculada-opc" className="text-xs font-semibold text-ink">
                    Meta Estratégica Vinculada (Opcional)
                  </label>
                  <select id="habits-view-meta-estrategica-vinculada-opc"
                    value={goalId}
                    onChange={(e) => setGoalId(e.target.value)}
                    className="select w-full"
                  >
                    <option value="">Nenhuma meta vinculada</option>
                    {goals.map(g => (
                      <option key={g.id} value={g.id}>{g.title}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Form Actions */}
              <div className="pt-4 border-t border-soft flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="btn btn-sm btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  id="habit-form-submit"
                  type="submit"
                  className="btn btn-sm btn-primary"
                >
                  Rastrear Hábito
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Modal de confirmação de exclusão */}
      <ConfirmDialog
        open={!!deletingHabitId}
        title="Excluir Hábito"
        message="Deseja realmente remover este hábito do seu rastreador? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        variant="danger"
        onConfirm={() => {
          if (deletingHabitId) {
            setHabits(habits.filter(h => h.id !== deletingHabitId));
            prefs.clearHabitInsightsCache();
          }
          setDeletingHabitId(null);
        }}
        onCancel={() => setDeletingHabitId(null)}
      />
    </div>
  );
}
