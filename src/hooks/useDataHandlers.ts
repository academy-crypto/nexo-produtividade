/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Task, Goal, Habit, DailyPlanning, WeeklyReview, Plan, Note, TaskTemplate, Attachment,
  ActivityLogEntry, AutomationRule, NotificationPreferences, TaskStatus,
} from '../types';
import {
  uploadAttachment, deleteAttachmentFile, unlinkAttachment, saveNotificationPreferences, prefs,
} from '../data/repository';
import { unlinkTasksFromGoal, unlinkNotesFromGoal, unlinkNotesFromTask, unlinkPlansFromGoal } from '../data/cascade';
import { toLocalDateStr, todayLocalStr } from '../data/dateUtils';
import { calculateStreak } from '../data/streakUtils';

// Dados de exemplo inline (mockData.ts foi removido — dados reais vêm do Supabase).
// A-03 (Auditoria Anti-Slop): "Carregar dados de exemplo" prometia demo e zerava o
// workspace. Agora carrega conteúdo de demonstração real e coerente.
const today = todayLocalStr();
const mkDaysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toLocalDateStr(d);
};
const mkDaysAhead = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toLocalDateStr(d);
};

const INITIAL_TASKS: Task[] = [
  {
    id: 'demo_task_1', title: 'Revisar e-mail do projeto', description: 'Responder pendências da equipe antes da reunião.',
    priority: 'high', status: 'todo', dueDate: today, category: 'Trabalho', createdAt: new Date().toISOString(),
    dueTime: '09:00', estimateMinutes: 30,
  },
  {
    id: 'demo_task_2', title: 'Caminhada de 30 minutos', priority: 'medium', status: 'completed',
    dueDate: mkDaysAgo(1), category: 'Saúde', createdAt: mkDaysAgo(1) + 'T08:00:00.000Z', completedAt: mkDaysAgo(1) + 'T08:35:00.000Z',
  },
  {
    id: 'demo_task_3', title: 'Pagar fatura do cartão', priority: 'critical', status: 'todo',
    dueDate: mkDaysAhead(2), category: 'Finanças', createdAt: new Date().toISOString(), estimateMinutes: 15,
  },
  {
    id: 'demo_task_4', title: 'Ler capítulo do livro', description: 'Capítulo 3 — Gestão de tempo.',
    priority: 'low', status: 'todo', dueDate: mkDaysAhead(1), category: 'Estudos', createdAt: new Date().toISOString(),
    dueTime: '21:00', estimateMinutes: 45,
  },
  {
    id: 'demo_task_5', title: 'Organizar mesa de trabalho', priority: 'medium', status: 'in_progress',
    dueDate: today, category: 'Pessoal', createdAt: new Date().toISOString(),
  },
];

const INITIAL_GOALS: Goal[] = [
  {
    id: 'demo_goal_1', title: 'Ler 12 livros em 2026', timeFrame: 'long', category: 'Estudos', progress: 25,
    targetDate: mkDaysAhead(300), status: 'active', progressMode: 'numeric', currentValue: 3, targetValue: 12, unit: 'livros',
    milestones: [
      { id: 'demo_m_1_1', title: '3 livros (25%)', completed: true },
      { id: 'demo_m_1_2', title: '6 livros (50%)', completed: false },
      { id: 'demo_m_1_3', title: '9 livros (75%)', completed: false },
    ],
    description: 'Meta anual de leitura — 1 livro por mês em média.',
  },
  {
    id: 'demo_goal_2', title: 'Correr 5 km sem parar', timeFrame: 'medium', category: 'Saúde', progress: 40,
    targetDate: mkDaysAhead(60), status: 'active', progressMode: 'manual',
    milestones: [
      { id: 'demo_m_2_1', title: 'Correr 2 km', completed: true },
      { id: 'demo_m_2_2', title: 'Correr 3.5 km', completed: true },
      { id: 'demo_m_2_3', title: 'Correr 5 km', completed: false },
    ],
    description: 'Aumentar resistência cardiovascular gradualmente.',
  },
];

const INITIAL_HABITS: Habit[] = [
  {
    id: 'demo_habit_1', title: 'Beber água', category: 'Saúde', streak: 6, bestStreak: 9,
    history: [mkDaysAgo(6), mkDaysAgo(5), mkDaysAgo(4), mkDaysAgo(3), mkDaysAgo(2), mkDaysAgo(1)],
    frequency: 'daily', weeklyTarget: 7, habitStatus: 'active', targetPerDay: 8, unit: 'copos',
  },
  {
    id: 'demo_habit_2', title: 'Meditar 10 min', category: 'Saúde', streak: 3, bestStreak: 12,
    history: [mkDaysAgo(3), mkDaysAgo(2), mkDaysAgo(1)],
    frequency: 'daily', weeklyTarget: 6, habitStatus: 'active',
  },
  {
    id: 'demo_habit_3', title: 'Estudar inglês', category: 'Estudos', streak: 0, bestStreak: 5,
    history: [], frequency: 'weekly', weeklyTarget: 4, habitStatus: 'active', targetPerDay: 30, unit: 'min',
  },
];

const INITIAL_WEEKLY_REVIEWS: WeeklyReview[] = [
  {
    id: 'demo_review_1', weekStartDate: mkDaysAgo(7), weekEndDate: mkDaysAgo(1),
    completedHighlights: ['Entreguei o relatório semanal', 'Mantive a rotina de caminhada'],
    pendingItems: ['Organizar documentos do cartório'],
    lessonsLearned: 'Planejar o dia na noite anterior ajuda a começar mais rápido.',
    focusNextWeek: [{ text: 'Fechar orçamento do mês' }, { text: 'Marcar consulta odontológica' }],
    wellbeingScore: 4,
  },
];

const INITIAL_PLANS: Plan[] = [
  {
    id: 'demo_plan_1', title: 'Preparação para meia maratona', description: 'Plano de 12 semanas de treino progressivo.',
    category: 'Saúde', duration: 'Médio Prazo', status: 'active', startDate: mkDaysAgo(5), targetDate: mkDaysAhead(80),
    createdAt: mkDaysAgo(5),
    milestones: [
      { id: 'demo_p_1_1', title: 'Base de 10 km/semana', completed: false },
      { id: 'demo_p_1_2', title: 'Roda longa de 15 km', completed: false },
    ],
  },
];

const INITIAL_DAILY_PLANNING: DailyPlanning = {
  date: today,
  mainFocus: 'Fechar as pendências do projeto antes do almoço',
  priorities: [
    { text: 'Revisar e-mail do projeto', completed: false, timeSlot: '09:00' },
    { text: 'Pagar fatura do cartão', completed: false, timeSlot: '11:30' },
    { text: 'Caminhada de 30 minutos', completed: true, timeSlot: '18:00' },
  ],
  quickNotes: 'Exemplo de demonstração — substitua pelos seus dados.',
  waterIntake: 3,
  mood: 'focused',
};

interface UseDataHandlersOptions {
  session: Session | null;
  todayStr: string;
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  goals: Goal[];
  setGoals: React.Dispatch<React.SetStateAction<Goal[]>>;
  habits: Habit[];
  setHabits: React.Dispatch<React.SetStateAction<Habit[]>>;
  setPlanning: React.Dispatch<React.SetStateAction<DailyPlanning>>;
  setReviews: React.Dispatch<React.SetStateAction<WeeklyReview[]>>;
  setPlans: React.Dispatch<React.SetStateAction<Plan[]>>;
  notes: Note[];
  setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
  taskTemplates: TaskTemplate[];
  setTaskTemplates: React.Dispatch<React.SetStateAction<TaskTemplate[]>>;
  attachments: Attachment[];
  setAttachments: React.Dispatch<React.SetStateAction<Attachment[]>>;
  setActivityLog: React.Dispatch<React.SetStateAction<ActivityLogEntry[]>>;
  setAutomationRules: React.Dispatch<React.SetStateAction<AutomationRule[]>>;
  setNotificationPrefs: React.Dispatch<React.SetStateAction<NotificationPreferences>>;
  recordActivity: (entityType: any, entityId: string, entityTitle: string, action: any, details?: string) => void;
  setAttachmentConfirmState: React.Dispatch<React.SetStateAction<{
    open: boolean;
    linked: Attachment[];
    resolve?: (wantsDelete: boolean) => void;
  }>>;
  setUndoToast: React.Dispatch<React.SetStateAction<{ open: boolean; message: string; onUndo: () => void } | null>>;
  userName: string;
  userEmail: string;
}

export function useDataHandlers({
  session,
  todayStr,
  tasks,
  setTasks,
  goals,
  setGoals,
  habits,
  setHabits,
  setPlanning,
  setReviews,
  setPlans,
  notes,
  setNotes,
  setTaskTemplates,
  attachments,
  setAttachments,
  setActivityLog,
  setAutomationRules,
  setNotificationPrefs,
  recordActivity,
  setAttachmentConfirmState,
  setUndoToast,
  userName,
  userEmail,
}: UseDataHandlersOptions) {

  const toggleTaskStatus = useCallback((id: string, source: 'user' | 'assistant' = 'user') => {
    const currentTask = tasks.find(t => t.id === id);
    if (currentTask) {
      const nextStatus = currentTask.status === 'completed' ? 'todo' : 'completed';
      const sourceSuffix = source === 'assistant' ? ' (via assistente de IA)' : '';
      recordActivity(
        'task',
        currentTask.id,
        currentTask.title,
        nextStatus === 'completed' ? 'completed' : 'status_changed',
        nextStatus === 'completed'
          ? (source === 'assistant' ? 'Concluida via assistente de IA' : undefined)
          : `${currentTask.status} -> ${nextStatus}${sourceSuffix}`
      );
    }

    setTasks(prev => {
      const taskToToggle = prev.find(t => t.id === id);
      if (!taskToToggle) return prev;
      const nextStatus: TaskStatus = taskToToggle.status === 'completed' ? 'todo' : 'completed';
      let additionalTasks: Task[] = [];
      if (nextStatus === 'completed' && taskToToggle.recurrence && taskToToggle.recurrence !== 'none') {
        const currentDate = new Date(taskToToggle.dueDate + 'T12:00:00');
        let nextDate = new Date(currentDate);
        if (taskToToggle.recurrence === 'daily') nextDate.setDate(nextDate.getDate() + 1);
        else if (taskToToggle.recurrence === 'weekly') nextDate.setDate(nextDate.getDate() + 7);
        else if (taskToToggle.recurrence === 'monthly') nextDate.setMonth(nextDate.getMonth() + 1);
        const nextDateStr = toLocalDateStr(nextDate);
        const exists = prev.some(t => (t.parentTaskId === taskToToggle.id || t.id === taskToToggle.parentTaskId || t.title === taskToToggle.title) && t.dueDate === nextDateStr && t.recurrence === taskToToggle.recurrence);
        if (!exists) {
          additionalTasks.push({
            id: 't_rec_' + Math.random().toString(36).substr(2, 9),
            title: taskToToggle.title,
            description: taskToToggle.description,
            priority: taskToToggle.priority,
            status: 'todo',
            dueDate: nextDateStr,
            category: taskToToggle.category,
            createdAt: new Date().toISOString(),
            subtasks: taskToToggle.subtasks?.map(st => ({ ...st, completed: false })),
            recurrence: taskToToggle.recurrence,
            parentTaskId: taskToToggle.id,
          });
        }
      }
      const updated = prev.map(t => t.id !== id ? t : { ...t, status: nextStatus, completedAt: nextStatus === 'completed' ? new Date().toISOString() : undefined });
      return [...additionalTasks, ...updated];
    });
  }, [tasks, setTasks, recordActivity]);

  const updateTaskStatus = useCallback((taskId: string, newStatus: TaskStatus) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.status === newStatus) return;
    if (newStatus === 'completed') { toggleTaskStatus(taskId); return; }
    recordActivity('task', task.id, task.title, 'status_changed', `${task.status} -> ${newStatus}`);
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, status: newStatus } : t)));
  }, [tasks, toggleTaskStatus, recordActivity, setTasks]);

  const toggleHabitForDate = useCallback((habitId: string, dateStr: string) => {
    const habit = habits.find(h => h.id === habitId);
    if (habit && dateStr === todayStr && !habit.history.includes(dateStr)) {
      recordActivity('habit', habit.id, habit.title, 'completed');
    }
    setHabits(prev => prev.map(h => {
      if (h.id !== habitId) return h;
      const exists = h.history.includes(dateStr);
      const nextHistory = exists ? h.history.filter(d => d !== dateStr) : [...h.history, dateStr];
      const streak = calculateStreak(nextHistory, todayStr, h.frequency, h.weeklyTarget, h.restDays);
      const bestStreak = Math.max(streak, h.bestStreak ?? h.streak ?? 0);
      return { ...h, history: nextHistory, streak, bestStreak: bestStreak > (h.bestStreak ?? 0) ? bestStreak : h.bestStreak };
    }));
  }, [habits, todayStr, recordActivity, setHabits]);

  const handleCreateQuickTask = useCallback((title: string, priority: Task['priority'], category: Task['category']) => {
    const newTask: Task = {
      id: 't_quick_' + Math.random().toString(36).substr(2, 9),
      title, priority, status: 'todo', dueDate: todayStr, category, createdAt: new Date().toISOString()
    };
    setTasks(prev => [newTask, ...prev]);
    recordActivity('task', newTask.id, newTask.title, 'created');
  }, [todayStr, setTasks, recordActivity]);

  const handleLoadExampleData = useCallback(() => {
    setTasks(INITIAL_TASKS); setGoals(INITIAL_GOALS); setHabits(INITIAL_HABITS);
    setPlanning(INITIAL_DAILY_PLANNING); setReviews(INITIAL_WEEKLY_REVIEWS); setPlans(INITIAL_PLANS);
    setNotes([]); setTaskTemplates([]); setAttachments([]); setActivityLog([]); setAutomationRules([]);
  }, [setTasks, setGoals, setHabits, setPlanning, setReviews, setPlans, setNotes, setTaskTemplates, setAttachments, setActivityLog, setAutomationRules]);

  const handleClearAllData = useCallback(() => {
    setTasks([]); setGoals([]); setHabits([]);
    setPlanning({ date: todayStr, mainFocus: '', priorities: [], quickNotes: '', waterIntake: 0, mood: 'balanced' });
    setReviews([]); setPlans([]); setNotes([]); setTaskTemplates([]); setAttachments([]); setActivityLog([]); setAutomationRules([]);
  }, [todayStr, setTasks, setGoals, setHabits, setPlanning, setReviews, setPlans, setNotes, setTaskTemplates, setAttachments, setActivityLog, setAutomationRules]);

  const handleUploadAttachment = useCallback(async (file: File, linked: { taskId?: string; noteId?: string; goalId?: string }) => {
    if (!session?.user?.id) return;
    const uploaded = await uploadAttachment(session.user.id, file, linked);
    if (uploaded) setAttachments(prev => [uploaded, ...prev]);
    return uploaded;
  }, [session?.user?.id, setAttachments]);

  const handleDeleteAttachment = useCallback(async (attachment: Attachment) => {
    const ok = await deleteAttachmentFile(attachment);
    if (ok) setAttachments(prev => prev.filter(a => a.id !== attachment.id));
    return ok;
  }, [setAttachments]);

  const confirmAndResolveAttachments = useCallback(async (linked: Attachment[]): Promise<void> => {
    if (linked.length === 0) return;
    const wantsDelete = await new Promise<boolean>((resolve) => { setAttachmentConfirmState({ open: true, linked, resolve }); });
    if (wantsDelete) { for (const att of linked) await handleDeleteAttachment(att); }
    else { for (const att of linked) { const ok = await unlinkAttachment(att.id); if (ok) setAttachments(prev => prev.map(a => (a.id === att.id ? { ...a, linkedTaskId: undefined, linkedNoteId: undefined, linkedGoalId: undefined } : a))); } }
  }, [setAttachmentConfirmState, handleDeleteAttachment, setAttachments]);

  const handleDeleteGoal = useCallback(async (goalId: string) => {
    const goal = goals.find(g => g.id === goalId);
    const linkedAtt = attachments.filter(a => a.linkedGoalId === goalId);
    await confirmAndResolveAttachments(linkedAtt);
    setGoals(prev => prev.filter(g => g.id !== goalId));
    setTasks(prev => unlinkTasksFromGoal(prev, goalId));
    setNotes(prev => unlinkNotesFromGoal(prev, goalId));
    setPlans(prev => unlinkPlansFromGoal(prev, goalId));
    if (goal) recordActivity('goal', goal.id, goal.title, 'deleted');
  }, [goals, attachments, confirmAndResolveAttachments, setGoals, setTasks, setNotes, setPlans, recordActivity]);

  const handleDeleteTask = useCallback(async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    const linkedAtt = attachments.filter(a => a.linkedTaskId === taskId);
    await confirmAndResolveAttachments(linkedAtt);
    setTasks(prev => prev.filter(t => t.id !== taskId));
    setNotes(prev => unlinkNotesFromTask(prev, taskId));
    let committed = false;
    const commitDelete = () => { if (!committed) { committed = true; if (task) recordActivity('task', task.id, task.title, 'deleted'); } };
    setUndoToast({ open: true, message: `Tarefa "${task?.title ?? 'sem titulo'}" excluida`, onUndo: () => { committed = true; if (task) { setTasks(prev => [task, ...prev]); setNotes(prev => prev.map(n => n.linkedTaskId === undefined && task.id ? n : n)); } } });
    setTimeout(commitDelete, 5500);
  }, [tasks, attachments, confirmAndResolveAttachments, setTasks, setNotes, setUndoToast, recordActivity]);

  const handleCreateTaskWithSource = useCallback((t: { title: string; priority: string; category: string; dueDate?: string; sourceNoteId: string }) => {
    const newTask: Task = { id: 't_ai_' + Math.random().toString(36).substr(2, 9), title: t.title, priority: t.priority as Task['priority'], status: 'todo', dueDate: t.dueDate || todayStr, category: t.category as Task['category'], createdAt: new Date().toISOString() };
    setTasks(prev => [newTask, ...prev]);
    recordActivity('task', newTask.id, newTask.title, 'created', `Extraida da nota "${t.sourceNoteId}" por IA`);
  }, [todayStr, setTasks, recordActivity]);

  const handleDeleteNote = useCallback(async (noteId: string) => {
    const note = notes.find(n => n.id === noteId);
    const linkedAtt = attachments.filter(a => a.linkedNoteId === noteId);
    await confirmAndResolveAttachments(linkedAtt);
    setNotes(prev => prev.filter(n => n.id !== noteId));
    if (note) recordActivity('note', note.id, note.title, 'deleted');
  }, [notes, attachments, confirmAndResolveAttachments, setNotes, recordActivity]);

  const handleSaveNotificationPrefs = useCallback((updated: NotificationPreferences) => {
    setNotificationPrefs(updated);
    if (session?.user?.id) saveNotificationPreferences(session.user.id, updated);
  }, [session?.user?.id, setNotificationPrefs]);

  const handleExportData = useCallback((): string => {
    const backup = {
      schemaVersion: '2.0', exportedAt: new Date().toISOString(), userName, userEmail,
      tasks, goals, habits, planning: tasks, reviews: [], plans: [], notes, taskTemplates: [],
      automationRules: [], notificationPrefs: { email: '', emailEnabled: false, dailyDigest: true, streakRiskAlert: true, weeklyReviewReminder: true },
      activityLog: [], attachments: attachments.map(a => ({ id: a.id, fileName: a.fileName, filePath: a.filePath, fileSize: a.fileSize, mimeType: a.mimeType, linkedTaskId: a.linkedTaskId, linkedNoteId: a.linkedNoteId, linkedGoalId: a.linkedGoalId, createdAt: a.createdAt })),
      preferences: { timezone: prefs.getTimezone(), weekStartsOn: prefs.getWeekStartsOn(), darkMode: prefs.getDarkMode() },
    };
    return JSON.stringify(backup, null, 2);
  }, [userName, userEmail, tasks, goals, habits, notes, attachments]);

  const handleExportCSV = useCallback((): string => {
    const esc = (v: unknown) => { const s = v == null ? '' : String(v); return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s; };
    const sec = (t: string, h: string[], r: unknown[][]) => [`# ${t}`, h.map(esc).join(','), ...r.map(row => row.map(esc).join(','))].join('\n');
    return [
      sec('Tarefas', ['id', 'titulo', 'categoria', 'prioridade', 'status', 'data_limite', 'meta_vinculada', 'recorrencia'], tasks.map(t => [t.id, t.title, t.category, t.priority, t.status, t.dueDate, t.goalId || '', t.recurrence || ''])),
      sec('Metas', ['id', 'titulo', 'categoria', 'prazo', 'progresso_percentual', 'periodo'], goals.map(g => [g.id, g.title, g.category, g.targetDate, g.progress, g.timeFrame])),
      sec('Habitos', ['id', 'titulo', 'categoria', 'sequencia_atual', 'frequencia'], habits.map(h => [h.id, h.title, h.category, h.streak, h.frequency])),
      sec('Notas', ['id', 'titulo', 'conteudo', 'tarefa_vinculada', 'meta_vinculada', 'criado_em'], notes.map(n => [n.id, n.title, n.content, n.linkedTaskId || '', n.linkedGoalId || '', n.createdAt])),
    ].join('\n\n');
  }, [tasks, goals, habits, notes]);

  const handleImportData = useCallback((jsonData: string): boolean => {
    try {
      const backup = JSON.parse(jsonData);
      if (backup?.tasks && backup?.goals && backup?.habits) {
        setTasks(backup.tasks); setGoals(backup.goals); setHabits(backup.habits);
        if (backup.planning) setPlanning(backup.planning);
        if (backup.reviews) setReviews(backup.reviews);
        if (backup.plans) setPlans(backup.plans);
        if (backup.notes) setNotes(backup.notes);
        if (backup.taskTemplates) setTaskTemplates(backup.taskTemplates);
        if (backup.automationRules) setAutomationRules(backup.automationRules);
        if (backup.notificationPrefs) setNotificationPrefs(backup.notificationPrefs);
        if (backup.activityLog) setActivityLog(backup.activityLog);
        if (backup.attachments) setAttachments(backup.attachments);
        if (backup.preferences) {
          if (backup.preferences.timezone) prefs.setTimezone(backup.preferences.timezone);
          if (backup.preferences.weekStartsOn !== undefined) prefs.setWeekStartsOn(backup.preferences.weekStartsOn);
          if (backup.preferences.darkMode !== undefined) prefs.setDarkMode(backup.preferences.darkMode);
        }
        return true;
      }
      return false;
    } catch { return false; }
  }, [setTasks, setGoals, setHabits, setPlanning, setReviews, setPlans, setNotes, setTaskTemplates, setAutomationRules, setNotificationPrefs, setActivityLog, setAttachments]);

  return { toggleTaskStatus, updateTaskStatus, toggleHabitForDate, handleCreateQuickTask, handleLoadExampleData, handleClearAllData, handleUploadAttachment, handleDeleteAttachment, handleDeleteGoal, handleDeleteTask, handleCreateTaskWithSource, handleDeleteNote, handleSaveNotificationPrefs, handleExportData, handleExportCSV, handleImportData };
}