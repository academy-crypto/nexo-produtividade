/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  Target,
  Calendar,
  Tag,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  X,
  FileText,
  Paperclip,
  Download,
  Loader2,
  Layers
} from 'lucide-react';
import { Goal, Category, TimeFrame, GoalStatus, ProgressMode, Milestone, Note, Task, Attachment, Plan, ActiveTab } from '../types';
import ConfirmDialog from './ConfirmDialog';
import { computeGoalProgress } from '../data/goalSync';
import { getAttachmentSignedUrl } from '../data/repository';

interface GoalsViewProps {
  goals: Goal[];
  setGoals: React.Dispatch<React.SetStateAction<Goal[]>>;
  notes: Note[];
  setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
  tasks: Task[];
  plans: Plan[];
  setActiveTab: (tab: ActiveTab) => void;
  onDeleteGoal: (id: string) => void | Promise<void>;
  onDeleteNote: (id: string) => void | Promise<void>;
  attachments: Attachment[];
  onUploadAttachment: (file: File, linked: { taskId?: string; noteId?: string; goalId?: string }) => Promise<Attachment | null | undefined>;
  onDeleteAttachment: (attachment: Attachment) => Promise<boolean | undefined>;
  /** B2/Q11: abre a criação de tarefa já com esta meta selecionada, em vez de só trocar de aba. */
  onCreateTaskForGoal: (goalId: string) => void;
}

export default function GoalsView({
  goals,
  setGoals,
  notes,
  setNotes,
  tasks,
  plans,
  setActiveTab,
  onDeleteGoal,
  onDeleteNote,
  attachments,
  onUploadAttachment,
  onDeleteAttachment,
  onCreateTaskForGoal,
}: GoalsViewProps) {
  // Fase 2.1 — Notas ligadas inline (por meta, para múltiplos cards expandidos ao mesmo tempo)
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const handleAddLinkedNote = (goalId: string) => {
    const content = (noteDrafts[goalId] || '').trim();
    if (!content) return;
    const goal = goals.find(g => g.id === goalId);
    const note: Note = {
      id: 'note_' + Math.random().toString(36).substr(2, 9),
      title: goal?.title || 'Meta',
      content,
      linkedGoalId: goalId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setNotes(prev => [note, ...prev]);
    setNoteDrafts(prev => ({ ...prev, [goalId]: '' }));
  };

  const handleDeleteLinkedNote = (noteId: string) => {
    onDeleteNote(noteId);
  };

  // Fase 6.3 — Anexos ligados diretamente a esta meta
  const [uploadingGoalId, setUploadingGoalId] = useState<string | null>(null);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [downloadingAttachmentId, setDownloadingAttachmentId] = useState<string | null>(null);
  const [deletingGoalId, setDeletingGoalId] = useState<string | null>(null);

  const handleGoalFileSelected = async (goalId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingGoalId(goalId);
    try {
      await onUploadAttachment(file, { goalId });
    } finally {
      setUploadingGoalId(null);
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
  const [timeframeFilter, setTimeframeFilter] = useState<TimeFrame | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<Category | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<GoalStatus | 'All'>('All');

  // Expanded goal card IDs (to show/edit milestones)
  const [expandedGoalIds, setExpandedGoalIds] = useState<string[]>([]);
  const [milestoneDrafts, setMilestoneDrafts] = useState<Record<string, string>>({});

  // Modal form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('Trabalho');
  const [timeFrame, setTimeFrame] = useState<TimeFrame>('medium');
  const [targetDate, setTargetDate] = useState('2026-12-31');
  const [status, setStatus] = useState<GoalStatus>('active');
  const [progressMode, setProgressMode] = useState<ProgressMode>('milestones');
  const [currentValue, setCurrentValue] = useState<number>(0);
  const [targetValue, setTargetValue] = useState<number>(100);
  const [unit, setUnit] = useState<string>('');
  const [manualProgress, setManualProgress] = useState<number>(0);
  const [milestonesInput, setMilestonesInput] = useState<string>(''); // comma or newline separated

  const toggleExpand = (id: string) => {
    if (expandedGoalIds.includes(id)) {
      setExpandedGoalIds(expandedGoalIds.filter(gid => gid !== id));
    } else {
      setExpandedGoalIds([...expandedGoalIds, id]);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingGoal(null);
    setTitle('');
    setDescription('');
    setCategory('Trabalho');
    setTimeFrame('medium');
    setTargetDate('2026-12-31');
    setStatus('active');
    setProgressMode('milestones');
    setCurrentValue(0);
    setTargetValue(100);
    setUnit('');
    setManualProgress(0);
    setMilestonesInput('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (goal: Goal) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setDescription(goal.description || '');
    setCategory(goal.category);
    setTimeFrame(goal.timeFrame);
    setTargetDate(goal.targetDate);
    setStatus(goal.status ?? 'active');
    setProgressMode(goal.progressMode ?? 'milestones');
    setCurrentValue(goal.currentValue ?? 0);
    setTargetValue(goal.targetValue ?? 100);
    setUnit(goal.unit ?? '');
    setManualProgress(goal.progressMode === 'manual' ? goal.progress : 0);
    setMilestonesInput('');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingGoal(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const buildGoalFields = (existingGoal?: Goal) => {
      const base = {
        title: title.trim(),
        description: description.trim(),
        category,
        timeFrame,
        targetDate,
        status,
        progressMode,
        progress: 0 as number,
      } as Partial<Goal>;

      if (progressMode === 'numeric') {
        base.currentValue = currentValue;
        base.targetValue = targetValue;
        base.unit = unit || undefined;
        base.progress = targetValue > 0 ? Math.round((currentValue / targetValue) * 100) : 0;
      } else if (progressMode === 'manual') {
        base.progress = Math.min(100, Math.max(0, manualProgress));
      } else if (existingGoal) {
        // D1 (auditoria Rodada 2): ao editar uma meta com progressMode
        // milestones/tasks (padrão), NÃO zerar o progresso derivado — antes o
        // `progress: 0` do base sobrescrevia o progresso real no spread.
        base.progress = existingGoal.progress ?? 0;
      }

      return base;
    };

    if (editingGoal) {
      setGoals(goals.map(g => {
        if (g.id !== editingGoal.id) return g;
        const fields = buildGoalFields(g);
        return { ...g, ...fields };
      }));
    } else {
      const lines = milestonesInput.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      const parsedMilestones: Milestone[] = lines.map((m, index) => ({
        id: `m_${Math.random().toString(36).substr(2, 9)}_${index}`,
        title: m,
        completed: false
      }));

      const fields = buildGoalFields();
      const newGoal: Goal = {
        id: 'g_' + Math.random().toString(36).substr(2, 9),
        ...fields,
        milestones: parsedMilestones,
      } as Goal;

      setGoals([...goals, newGoal]);
      setExpandedGoalIds([...expandedGoalIds, newGoal.id]);
    }

    handleCloseModal();
  };

  const handleDeleteGoal = (id: string) => {
    setDeletingGoalId(id);
  };

  // Fase 6.1 — progresso agora considera milestones E tarefas vinculadas
  // (goalId), não só milestones. computeGoalProgress faz a média das duas
  // fontes quando ambas existem.
  const toggleMilestone = (goalId: string, milestoneId: string) => {
    setGoals(goals.map(goal => {
      if (goal.id !== goalId) return goal;

      const updatedMilestones = goal.milestones.map(m =>
        m.id === milestoneId ? { ...m, completed: !m.completed } : m
      );
      const linkedTasks = tasks.filter(t => t.goalId === goal.id);
      const progress = computeGoalProgress({ ...goal, milestones: updatedMilestones }, linkedTasks);

      return {
        ...goal,
        milestones: updatedMilestones,
        progress
      };
    }));
  };

  const addQuickMilestone = (goalId: string, milestoneTitle: string) => {
    if (!milestoneTitle.trim()) return;
    setGoals(goals.map(goal => {
      if (goal.id !== goalId) return goal;

      const newMilestone: Milestone = {
        id: `m_${Math.random().toString(36).substr(2, 9)}`,
        title: milestoneTitle.trim(),
        completed: false
      };

      const updatedMilestones = [...goal.milestones, newMilestone];
      const linkedTasks = tasks.filter(t => t.goalId === goal.id);
      const progress = computeGoalProgress({ ...goal, milestones: updatedMilestones }, linkedTasks);

      return {
        ...goal,
        milestones: updatedMilestones,
        progress
      };
    }));
  };

  const deleteMilestone = (goalId: string, milestoneId: string) => {
    setGoals(goals.map(goal => {
      if (goal.id !== goalId) return goal;

      const updatedMilestones = goal.milestones.filter(m => m.id !== milestoneId);
      const linkedTasks = tasks.filter(t => t.goalId === goal.id);
      const progress = computeGoalProgress({ ...goal, milestones: updatedMilestones }, linkedTasks);

      return {
        ...goal,
        milestones: updatedMilestones,
        progress
      };
    }));
  };

  const getStatusStyle = (s?: GoalStatus) => {
    switch (s) {
      case 'paused': return 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300';
      case 'completed': return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300';
      case 'archived': return 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400';
      default: return 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-300';
    }
  };
  const getStatusLabel = (s?: GoalStatus) => {
    switch (s) {
      case 'paused': return 'Pausada';
      case 'completed': return 'Concluída';
      case 'archived': return 'Arquivada';
      default: return 'Ativa';
    }
  };

  // Filtering
  const filteredGoals = goals.filter(g => {
    const matchesTimeframe = timeframeFilter === 'All' || g.timeFrame === timeframeFilter;
    const matchesCategory = categoryFilter === 'All' || g.category === categoryFilter;
    const matchesStatus = statusFilter === 'All' || (g.status ?? 'active') === statusFilter;
    return matchesTimeframe && matchesCategory && matchesStatus;
  });

  const getTimeframeLabel = (tf: TimeFrame) => {
    switch (tf) {
      case 'short': return 'Curto Prazo';
      case 'medium': return 'Médio Prazo';
      case 'long': return 'Longo Prazo';
    }
  };

  const getTimeframeStyle = (tf: TimeFrame) => {
    switch (tf) {
      case 'short': return 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200';
      case 'medium': return 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300';
      case 'long': return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300';
    }
  };

  return (
    <div className="space-y-6">

      {/* 1. Toolbar & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-syne font-bold text-zinc-950 dark:text-white leading-none">
            Metas e Objetivos Estratégicos
          </h2>
          <p className="text-xs text-zinc-500 mt-1.5">
            Cadastre objetivos de curto, médio e longo prazo e distribua-os em marcos acionáveis.
          </p>
        </div>

        <button
          id="btn-new-goal"
          onClick={handleOpenCreateModal}
          className="inline-flex items-center justify-center gap-2 px-3 py-1.5 text-white font-semibold rounded-md text-xs transition-colors self-start sm:self-auto btn-primary-shine"
        >
          <Plus className="w-4 h-4" />
          Nova Meta
        </button>
      </div>

      {/* 2. Filters Grid */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-3 shadow-sm flex flex-wrap gap-3 items-center">
        <span className="text-xs font-bold text-gray-500 dark:text-zinc-400 font-mono uppercase tracking-wider">
          Filtros:
        </span>

        {/* Timeframe selector tabs */}
        <div className="flex bg-[#F8F9FA] dark:bg-zinc-950 p-0.5 rounded-md border border-gray-200 dark:border-zinc-800 gap-0.5">
          {['All', 'short', 'medium', 'long'].map((tf) => (
            <button
              key={tf}
              id={`filter-goal-tf-${tf}`}
              onClick={() => setTimeframeFilter(tf as any)}
              className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${timeframeFilter === tf
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
            >
              {tf === 'All' ? 'Todos' : tf === 'short' ? 'Curto' : tf === 'medium' ? 'Médio' : 'Longo'}
            </button>
          ))}
        </div>

        {/* Category selector */}
        <select
          id="filter-goal-category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as any)}
          className="px-3 py-1 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
        >
          <option value="All">Todas as Categorias</option>
          <option value="Trabalho">Trabalho</option>
          <option value="Pessoal">Pessoal</option>
          <option value="Saúde">Saúde</option>
          <option value="Finanças">Finanças</option>
          <option value="Estudos">Estudos</option>
        </select>

        {/* Status filter tabs */}
        <div className="flex bg-[#F8F9FA] dark:bg-zinc-950 p-0.5 rounded-md border border-gray-200 dark:border-zinc-800 gap-0.5">
          {(['All', 'active', 'paused', 'completed', 'archived'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${statusFilter === s
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
            >
              {s === 'All' ? 'Todas' : s === 'active' ? 'Ativas' : s === 'paused' ? 'Pausadas' : s === 'completed' ? 'Concluídas' : 'Arquivadas'}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Goals List / Expandable Cards */}
      <div className="space-y-4">
        {filteredGoals.length > 0 ? (
          filteredGoals.map((goal) => {
            const isExpanded = expandedGoalIds.includes(goal.id);
            return (
              <div
                key={goal.id}
                className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg overflow-hidden shadow-sm transition-shadow"
              >
                {/* Main Goal Header Panel */}
                <div
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
                  onClick={() => toggleExpand(goal.id)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded-full ${getTimeframeStyle(goal.timeFrame)}`}>
                        {getTimeframeLabel(goal.timeFrame)}
                      </span>
                      {(goal.status && goal.status !== 'active') && (
                        <span className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded-full ${getStatusStyle(goal.status)}`}>
                          {getStatusLabel(goal.status)}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 font-semibold font-mono">
                        <Tag className="w-3.5 h-3.5 text-zinc-400" />
                        {goal.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 font-mono">
                        <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                        Até: {goal.targetDate}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-zinc-950 dark:text-white mt-2 leading-snug">
                      {goal.title}
                    </h3>

                    {goal.description && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed max-w-2xl">
                        {goal.description}
                      </p>
                    )}
                  </div>

                  {/* Progress Ring and Actions */}
                  <div className="flex items-center gap-6 shrink-0 self-end sm:self-auto">

                    <div className="flex flex-col items-end">
                      <div className="flex items-center gap-1.5 mb-1 group relative cursor-help">
                        <span className="text-[11px] text-zinc-400 font-mono">Progresso ℹ️</span>
                        <span className="text-xs font-bold text-zinc-900 dark:text-white font-mono tabular-nums">{goal.progress}%</span>

                        {/* B1: Tooltip de Decomposição do Progresso */}
                        <div className="absolute right-0 bottom-full mb-2 hidden group-hover:block w-48 p-2 bg-zinc-900 text-white text-[11px] rounded shadow-lg z-20 space-y-1">
                          <p className="font-bold border-b border-zinc-700 pb-1">Cálculo de Progresso</p>
                          <p>• Marcos ({goal.milestones.length}): {goal.milestones.length > 0 ? Math.round((goal.milestones.filter(m => m.completed).length / goal.milestones.length) * 100) : 0}%</p>
                          <p>• Tarefas ({tasks.filter(t => t.goalId === goal.id).length}): {tasks.filter(t => t.goalId === goal.id).length > 0 ? Math.round((tasks.filter(t => t.goalId === goal.id && t.status === 'completed').length / tasks.filter(t => t.goalId === goal.id).length) * 100) : 0}%</p>
                        </div>
                      </div>
                      <div className="w-28 bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full relative">
                        <div
                          className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-full transition-all duration-300 relative rounded-full"
                          style={{ width: `${goal.progress}%` }}
                        >
                          {goal.progress > 0 && (
                            <div
                              className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-emerald-400 rounded-full"
                              style={{ boxShadow: '0 0 8px 3px rgba(99, 102, 241, 0.55)' }}
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        id={`edit-goal-${goal.id}`}
                        onClick={() => handleOpenEditModal(goal)}
                        className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                        title="Editar Meta"
                      >
                        <Edit3 className="w-4.5 h-4.5" />
                      </button>
                      {(goal.status ?? 'active') === 'active' && (
                        <button
                          onClick={() => setGoals(goals.map(g => g.id === goal.id ? { ...g, status: 'paused' } : g))}
                          className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                          title="Pausar Meta"
                        >
                          <span className="text-xs font-bold">⏸</span>
                        </button>
                      )}
                      {(goal.status ?? 'active') === 'paused' && (
                        <button
                          onClick={() => setGoals(goals.map(g => g.id === goal.id ? { ...g, status: 'active' } : g))}
                          className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                          title="Reativar Meta"
                        >
                          <span className="text-xs font-bold">▶</span>
                        </button>
                      )}
                      {(goal.status ?? 'active') !== 'completed' && (goal.status ?? 'active') !== 'archived' && (
                        <button
                          onClick={() => setGoals(goals.map(g => g.id === goal.id ? { ...g, status: 'completed' } : g))}
                          className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                          title="Concluir Meta"
                        >
                          <span className="text-xs font-bold">✓</span>
                        </button>
                      )}
                      <button
                        id={`delete-goal-${goal.id}`}
                        onClick={() => handleDeleteGoal(goal.id)}
                        className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                        title="Excluir Meta"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                      <button
                        id={`toggle-expand-${goal.id}`}
                        onClick={() => toggleExpand(goal.id)}
                        className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                      >
                        {isExpanded ? <ChevronUp className="w-4.5 h-4.5" /> : <ChevronDown className="w-4.5 h-4.5" />}
                      </button>
                    </div>

                  </div>
                </div>

                {/* Expanded Milestones Content */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 bg-[#F8F9FA]/50 dark:bg-zinc-950/20 space-y-3">
                    <div>
                      <h4 className="text-[11px] font-bold text-gray-500 dark:text-zinc-400 font-mono uppercase tracking-wider mb-2">
                        Marcos e Passos de Conclusão ({goal.milestones.length})
                      </h4>

                      <div className="space-y-1">
                        {goal.milestones.map((milestone) => (
                          <div
                            key={milestone.id}
                            className="flex items-center justify-between p-1.5 rounded-md bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800/60 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                id={`toggle-milestone-${goal.id}-${milestone.id}`}
                                onClick={() => toggleMilestone(goal.id, milestone.id)}
                                className="text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shrink-0"
                              >
                                {milestone.completed ? (
                                  <CheckSquare className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                                ) : (
                                  <Square className="w-4.5 h-4.5 shrink-0" />
                                )}
                              </button>
                              <span className={`text-xs font-medium truncate ${milestone.completed
                                ? 'line-through text-zinc-400 dark:text-zinc-500'
                                : 'text-zinc-700 dark:text-zinc-300'
                                }`}>
                                {milestone.title}
                              </span>
                            </div>

                            <button
                              id={`delete-milestone-${goal.id}-${milestone.id}`}
                              onClick={() => deleteMilestone(goal.id, milestone.id)}
                              className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
                              title="Remover Marco"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}

                        {goal.milestones.length === 0 && (
                          <p className="text-xs text-zinc-400 dark:text-zinc-500 py-2 italic text-center">
                            Nenhum marco de progresso adicionado ainda. Adicione abaixo para medir sua conclusão de forma científica.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Quick Milestone Adder */}
                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex gap-1.5">
                      <input
                        id={`quick-milestone-input-${goal.id}`}
                        type="text"
                        value={milestoneDrafts[goal.id] || ''}
                        onChange={(e) => setMilestoneDrafts(prev => ({ ...prev, [goal.id]: e.target.value }))}
                        placeholder="Adicionar novo marco estratégico para esta meta..."
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const val = (milestoneDrafts[goal.id] || '').trim();
                            if (val) {
                              addQuickMilestone(goal.id, val);
                              setMilestoneDrafts(prev => ({ ...prev, [goal.id]: '' }));
                            }
                          }
                        }}
                        className="flex-1 px-2.5 py-1.5 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-md text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <button
                        id={`quick-milestone-add-btn-${goal.id}`}
                        onClick={() => {
                          const val = (milestoneDrafts[goal.id] || '').trim();
                          if (val) {
                            addQuickMilestone(goal.id, val);
                            setMilestoneDrafts(prev => ({ ...prev, [goal.id]: '' }));
                          }
                        }}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-md shrink-0 transition-colors"
                      >
                        Adicionar
                      </button>
                    </div>

                    {/* Tarefas Vinculadas a Esta Meta + B2/Q11 Criar Tarefa para esta Meta */}
                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-[11px] font-bold text-gray-500 dark:text-zinc-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                          <CheckSquare className="w-3 h-3 text-indigo-500" />
                          Tarefas Vinculadas ({tasks.filter(t => t.goalId === goal.id).length})
                        </h4>
                        <button
                          type="button"
                          onClick={() => onCreateTaskForGoal(goal.id)}
                          className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          + Criar Tarefa Vinculada
                        </button>
                      </div>
                      <div className="space-y-1">
                        {tasks.filter(t => t.goalId === goal.id).map(task => (
                          <button
                            key={task.id}
                            onClick={() => setActiveTab('tasks')}
                            className="w-full text-left flex items-center justify-between p-1.5 rounded-md bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800/60 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                          >
                            <span className={`text-xs ${task.status === 'completed' ? 'line-through text-zinc-400 dark:text-zinc-500' : 'text-zinc-700 dark:text-zinc-300'} truncate`}>
                              {task.title}
                            </span>
                            <span className={`text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded-full ${task.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                              }`}>
                              {task.status === 'completed' ? 'Concluída' : 'Pendente'}
                            </span>
                          </button>
                        ))}
                        {tasks.filter(t => t.goalId === goal.id).length === 0 && (
                          <p className="text-xs text-zinc-400 dark:text-zinc-500 py-1 italic">
                            Nenhuma tarefa vinculada a esta meta.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Fase 2.1 — Notas Ligadas a Esta Meta */}
                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <h4 className="text-[11px] font-bold text-gray-500 dark:text-zinc-400 font-mono uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <FileText className="w-3 h-3" />
                        Notas Ligadas ({notes.filter(n => n.linkedGoalId === goal.id).length})
                      </h4>

                      <div className="space-y-1 mb-2">
                        {notes.filter(n => n.linkedGoalId === goal.id).map(note => (
                          <div
                            key={note.id}
                            className="flex items-start justify-between gap-2 p-1.5 rounded-md bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800/60"
                          >
                            <span className="text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap break-words">
                              {note.content}
                            </span>
                            <button
                              onClick={() => handleDeleteLinkedNote(note.id)}
                              className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-red-500 shrink-0"
                              title="Remover nota"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        {notes.filter(n => n.linkedGoalId === goal.id).length === 0 && (
                          <p className="text-xs text-zinc-400 dark:text-zinc-500 py-1 italic">
                            Nenhuma nota ligada a esta meta.
                          </p>
                        )}
                      </div>

                      <div className="flex gap-1.5">
                        <input
                          id={`quick-note-input-${goal.id}`}
                          type="text"
                          value={noteDrafts[goal.id] || ''}
                          onChange={(e) => setNoteDrafts(prev => ({ ...prev, [goal.id]: e.target.value }))}
                          placeholder="Adicionar nota rápida sobre esta meta..."
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddLinkedNote(goal.id);
                            }
                          }}
                          className="flex-1 px-2.5 py-1.5 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-md text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        <button
                          onClick={() => handleAddLinkedNote(goal.id)}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-md shrink-0 transition-colors"
                        >
                          Adicionar
                        </button>
                      </div>
                    </div>

                    {/* Fase 6.5 — Planos Ligados a Esta Meta (edição fica no módulo de Planos) */}
                    {plans.some(p => p.goalId === goal.id) && (
                      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                        <h4 className="text-[11px] font-bold text-gray-500 dark:text-zinc-400 font-mono uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <Layers className="w-3 h-3" />
                          Planos Ligados ({plans.filter(p => p.goalId === goal.id).length})
                        </h4>
                        <div className="space-y-1">
                          {plans.filter(p => p.goalId === goal.id).map(plan => (
                            <button
                              key={plan.id}
                              onClick={() => setActiveTab('plans')}
                              className="w-full text-left flex items-center justify-between p-1.5 rounded-md bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800/60 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                            >
                              <span className="text-xs text-zinc-700 dark:text-zinc-300 truncate">{plan.title}</span>
                              <span className="text-[11px] text-zinc-400 font-mono shrink-0">{plan.duration}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Fase 6.3 — Anexos Ligados Diretamente a Esta Meta */}
                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <h4 className="text-[11px] font-bold text-gray-500 dark:text-zinc-400 font-mono uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Paperclip className="w-3 h-3" />
                        Anexos ({attachments.filter(a => a.linkedGoalId === goal.id).length})
                      </h4>

                      <div className="space-y-1.5 mb-2 max-h-32 overflow-y-auto">
                        {attachments.filter(a => a.linkedGoalId === goal.id).map(att => (
                          <div key={att.id} className="flex items-center justify-between gap-2 bg-white dark:bg-zinc-900 px-2.5 py-1.5 rounded-md border border-gray-200 dark:border-zinc-800/60">
                            <button
                              type="button"
                              onClick={() => handleDownloadAttachment(att)}
                              className="flex items-center gap-2 min-w-0 text-left hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                            >
                              {downloadingAttachmentId === att.id ? (
                                <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
                              ) : (
                                <Download className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
                              )}
                              <span className="text-xs text-zinc-700 dark:text-zinc-300 truncate font-medium">
                                {att.fileName}
                              </span>
                              {att.fileSize && (
                                <span className="text-[11px] text-zinc-400 shrink-0">{formatFileSize(att.fileSize)}</span>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteAttachment(att)}
                              className="text-zinc-400 hover:text-red-500 p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        {attachments.filter(a => a.linkedGoalId === goal.id).length === 0 && (
                          <p className="text-xs text-zinc-400 dark:text-zinc-500 py-1 italic">
                            Nenhum anexo nesta meta.
                          </p>
                        )}
                      </div>

                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer transition-colors">
                        {uploadingGoalId === goal.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Paperclip className="w-3.5 h-3.5" />
                        )}
                        {uploadingGoalId === goal.id ? 'Enviando...' : 'Anexar Ficheiro'}
                        <input
                          type="file"
                          className="hidden"
                          disabled={uploadingGoalId === goal.id}
                          onChange={(e) => handleGoalFileSelected(goal.id, e)}
                        />
                      </label>
                    </div>
                  </div>

                )}
              </div>
            );
          })
        ) : (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl py-12 text-center text-zinc-400 dark:text-zinc-500">
            <Target className="w-8 h-8 mx-auto stroke-1 text-zinc-300 dark:text-zinc-700 mb-2" />
            <p className="text-xs">Nenhuma meta estratégica listada neste filtro.</p>
          </div>
        )}
      </div>

      {/* 4. Goal Creation / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">

            {/* Modal Header */}
            <div className="h-14 px-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="font-semibold text-sm text-zinc-900 dark:text-white">
                {editingGoal ? 'Editar Meta Estratégica' : 'Nova Meta Estratégica'}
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

              {/* Title */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Nome da Meta *
                </label>
                <input
                  id="goal-title-input"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Correr Meia Maratona, Elevar reserva de emergência..."
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none text-zinc-950 dark:text-white"
                />
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Definição ou Motivação (opcional)
                </label>
                <textarea
                  id="goal-desc-input"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Por que este objetivo é vital para sua vida ou carreira?"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none text-zinc-950 dark:text-white"
                />
              </div>

              {/* Form Configs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {/* Category */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Categoria
                  </label>
                  <select
                    id="goal-category-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none text-zinc-950 dark:text-white"
                  >
                    <option value="Trabalho">Trabalho</option>
                    <option value="Pessoal">Pessoal</option>
                    <option value="Saúde">Saúde</option>
                    <option value="Finanças">Finanças</option>
                    <option value="Estudos">Estudos</option>
                  </select>
                </div>

                {/* Horizon */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Horizonte Temporal
                  </label>
                  <select
                    id="goal-timeframe-select"
                    value={timeFrame}
                    onChange={(e) => setTimeFrame(e.target.value as TimeFrame)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none text-zinc-950 dark:text-white"
                  >
                    <option value="short">Curto Prazo (até 3 meses)</option>
                    <option value="medium">Médio Prazo (até 1 ano)</option>
                    <option value="long">Longo Prazo (mais de 1 ano)</option>
                  </select>
                </div>

                {/* Target Date */}
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Data Limite Estimada
                  </label>
                  <input
                    id="goal-date-input"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none text-zinc-950 dark:text-white"
                  />
                </div>

                {/* Status selector — only on edit (new goals start as active) */}
                {editingGoal && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Estado da Meta
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as GoalStatus)}
                      className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none text-zinc-950 dark:text-white"
                    >
                      <option value="active">Ativa</option>
                      <option value="paused">Pausada</option>
                      <option value="completed">Concluída</option>
                      <option value="archived">Arquivada</option>
                    </select>
                  </div>
                )}

              </div>

              {/* Progress Mode Selector */}
              <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Modo de Progresso
                </label>
                <div className="flex bg-[#F8F9FA] dark:bg-zinc-950 p-0.5 rounded-md border border-gray-200 dark:border-zinc-800 gap-0.5">
                  {([
                    { value: 'milestones' as ProgressMode, label: 'Marcos', hint: 'Baseado nos marcos' },
                    { value: 'tasks' as ProgressMode, label: 'Tarefas', hint: 'Baseado nas tarefas vinculadas' },
                    { value: 'manual' as ProgressMode, label: 'Manual', hint: 'Define a percentagem' },
                    { value: 'numeric' as ProgressMode, label: 'Numérico', hint: 'Valor atual / alvo' },
                  ]).map((mode) => (
                    <button
                      key={mode.value}
                      type="button"
                      onClick={() => setProgressMode(mode.value)}
                      className={`flex-1 px-2 py-1.5 rounded text-[11px] font-bold transition-all ${progressMode === mode.value
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                        }`}
                      title={mode.hint}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-zinc-400">{{
                  milestones: 'Progresso calculado pela média entre marcos concluídos e tarefas vinculadas.',
                  tasks: 'Progresso calculado apenas pelas tarefas vinculadas concluídas.',
                  manual: 'Define manualmente a percentagem de progresso.',
                  numeric: 'Define valor atual e alvo (ex: 750/1000 livros).',
                }[progressMode]}</p>
              </div>

              {/* Numeric Goal Fields */}
              {progressMode === 'numeric' && (
                <div className="grid grid-cols-3 gap-2 p-3 bg-zinc-50 dark:bg-zinc-950 rounded-lg border border-zinc-200 dark:border-zinc-800">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-zinc-500">Valor Atual</label>
                    <input
                      type="number"
                      min={0}
                      value={currentValue}
                      onChange={(e) => setCurrentValue(Math.max(0, Number(e.target.value)))}
                      className="w-full px-2 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md text-xs focus:outline-none text-zinc-950 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-zinc-500">Valor Alvo</label>
                    <input
                      type="number"
                      min={1}
                      value={targetValue}
                      onChange={(e) => setTargetValue(Math.max(1, Number(e.target.value)))}
                      className="w-full px-2 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md text-xs focus:outline-none text-zinc-950 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-zinc-500">Unidade</label>
                    <input
                      type="text"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      placeholder="ex: livros, km, €"
                      className="w-full px-2 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md text-xs focus:outline-none text-zinc-950 dark:text-white"
                    />
                  </div>
                </div>
              )}

              {/* Manual Progress Slider */}
              {progressMode === 'manual' && (
                <div className="space-y-1.5 p-3 bg-zinc-50 dark:bg-zinc-950 rounded-lg border border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-zinc-500">Progresso Manual</label>
                    <span className="text-xs font-bold text-indigo-600 tabular-nums">{manualProgress}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={manualProgress}
                    onChange={(e) => setManualProgress(Number(e.target.value))}
                    className="w-full h-1.5 accent-indigo-600"
                  />
                </div>
              )}

              {/* Milestones seed block — only on creation and when mode is milestones */}
              {!editingGoal && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Marcos Iniciais (Insira um por linha)
                  </label>
                  <textarea
                    id="goal-milestones-seed"
                    rows={3}
                    value={milestonesInput}
                    onChange={(e) => setMilestonesInput(e.target.value)}
                    placeholder={`Ex:\nCompletar prova de 10km\nAumentar volume de treinos\nTreino longo de 18km concluído`}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs focus:outline-none text-zinc-950 dark:text-white font-sans"
                  />
                </div>
              )}

              {/* Form Actions */}
              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Cancelar
                </button>
                <button
                  id="goal-form-submit"
                  type="submit"
                  className="px-4 py-2 text-white rounded-lg text-xs font-semibold btn-primary-shine"
                >
                  {editingGoal ? 'Guardar Alterações' : 'Criar Objetivo'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Modal de confirmação de exclusão */}
      <ConfirmDialog
        open={!!deletingGoalId}
        title="Excluir Meta Estratégica"
        message="Tem certeza de que deseja excluir esta meta? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        variant="danger"
        onConfirm={() => {
          if (deletingGoalId) onDeleteGoal(deletingGoalId);
          setDeletingGoalId(null);
        }}
        onCancel={() => setDeletingGoalId(null)}
      />
    </div>
  );
}
