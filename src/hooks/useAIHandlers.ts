/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback } from 'react';
import {
  Task, Goal, Habit, Note, CompositeReviewAction, WeeklyReview, Category, ActiveTab,
} from '../types';

interface UseAIHandlersOptions {
  todayStr: string;
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  goals: Goal[];
  setGoals: React.Dispatch<React.SetStateAction<Goal[]>>;
  setHabits: React.Dispatch<React.SetStateAction<Habit[]>>;
  setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
  setReviews: React.Dispatch<React.SetStateAction<WeeklyReview[]>>;
  setActiveTab: (tab: ActiveTab) => void;
  recordActivity: (entityType: any, entityId: string, entityTitle: string, action: any, details?: string) => void;
  toggleTaskStatus: (id: string, source?: 'user' | 'assistant') => void;
}

export function useAIHandlers({
  todayStr,
  tasks,
  setTasks,
  goals,
  setGoals,
  setHabits,
  setNotes,
  setReviews,
  setActiveTab,
  recordActivity,
  toggleTaskStatus,
}: UseAIHandlersOptions) {

  const handleCreateGoalWithTasks = useCallback((
    goalDraft: { title: string; category: Task['category']; timeFrame: Goal['timeFrame']; targetDate: string; milestones?: string[] },
    taskDrafts: { title: string; priority: Task['priority']; category: Task['category']; dueDate: string }[]
  ) => {
    const newGoal: Goal = {
      id: 'g_ai_' + Math.random().toString(36).substring(2, 9),
      title: goalDraft.title,
      timeFrame: goalDraft.timeFrame,
      category: goalDraft.category,
      progress: 0,
      targetDate: goalDraft.targetDate,
      milestones: (goalDraft.milestones ?? []).map((title, i) => ({
        id: 'm_ai_' + Math.random().toString(36).substring(2, 9) + '_' + i,
        title,
        completed: false,
      })),
      status: 'active',
      progressMode: 'milestones',
    };

    const newTasks: Task[] = taskDrafts.map(t => ({
      id: 't_ai_' + Math.random().toString(36).substring(2, 9),
      title: t.title,
      priority: t.priority,
      status: 'todo',
      dueDate: t.dueDate,
      category: t.category,
      createdAt: new Date().toISOString(),
      goalId: newGoal.id,
    }));

    setGoals(prev => [newGoal, ...prev]);
    setTasks(prev => [...newTasks, ...prev]);

    recordActivity('goal', newGoal.id, newGoal.title, 'created', 'Criada via onboarding guiado (assistente de IA)');
    newTasks.forEach(t => recordActivity('task', t.id, t.title, 'created', 'Criada via onboarding guiado (assistente de IA)'));
  }, [setGoals, setTasks, recordActivity]);

  const handleSaveReviewDraft = useCallback((action: CompositeReviewAction) => {
    const completedInWeek = tasks
      .filter(t => {
        if (t.status !== 'completed') return false;
        const d = t.completedAt ? t.completedAt.split('T')[0] : t.dueDate;
        return d >= action.weekStartDate && d <= action.weekEndDate;
      })
      .map(t => t.title)
      .slice(0, 15);
    const pendingInWeek = tasks
      .filter(t => t.status !== 'completed' && t.dueDate >= action.weekStartDate && t.dueDate <= action.weekEndDate)
      .map(t => t.title)
      .slice(0, 15);

    const reviewData: WeeklyReview = {
      id: 'r_ai_' + Math.random().toString(36).substring(2, 9),
      weekStartDate: action.weekStartDate,
      weekEndDate: action.weekEndDate,
      completedHighlights: completedInWeek,
      pendingItems: pendingInWeek,
      lessonsLearned: action.lessonsLearned,
      focusNextWeek: action.focusNextWeek,
      wellbeingScore: action.wellbeingScore,
    };

    setReviews(prev => {
      const existingIdx = prev.findIndex(
        r => r.weekStartDate === action.weekStartDate && r.weekEndDate === action.weekEndDate
      );
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = { ...reviewData, id: prev[existingIdx].id };
        return updated;
      }
      return [reviewData, ...prev];
    });

    setActiveTab('review');
  }, [tasks, setReviews, setActiveTab]);

  const handleQuickCreateTaskFromAI = useCallback((title: string, priority?: string, category?: string, dueDate?: string, goalId?: string) => {
    const newTask: Task = {
      id: 't_ai_' + Math.random().toString(36).substring(2, 9),
      title,
      description: 'Criado via sugestão da IA',
      priority: (priority as Task['priority']) || 'medium',
      status: 'todo',
      dueDate: dueDate || todayStr,
      category: (category as Task['category']) || 'Pessoal',
      createdAt: new Date().toISOString(),
      goalId: goalId || undefined,
    };
    setTasks(prev => [newTask, ...prev]);
    if (goalId) {
      recordActivity('task', newTask.id, newTask.title, 'created', `Ligada à meta ${goals.find(g => g.id === goalId)?.title ?? goalId} via sugestão da IA`);
    } else {
      recordActivity('task', newTask.id, newTask.title, 'created');
    }
  }, [todayStr, goals, setTasks, recordActivity]);

  const handleCompleteTaskFromAI = useCallback((taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.status === 'completed') return;
    toggleTaskStatus(taskId, 'assistant');
  }, [tasks, toggleTaskStatus]);

  const handleRescheduleTaskFromAI = useCallback((taskId: string, newDueDate: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    recordActivity('task', task.id, task.title, 'rescheduled', `${task.dueDate} → ${newDueDate} (via assistente de IA)`);
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, dueDate: newDueDate } : t)));
  }, [tasks, setTasks, recordActivity]);

  const handleLinkTaskToGoalFromAI = useCallback((taskId: string, goalId: string, goalTitle: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    recordActivity('task', task.id, task.title, 'linked_to_goal', `Ligada à meta "${goalTitle}" (via assistente de IA)`);
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, goalId } : t)));
  }, [tasks, setTasks, recordActivity]);

  const handleCreateHabitFromAI = useCallback((title: string, category: string, frequency: string, weeklyTarget?: number) => {
    const newHabit: Habit = {
      id: 'h_ai_' + Math.random().toString(36).substring(2, 9),
      title,
      category: category as Category,
      streak: 0,
      history: [],
      frequency: frequency as 'daily' | 'weekly',
      weeklyTarget: weeklyTarget || (frequency === 'daily' ? 7 : 3),
    };
    setHabits(prev => [newHabit, ...prev]);
    recordActivity('habit', newHabit.id, newHabit.title, 'created', 'Criado via assistente de IA');
  }, [setHabits, recordActivity]);

  const handleCreateNoteFromAI = useCallback((title: string, content: string) => {
    const now = new Date().toISOString();
    const newNote: Note = {
      id: 'n_ai_' + Math.random().toString(36).substring(2, 9),
      title,
      content,
      createdAt: now,
      updatedAt: now,
    };
    setNotes(prev => [newNote, ...prev]);
    recordActivity('note', newNote.id, newNote.title, 'created', 'Criada via assistente de IA');
  }, [setNotes, recordActivity]);

  const handleRescheduleBatchFromAI = useCallback((taskIds: string[], newDueDate: string) => {
    taskIds.forEach(id => {
      const task = tasks.find(t => t.id === id);
      if (task) {
        recordActivity('task', task.id, task.title, 'rescheduled', `${task.dueDate} → ${newDueDate} (via assistente de IA — lote)`);
      }
    });
    setTasks(prev => prev.map(t => taskIds.includes(t.id) ? { ...t, dueDate: newDueDate } : t));
  }, [tasks, setTasks, recordActivity]);

  const handleCompleteBatchFromAI = useCallback((taskIds: string[]) => {
    taskIds.forEach(id => {
      const task = tasks.find(t => t.id === id);
      if (task && task.status !== 'completed') {
        toggleTaskStatus(id, 'assistant');
      }
    });
  }, [tasks, toggleTaskStatus]);

  const handleRestoreTaskStatus = useCallback((taskId: string, status: Task['status']) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status } : t));
  }, [setTasks]);

  return {
    handleCreateGoalWithTasks,
    handleSaveReviewDraft,
    handleQuickCreateTaskFromAI,
    handleCompleteTaskFromAI,
    handleRescheduleTaskFromAI,
    handleLinkTaskToGoalFromAI,
    handleCreateHabitFromAI,
    handleCreateNoteFromAI,
    handleRescheduleBatchFromAI,
    handleCompleteBatchFromAI,
    handleRestoreTaskStatus,
  };
}
