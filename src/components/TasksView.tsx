/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  CheckSquare,
  Calendar,
  Tag,
  AlertCircle,
  Search,
  SlidersHorizontal,
  X,
  FileText,
  ChevronDown,
  ChevronUp,
  Square,
  RefreshCw,
  Paperclip,
  Download,
  Loader2
} from 'lucide-react';
import { Task, Goal, TaskTemplate, Category, Priority, TaskStatus, Note, Attachment, Plan } from '../types';
import { getAttachmentSignedUrl } from '../data/repository';
import { todayLocalStr, toLocalDateStr } from '../data/dateUtils';
import ConfirmDialog from './ConfirmDialog';
import EmptyState from './EmptyState';

interface TasksViewProps {
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  goals: Goal[];
  taskTemplates: TaskTemplate[];
  setTaskTemplates: React.Dispatch<React.SetStateAction<TaskTemplate[]>>;
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
  notes: Note[];
  setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
  attachments: Attachment[];
  onUploadAttachment: (file: File, linked: { taskId?: string; noteId?: string }) => Promise<Attachment | null | undefined>;
  onDeleteAttachment: (attachment: Attachment) => Promise<boolean | undefined>;
  onDeleteTask: (id: string) => void | Promise<void>;
  onDeleteNote: (id: string) => void | Promise<void>;
  /** C-03: delega conclusão de tarefa ao App.tsx para garantir recordActivity + recorrência */
  onToggleTaskStatus: (id: string) => void;
  /** E14/S11: taskId -> dueDate confirmado como sincronizado no backend */
  calendarLinks: Record<string, string>;
  /** E14/S11: taskId -> mensagem de erro da última tentativa de sync que falhou */
  calendarSyncErrors: Record<string, string>;
  /** E14/S11: reenviar manualmente uma task que falhou ao sincronizar */
  onRetryCalendarSync: (task: { id: string; title: string; description?: string; dueDate: string }) => void;
  /** B2/Q11: meta vinda do GoalsView via "+ Criar Tarefa Vinculada", pra abrir o modal de criação já com ela selecionada. */
  prefillGoalId?: string | null;
  setPrefillGoalId?: (id: string | null) => void;
  /** FASE 2.5 — Planos disponíveis para vínculo com tarefas. */
  plans?: Plan[];
  /** FASE 2.5 — Plano vindo do PlanningView, pra abrir o modal de criação já com ele selecionado. */
  prefillPlanId?: string | null;
  setPrefillPlanId?: (id: string | null) => void;
}

export default function TasksView({
  tasks,
  setTasks,
  goals,
  taskTemplates,
  setTaskTemplates,
  selectedTaskId,
  setSelectedTaskId,
  notes,
  setNotes,
  attachments,
  onUploadAttachment,
  onDeleteAttachment,
  onDeleteTask,
  onDeleteNote,
  onToggleTaskStatus,
  calendarLinks,
  calendarSyncErrors,
  onRetryCalendarSync,
  prefillGoalId,
  setPrefillGoalId,
  plans,
  prefillPlanId,
  setPrefillPlanId,
}: TasksViewProps) {
  // Local states for filtering
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<Category | 'All'>('All');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'All'>('All');

  // Form states (for Create/Edit Modal)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isSuggestingTask, setIsSuggestingTask] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);

  const handleAISuggestAttributes = async () => {
    if (!title.trim()) return;
    setIsSuggestingTask(true);
    setSuggestError(null);
    try {
      // Fase 1.3: pass the last 10 tasks so the AI learns the user's categorisation pattern
      const recentTasks = tasks.slice(0, 10).map(t => ({ title: t.title, category: t.category, priority: t.priority }));
      const response = await fetch('/api/gemini/suggest-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, recentTasks })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.category) setCategory(data.category);
        if (data.priority) setPriority(data.priority);
      } else {
        setSuggestError('Não foi possível gerar sugestões agora. Tente de novo.');
      }
    } catch (e) {
      console.error(e);
      setSuggestError('Erro na conexão com o servidor de IA.');
    } finally {
      setIsSuggestingTask(false);
    }
  };

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('Trabalho');
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [dueDate, setDueDate] = useState(todayLocalStr());
  const [dueTime, setDueTime] = useState('');
  const [estimateMinutes, setEstimateMinutes] = useState<number>(0);
  const [recurrence, setRecurrence] = useState<'none' | 'daily' | 'weekly' | 'monthly'>('none');
  const [goalId, setGoalId] = useState<string>('');
  // FASE 2.5 — Vínculo com Plano
  const [planId, setPlanId] = useState<string>('');
  const [subtasks, setSubtasks] = useState<{ id: string; title: string; completed: boolean }[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  // Fase 2.1 — Notas ligadas inline
  const [newNoteContent, setNewNoteContent] = useState('');
  // Fase 5.2 — Anexos e Gestão de Ficheiros
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [downloadingAttachmentId, setDownloadingAttachmentId] = useState<string | null>(null);
  const [expandedTasks, setExpandedTasks] = useState<Record<string, boolean>>({});
  // Template states
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateSaveName, setTemplateSaveName] = useState('');
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);

  // Listen to external selection (e.g. from global search)
  useEffect(() => {
    if (selectedTaskId) {
      const task = tasks.find(t => t.id === selectedTaskId);
      if (task) {
        handleOpenEditModal(task);
      }
      setSelectedTaskId(null); // Reset after opening
    }
  }, [selectedTaskId]);

  // B2/Q11: veio de "+ Criar Tarefa Vinculada" no GoalsView — abre o modal de
  // criação já com a meta selecionada, em vez de deixar o usuário escolher de novo.
  useEffect(() => {
    if (prefillGoalId) {
      handleOpenCreateModal();
      setGoalId(prefillGoalId);
      setPrefillGoalId?.(null); // Reset after consuming
    }
  }, [prefillGoalId]);

  const handleOpenCreateModal = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setCategory('Trabalho');
    setPriority('medium');
    setStatus('todo');
    setDueDate(todayLocalStr());
    setDueTime('');
    setEstimateMinutes(0);
    setRecurrence('none');
    setGoalId('');
    setSubtasks([]);
    setNewSubtaskTitle('');
    setSelectedTemplateId('');
    setShowSaveTemplate(false);
    setTemplateSaveName('');
    setSuggestError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setCategory(task.category);
    setPriority(task.priority);
    setStatus(task.status);
    setDueDate(task.dueDate);
    setDueTime(task.dueTime || '');
    setEstimateMinutes(task.estimateMinutes || 0);
    setRecurrence(task.recurrence || 'none');
    setGoalId(task.goalId || '');
    setSubtasks(task.subtasks || []);
    setNewSubtaskTitle('');
    setSelectedTemplateId('');
    setShowSaveTemplate(false);
    setTemplateSaveName('');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingTask(null);
    setShowSaveTemplate(false);
    setTemplateSaveName('');
  };

  const handleDeleteTemplate = (templateId: string) => {
    setTaskTemplates(prev => prev.filter(t => t.id !== templateId));
    if (selectedTemplateId === templateId) setSelectedTemplateId('');
  };

  // Fase 2.1 — Notas ligadas a esta tarefa
  const handleAddLinkedNote = () => {
    if (!newNoteContent.trim() || !editingTask) return;
    const note: Note = {
      id: 'note_' + Math.random().toString(36).substr(2, 9),
      title: editingTask.title,
      content: newNoteContent.trim(),
      linkedTaskId: editingTask.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setNotes(prev => [note, ...prev]);
    setNewNoteContent('');
  };

  const handleDeleteLinkedNote = (noteId: string) => {
    onDeleteNote(noteId);
  };

  // Fase 5.2 — Anexos ligados a esta tarefa
  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permite selecionar o mesmo ficheiro de novo depois
    if (!file || !editingTask) return;

    setIsUploadingAttachment(true);
    try {
      await onUploadAttachment(file, { taskId: editingTask.id });
    } finally {
      setIsUploadingAttachment(false);
    }
  };

  const handleDownloadAttachment = async (attachment: Attachment) => {
    setDownloadingAttachmentId(attachment.id);
    try {
      const url = await getAttachmentSignedUrl(attachment.filePath);
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloadingAttachmentId(null);
    }
  };

  const formatFileSize = (bytes?: number): string => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleAddSubtask = () => {
    if (!newSubtaskTitle.trim()) return;
    const sub = {
      id: 'sub_' + Math.random().toString(36).substr(2, 9),
      title: newSubtaskTitle.trim(),
      completed: false
    };
    setSubtasks([...subtasks, sub]);
    setNewSubtaskTitle('');
  };

  const handleToggleSubtask = (subId: string) => {
    setSubtasks(subtasks.map(s => s.id === subId ? { ...s, completed: !s.completed } : s));
  };

  const handleDeleteSubtask = (subId: string) => {
    setSubtasks(subtasks.filter(s => s.id !== subId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingTask) {
      // Edit
      setTasks(prev => {
        let additional: Task[] = [];
        if (status === 'completed' && editingTask.status !== 'completed' && recurrence && recurrence !== 'none') {
          const currentDate = new Date(dueDate + 'T12:00:00');
          let nextDate = new Date(currentDate);
          if (recurrence === 'daily') {
            nextDate.setDate(nextDate.getDate() + 1);
          } else if (recurrence === 'weekly') {
            nextDate.setDate(nextDate.getDate() + 7);
          } else if (recurrence === 'monthly') {
            nextDate.setMonth(nextDate.getMonth() + 1);
          }
          const nextDateStr = toLocalDateStr(nextDate);
          const exists = prev.some(item => item.title === title && item.dueDate === nextDateStr && item.recurrence === recurrence);

          if (!exists) {
            const recurredTask: Task = {
              id: 't_rec_' + Math.random().toString(36).substr(2, 9),
              title,
              description,
              priority,
              status: 'todo',
              dueDate: nextDateStr,
              category,
              createdAt: new Date().toISOString(),
              subtasks: subtasks?.map(st => ({ ...st, completed: false })),
              recurrence,
            };
            additional.push(recurredTask);
          }
        }
        const updated = prev.map(t => t.id === editingTask.id ? {
          ...t,
          title,
          description,
          category,
          priority,
          status,
          dueDate,
          recurrence,
          subtasks,
          goalId: goalId || undefined,
        } : t);
        return [...additional, ...updated];
      });
    } else {
      // Create
      const newTask: Task = {
        id: 't_' + Math.random().toString(36).substr(2, 9),
        title,
        description,
        category,
        priority,
        status,
        dueDate,
        createdAt: new Date().toISOString(),
        recurrence,
        subtasks,
        goalId: goalId || undefined,
      };

      setTasks(prev => {
        let additional: Task[] = [];
        if (status === 'completed' && recurrence && recurrence !== 'none') {
          const currentDate = new Date(dueDate + 'T12:00:00');
          let nextDate = new Date(currentDate);
          if (recurrence === 'daily') {
            nextDate.setDate(nextDate.getDate() + 1);
          } else if (recurrence === 'weekly') {
            nextDate.setDate(nextDate.getDate() + 7);
          } else if (recurrence === 'monthly') {
            nextDate.setMonth(nextDate.getMonth() + 1);
          }
          const nextDateStr = toLocalDateStr(nextDate);
          const exists = prev.some(item => item.title === title && item.dueDate === nextDateStr && item.recurrence === recurrence);

          if (!exists) {
            const recurredTask: Task = {
              id: 't_rec_' + Math.random().toString(36).substr(2, 9),
              title,
              description,
              priority,
              status: 'todo',
              dueDate: nextDateStr,
              category,
              createdAt: new Date().toISOString(),
              subtasks: subtasks?.map(st => ({ ...st, completed: false })),
              recurrence,
            };
            additional.push(recurredTask);
          }
        }
        return [...additional, newTask, ...prev];
      });
    }

    // Fase 2.2 — Salvar como novo template (apenas para tarefas novas)
    if (!editingTask && showSaveTemplate && templateSaveName.trim()) {
      const newTemplate: TaskTemplate = {
        id: 'tmpl_' + Math.random().toString(36).substr(2, 9),
        title: templateSaveName.trim(),
        taskTitle: title,
        taskDescription: description || undefined,
        taskCategory: category,
        taskPriority: priority,
        taskRecurrence: recurrence,
        subtasks: subtasks && subtasks.length > 0 ? subtasks.map(st => ({ ...st })) : undefined,
      };
      setTaskTemplates(prev => [...prev, newTemplate]);
    }

    handleCloseModal();
  };

  const handleDelete = (id: string) => {
    setDeletingTaskId(id);
  };

  const toggleQuickStatus = (task: Task) => {
    const nextStatus: Record<TaskStatus, TaskStatus> = {
      'todo': 'in_progress',
      'in_progress': 'completed',
      'completed': 'postponed',
      'postponed': 'todo'
    };
    const newStatus = nextStatus[task.status];

    // C-03: quando o destino é 'completed', delegar ao handler centralizado do App.tsx
    // que chama recordActivity e gera recorrência. Para os outros estados, basta
    // actualizar localmente (não há recorrência nem log necessário).
    if (newStatus === 'completed') {
      onToggleTaskStatus(task.id);
      return;
    }

    setTasks(prev => {
      const updated = prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t);
      return updated;
    });
  };

  // Filter implementation
  const filteredTasks = tasks.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.description && t.description.toLowerCase().includes(search.toLowerCase()));
    const matchesCategory = categoryFilter === 'All' || t.category === categoryFilter;
    const matchesPriority = priorityFilter === 'All' || t.priority === priorityFilter;
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;

    return matchesSearch && matchesCategory && matchesPriority && matchesStatus;
  });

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
      case 'low': return 'bg-surface-sunken text-ink';
      case 'medium': return 'bg-info-soft text-info';
      case 'high': return 'bg-warning-soft text-warning';
      case 'critical': return 'bg-error-soft text-error';
    }
  };

  const getStatusLabel = (s: TaskStatus) => {
    switch (s) {
      case 'todo': return 'A Fazer';
      case 'in_progress': return 'Em Andamento';
      case 'completed': return 'Concluído';
      case 'postponed': return 'Adiado';
    }
  };

  const getStatusStyle = (s: TaskStatus) => {
    switch (s) {
      case 'todo': return 'border-strong text-ink-muted';
      case 'in_progress': return 'border-primary bg-primary-soft text-primary';
      case 'completed': return 'border-success bg-success-soft text-success';
      case 'postponed': return 'border-warning bg-warning-soft text-warning';
    }
  };

  return (
    <div className="space-y-6">

      {/* 1. Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-ink-strong leading-none">
            Gestão de Tarefas
          </h2>
          <p className="text-xs text-ink-muted mt-1.5">
            Organize e filtre suas atividades diárias e compromissos importantes.
          </p>
        </div>

        <button
          id="btn-new-task"
          onClick={handleOpenCreateModal}
          className="btn btn-sm btn-primary self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nova Tarefa
        </button>
      </div>

      {/* 2. Advanced Filters Bar */}
      <div className="bg-surface border border-default rounded-lg p-3 shadow-sm space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-ink-muted uppercase tracking-wider font-mono">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filtros e Busca</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
            <input
              id="task-search-input"
              type="text"
              placeholder="Buscar pelo título..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input w-full"
            />
          </div>

          {/* Status Filter */}
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="select w-full"
          >
            <option value="All">Todos os Status</option>
            <option value="todo">A Fazer</option>
            <option value="in_progress">Em Andamento</option>
            <option value="completed">Concluído</option>
            <option value="postponed">Adiado</option>
          </select>

          {/* Priority Filter */}
          <select
            id="filter-priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as any)}
            className="select w-full"
          >
            <option value="All">Todas as Prioridades</option>
            <option value="low">Prioridade Baixa</option>
            <option value="medium">Prioridade Média</option>
            <option value="high">Prioridade Alta</option>
            <option value="critical">Prioridade Crítica</option>
          </select>

          {/* Category Filter */}
          <select
            id="filter-category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as any)}
            className="select w-full"
          >
            <option value="All">Todas as Categorias</option>
            <option value="Trabalho">Trabalho</option>
            <option value="Pessoal">Pessoal</option>
            <option value="Saúde">Saúde</option>
            <option value="Finanças">Finanças</option>
            <option value="Estudos">Estudos</option>
          </select>
        </div>
      </div>

      {/* 3. Task List Grid */}
      <div className="bg-surface border border-default rounded-lg overflow-hidden shadow-sm">
        {filteredTasks.length > 0 ? (
          <div className="divide-y divide-soft">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover-bg-sunken transition-colors"
              >
                {/* Title / Description */}
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    id={`task-status-toggle-${task.id}`}
                    onClick={() => toggleQuickStatus(task)}
                    className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${getStatusStyle(task.status)}`}
                    title={`Status: ${getStatusLabel(task.status)}. Clique para alterar.`}
                  >
                    {task.status === 'completed' && <span className="w-1.5 h-1.5 rounded-sm bg-surface" />}
                  </button>
                  <div className="min-w-0">
                    <h4 className={`text-sm font-semibold truncate ${task.status === 'completed'
                      ? 'line-through text-ink-soft'
                      : 'text-ink-strong'
                      }`}>
                      {task.title}
                    </h4>
                    {task.description && (
                      <p className="text-xs text-ink-muted mt-1 leading-relaxed line-clamp-2 max-w-2xl">
                        {task.description}
                      </p>
                    )}

                    {/* Tags row */}
                    <div className="flex flex-wrap items-center gap-3 mt-2">
                      <span className="inline-flex items-center gap-1 text-micro text-ink-muted font-medium">
                        <Tag className="w-3 h-3 text-ink-soft shrink-0" />
                        {task.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-micro text-ink-muted font-mono">
                        <Calendar className="w-3 h-3 text-ink-soft shrink-0" />
                        Prazo: {task.dueDate}
                      </span>
                      {/* E14/S11: Indicador real de sincronização com o Google Calendar.
                          Só aparece se a task tem dueDate (é a única condição pra ela
                          entrar no ciclo de sync). Estado vem de calendarLinks (backend,
                          fonte de verdade) e calendarSyncErrors (última tentativa local). */}
                      {task.dueDate && (() => {
                        const failed = calendarSyncErrors[task.id];
                        const synced = calendarLinks[task.id] === task.dueDate;
                        if (failed) {
                          return (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); onRetryCalendarSync({ id: task.id, title: task.title, description: task.description, dueDate: task.dueDate }); }}
                              className="inline-flex items-center gap-1 text-micro font-mono text-error bg-error-soft px-1.5 py-0.5 rounded border border-[color:var(--color-error)]/30 hover-bg-error-soft"
                              title={`Falha ao sincronizar com o Google Calendar: ${failed}. Clique pra tentar de novo.`}
                            >
                              📅 Falhou · reenviar
                            </button>
                          );
                        }
                        if (synced) {
                          return (
                            <span className="badge badge-success inline-flex" title="Sincronizado com o Google Calendar">
                              📅 GCal
                            </span>
                          );
                        }
                        return (
                          <span className="inline-flex items-center gap-1 text-micro font-mono text-ink-muted bg-surface-sunken px-1.5 py-0.5 rounded border border-default" title="Sincronizando com o Google Calendar…">
                            📅 Pendente
                          </span>
                        );
                      })()}
                      {task.recurrence && task.recurrence !== 'none' && (
                        <span className="inline-flex items-center gap-1 text-micro text-primary font-medium bg-primary-softer px-1.5 py-0.5 rounded-sm border border-[color:var(--color-primary)]/30 font-mono">
                          <RefreshCw className="w-2.5 h-2.5 shrink-0" />
                          {task.recurrence === 'daily' ? 'Diário' : task.recurrence === 'weekly' ? 'Semanal' : 'Mensal'}
                        </span>
                      )}
                      {task.subtasks && task.subtasks.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setExpandedTasks(prev => ({ ...prev, [task.id]: !prev[task.id] }))}
                          className="inline-flex items-center gap-1 text-micro text-primary font-semibold hover:underline cursor-pointer"
                        >
                          {task.subtasks.filter(s => s.completed).length}/{task.subtasks.length} Subtarefas
                          {expandedTasks[task.id] ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}
                    </div>

                    {/* Expanded Subtasks list */}
                    {expandedTasks[task.id] && task.subtasks && task.subtasks.length > 0 && (
                      <div className="mt-3 pl-3 space-y-1.5 border-l-2 border-[color:var(--color-primary)]/30">
                        {task.subtasks.map((sub) => (
                          <div key={sub.id} className="flex items-center gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setTasks(tasks.map(t => {
                                  if (t.id === task.id && t.subtasks) {
                                    const nextSubtasks = t.subtasks.map(s => s.id === sub.id ? { ...s, completed: !s.completed } : s);
                                    return {
                                      ...t,
                                      subtasks: nextSubtasks
                                    };
                                  }
                                  return t;
                                }));
                              }}
                              className="text-ink-soft hover-text-primary transition-colors cursor-pointer"
                            >
                              {sub.completed ? (
                                <CheckSquare className="w-3.5 h-3.5 text-success" />
                              ) : (
                                <Square className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <span className={sub.completed ? "line-through text-ink-soft" : "text-ink font-medium"}>
                              {sub.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Indicator & Operations */}
                <div className="flex items-center justify-end gap-3 shrink-0">
                  <span className={`text-micro font-semibold font-mono px-2 py-0.5 rounded-full ${getPriorityStyle(task.priority)}`}>
                    {getPriorityLabel(task.priority)}
                  </span>

                  <span className="text-micro font-mono text-ink-soft border border-default rounded-md px-2 py-0.5 uppercase">
                    {getStatusLabel(task.status)}
                  </span>

                  <div className="flex items-center border-l border-soft pl-3 gap-1">
                    <button
                      id={`edit-task-btn-${task.id}`}
                      onClick={() => handleOpenEditModal(task)}
                      className="p-1.5 rounded-md hover-bg-sunken text-ink-muted hover-text-ink-strong transition-colors"
                      title="Editar"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      id={`delete-task-btn-${task.id}`}
                      onClick={() => handleDelete(task.id)}
                      className="p-1.5 rounded-md hover-bg-sunken text-ink-muted hover-text-error transition-colors"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CheckSquare}
            title={tasks.length === 0 ? 'Nenhuma tarefa ainda' : 'Nenhuma tarefa com estes filtros'}
            subtitle={tasks.length === 0 ? 'Cria a tua primeira tarefa e começa a organizar o teu dia.' : 'Tenta ajustar os filtros ou a pesquisa.'}
            actionLabel={tasks.length === 0 ? '+ Nova Tarefa' : undefined}
            onAction={tasks.length === 0 ? handleOpenCreateModal : undefined}
          />
        )}
      </div>

      {/* 4. Modular Edit/Create Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-overlay backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-default rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">

            {/* Modal Header */}
            <div className="h-14 px-6 border-b border-soft flex items-center justify-between">
              <h3 className="font-semibold text-sm text-ink-strong">
                {editingTask ? 'Editar Tarefa' : 'Criar Nova Tarefa'}
              </h3>
              <button aria-label="Fechar"
                onClick={handleCloseModal}
                className="p-1 rounded-md hover-bg-sunken text-ink-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">

              {/* Template Picker (only for new tasks) */}
              {!editingTask && taskTemplates.length > 0 && (
                <div className="flex items-center gap-2 p-3 bg-primary-softer rounded-lg border border-[color:var(--color-primary)]/30">
                  <span className="text-xs font-semibold text-primary whitespace-nowrap">📋 Template:</span>
                  <select
                    id="task-template-picker"
                    value={selectedTemplateId}
                    onChange={(e) => {
                      const tmpl = taskTemplates.find(t => t.id === e.target.value);
                      if (tmpl) {
                        setTitle(tmpl.taskTitle);
                        setDescription(tmpl.taskDescription || '');
                        setCategory(tmpl.taskCategory || 'Trabalho');
                        setPriority(tmpl.taskPriority || 'medium');
                        setRecurrence(tmpl.taskRecurrence || 'none');
                        setSubtasks(tmpl.subtasks ? tmpl.subtasks.map(s => ({ ...s, id: 'sub_' + Math.random().toString(36).substr(2, 9) })) : []);
                        setSelectedTemplateId(e.target.value);
                      } else {
                        setSelectedTemplateId('');
                      }
                    }}
                    className="flex-1 px-2 py-1 bg-surface border border-[color:var(--color-primary)]/30 rounded-md text-xs text-ink-strong"
                  >
                    <option value="">— Aplicar template —</option>
                    {taskTemplates.map(t => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                  {selectedTemplateId && (
                    <button
                      type="button"
                      onClick={() => handleDeleteTemplate(selectedTemplateId)}
                      title="Excluir este template"
                      className="p-1 rounded-md hover-bg-error-soft text-error shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Fase 2.2 — Salvar esta tarefa como novo template (apenas ao criar) */}
              {!editingTask && (
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-ink-muted cursor-pointer select-none">
                    <input
                      id="save-as-template-toggle"
                      type="checkbox"
                      checked={showSaveTemplate}
                      onChange={(e) => setShowSaveTemplate(e.target.checked)}
                      className="checkbox"
                    />
                    📋 Salvar esta tarefa como template
                  </label>
                  {showSaveTemplate && (
                    <input
                      id="template-save-name-input"
                      type="text"
                      value={templateSaveName}
                      onChange={(e) => setTemplateSaveName(e.target.value)}
                      placeholder="Nome do template (ex: Revisão semanal)"
                      className="input w-full"
                    />
                  )}
                </div>
              )}


              <div className="space-y-1">
                <label className="text-xs font-semibold text-ink">
                  Título da Tarefa *
                </label>
                <input
                  id="task-title-input"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Revisar relatório trimestral..."
                  className="input w-full"
                />
                <div className="flex flex-col items-end gap-1 mt-1">
                  <button
                    type="button"
                    onClick={handleAISuggestAttributes}
                    disabled={isSuggestingTask || !title.trim()}
                    className="inline-flex items-center gap-1.5 text-micro text-primary hover:underline disabled:opacity-50 cursor-pointer font-bold uppercase tracking-wider"
                  >
                    <RefreshCw className={`w-3 h-3 ${isSuggestingTask ? 'animate-spin' : ''}`} />
                    {isSuggestingTask ? 'Sugerindo com IA...' : 'Sugerir Categoria e Prioridade com IA'}
                  </button>
                  {suggestError && (
                    <p className="text-micro text-error font-mono font-bold">
                      ⚠️ {suggestError}
                    </p>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-ink">
                  Descrição (opcional)
                </label>
                <textarea
                  id="task-desc-input"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalhamento adicional da atividade..."
                  className="textarea w-full"
                />
              </div>

              {/* Config grids */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {/* Category */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">
                    Categoria
                  </label>
                  <select
                    id="task-category-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                    className="select w-full"
                  >
                    <option value="Trabalho">Trabalho</option>
                    <option value="Pessoal">Pessoal</option>
                    <option value="Saúde">Saúde</option>
                    <option value="Finanças">Finanças</option>
                    <option value="Estudos">Estudos</option>
                  </select>
                </div>

                {/* Due Date */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">
                    Prazo de Entrega
                  </label>
                  <input
                    id="task-date-input"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="input w-full"
                  />
                </div>

                {/* Due Time */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">
                    Hora (opcional)
                  </label>
                  <input
                    id="task-time-input"
                    type="time"
                    value={dueTime}
                    onChange={(e) => setDueTime(e.target.value)}
                    className="input w-full"
                  />
                </div>

                {/* Estimate */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">
                    Esforço Estimado (min)
                  </label>
                  <input
                    id="task-estimate-input"
                    type="number"
                    min={0}
                    step={15}
                    value={estimateMinutes || ''}
                    onChange={(e) => setEstimateMinutes(Math.max(0, parseInt(e.target.value) || 0))}
                    placeholder="ex: 30, 60, 120"
                    className="input w-full"
                  />
                </div>

                {/* Priority */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">
                    Prioridade
                  </label>
                  <select
                    id="task-priority-select"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="select w-full"
                  >
                    <option value="low">Baixa</option>
                    <option value="medium">Média</option>
                    <option value="high">Alta</option>
                    <option value="critical">Crítica</option>
                  </select>
                </div>

                {/* Status */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">
                    Status
                  </label>
                  <select
                    id="task-status-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="select w-full"
                  >
                    <option value="todo">A Fazer</option>
                    <option value="in_progress">Em Andamento</option>
                    <option value="completed">Concluído</option>
                    <option value="postponed">Adiado</option>
                  </select>
                </div>

                {/* Recurrence */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">
                    Recorrência
                  </label>
                  <select
                    id="task-recurrence-select"
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value as any)}
                    className="select w-full"
                  >
                    <option value="none">Nenhuma</option>
                    <option value="daily">Diário</option>
                    <option value="weekly">Semanal</option>
                    <option value="monthly">Mensal</option>
                  </select>
                </div>

              </div>

              {/* FASE 2.5 — Plan Link */}
              {plans && plans.length > 0 && (
                <div className="space-y-1 border-t border-soft pt-3">
                  <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
                    <span>📋</span> Plano (opcional)
                  </label>
                  <select
                    id="task-plan-select"
                    value={planId}
                    onChange={(e) => setPlanId(e.target.value)}
                    className="select w-full"
                  >
                    <option value="">— Nenhum plano —</option>
                    {plans.filter(p => p.status === 'active').map(p => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                  {planId && (
                    <p className="text-micro text-primary font-mono mt-0.5">
                      📋 Esta tarefa está vinculada ao plano "{plans.find(p => p.id === planId)?.title || '?'}"
                    </p>
                  )}
                </div>
              )}

              {/* Goal Link */}
              {goals.length > 0 && (
                <div className="space-y-1 border-t border-soft pt-3">
                  <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
                    <span>🎯</span> Meta Estratégica <span className="font-normal text-ink-soft">(opcional)</span>
                  </label>
                  <select
                    id="task-goal-select"
                    value={goalId}
                    onChange={(e) => setGoalId(e.target.value)}
                    className="select w-full"
                  >
                    <option value="">— Nenhuma meta —</option>
                    {goals.map(g => (
                      <option key={g.id} value={g.id}>
                        {g.title} ({g.progress}%)
                      </option>
                    ))}
                  </select>
                  {goalId && (
                    <p className="text-micro text-primary font-mono mt-0.5">
                      ✓ Esta tarefa contribui para a meta seleccionada
                    </p>
                  )}
                </div>
              )}

              {/* Subtasks Builder */}
              <div className="space-y-2 border-t border-soft pt-3">
                <label className="text-xs font-bold text-ink uppercase tracking-wide block">
                  Subtarefas ({subtasks.length})
                </label>

                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {subtasks.map((sub) => (
                    <div key={sub.id} className="flex items-center justify-between gap-2 bg-canvas px-2.5 py-1.5 rounded-lg border border-default">
                      <div className="flex items-center gap-2 min-w-0">
                        <input aria-label={sub.title}
                          type="checkbox"
                          checked={sub.completed}
                          onChange={() => handleToggleSubtask(sub.id)}
                          className="checkbox"
                        />
                        <span className={`text-xs ${sub.completed ? 'line-through text-ink-soft' : 'text-ink'} truncate`}>
                          {sub.title}
                        </span>
                      </div>
                      <button aria-label="Remover subtarefa"
                        type="button"
                        onClick={() => handleDeleteSubtask(sub.id)}
                        className="text-ink-soft hover-text-error p-1 rounded hover-bg-sunken cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {subtasks.length === 0 && (
                    <p className="text-micro text-ink-soft italic py-1">Nenhuma subtarefa adicionada.</p>
                  )}
                </div>

                <div className="flex gap-2 pt-1">
                  <input
                    id="new-subtask-title-input"
                    type="text"
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    placeholder="Adicionar nova subtarefa..."
                    className="input flex-1"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSubtask();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddSubtask}
                    className="btn btn-sm btn-primary"
                  >
                    Adicionar
                  </button>
                </div>
              </div>

              {/* Fase 2.1 — Notas ligadas (apenas ao editar tarefa já existente) */}
              {editingTask && (
                <div className="space-y-2 border-t border-soft pt-3">
                  <label className="text-xs font-bold text-ink uppercase tracking-wide block flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Notas Ligadas ({notes.filter(n => n.linkedTaskId === editingTask.id).length})
                  </label>

                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {notes.filter(n => n.linkedTaskId === editingTask.id).map(note => (
                      <div key={note.id} className="flex items-start justify-between gap-2 bg-canvas px-2.5 py-1.5 rounded-lg border border-default">
                        <p className="text-xs text-ink leading-relaxed font-mono">
                          {note.content}
                        </p>
                        <button aria-label="Remover nota ligada"
                          type="button"
                          onClick={() => handleDeleteLinkedNote(note.id)}
                          className="text-ink-soft hover-text-error p-1 rounded hover-bg-sunken cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {notes.filter(n => n.linkedTaskId === editingTask.id).length === 0 && (
                      <p className="text-micro text-ink-soft italic py-1">Nenhuma nota ligada a esta tarefa.</p>
                    )}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <input
                      id="new-linked-note-input"
                      type="text"
                      value={newNoteContent}
                      onChange={(e) => setNewNoteContent(e.target.value)}
                      placeholder="Adicionar nota rápida sobre esta tarefa..."
                      className="input flex-1"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddLinkedNote();
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleAddLinkedNote}
                      className="btn btn-sm btn-primary"
                    >
                      Adicionar
                    </button>
                  </div>
                </div>
              )}

              {/* Fase 5.2 — Anexos ligados a esta tarefa (apenas ao editar tarefa já existente) */}
              {editingTask && (
                <div className="space-y-2 border-t border-soft pt-3">
                  <label className="text-xs font-bold text-ink uppercase tracking-wide block flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5" />
                    Anexos ({attachments.filter(a => a.linkedTaskId === editingTask.id).length})
                  </label>

                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {attachments.filter(a => a.linkedTaskId === editingTask.id).map(att => (
                      <div key={att.id} className="flex items-center justify-between gap-2 bg-canvas px-2.5 py-1.5 rounded-lg border border-default">
                        <div className="flex items-center gap-2 min-w-0">
                          <Paperclip className="w-3.5 h-3.5 text-ink-soft shrink-0" />
                          <span className="text-xs font-mono text-ink truncate">
                            {att.fileName}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteAttachment(att)}
                          className="text-ink-soft hover-text-error p-1 rounded hover-bg-sunken cursor-pointer shrink-0"
                          title="Remover anexo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {attachments.filter(a => a.linkedTaskId === editingTask.id).length === 0 && (
                      <p className="text-micro text-ink-soft italic py-1">Nenhum anexo nesta tarefa.</p>
                    )}
                  </div>

                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-canvas hover-bg-sunken border border-default rounded-lg text-xs font-semibold text-ink cursor-pointer transition-colors">
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>{isUploadingAttachment ? 'A carregar...' : 'Anexar ficheiro'}</span>
                    <input
                      type="file"
                      className="hidden"
                      disabled={isUploadingAttachment}
                      onChange={handleFileSelected}
                    />
                  </label>
                </div>
              )}

              {/* Botões do Footer */}
              <div className="flex justify-end gap-3 pt-4 border-t border-default">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="btn btn-sm btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  id="task-form-submit"
                  type="submit"
                  className="btn btn-sm btn-primary"
                >
                  {editingTask ? 'Salvar Alterações' : 'Criar Tarefa'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Modal de confirmação de exclusão */}
      <ConfirmDialog
        open={!!deletingTaskId}
        title="Excluir Tarefa"
        message="Tem certeza de que deseja excluir esta tarefa? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        variant="danger"
        onConfirm={() => {
          if (deletingTaskId) onDeleteTask(deletingTaskId);
          setDeletingTaskId(null);
        }}
        onCancel={() => setDeletingTaskId(null)}
      />
    </div>
  );
}
