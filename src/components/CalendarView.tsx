/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  CheckSquare,
  Flame,
  Plus,
  Check,
  Save,
  Smile,
  Droplet,
  AlertCircle,
  FileText,
  Trash2,
  CalendarDays,
  Gauge,
  Calendar as CalendarWeek
} from 'lucide-react';
import { Task, Habit, DailyPlanning, Category, PriorityItem } from '../types';
import { todayLocalStr, toLocalDateStr } from '../data/dateUtils';
import { fetchGoogleCalendarEvents, type GoogleCalendarEvent } from '../data/repository';

interface CalendarViewProps {
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  toggleTaskStatus: (id: string) => void;
  habits: Habit[];
  toggleHabitForDate: (id: string, date: string) => void;
  currentPlanning: DailyPlanning;
  setCurrentPlanning: React.Dispatch<React.SetStateAction<DailyPlanning>>;
  onDeleteTask: (id: string) => void | Promise<void>;
}

export default function CalendarView({
  tasks,
  setTasks,
  toggleTaskStatus,
  onDeleteTask,
  habits,
  toggleHabitForDate,
  currentPlanning,
  setCurrentPlanning,
}: CalendarViewProps) {

  const todayStr = todayLocalStr();

  // Month state
  const [currentMonth, setCurrentMonth] = useState<Date>(() => new Date());
  // Active selected cell state
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);

  // Plannings dictionary (loaded from LocalStorage)
  const [plannings, setPlannings] = useState<Record<string, DailyPlanning>>(() => {
    try {
      const saved = localStorage.getItem('orga_app_plannings_dict');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error(e);
    }
    // Default fallback: load currentPlanning mapped to its date
    return {
      [currentPlanning.date]: currentPlanning
    };
  });

  // Local form states for selected date's Daily Planning
  const [mainFocus, setMainFocus] = useState('');
  const [p1, setP1] = useState<PriorityItem>({ text: '' });
  const [p2, setP2] = useState<PriorityItem>({ text: '' });
  const [p3, setP3] = useState<PriorityItem>({ text: '' });
  const [quickNotes, setQuickNotes] = useState('');
  const [waterIntake, setWaterIntake] = useState(0);
  const [mood, setMood] = useState<DailyPlanning['mood'] | null>(null);

  const [showSavedFeedback, setShowSavedFeedback] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<Category>('Trabalho');

  // Fase 2.3 — Visão de Carga de Trabalho: limite configurável de tarefas abertas por dia
  const [workloadLimit, setWorkloadLimit] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('orga_app_workload_limit');
      return saved ? parseInt(saved, 10) : 5;
    } catch (e) {
      return 5;
    }
  });

  useEffect(() => {
    localStorage.setItem('orga_app_workload_limit', String(workloadLimit));
  }, [workloadLimit]);

  // Conta apenas tarefas ainda não concluídas — carga real do dia
  const getOpenTaskCount = (dateStr: string) =>
    tasks.filter(t => t.dueDate === dateStr && t.status !== 'completed').length;

  /** Calcula workload em minutos estimados para um dia. null se nenhuma tarefa tiver estimativa. */
  const getWorkloadMinutes = (dateStr: string): number | null => {
    const tasksForDay = tasks.filter(t => t.dueDate === dateStr && t.status !== 'completed');
    const totalMin = tasksForDay.reduce((sum, t) => sum + (t.estimateMinutes || 0), 0);
    return tasksForDay.some(t => t.estimateMinutes) ? totalMin : null;
  };

  // Synchronize LocalStorage on plannings changes
  useEffect(() => {
    localStorage.setItem('orga_app_plannings_dict', JSON.stringify(plannings));
  }, [plannings]);

  // Load planning details when selected date changes
  useEffect(() => {
    const dayPlanning = plannings[selectedDateStr];
    if (dayPlanning) {
      setMainFocus(dayPlanning.mainFocus || '');
      setP1(dayPlanning.priorities?.[0] || { text: '' });
      setP2(dayPlanning.priorities?.[1] || { text: '' });
      setP3(dayPlanning.priorities?.[2] || { text: '' });
      setQuickNotes(dayPlanning.quickNotes || '');
      setWaterIntake(dayPlanning.waterIntake || 0);
      setMood(dayPlanning.mood || null);
    } else {
      // Clear form for un-planned days
      setMainFocus('');
      setP1({ text: '' });
      setP2({ text: '' });
      setP3({ text: '' });
      setQuickNotes('');
      setWaterIntake(0);
      setMood(null);
    }
  }, [selectedDateStr, plannings]);

  // Toggle entre vista mensal e semanal
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [weekOffset, setWeekOffset] = useState(0);

  // Handle month changes
  const handlePrevMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleGoToToday = () => {
    const today = new Date();
    setCurrentMonth(today);
    setWeekOffset(0);
    setSelectedDateStr(todayStr);
  };

  // Gerar células da semana atual (com offset)
  const getWeekDays = (offset: number) => {
    const today = new Date();
    today.setDate(today.getDate() + offset * 7);
    const day = today.getDay();
    const distToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(today);
    monday.setDate(today.getDate() + distToMonday);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = toLocalDateStr(d);
      days.push({ dateStr, dayLabel: d.getDate(), isCurrentMonth: true });
    }
    return days;
  };

  const goToPrevWeek = () => setWeekOffset(prev => prev - 1);
  const goToNextWeek = () => setWeekOffset(prev => prev + 1);

  // Generate calendar cells (Monday to Sunday structure)
  const getDaysInMonth = (monthDate: Date) => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();

    // First day of current month
    const firstDay = new Date(year, month, 1);
    // Day of week for first day (0 = Sunday, 1 = Monday...)
    // Adjust so week starts on Monday
    let startDayOfWeek = firstDay.getDay();
    startDayOfWeek = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1; // 0 for Monday, 6 for Sunday

    // Total days in current month
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Total days in previous month
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells = [];

    // Fill preceding days from previous month
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const prevDay = prevMonthDays - i;
      const prevMonthDate = new Date(year, month - 1, prevDay);
      const y = prevMonthDate.getFullYear();
      const m = String(prevMonthDate.getMonth() + 1).padStart(2, '0');
      const d = String(prevMonthDate.getDate()).padStart(2, '0');
      cells.push({
        dateStr: `${y}-${m}-${d}`,
        dayLabel: prevDay,
        isCurrentMonth: false,
      });
    }

    // Fill current month's days
    for (let i = 1; i <= totalDays; i++) {
      const currentDayDate = new Date(year, month, i);
      const y = currentDayDate.getFullYear();
      const m = String(currentDayDate.getMonth() + 1).padStart(2, '0');
      const d = String(currentDayDate.getDate()).padStart(2, '0');
      cells.push({
        dateStr: `${y}-${m}-${d}`,
        dayLabel: i,
        isCurrentMonth: true,
      });
    }

    // Fill subsequent days from next month to complete the row grid of 7 (multiple of 7, e.g. 35 or 42)
    const remaining = cells.length % 7;
    if (remaining > 0) {
      const daysToFill = 7 - remaining;
      for (let i = 1; i <= daysToFill; i++) {
        const nextMonthDate = new Date(year, month + 1, i);
        const y = nextMonthDate.getFullYear();
        const m = String(nextMonthDate.getMonth() + 1).padStart(2, '0');
        const d = String(nextMonthDate.getDate()).padStart(2, '0');
        cells.push({
          dateStr: `${y}-${m}-${d}`,
          dayLabel: i,
          isCurrentMonth: false,
        });
      }
    }

    return cells;
  };

  const monthCells = getDaysInMonth(currentMonth);

  // Month names for heading
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  // Portuguese weekday headers
  const weekDayLabels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

  // Fase 6.4 — tarefas pendentes disponíveis pra vincular a uma prioridade
  const pendingTasksForPlanning = tasks.filter(t => t.status !== 'completed');

  const handleLinkPlanningTask = (setter: React.Dispatch<React.SetStateAction<PriorityItem>>, taskId: string) => {
    if (!taskId) {
      setter(prev => ({ text: prev.text, taskId: undefined }));
      return;
    }
    const task = tasks.find(t => t.id === taskId);
    setter({ text: task ? task.title : '', taskId });
  };

  // Save selected day planning
  const handleSavePlanning = () => {
    const updatedPlanning: DailyPlanning = {
      date: selectedDateStr,
      mainFocus: mainFocus.trim(),
      priorities: [p1, p2, p3]
        .map(p => ({ text: p.text.trim(), taskId: p.taskId }))
        .filter(p => p.text.length > 0),
      quickNotes: quickNotes.trim(),
      waterIntake,
      mood: mood || 'focused',
    };

    setPlannings(prev => ({
      ...prev,
      [selectedDateStr]: updatedPlanning
    }));

    // If selectedDateStr is today's date, also sync back to global planning
    if (selectedDateStr === todayStr) {
      setCurrentPlanning(updatedPlanning);
    }

    setShowSavedFeedback(true);
    setTimeout(() => setShowSavedFeedback(false), 2000);
  };

  // Quick task creation for the selected date
  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const newTask: Task = {
      id: 't_cal_' + Math.random().toString(36).substr(2, 9),
      title: newTaskTitle.trim(),
      priority: 'medium',
      status: 'todo',
      dueDate: selectedDateStr,
      category: newTaskCategory,
      createdAt: new Date().toISOString(),
    };

    setTasks(prev => [newTask, ...prev]);
    setNewTaskTitle('');
  };

  const handleDeleteTask = (id: string) => {
    onDeleteTask(id);
  };

  // Drag-and-drop: arrastar tarefa de dia a dia muda sua dueDate
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  // Google Calendar import — mostra eventos reais como blocos ocupados
  const [googleEvents, setGoogleEvents] = useState<GoogleCalendarEvent[]>([]);

  useEffect(() => {
    fetchGoogleCalendarEvents(14).then(events => setGoogleEvents(events));
  }, []);
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDragTaskId(taskId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', taskId);
  };
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };
  const handleDrop = (e: React.DragEvent, targetDateStr: string) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    if (!taskId) return;
    // Muda dueDate da tarefa para a célula de destino
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, dueDate: targetDateStr } : t));
    setDragTaskId(null);
    // Seleciona a data destino automaticamente
    setSelectedDateStr(targetDateStr);
  };
  const handleDragEnd = () => {
    setDragTaskId(null);
  };

  // Get data elements for a given cell date
  const getTasksForDate = (dateStr: string) => tasks.filter(t => t.dueDate === dateStr);
  const getHabitsForDate = (dateStr: string) => habits.filter(h => h.history.includes(dateStr));
  const getPlanningForDate = (dateStr: string) => plannings[dateStr];

  // Mood configuration styles and emojis
  const moodConfig: Record<string, { label: string; emoji: string; style: string; darkStyle: string }> = {
    productive: { label: 'Produtivo', emoji: '⚡', style: 'bg-success-soft text-success border-[color:var(--color-success)]/30', darkStyle: '' },
    focused: { label: 'Focado', emoji: '🎯', style: 'bg-primary text-on-primary border-primary', darkStyle: '' },
    balanced: { label: 'Equilibrado', emoji: '🍃', style: 'bg-info-soft text-info border-[color:var(--color-info)]/30', darkStyle: '' },
    tired: { label: 'Cansado', emoji: '💤', style: 'bg-warning-soft text-warning border-[color:var(--color-warning)]/30', darkStyle: '' },
    stressed: { label: 'Estressado', emoji: '🤯', style: 'bg-error-soft text-error border-[color:var(--color-error)]/30', darkStyle: '' },
    happy: { label: 'Alegre', emoji: '☀️', style: 'bg-warning-soft text-warning border-[color:var(--color-warning)]/30', darkStyle: '' },
  };

  const selectedDateFormatted = () => {
    try {
      const parts = selectedDateStr.split('-');
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      const options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
      const str = d.toLocaleDateString('pt-BR', options);
      return str.charAt(0).toUpperCase() + str.slice(1);
    } catch {
      return selectedDateStr;
    }
  };

  return (
    <div className="space-y-6">

      {/* 1. Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-ink-strong leading-none">
            Calendário Integrado de Produtividade
          </h2>
          <p className="text-xs text-ink-muted mt-1.5">
            Visualize o cruzamento de suas tarefas, hábitos monitorados e intenções diárias em uma visão de 360 graus.
          </p>
        </div>

        {/* Month Navigation Control */}
        <div className="flex items-center gap-2">
          {/* Toggle Mês / Semana */}
          <div className="flex bg-surface-sunken p-0.5 rounded-md border border-default gap-0.5 mr-1">
            <button
              onClick={() => setViewMode('month')}
              className={`px-2 py-1 rounded text-micro font-bold transition-all ${viewMode === 'month' ? 'bg-primary text-on-primary shadow-xs' : 'text-ink-muted hover-text-ink-strong'}`}
            >
              Mês
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-2 py-1 rounded text-micro font-bold transition-all ${viewMode === 'week' ? 'bg-primary text-on-primary shadow-xs' : 'text-ink-muted hover-text-ink-strong'}`}
            >
              Semana
            </button>
          </div>

          {viewMode === 'week' ? (
            <>
              <button onClick={goToPrevWeek} className="p-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-default hover-bg-sunken text-ink-muted cursor-pointer" title="Semana Anterior" aria-label="Semana Anterior">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-ink font-mono min-w-24 text-center uppercase tracking-wider">
                Sem. {weekOffset === 0 ? 'atual' : weekOffset > 0 ? `+${weekOffset}` : `${weekOffset}`}
              </span>
              <button onClick={goToNextWeek} className="p-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-default hover-bg-sunken text-ink-muted cursor-pointer" title="Próxima Semana" aria-label="Próxima Semana">
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button onClick={handlePrevMonth} className="p-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-default hover-bg-sunken text-ink-muted cursor-pointer" title="Mês Anterior" aria-label="Mês Anterior">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-ink font-mono min-w-32 text-center uppercase tracking-wider">
                {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
              </span>
              <button onClick={handleNextMonth} className="p-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-default hover-bg-sunken text-ink-muted cursor-pointer" title="Próximo Mês" aria-label="Próximo Mês">
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          <button
            onClick={handleGoToToday}
            className="btn btn-sm btn-secondary"
          >
            Hoje
          </button>

          {/* Fase 2.3 — Limite de carga de trabalho diária */}
          <div
            className="flex items-center gap-1.5 pl-2 ml-1 border-l border-default"
            title="Nº máximo de tarefas abertas por dia antes do alerta visual de sobrecarga"
          >
            <Gauge className="w-3.5 h-3.5 text-ink-soft" />
            <input
              id="workload-limit-input"
              type="number"
              min={1}
              value={workloadLimit}
              onChange={(e) => setWorkloadLimit(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="input w-12 font-code text-center"
            />
            <span className="text-micro text-ink-soft font-mono">/dia</span>
          </div>
        </div>
      </div>

      {/* 2. Grid Dashboard Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Left Side: Calendar (span 7) */}
        <div className="lg:col-span-7 bg-surface border border-default rounded-xl p-4 shadow-xs">

          {/* Day of Week Headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {weekDayLabels.map((lbl, idx) => (
              <div
                key={idx}
                className="text-center font-mono text-micro font-bold text-ink-soft uppercase tracking-widest py-1"
              >
                {lbl}
              </div>
            ))}
          </div>

          {/* Grid Cells — mes ou semana */}
          <div className="grid grid-cols-7 gap-1.5">
            {(viewMode === 'week' ? getWeekDays(weekOffset) : monthCells).map((cell, idx) => {
              const dayTasks = getTasksForDate(cell.dateStr);
              const dayHabits = getHabitsForDate(cell.dateStr);
              const dayPlanning = getPlanningForDate(cell.dateStr);

              const isCellSelected = cell.dateStr === selectedDateStr;
              const isCellToday = cell.dateStr === todayStr;

              // Check if any critical tasks exist
              const hasCriticalTask = dayTasks.some(t => t.priority === 'critical' && t.status !== 'completed');
              // Completed tasks ratio
              const completedCount = dayTasks.filter(t => t.status === 'completed').length;
              const totalCount = dayTasks.length;

              // Fase 2.3 — Carga de trabalho: tarefas abertas vs. limite configurável
              const openCount = getOpenTaskCount(cell.dateStr);
              const isOverloaded = openCount > workloadLimit;
              const workloadMin = getWorkloadMinutes(cell.dateStr);
              const workloadLabel = workloadMin !== null
                ? `${Math.floor(workloadMin / 60)}h${workloadMin % 60 > 0 ? `${workloadMin % 60}m` : ''} estimadas`
                : `${openCount} tarefas abertas`;
              const overloadTitle = isOverloaded
                ? `Sobrecarga: ${workloadLabel} (limite: ${workloadLimit} tarefas)`
                : undefined;

              return (
                <button
                  key={idx}
                  id={`calendar-cell-${cell.dateStr}`}
                  onClick={() => setSelectedDateStr(cell.dateStr)}
                  title={overloadTitle}
                  className={`min-h-20 p-1.5 rounded-lg border text-left flex flex-col justify-between transition-all select-none cursor-pointer group ${cell.isCurrentMonth
                    ? 'bg-[var(--color-canvas)]/20 text-ink-strong'
                    : 'bg-[var(--color-surface-sunken)]/10 text-ink-soft'
                    } ${isCellSelected
                      ? 'ring-2 ring-[color:var(--color-primary)] border-primary bg-primary-soft'
                      : isOverloaded
                        ? 'border-[color:var(--color-error)]/30 bg-error-soft hover-border-error'
                        : 'border-default hover-border-strong hover:bg-[var(--color-surface-sunken)]/50'
                    }`}
                >
                  {/* Top Day Bar */}
                  <div className="flex items-center justify-between w-full">
                    <span className={`text-micro font-bold font-mono px-1 py-0.5 rounded flex items-center gap-1 relative ${isCellToday
                      ? 'bg-primary text-on-primary'
                      : isCellSelected
                        ? 'text-primary'
                        : 'text-ink-muted'
                      }`}>
                      {cell.dayLabel}
                      {isCellToday && (
                        <span className="flex h-1.5 w-1.5 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-success pulse-dot"></span>
                        </span>
                      )}
                    </span>

                    <div className="flex items-center gap-1">
                      {/* Overload indicator — mostra minutos se houver estimativa, senão contagem */}
                      {isOverloaded && (
                        <span className="badge badge-error flex" title={workloadLabel}>
                          <Gauge className="w-2.5 h-2.5" />
                          {workloadMin !== null ? `${Math.floor(workloadMin / 60)}h${workloadMin % 60 > 0 ? `${workloadMin % 60}m` : ''}` : openCount}
                        </span>
                      )}

                      {/* Planning indicator icon */}
                      {dayPlanning && (
                        <span
                          className="text-micro"
                          title={`Foco principal: ${dayPlanning.mainFocus}`}
                        >
                          {dayPlanning.mood ? moodConfig[dayPlanning.mood]?.emoji : '🎯'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Google Calendar events — blocos ocupados (read-only) */}
                  {googleEvents.filter(ev => ev.startDate === cell.dateStr || ev.endDate === cell.dateStr).slice(0, 2).map(ev => (
                    <div
                      key={`gcal-${ev.id}`}
                      className="text-micro px-1 py-0.2 rounded truncate leading-tight font-sans flex items-center gap-0.5 bg-border text-ink-muted opacity-70"
                      title={`${ev.title}${ev.startDateTime ? ` (${ev.startDateTime.slice(11, 16)})` : ''}`}
                    >
                      <span className="w-1 h-1 rounded-full bg-[var(--color-ink-faint)] shrink-0" />
                      <span className="truncate">{ev.title}</span>
                    </div>
                  ))}

                  {/* Tasks Indicators Bar */}
                  <div className="space-y-0.5 my-1.5 flex-1 w-full overflow-hidden">
                    {dayTasks.slice(0, 2).map(task => (
                      <div
                        key={task.id}
                        className={`text-micro px-1 py-0.2 rounded truncate leading-tight font-sans flex items-center gap-0.5 ${task.status === 'completed'
                          ? 'bg-surface-sunken text-ink-soft line-through'
                          : task.priority === 'critical'
                            ? 'bg-error-soft text-error font-semibold'
                            : task.priority === 'high'
                              ? 'bg-warning-soft text-warning'
                              : 'bg-primary-softer text-primary'
                          }`}
                      >
                        <span className="w-1 h-1 rounded-full bg-current shrink-0" />
                        <span className="truncate">{task.title}</span>
                      </div>
                    ))}

                    {totalCount > 2 && (
                      <div className="text-micro font-semibold font-mono text-ink-soft pl-1 leading-none">
                        + {totalCount - 2} mais
                      </div>
                    )}
                  </div>

                  {/* Habits completion mini-dots row */}
                  <div className="flex gap-0.5 flex-wrap h-2 items-center">
                    {dayHabits.map((habit, hIdx) => (
                      <span
                        key={habit.id}
                        className={`w-1.5 h-1.5 rounded-full ${habit.category === 'Saúde'
                          ? 'bg-success'
                          : habit.category === 'Trabalho'
                            ? 'bg-primary'
                            : 'bg-warning'
                          }`}
                        title={`Hábito concluído: ${habit.title}`}
                      />
                    ))}
                  </div>

                </button>
              );
            })}
          </div>

        </div>

        {/* Right Side: Detailed Panel for the Selected Date (span 5) */}
        <div className="lg:col-span-5 space-y-6">

          {/* Active Date Header Card */}
          <div className="bg-surface text-ink-strong border border-default rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-primary-softer text-primary rounded-lg shrink-0">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold font-mono tracking-wider text-primary uppercase">Visão Detalhada do Dia</h3>
                <p className="text-xs font-semibold mt-1 text-ink-muted">
                  {selectedDateFormatted()}
                </p>
              </div>
            </div>
          </div>

          {/* Section A: Daily Planning for Selected Date */}
          <div className="bg-surface border border-default rounded-xl p-4 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-soft">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-surface-sunken rounded-lg text-primary">
                  <Calendar className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-ink uppercase tracking-wide">
                  Planejamento Diário
                </h4>
              </div>

              <button
                id="save-calendar-planning-btn"
                onClick={handleSavePlanning}
                className="btn btn-sm btn-primary"
              >
                {showSavedFeedback ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Salvo!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Salvar</span>
                  </>
                )}
              </button>
            </div>

            {/* Main Focus */}
            <div className="space-y-1.5">
              <label htmlFor="calendar-view-foco-principal-do-dia" className="text-micro font-bold text-ink-muted uppercase tracking-wider font-mono">
                Foco Principal do Dia
              </label>
              <textarea id="calendar-view-foco-principal-do-dia"
                value={mainFocus}
                onChange={(e) => setMainFocus(e.target.value)}
                placeholder="Qual o seu principal objetivo para esta data?"
                rows={2}
                className="textarea w-full"
              />
            </div>

            {/* Top 3 Priorities */}
            <div className="space-y-2">
              <label className="text-micro font-bold text-ink-muted uppercase tracking-wider font-mono block">
                Top 3 Prioridades
              </label>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-micro font-bold font-mono text-primary w-3 shrink-0">1.</span>
                  <input aria-label="Primeira prioridade inegociável"
                    type="text"
                    value={p1.text}
                    onChange={(e) => setP1(prev => ({ ...prev, text: e.target.value }))}
                    placeholder="Primeira prioridade inegociável"
                    className="input flex-1"
                  />
                  <select aria-label="Vincular primeira prioridade a uma tarefa"
                    value={p1.taskId || ''}
                    onChange={(e) => handleLinkPlanningTask(setP1, e.target.value)}
                    title="Vincular a uma tarefa"
                    className="select shrink-0 w-9 px-1 bg-none"
                  >
                    <option value="">🔗</option>
                    {pendingTasksForPlanning.map(t => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-micro font-bold font-mono text-primary w-3 shrink-0">2.</span>
                  <input aria-label="Segunda prioridade"
                    type="text"
                    value={p2.text}
                    onChange={(e) => setP2(prev => ({ ...prev, text: e.target.value }))}
                    placeholder="Segunda prioridade"
                    className="input flex-1"
                  />
                  <select aria-label="Vincular segunda prioridade a uma tarefa"
                    value={p2.taskId || ''}
                    onChange={(e) => handleLinkPlanningTask(setP2, e.target.value)}
                    title="Vincular a uma tarefa"
                    className="select shrink-0 w-9 px-1 bg-none"
                  >
                    <option value="">🔗</option>
                    {pendingTasksForPlanning.map(t => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-micro font-bold font-mono text-primary w-3 shrink-0">3.</span>
                  <input aria-label="Terceira prioridade"
                    type="text"
                    value={p3.text}
                    onChange={(e) => setP3(prev => ({ ...prev, text: e.target.value }))}
                    placeholder="Terceira prioridade"
                    className="input flex-1"
                  />
                  <select aria-label="Vincular terceira prioridade a uma tarefa"
                    value={p3.taskId || ''}
                    onChange={(e) => handleLinkPlanningTask(setP3, e.target.value)}
                    title="Vincular a uma tarefa"
                    className="select shrink-0 w-9 px-1 bg-none"
                  >
                    <option value="">🔗</option>
                    {pendingTasksForPlanning.map(t => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Mood Tracker */}
            <div className="space-y-2">
              <label className="text-micro font-bold text-ink-muted uppercase tracking-wider font-mono block">
                Estado de Espírito / Energia
              </label>

              <div className="grid grid-cols-3 gap-1.5">
                {Object.keys(moodConfig).map((key) => {
                  const active = mood === key;
                  const item = moodConfig[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMood(key as any)}
                      className={`flex flex-col items-center justify-center py-2 px-1.5 rounded-lg border text-center transition-all cursor-pointer ${active
                        ? `${item.style} ${item.darkStyle} ring-1 ring-[color:var(--color-primary)]`
                        : 'border-default hover-bg-sunken bg-surface text-ink'
                        }`}
                    >
                      <span className="text-sm">{item.emoji}</span>
                      <span className="text-micro mt-0.5 truncate font-semibold">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Notes */}
            <div className="space-y-1.5">
              <label htmlFor="calendar-view-anotacoes-rapidas" className="text-micro font-bold text-ink-muted uppercase tracking-wider font-mono">
                Anotações Rápidas
              </label>
              <textarea id="calendar-view-anotacoes-rapidas"
                value={quickNotes}
                onChange={(e) => setQuickNotes(e.target.value)}
                placeholder="Algum lembrete, compromisso específico ou reflexão técnica?"
                rows={2}
                className="textarea w-full"
              />
            </div>

            {/* Hydration */}
            <div className="flex items-center justify-between bg-primary-soft p-2.5 rounded-lg border border-[color:var(--color-primary)]/30">
              <div className="flex items-center gap-2">
                <Droplet className="w-4.5 h-4.5 text-primary" />
                <div>
                  <h5 className="text-micro font-bold text-ink leading-none">Hidratação</h5>
                  <span className="text-micro text-ink-soft font-mono mt-0.5 block">{waterIntake} copos de 250ml</span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {[...Array(8)].map((_, i) => {
                  const done = i < waterIntake;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setWaterIntake(i + 1 === waterIntake ? i : i + 1)}
                      className={`w-4.5 h-6 rounded-md border flex items-center justify-center transition-colors cursor-pointer text-micro ${done
                        ? 'bg-primary border-primary text-on-primary'
                        : 'border-strong hover-border-primary text-ink-soft hover-text-primary bg-surface'
                        }`}
                    >
                      🥛
                    </button>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Section B: Daily Tasks Checklist for Selected Date */}
          <div className="bg-surface border border-default rounded-xl p-4 shadow-xs space-y-4">

            {/* Header / Creator Form */}
            <div className="flex items-center justify-between pb-3 border-b border-soft">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-surface-sunken rounded-lg text-primary">
                  <CheckSquare className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-ink uppercase tracking-wide">
                  Tarefas deste Dia ({getTasksForDate(selectedDateStr).length})
                </h4>
              </div>
            </div>

            {/* Quick Task Creation */}
            <form onSubmit={handleCreateTask} className="flex gap-2">
              <input aria-label="Adicionar tarefa rápida para esta data"
                type="text"
                required
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Adicionar tarefa rápida para esta data..."
                className="input flex-1"
              />
              <select aria-label="Categoria da tarefa rápida"
                value={newTaskCategory}
                onChange={(e) => setNewTaskCategory(e.target.value as Category)}
                className="select"
              >
                <option value="Trabalho">Trabalho</option>
                <option value="Pessoal">Pessoal</option>
                <option value="Saúde">Saúde</option>
                <option value="Finanças">Finanças</option>
                <option value="Estudos">Estudos</option>
              </select>
              <button aria-label="Adicionar"
                type="submit"
                className="p-1.5 bg-primary hover-bg-primary text-on-primary rounded-lg cursor-pointer shrink-0"
              >
                <Plus className="w-4.5 h-4.5" />
              </button>
            </form>

            {/* Checklist List */}
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {getTasksForDate(selectedDateStr).length > 0 ? (
                getTasksForDate(selectedDateStr).map((task) => {
                  const done = task.status === 'completed';
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 p-2 rounded-lg bg-canvas border border-default"
                    >
                      <button
                        onClick={() => toggleTaskStatus(task.id)}
                        className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <div className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 ${done
                          ? 'bg-primary border-primary text-on-primary'
                          : 'border-strong hover-border-primary text-transparent bg-surface'
                          }`}>
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                        <div className="min-w-0">
                          <p className={`text-xs font-semibold leading-tight ${done ? 'text-ink-soft line-through' : 'text-ink'}`}>
                            {task.title}
                          </p>
                          <span className="text-micro font-mono text-ink-soft uppercase font-bold tracking-wider block mt-0.5">
                            {task.category}
                          </span>
                        </div>
                      </button>

                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        className="p-1 text-ink-soft hover-text-error rounded-md hover-bg-sunken shrink-0 transition-colors"
                        title="Deletar Tarefa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-6 text-ink-soft border border-dashed border-default rounded-lg">
                  <CheckSquare className="w-6 h-6 mx-auto stroke-1 mb-1" />
                  <p className="text-micro">Sem tarefas agendadas para este dia.</p>
                </div>
              )}
            </div>

          </div>

          {/* Section C: Habits Done List for Selected Date */}
          <div className="bg-surface border border-default rounded-xl p-4 shadow-xs space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-soft">
              <div className="p-1.5 bg-surface-sunken rounded-lg text-primary">
                <Flame className="w-4 h-4" />
              </div>
              <h4 className="text-xs font-bold text-ink uppercase tracking-wide">
                Hábitos Registrados neste Dia
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {habits.map((habit) => {
                const done = habit.history.includes(selectedDateStr);
                return (
                  <button
                    key={habit.id}
                    onClick={() => toggleHabitForDate(habit.id, selectedDateStr)}
                    className={`p-2.5 rounded-lg border text-left flex items-center justify-between gap-2.5 transition-all cursor-pointer ${done
                      ? 'bg-success-soft border-[color:var(--color-success)]/30 text-success'
                      : 'bg-[var(--color-canvas)]/40 border-default hover-border-strong text-ink'
                      }`}
                  >
                    <div className="min-w-0">
                      <h5 className="text-xs font-bold truncate leading-tight">{habit.title}</h5>
                      <span className="text-micro font-mono text-ink-soft uppercase tracking-wider block mt-0.5">{habit.category}</span>
                    </div>

                    <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${done
                      ? 'bg-success-soft border-success text-success'
                      : 'border-strong bg-surface'
                      }`}>
                      <Check className="w-3.5 h-3.5 stroke-[3.5]" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
