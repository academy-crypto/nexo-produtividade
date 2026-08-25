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
import { todayLocalStr, toLocalDateStr, isSameDay } from '../data/dateUtils';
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

  // T5 (auditoria Rodada 2): comparação normalizada — `t.dueDate === dateStr`
  // falhava com dueDate timestamptz (hora embutida), fazendo tarefas com hora
  // desaparecerem da célula do dia.
  const getOpenTaskCount = (dateStr: string) =>
    tasks.filter(t => isSameDay(t.dueDate, dateStr) && t.status !== 'completed').length;

  /** Calcula workload em minutos estimados para um dia. null se nenhuma tarefa tiver estimativa. */
  const getWorkloadMinutes = (dateStr: string): number | null => {
    const tasksForDay = tasks.filter(t => isSameDay(t.dueDate, dateStr) && t.status !== 'completed');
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
    productive: { label: 'Produtivo', emoji: '⚡', style: 'bg-emerald-50 text-emerald-700 border-emerald-250', darkStyle: 'dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60' },
    focused: { label: 'Focado', emoji: '🎯', style: 'bg-indigo-600 text-white border-indigo-600', darkStyle: 'dark:bg-indigo-500 dark:text-zinc-950 dark:border-indigo-400' },
    balanced: { label: 'Equilibrado', emoji: '🍃', style: 'bg-cyan-50 text-cyan-700 border-cyan-200', darkStyle: 'dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-900/40' },
    tired: { label: 'Cansado', emoji: '💤', style: 'bg-amber-50 text-amber-700 border-amber-200', darkStyle: 'dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/40' },
    stressed: { label: 'Estressado', emoji: '🤯', style: 'bg-red-50 text-red-700 border-red-200', darkStyle: 'dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/40' },
    happy: { label: 'Alegre', emoji: '☀️', style: 'bg-orange-50 text-orange-700 border-orange-200', darkStyle: 'dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900/40' },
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
          <h2 className="text-lg font-bold text-zinc-950 dark:text-white leading-none">
            Calendário Integrado de Produtividade
          </h2>
          <p className="text-xs text-zinc-500 mt-1.5">
            Visualize o cruzamento de suas tarefas, hábitos monitorados e intenções diárias em uma visão de 360 graus.
          </p>
        </div>

        {/* Month Navigation Control */}
        <div className="flex items-center gap-2">
          {/* Toggle Mês / Semana */}
          <div className="flex bg-[#F8F9FA] dark:bg-zinc-950 p-0.5 rounded-md border border-zinc-200 dark:border-zinc-800 gap-0.5 mr-1">
            <button
              onClick={() => setViewMode('month')}
              className={`px-2 py-1 rounded text-[11px] font-bold transition-all ${viewMode === 'month' ? 'bg-indigo-600 text-white shadow-xs' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'}`}
            >
              Mês
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-2 py-1 rounded text-[11px] font-bold transition-all ${viewMode === 'week' ? 'bg-indigo-600 text-white shadow-xs' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'}`}
            >
              Semana
            </button>
          </div>

          {viewMode === 'week' ? (
            <>
              <button onClick={goToPrevWeek} className="p-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 cursor-pointer" title="Semana Anterior" aria-label="Semana Anterior">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 font-mono min-w-24 text-center uppercase tracking-wider">
                Sem. {weekOffset === 0 ? 'atual' : weekOffset > 0 ? `+${weekOffset}` : `${weekOffset}`}
              </span>
              <button onClick={goToNextWeek} className="p-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 cursor-pointer" title="Próxima Semana" aria-label="Próxima Semana">
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button onClick={handlePrevMonth} className="p-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 cursor-pointer" title="Mês Anterior" aria-label="Mês Anterior">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 font-mono min-w-32 text-center uppercase tracking-wider">
                {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
              </span>
              <button onClick={handleNextMonth} className="p-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 cursor-pointer" title="Próximo Mês" aria-label="Próximo Mês">
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          <button
            onClick={handleGoToToday}
            className="px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 font-mono cursor-pointer"
          >
            Hoje
          </button>

          {/* Fase 2.3 — Limite de carga de trabalho diária */}
          <div
            className="flex items-center gap-1.5 pl-2 ml-1 border-l border-zinc-200 dark:border-zinc-800"
            title="Nº máximo de tarefas abertas por dia antes do alerta visual de sobrecarga"
          >
            <Gauge className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
            <input
              id="workload-limit-input"
              type="number"
              min={1}
              value={workloadLimit}
              onChange={(e) => setWorkloadLimit(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="w-12 px-1.5 py-1 text-xs font-mono text-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-1 focus:ring-indigo-400"
            />
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500 font-mono">/dia</span>
          </div>
        </div>
      </div>

      {/* 2. Grid Dashboard Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Left Side: Calendar (span 7) */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs">

          {/* Day of Week Headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {weekDayLabels.map((lbl, idx) => (
              <div
                key={idx}
                className="text-center font-mono text-[11px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest py-1"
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
                    ? 'bg-zinc-50/20 dark:bg-zinc-950/10 text-zinc-900 dark:text-white'
                    : 'bg-zinc-100/10 dark:bg-zinc-900/10 text-zinc-400 dark:text-zinc-600'
                    } ${isCellSelected
                      ? 'ring-2 ring-indigo-500 border-indigo-500 dark:border-indigo-400 dark:ring-indigo-400 bg-indigo-50/10 dark:bg-indigo-950/20'
                      : isOverloaded
                        ? 'border-red-300 dark:border-red-900 bg-red-50/40 dark:bg-red-950/20 hover:border-red-400 dark:hover:border-red-800'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40'
                    }`}
                >
                  {/* Top Day Bar */}
                  <div className="flex items-center justify-between w-full">
                    <span className={`text-[11px] font-bold font-mono px-1 py-0.5 rounded flex items-center gap-1 relative ${isCellToday
                      ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                      : isCellSelected
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-zinc-600 dark:text-zinc-400'
                      }`}>
                      {cell.dayLabel}
                      {isCellToday && (
                        <span className="flex h-1.5 w-1.5 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400 pulse-dot"></span>
                        </span>
                      )}
                    </span>

                    <div className="flex items-center gap-1">
                      {/* Overload indicator — mostra minutos se houver estimativa, senão contagem */}
                      {isOverloaded && (
                        <span className="flex items-center gap-0.5 text-[11px] font-bold font-mono px-1 py-0.5 rounded bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400" title={workloadLabel}>
                          <Gauge className="w-2.5 h-2.5" />
                          {workloadMin !== null ? `${Math.floor(workloadMin / 60)}h${workloadMin % 60 > 0 ? `${workloadMin % 60}m` : ''}` : openCount}
                        </span>
                      )}

                      {/* Planning indicator icon */}
                      {dayPlanning && (
                        <span
                          className="text-[11px]"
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
                      className="text-[11px] px-1 py-0.2 rounded truncate leading-tight font-sans flex items-center gap-0.5 bg-zinc-200 dark:bg-zinc-700/50 text-zinc-500 dark:text-zinc-400 opacity-70"
                      title={`${ev.title}${ev.startDateTime ? ` (${ev.startDateTime.slice(11, 16)})` : ''}`}
                    >
                      <span className="w-1 h-1 rounded-full bg-zinc-400 shrink-0" />
                      <span className="truncate">{ev.title}</span>
                    </div>
                  ))}

                  {/* Tasks Indicators Bar */}
                  <div className="space-y-0.5 my-1.5 flex-1 w-full overflow-hidden">
                    {dayTasks.slice(0, 2).map(task => (
                      <div
                        key={task.id}
                        className={`text-[11px] px-1 py-0.2 rounded truncate leading-tight font-sans flex items-center gap-0.5 ${task.status === 'completed'
                          ? 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-400 dark:text-zinc-500 line-through'
                          : task.priority === 'critical'
                            ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 font-semibold'
                            : task.priority === 'high'
                              ? 'bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300'
                              : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                          }`}
                      >
                        <span className="w-1 h-1 rounded-full bg-current shrink-0" />
                        <span className="truncate">{task.title}</span>
                      </div>
                    ))}

                    {totalCount > 2 && (
                      <div className="text-[7.5px] font-semibold font-mono text-zinc-400 dark:text-zinc-500 pl-1 leading-none">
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
                          ? 'bg-emerald-500'
                          : habit.category === 'Trabalho'
                            ? 'bg-indigo-500'
                            : 'bg-amber-500'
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
          <div className="bg-white text-zinc-900 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-lg shrink-0">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold font-mono tracking-wider text-indigo-600 dark:text-indigo-400 uppercase">Visão Detalhada do Dia</h3>
                <p className="text-xs font-semibold mt-1 text-zinc-500 dark:text-zinc-200">
                  {selectedDateFormatted()}
                </p>
              </div>
            </div>
          </div>

          {/* Section A: Daily Planning for Selected Date */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-zinc-50 dark:bg-zinc-800 rounded-lg text-indigo-600 dark:text-indigo-400">
                  <Calendar className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wide">
                  Planejamento Diário
                </h4>
              </div>

              <button
                id="save-calendar-planning-btn"
                onClick={handleSavePlanning}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-md transition-colors cursor-pointer"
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
              <label className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-mono">
                Foco Principal do Dia
              </label>
              <textarea
                value={mainFocus}
                onChange={(e) => setMainFocus(e.target.value)}
                placeholder="Qual o seu principal objetivo para esta data?"
                rows={2}
                className="w-full px-2.5 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Top 3 Priorities */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-mono block">
                Top 3 Prioridades
              </label>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold font-mono text-indigo-600 dark:text-indigo-400 w-3 shrink-0">1.</span>
                  <input
                    type="text"
                    value={p1.text}
                    onChange={(e) => setP1(prev => ({ ...prev, text: e.target.value }))}
                    placeholder="Primeira prioridade inegociável"
                    className="flex-1 px-2.5 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <select
                    value={p1.taskId || ''}
                    onChange={(e) => handleLinkPlanningTask(setP1, e.target.value)}
                    title="Vincular a uma tarefa"
                    className="shrink-0 w-9 px-1 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg text-[11px] text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">🔗</option>
                    {pendingTasksForPlanning.map(t => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold font-mono text-indigo-600 dark:text-indigo-400 w-3 shrink-0">2.</span>
                  <input
                    type="text"
                    value={p2.text}
                    onChange={(e) => setP2(prev => ({ ...prev, text: e.target.value }))}
                    placeholder="Segunda prioridade"
                    className="flex-1 px-2.5 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <select
                    value={p2.taskId || ''}
                    onChange={(e) => handleLinkPlanningTask(setP2, e.target.value)}
                    title="Vincular a uma tarefa"
                    className="shrink-0 w-9 px-1 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg text-[11px] text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">🔗</option>
                    {pendingTasksForPlanning.map(t => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold font-mono text-indigo-600 dark:text-indigo-400 w-3 shrink-0">3.</span>
                  <input
                    type="text"
                    value={p3.text}
                    onChange={(e) => setP3(prev => ({ ...prev, text: e.target.value }))}
                    placeholder="Terceira prioridade"
                    className="flex-1 px-2.5 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <select
                    value={p3.taskId || ''}
                    onChange={(e) => handleLinkPlanningTask(setP3, e.target.value)}
                    title="Vincular a uma tarefa"
                    className="shrink-0 w-9 px-1 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg text-[11px] text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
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
              <label className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-mono block">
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
                        ? `${item.style} ${item.darkStyle} ring-1 ring-indigo-500`
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
                        }`}
                    >
                      <span className="text-sm">{item.emoji}</span>
                      <span className="text-[11px] mt-0.5 truncate font-semibold">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Notes */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-mono">
                Anotações Rápidas
              </label>
              <textarea
                value={quickNotes}
                onChange={(e) => setQuickNotes(e.target.value)}
                placeholder="Algum lembrete, compromisso específico ou reflexão técnica?"
                rows={2}
                className="w-full px-2.5 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Hydration */}
            <div className="flex items-center justify-between bg-indigo-50/10 dark:bg-zinc-950/20 p-2.5 rounded-lg border border-indigo-100/30 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Droplet className="w-4.5 h-4.5 text-indigo-500" />
                <div>
                  <h5 className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200 leading-none">Hidratação</h5>
                  <span className="text-[11px] text-zinc-400 dark:text-zinc-500 font-mono mt-0.5 block">{waterIntake} copos de 250ml</span>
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
                      className={`w-4.5 h-6 rounded-md border flex items-center justify-center transition-colors cursor-pointer text-[11px] ${done
                        ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500'
                        : 'border-zinc-300 dark:border-zinc-800 hover:border-indigo-400 text-zinc-400 hover:text-indigo-500 bg-white dark:bg-zinc-900'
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
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs space-y-4">

            {/* Header / Creator Form */}
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-zinc-50 dark:bg-zinc-800 rounded-lg text-indigo-600 dark:text-indigo-400">
                  <CheckSquare className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wide">
                  Tarefas deste Dia ({getTasksForDate(selectedDateStr).length})
                </h4>
              </div>
            </div>

            {/* Quick Task Creation */}
            <form onSubmit={handleCreateTask} className="flex gap-2">
              <input
                type="text"
                required
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Adicionar tarefa rápida para esta data..."
                className="flex-1 px-2.5 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <select
                value={newTaskCategory}
                onChange={(e) => setNewTaskCategory(e.target.value as Category)}
                className="px-2 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg text-[11px] font-bold text-zinc-600 dark:text-zinc-400 focus:outline-none"
              >
                <option value="Trabalho">Trabalho</option>
                <option value="Pessoal">Pessoal</option>
                <option value="Saúde">Saúde</option>
                <option value="Finanças">Finanças</option>
                <option value="Estudos">Estudos</option>
              </select>
              <button
                type="submit"
                className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg cursor-pointer shrink-0"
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
                      className="flex items-center justify-between gap-3 p-2 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800/40"
                    >
                      <button
                        onClick={() => toggleTaskStatus(task.id)}
                        className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <div className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 ${done
                          ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500'
                          : 'border-zinc-300 dark:border-zinc-700 hover:border-indigo-500 text-transparent bg-white dark:bg-zinc-900'
                          }`}>
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                        <div className="min-w-0">
                          <p className={`text-xs font-semibold leading-tight ${done ? 'text-zinc-400 dark:text-zinc-500 line-through' : 'text-zinc-800 dark:text-zinc-100'}`}>
                            {task.title}
                          </p>
                          <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 uppercase font-bold tracking-wider block mt-0.5">
                            {task.category}
                          </span>
                        </div>
                      </button>

                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        className="p-1 text-zinc-400 hover:text-red-500 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 shrink-0 transition-colors"
                        title="Deletar Tarefa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-6 text-zinc-400 dark:text-zinc-500 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg">
                  <CheckSquare className="w-6 h-6 mx-auto stroke-1 mb-1" />
                  <p className="text-[11px]">Sem tarefas agendadas para este dia.</p>
                </div>
              )}
            </div>

          </div>

          {/* Section C: Habits Done List for Selected Date */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <div className="p-1.5 bg-zinc-50 dark:bg-zinc-800 rounded-lg text-indigo-600 dark:text-indigo-400">
                <Flame className="w-4 h-4" />
              </div>
              <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wide">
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
                      ? 'bg-emerald-50/50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-900/60 dark:text-emerald-300'
                      : 'bg-zinc-50/40 border-zinc-200 dark:bg-zinc-950/20 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-700 dark:text-zinc-400'
                      }`}
                  >
                    <div className="min-w-0">
                      <h5 className="text-xs font-bold truncate leading-tight">{habit.title}</h5>
                      <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 uppercase tracking-wider block mt-0.5">{habit.category}</span>
                    </div>

                    <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${done
                      ? 'bg-emerald-600 border-emerald-600 text-white dark:bg-emerald-500 dark:border-emerald-500'
                      : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900'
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
