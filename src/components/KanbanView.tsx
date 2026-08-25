/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Fase 3.3 — Kanban / Timeline.
 *
 * Puramente frontend: não introduz nenhum dado novo, só reorganiza `tasks`
 * (o mesmo array já usado por TasksView e CalendarView) em quatro colunas
 * por status. Arrastar um cartão para outra coluna chama `onMoveTask`, que
 * no App.tsx decide se precisa recriar a tarefa recorrente (quando cai em
 * "Concluído") ou só troca o status direto.
 *
 * Drag-and-drop é feito com a API nativa do HTML5 (draggable + DnD events),
 * sem nenhuma lib nova — o projeto não tem dependência de DnD e não fazia
 * sentido puxar uma só pra isto.
 */

import React, { useMemo, useState, useCallback } from 'react';
import { Calendar, Flag, Target, Trash2, GripVertical } from 'lucide-react';
import { Task, TaskStatus, Goal, Priority } from '../types';
import { todayLocalStr, isBeforeDay } from '../data/dateUtils';

interface KanbanViewProps {
  tasks: Task[];
  goals: Goal[];
  onMoveTask: (taskId: string, newStatus: TaskStatus) => void;
  onOpenTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

const COLUMNS: { status: TaskStatus; label: string; dot: string; headerStyle: string }[] = [
  { status: 'todo', label: 'A Fazer', dot: 'bg-zinc-400', headerStyle: 'text-zinc-600 dark:text-zinc-400' },
  { status: 'in_progress', label: 'Em Andamento', dot: 'bg-indigo-500', headerStyle: 'text-indigo-600 dark:text-indigo-400' },
  { status: 'postponed', label: 'Adiado', dot: 'bg-amber-500', headerStyle: 'text-amber-600 dark:text-amber-400' },
  { status: 'completed', label: 'Concluído', dot: 'bg-emerald-500', headerStyle: 'text-emerald-600 dark:text-emerald-400' },
];

const getPriorityLabel = (p: Priority) => {
  switch (p) {
    case 'low': return 'Baixa';
    case 'medium': return 'Média';
    case 'high': return 'Alta';
    case 'critical': return 'Crítica';
  }
};

const getPriorityStyle = (p: Priority) => {
  switch (p) {
    case 'low': return 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';
    case 'medium': return 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300';
    case 'high': return 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';
    case 'critical': return 'bg-red-50 text-red-700 dark:bg-red-950/80 dark:text-red-200';
  }
};

// T4 (auditoria Rodada 2): comparação normalizada — `dueDate < todayLocalStr()`
// falhava com dueDate timestamptz (hora embutida no timestamp).
const isOverdue = (dueDate: string, status: TaskStatus) =>
  status !== 'completed' && isBeforeDay(dueDate, todayLocalStr());

export default function KanbanView({ tasks, goals, onMoveTask, onOpenTask, onDeleteTask }: KanbanViewProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);
  // F7/S12: keyboard move state — which card is being keyboard-moved
  const [keyboardMovingId, setKeyboardMovingId] = useState<string | null>(null);

  const handleCardKeyDown = useCallback((e: React.KeyboardEvent, task: Task) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      setKeyboardMovingId(prev => prev === task.id ? null : task.id);
    }
    if (keyboardMovingId === task.id) {
      const statusOrder: TaskStatus[] = ['todo', 'in_progress', 'postponed', 'completed'];
      const currentIndex = statusOrder.indexOf(task.status);
      if (e.key === 'ArrowRight' && currentIndex < statusOrder.length - 1) {
        e.preventDefault();
        onMoveTask(task.id, statusOrder[currentIndex + 1]);
      }
      if (e.key === 'ArrowLeft' && currentIndex > 0) {
        e.preventDefault();
        onMoveTask(task.id, statusOrder[currentIndex - 1]);
      }
      if (e.key === 'Escape') {
        setKeyboardMovingId(null);
      }
    }
  }, [keyboardMovingId, onMoveTask]);

  const goalTitleById = useMemo(() => {
    const map = new Map<string, string>();
    goals.forEach(g => map.set(g.id, g.title));
    return map;
  }, [goals]);

  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = { todo: [], in_progress: [], postponed: [], completed: [] };
    // Mais recentes primeiro, dentro de cada coluna, por data de vencimento
    [...tasks]
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .forEach(t => grouped[t.status].push(t));
    return grouped;
  }, [tasks]);

  const handleDrop = (status: TaskStatus) => {
    if (draggedId) {
      onMoveTask(draggedId, status);
    }
    setDraggedId(null);
    setDragOverColumn(null);
  };

  return (
    <div className="space-y-5" id="kanban-view">
      <div>
        <h2 className="text-xl font-syne font-bold text-zinc-900 dark:text-white">Kanban</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5 hidden md:block">
          Arraste os cartões entre colunas pra mudar o status. Use <kbd className="px-1 py-0.5 text-[11px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-600 rounded">Space</kbd> + <kbd className="px-1 py-0.5 text-[11px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-600 rounded">←→</kbd> para navegar por teclado.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {COLUMNS.map(col => {
          const colTasks = tasksByStatus[col.status];
          const isDragOver = dragOverColumn === col.status;
          return (
            <div
              key={col.status}
              id={`kanban-column-${col.status}`}
              role="list"
              aria-label={`Coluna: ${col.label}`}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverColumn !== col.status) setDragOverColumn(col.status);
              }}
              onDragLeave={() => setDragOverColumn(prev => (prev === col.status ? null : prev))}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(col.status);
              }}
              className={`rounded-xl border transition-colors ${
                isDragOver
                  ? 'border-indigo-400 bg-indigo-50/60 dark:border-indigo-500 dark:bg-indigo-950/20'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40'
              }`}
            >
              <div className="flex items-center justify-between px-3.5 py-3 border-b border-zinc-200/70 dark:border-zinc-800/70">
                <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wide ${col.headerStyle}`}>
                  <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                  {col.label}
                </div>
                <span className="text-[11px] font-mono font-semibold text-zinc-400 dark:text-zinc-500 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-full px-1.5 py-0.5 min-w-[20px] text-center">
                  {colTasks.length}
                </span>
              </div>

              <div className="p-2.5 space-y-2 min-h-[120px]">
                {colTasks.length === 0 && (
                  <p className="text-[11px] text-zinc-400 dark:text-zinc-600 text-center py-6">
                    Sem tarefas aqui
                  </p>
                )}

                {colTasks.map(task => {
                  const overdue = isOverdue(task.dueDate, task.status);
                  const linkedGoalTitle = task.goalId ? goalTitleById.get(task.goalId) : undefined;
                  return (
                    <div
                      key={task.id}
                      id={`kanban-card-${task.id}`}
                      draggable
                      tabIndex={0}
                      role="listitem"
                      aria-label={`${task.title} — ${col.label}. Pressione Space para selecionar e mover com as setas.`}
                      aria-grabbed={keyboardMovingId === task.id || undefined}
                      onKeyDown={(e) => handleCardKeyDown(e, task)}
                      onDragStart={(e) => {
                        setDraggedId(task.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverColumn(null);
                      }}
                      className={`group bg-white dark:bg-zinc-900 border rounded-lg p-2.5 shadow-xs cursor-grab active:cursor-grabbing transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        keyboardMovingId === task.id
                          ? 'border-indigo-500 ring-2 ring-indigo-500 opacity-100'
                          : draggedId === task.id
                            ? 'border-zinc-200 dark:border-zinc-800 opacity-40'
                            : 'border-zinc-200 dark:border-zinc-800 opacity-100'
                      }`}
                    >
                      <div className="flex items-start gap-1.5">
                        <GripVertical className="w-3.5 h-3.5 text-zinc-300 dark:text-zinc-700 mt-0.5 shrink-0" />
                        <button
                          onClick={() => onOpenTask(task.id)}
                          className="flex-1 text-left text-[13px] font-semibold text-zinc-800 dark:text-zinc-200 leading-snug hover:text-indigo-600 dark:hover:text-indigo-400 line-clamp-3"
                        >
                          {task.title}
                        </button>
                        <button
                          onClick={() => onDeleteTask(task.id)}
                          className="opacity-0 group-hover:opacity-100 p-0.5 text-zinc-300 hover:text-red-500 dark:text-zinc-700 dark:hover:text-red-400 transition-opacity shrink-0"
                          title="Apagar tarefa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 mt-2 pl-5">
                        <span className={`text-[11px] font-bold font-mono px-1.5 py-0.5 rounded-full flex items-center gap-0.5 ${getPriorityStyle(task.priority)}`}>
                          <Flag className="w-2.5 h-2.5" />
                          {getPriorityLabel(task.priority)}
                        </span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 font-medium">
                          {task.category}
                        </span>
                      </div>

                      <div className="flex items-center justify-between mt-2 pl-5">
                        <span className={`text-[11px] font-mono flex items-center gap-1 ${overdue ? 'text-red-500 font-bold' : 'text-zinc-400 dark:text-zinc-500'}`}>
                          <Calendar className="w-3 h-3" />
                          {task.dueDate.split('-').reverse().join('/')}
                        </span>

                        <select
                          value={task.status}
                          onChange={(e) => onMoveTask(task.id, e.target.value as TaskStatus)}
                          className="sm:hidden text-[11px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded px-1 py-0.5 border border-zinc-200 dark:border-zinc-700 focus:outline-none"
                          title="Mover status"
                        >
                          <option value="todo">A Fazer</option>
                          <option value="in_progress">Em Andamento</option>
                          <option value="postponed">Adiado</option>
                          <option value="completed">Concluído</option>
                        </select>
                      </div>

                      {linkedGoalTitle && (
                        <div className="flex items-center gap-1 mt-1.5 pl-5">
                          <Target className="w-3 h-3 text-indigo-400 shrink-0" />
                          <span className="text-[11px] text-indigo-500 dark:text-indigo-400 truncate">
                            {linkedGoalTitle}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
