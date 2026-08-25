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
import { getAuthHeaders } from '../supabaseClient';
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
  /** D8 (auditoria Rodada 2): registra criação/edição no activity_log */
  recordActivity: (entityType: string, entityId: string, entityTitle: string, action: string, details?: string) => void;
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
  recordActivity,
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
      const authHeaders = await getAuthHeaders();
      const response = await fetch('/api/gemini/suggest-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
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
      // D7 (auditoria Rodada 2): seta completedAt quando a edição marca como
      // concluída — antes o modal de edição não gravava o timestamp.
      const completedAtForUpdate = status === 'completed' && editingTask.status !== 'completed'
        ? new Date().toISOString()
        : editingTask.completedAt;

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
              // D6 (auditoria Rodada 2): vincula a recorrência à tarefa original
              parentTaskId: editingTask.id,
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
          completedAt: completedAtForUpdate,
        } : t);
        return [...additional, ...updated];
      });
      // D8 (auditoria Rodada 2): edição agora registra no activity_log.
      recordActivity('task', editingTask.id, title, 'status_changed', `${editingTask.status} -> ${status}`);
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
        // D6 (auditoria Rodada 2): se é uma tarefa recorrente criada como
        // concluída, a recorrência já gera a cópia; a original não tem parent.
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
              // D6: vincula a recorrência à tarefa original
              parentTaskId: newTask.id,
            };
            additional.push(recurredTask);
          }
        }
        return [...additional, newTask, ...prev];
      });
      // D8 (auditoria Rodada 2): criação agora registra no activity_log.
      // O status inicial é copiado antes de setTasks (o estado ainda não mudou).
      recordActivity('task', newTask.id, title, 'created', `status: ${status}`);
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
      case 'low': return 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';
      case 'medium': return 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300';
      case 'high': return 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';
      case 'critical': return 'bg-red-50 text-red-700 dark:bg-red-950/80 dark:text-red-200';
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
      case 'todo': return 'border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400';
      case 'in_progress': return 'border-indigo-600 bg-indigo-50/50 text-indigo-600 dark:border-indigo-400 dark:bg-indigo-950/20 dark:text-indigo-400';
      case 'completed': return 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-white';
      case 'postponed': return 'border-amber-400 bg-amber-500/10 text-amber-600 dark:border-amber-400 dark:text-amber-400';
    }
  };

  return (
    <div className="space-y-6">

      {/* 1. Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-syne font-bold text-zinc-950 dark:text-white leading-none">
            Gestão de Tarefas
          </h2>
          <p className="text-xs text-zinc-500 mt-1.5">
            Organize e filtre suas atividades diárias e compromissos importantes.
          </p>
        </div>

        <button
          id="btn-new-task"
          onClick={handleOpenCreateModal}
          className="inline-flex items-center justify-center gap-2 px-3 py-1.5 text-white font-semibold rounded-md text-xs transition-colors self-start sm:self-auto btn-primary-shine"
        >
          <Plus className="w-4 h-4" />
          Nova Tarefa
        </button>
      </div>

      {/* 2. Advanced Filters Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-3 shadow-sm space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider font-mono">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filtros e Busca</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              id="task-search-input"
              type="text"
              placeholder="Buscar pelo título..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Status Filter */}
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="w-full px-3 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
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
            className="w-full px-3 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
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
            className="w-full px-3 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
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
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg overflow-hidden shadow-sm">
        {filteredTasks.length > 0 ? (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8F9FA] dark:hover:bg-zinc-800/30 transition-colors"
              >
                {/* Title / Description */}
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    id={`task-status-toggle-${task.id}`}
                    onClick={() => toggleQuickStatus(task)}
                    className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${getStatusStyle(task.status)}`}
                    title={`Status: ${getStatusLabel(task.status)}. Clique para alterar.`}
                  >
                    {task.status === 'completed' && <span className="w-1.5 h-1.5 rounded-sm bg-white" />}
                  </button>
                  <div className="min-w-0">
                    <h4 className={`text-sm font-semibold truncate ${task.status === 'completed'
                      ? 'line-through text-zinc-400 dark:text-zinc-500'
                      : 'text-zinc-900 dark:text-zinc-100'
                      }`}>
                      {task.title}
                    </h4>
                    {task.description && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed line-clamp-2 max-w-2xl">
                        {task.description}
                      </p>
                    )}

                    {/* Tags row */}
                    <div className="flex flex-wrap items-center gap-3 mt-2">
                      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 font-medium">
                        <Tag className="w-3 h-3 text-zinc-400 shrink-0" />
                        {task.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 font-mono">
                        <Calendar className="w-3 h-3 text-zinc-400 shrink-0" />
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
                              className="inline-flex items-center gap-1 text-[11px] font-mono text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 px-1.5 py-0.5 rounded border border-red-100 dark:border-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40"
                              title={`Falha ao sincronizar com o Google Calendar: ${failed}. Clique pra tentar de novo.`}
                            >
                              📅 Falhou · reenviar
                            </button>
                          );
                        }
                        if (synced) {
                          return (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-1.5 py-0.5 rounded border border-emerald-100 dark:border-emerald-900/20" title="Sincronizado com o Google Calendar">
                              📅 GCal
                            </span>
                          );
                        }
                        return (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800/60 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700/60" title="Sincronizando com o Google Calendar…">
                            📅 Pendente
                          </span>
                        );
                      })()}
                      {task.recurrence && task.recurrence !== 'none' && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-purple-600 dark:text-purple-400 font-medium bg-purple-50 dark:bg-purple-950/30 px-1.5 py-0.5 rounded-sm border border-purple-100 dark:border-purple-900/20 font-mono">
                          <RefreshCw className="w-2.5 h-2.5 shrink-0" />
                          {task.recurrence === 'daily' ? 'Diário' : task.recurrence === 'weekly' ? 'Semanal' : 'Mensal'}
                        </span>
                      )}
                      {task.subtasks && task.subtasks.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setExpandedTasks(prev => ({ ...prev, [task.id]: !prev[task.id] }))}
                          className="inline-flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
                        >
                          {task.subtasks.filter(s => s.completed).length}/{task.subtasks.length} Subtarefas
                          {expandedTasks[task.id] ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}
                    </div>

                    {/* Expanded Subtasks list */}
                    {expandedTasks[task.id] && task.subtasks && task.subtasks.length > 0 && (
                      <div className="mt-3 pl-3 space-y-1.5 border-l-2 border-indigo-100 dark:border-indigo-900/50">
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
                              className="text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                            >
                              {sub.completed ? (
                                <CheckSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-500" />
                              ) : (
                                <Square className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <span className={sub.completed ? "line-through text-zinc-400 dark:text-zinc-500" : "text-zinc-700 dark:text-zinc-300 font-medium"}>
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
                  <span className={`text-[11px] font-semibold font-mono px-2 py-0.5 rounded-full ${getPriorityStyle(task.priority)}`}>
                    {getPriorityLabel(task.priority)}
                  </span>

                  <span className="text-[11px] font-mono text-zinc-400 border border-zinc-200 dark:border-zinc-800 rounded-md px-2 py-0.5 uppercase">
                    {getStatusLabel(task.status)}
                  </span>

                  <div className="flex items-center border-l border-zinc-100 dark:border-zinc-800 pl-3 gap-1">
                    <button
                      id={`edit-task-btn-${task.id}`}
                      onClick={() => handleOpenEditModal(task)}
                      className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-950 dark:hover:text-white transition-colors"
                      title="Editar"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      id={`delete-task-btn-${task.id}`}
                      onClick={() => handleDelete(task.id)}
                      className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"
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
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">

            {/* Modal Header */}
            <div className="h-14 px-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="font-semibold text-sm text-zinc-900 dark:text-white">
                {editingTask ? 'Editar Tarefa' : 'Criar Nova Tarefa'}
              </h3>
              <button
                onClick={handleCloseModal}
                className="p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">

              {/* Template Picker (only for new tasks) */}
              {!editingTask && taskTemplates.length > 0 && (
                <div className="flex items-center gap-2 p-3 bg-indigo-50 dark:bg-indigo-950/20 rounded-lg border border-indigo-200 dark:border-indigo-900">
                  <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-400 whitespace-nowrap">📋 Template:</span>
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
                    className="flex-1 px-2 py-1 bg-white dark:bg-zinc-900 border border-indigo-200 dark:border-indigo-800 rounded-md text-xs text-zinc-900 dark:text-white focus:outline-none"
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
                      className="p-1 rounded-md hover:bg-red-100 dark:hover:bg-red-950/40 text-red-500 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Fase 2.2 — Salvar esta tarefa como novo template (apenas ao criar) */}
              {!editingTask && (
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 cursor-pointer select-none">
                    <input
                      id="save-as-template-toggle"
                      type="checkbox"
                      checked={showSaveTemplate}
                      onChange={(e) => setShowSaveTemplate(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 focus:ring-indigo-400"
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
                      className="w-full px-2 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md text-zinc-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-400"
                    />
                  )}
                </div>
              )}


              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Título da Tarefa *
                </label>
                <input
                  id="task-title-input"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Revisar relatório trimestral..."
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-base md:text-xs focus:outline-none focus:ring-1 focus:ring-zinc-800 dark:focus:ring-zinc-300 text-zinc-950 dark:text-white"
                />
                <div className="flex flex-col items-end gap-1 mt-1">
                  <button
                    type="button"
                    onClick={handleAISuggestAttributes}
                    disabled={isSuggestingTask || !title.trim()}
                    className="inline-flex items-center gap-1.5 text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50 cursor-pointer font-bold uppercase tracking-wider"
                  >
                    <RefreshCw className={`w-3 h-3 ${isSuggestingTask ? 'animate-spin' : ''}`} />
                    {isSuggestingTask ? 'Sugerindo com IA...' : 'Sugerir Categoria e Prioridade com IA'}
                  </button>
                  {suggestError && (
                    <p className="text-[11px] text-red-600 dark:text-red-400 font-mono font-bold">
                      ⚠️ {suggestError}
                    </p>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Descrição (opcional)
                </label>
                <textarea
                  id="task-desc-input"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalhamento adicional da atividade..."
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-base md:text-xs focus:outline-none focus:ring-1 focus:ring-zinc-800 dark:focus:ring-zinc-300 text-zinc-950 dark:text-white"
                />
              </div>

              {/* Config grids */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {/* Category */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Categoria
                  </label>
                  <select
                    id="task-category-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-base md:text-xs focus:outline-none text-zinc-950 dark:text-white"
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
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Prazo de Entrega
                  </label>
                  <input
                    id="task-date-input"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-base md:text-xs focus:outline-none text-zinc-950 dark:text-white"
                  />
                </div>

                {/* Due Time */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Hora (opcional)
                  </label>
                  <input
                    id="task-time-input"
                    type="time"
                    value={dueTime}
                    onChange={(e) => setDueTime(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-base md:text-xs focus:outline-none text-zinc-950 dark:text-white"
                  />
                </div>

                {/* Estimate */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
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
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none text-zinc-950 dark:text-white"
                  />
                </div>

                {/* Priority */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Prioridade
                  </label>
                  <select
                    id="task-priority-select"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none text-zinc-950 dark:text-white"
                  >
                    <option value="low">Baixa</option>
                    <option value="medium">Média</option>
                    <option value="high">Alta</option>
                    <option value="critical">Crítica</option>
                  </select>
                </div>

                {/* Status */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Status
                  </label>
                  <select
                    id="task-status-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none text-zinc-950 dark:text-white"
                  >
                    <option value="todo">A Fazer</option>
                    <option value="in_progress">Em Andamento</option>
                    <option value="completed">Concluído</option>
                    <option value="postponed">Adiado</option>
                  </select>
                </div>

                {/* Recurrence */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Recorrência
                  </label>
                  <select
                    id="task-recurrence-select"
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value as any)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none text-zinc-950 dark:text-white"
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
                <div className="space-y-1 border-t border-zinc-100 dark:border-zinc-800 pt-3">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <span>📋</span> Plano (opcional)
                  </label>
                  <select
                    id="task-plan-select"
                    value={planId}
                    onChange={(e) => setPlanId(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 text-zinc-950 dark:text-white"
                  >
                    <option value="">— Nenhum plano —</option>
                    {plans.filter(p => p.status === 'active').map(p => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                  {planId && (
                    <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-mono mt-0.5">
                      📋 Esta tarefa está vinculada ao plano "{plans.find(p => p.id === planId)?.title || '?'}"
                    </p>
                  )}
                </div>
              )}

              {/* Goal Link */}
              {goals.length > 0 && (
                <div className="space-y-1 border-t border-zinc-100 dark:border-zinc-800 pt-3">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <span>🎯</span> Meta Estratégica <span className="font-normal text-zinc-400">(opcional)</span>
                  </label>
                  <select
                    id="task-goal-select"
                    value={goalId}
                    onChange={(e) => setGoalId(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 text-zinc-950 dark:text-white"
                  >
                    <option value="">— Nenhuma meta —</option>
                    {goals.map(g => (
                      <option key={g.id} value={g.id}>
                        {g.title} ({g.progress}%)
                      </option>
                    ))}
                  </select>
                  {goalId && (
                    <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-mono mt-0.5">
                      ✓ Esta tarefa contribui para a meta seleccionada
                    </p>
                  )}
                </div>
              )}

              {/* Subtasks Builder */}
              <div className="space-y-2 border-t border-zinc-100 dark:border-zinc-800 pt-3">
                <label className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wide block">
                  Subtarefas ({subtasks.length})
                </label>

                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {subtasks.map((sub) => (
                    <div key={sub.id} className="flex items-center justify-between gap-2 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={sub.completed}
                          onChange={() => handleToggleSubtask(sub.id)}
                          className="rounded text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5"
                        />
                        <span className={`text-xs ${sub.completed ? 'line-through text-zinc-400' : 'text-zinc-700 dark:text-zinc-300'} truncate`}>
                          {sub.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubtask(sub.id)}
                        className="text-zinc-400 hover:text-red-500 p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {subtasks.length === 0 && (
                    <p className="text-[11px] text-zinc-400 italic py-1">Nenhuma subtarefa adicionada.</p>
                  )}
                </div>

                <div className="flex gap-2 pt-1">
                  <input
                    id="new-subtask-title-input"
                    type="text"
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    placeholder="Adicionar nova subtarefa..."
                    className="flex-1 px-3 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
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
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-xs cursor-pointer"
                  >
                    Adicionar
                  </button>
                </div>
              </div>

              {/* Fase 2.1 — Notas ligadas (apenas ao editar tarefa já existente) */}
              {editingTask && (
                <div className="space-y-2 border-t border-zinc-100 dark:border-zinc-800 pt-3">
                  <label className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wide block flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Notas Ligadas ({notes.filter(n => n.linkedTaskId === editingTask.id).length})
                  </label>

                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {notes.filter(n => n.linkedTaskId === editingTask.id).map(note => (
                      <div key={note.id} className="flex items-start justify-between gap-2 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
                        <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed font-mono">
                          {note.content}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleDeleteLinkedNote(note.id)}
                          className="text-zinc-400 hover:text-red-500 p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {notes.filter(n => n.linkedTaskId === editingTask.id).length === 0 && (
                      <p className="text-[11px] text-zinc-400 italic py-1">Nenhuma nota ligada a esta tarefa.</p>
                    )}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <input
                      id="new-linked-note-input"
                      type="text"
                      value={newNoteContent}
                      onChange={(e) => setNewNoteContent(e.target.value)}
                      placeholder="Adicionar nota rápida sobre esta tarefa..."
                      className="flex-1 px-3 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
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
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-xs cursor-pointer"
                    >
                      Adicionar
                    </button>
                  </div>
                </div>
              )}

              {/* Fase 5.2 — Anexos ligados a esta tarefa (apenas ao editar tarefa já existente) */}
              {editingTask && (
                <div className="space-y-2 border-t border-zinc-100 dark:border-zinc-800 pt-3">
                  <label className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wide block flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5" />
                    Anexos ({attachments.filter(a => a.linkedTaskId === editingTask.id).length})
                  </label>

                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {attachments.filter(a => a.linkedTaskId === editingTask.id).map(att => (
                      <div key={att.id} className="flex items-center justify-between gap-2 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
                        <div className="flex items-center gap-2 min-w-0">
                          <Paperclip className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          <span className="text-xs font-mono text-zinc-700 dark:text-zinc-300 truncate">
                            {att.fileName}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteAttachment(att)}
                          className="text-zinc-400 hover:text-red-500 p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer shrink-0"
                          title="Remover anexo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {attachments.filter(a => a.linkedTaskId === editingTask.id).length === 0 && (
                      <p className="text-[11px] text-zinc-400 italic py-1">Nenhum anexo nesta tarefa.</p>
                    )}
                  </div>

                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer transition-colors">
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
              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Cancelar
                </button>
                <button
                  id="task-form-submit"
                  type="submit"
                  className="px-4 py-2 text-white rounded-lg text-xs font-semibold btn-primary-shine"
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
