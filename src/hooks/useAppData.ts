/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Task, Goal, Habit, DailyPlanning, WeeklyReview, Plan, AISettings, Note,
  TaskTemplate, Attachment, ActivityLogEntry, ActivityEntityType, ActivityAction,
  AutomationRule, NotificationPreferences,
} from '../types';
import { todayLocalStr } from '../data/dateUtils';

const INITIAL_DAILY_PLANNING: DailyPlanning = {
  date: todayLocalStr(),
  mainFocus: '',
  priorities: [],
  quickNotes: '',
  waterIntake: 0,
  mood: 'balanced',
};
import {
  fetchUserData, initUserData, saveUserData, prefs,
  fetchAttachments, fetchActivityLog, logActivity,
  fetchAutomationRules, fetchNotificationPreferences,
  fetchRecentPlanningEntries,
} from '../data/repository';
import { computeGoalProgress } from '../data/goalSync';

interface UseAppDataOptions {
  session: Session | null;
}

/**
 * Gere todo o estado de dados de domínio da aplicação:
 * - Fetch inicial de Supabase + reset para novo utilizador
 * - Save debounced com retry/backoff e saveStatusRef para beforeunload
 * - Progresso de meta derivado de tarefas ligadas (Fase 6.1)
 * - recordActivity com actualização optimista + persistência em background
 */
export function useAppData({ session }: UseAppDataOptions) {
  // ── Estado de carregamento ──────────────────────────────────────────────────
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  // ── Dados de domínio ────────────────────────────────────────────────────────
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [planning, setPlanning] = useState<DailyPlanning>(INITIAL_DAILY_PLANNING);
  const [reviews, setReviews] = useState<WeeklyReview[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [taskTemplates, setTaskTemplates] = useState<TaskTemplate[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [automationRules, setAutomationRules] = useState<AutomationRule[]>([]);
  const [aiSettings, setAiSettings] = useState<AISettings>(() => prefs.getAiSettings());
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>({
    email: '', emailEnabled: false, dailyDigest: true, streakRiskAlert: true, weeklyReviewReminder: true,
  });
  const [recentPlanningEntries, setRecentPlanningEntries] = useState<
    { date: string; waterIntake: number; mood: DailyPlanning['mood'] }[]
  >([]);

  // ── Histórico de actividade ─────────────────────────────────────────────────
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);
  const [activityLogLoading, setActivityLogLoading] = useState(true);
  const [activityLogHasMore, setActivityLogHasMore] = useState(true);
  const [loadingMoreHistory, setLoadingMoreHistory] = useState(false);

  // ── saveStatusRef — usado pelo beforeunload guard ───────────────────────────
  const saveStatusRef = useRef(saveStatus);
  saveStatusRef.current = saveStatus;

  // ── recordActivity: actualização optimista + fire-and-forget para Supabase ──
  const recordActivity = useCallback((
    entityType: ActivityEntityType,
    entityId: string,
    entityTitle: string,
    action: ActivityAction,
    details?: string,
  ) => {
    if (!session?.user?.id) return;
    const entry: ActivityLogEntry = {
      id: 'log_' + Math.random().toString(36).substr(2, 9),
      entityType, entityId, entityTitle, action, details,
      createdAt: new Date().toISOString(),
    };
    setActivityLog(prev => [entry, ...prev]);
    logActivity(session.user.id, { entityType, entityId, entityTitle, action, details });
  }, [session?.user?.id]);

  // ── Paginação do histórico ──────────────────────────────────────────────────
  const handleLoadMoreHistory = useCallback(async () => {
    if (!session?.user?.id || loadingMoreHistory) return;
    const cursor = activityLog.length > 0 ? activityLog[activityLog.length - 1].createdAt : undefined;
    setLoadingMoreHistory(true);
    try {
      const older = await fetchActivityLog(session.user.id, 50, cursor);
      if (older.length > 0) {
        setActivityLog(prev => [...prev, ...older]);
        setActivityLogHasMore(older.length >= 50);
      } else {
        setActivityLogHasMore(false);
      }
    } catch {
      // silencioso — não trava a UI
    } finally {
      setLoadingMoreHistory(false);
    }
  }, [session?.user?.id, loadingMoreHistory, activityLog]);

  // ── Persistência de prefs de AI ─────────────────────────────────────────────
  useEffect(() => { prefs.setAiSettings(aiSettings); }, [aiSettings]);

  // ── Fetch inicial de dados via repositório ──────────────────────────────────
  useEffect(() => {
    const load = async () => {
      if (!session?.user?.id) return;

      const [data, attachmentsData] = await Promise.all([
        fetchUserData(session.user.id),
        fetchAttachments(session.user.id),
      ]);
      setAttachments(attachmentsData);

      fetchActivityLog(session.user.id)
        .then(setActivityLog)
        .finally(() => setActivityLogLoading(false));

      fetchAutomationRules(session.user.id).then(setAutomationRules);
      fetchNotificationPreferences(session.user.id).then(setNotificationPrefs);
      fetchRecentPlanningEntries(session.user.id, 14).then(setRecentPlanningEntries);

      if (data) {
        setTasks(data.tasks);
        setGoals(data.goals);
        setHabits(data.habits);
        setPlanning(data.planning);
        setReviews(data.reviews);
        setPlans(data.plans);
        setNotes(data.notes || []);
        setTaskTemplates(data.taskTemplates || []);
      } else {
        await initUserData(session.user.id);
        setTasks([]); setGoals([]); setHabits([]);
        setReviews([]); setPlans([]); setNotes([]); setTaskTemplates([]);
      }
      setIsDataLoaded(true);
    };

    if (session) load();
  }, [session]);

  // ── Save debounced (1.5s) com retry/backoff ─────────────────────────────────
  // E6: backoff 1s→3s→8s antes de desistir; saveStatusRef mantém o estado
  // actual para o beforeunload guard mesmo após re-renders.
  useEffect(() => {
    if (!session?.user?.id || !isDataLoaded) return;

    setSaveStatus('saving');
    let cancelled = false;
    const backoffDelaysMs = [1000, 3000, 8000];

    const attemptSave = (retriesLeft: number) => {
      saveUserData(session.user.id, { tasks, goals, habits, planning, reviews, plans, notes, taskTemplates })
        .then(() => {
          if (cancelled) return;
          setSaveStatus('saved');
          setTimeout(() => setSaveStatus('idle'), 2500);
        })
        .catch(() => {
          if (cancelled) return;
          if (retriesLeft > 0) {
            const delay = backoffDelaysMs[backoffDelaysMs.length - retriesLeft] ?? 8000;
            setTimeout(() => { if (!cancelled) attemptSave(retriesLeft - 1); }, delay);
          } else {
            setSaveStatus('error');
          }
        });
    };

    const timeoutId = setTimeout(() => attemptSave(backoffDelaysMs.length), 1500);
    return () => { cancelled = true; clearTimeout(timeoutId); };
  }, [tasks, goals, habits, planning, reviews, plans, notes, taskTemplates, session, isDataLoaded]);

  // ── Beforeunload guard ──────────────────────────────────────────────────────
  // E6: avisa antes de fechar/recarregar enquanto há alterações não confirmadas.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (saveStatusRef.current === 'saving' || saveStatusRef.current === 'error') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  // ── Bloco 2b: Progresso de Meta Derivado de Tarefas Ligadas (Fase 6.1) ─────
  // Roda sempre que `tasks` muda. Só actualiza metas com tarefas vinculadas;
  // metas sem tarefa continuam dependendo de milestones ou valor manual.
  useEffect(() => {
    setGoals(prevGoals => {
      let changed = false;
      const updated = prevGoals.map(goal => {
        const linkedTasks = tasks.filter(t => t.goalId === goal.id);
        if (linkedTasks.length === 0) return goal;
        const newProgress = computeGoalProgress(goal, linkedTasks);
        if (newProgress === goal.progress) return goal;
        changed = true;
        return { ...goal, progress: newProgress };
      });
      return changed ? updated : prevGoals;
    });
  }, [tasks]);

  return {
    // Estado de controlo
    isDataLoaded,
    saveStatus,
    // Dados de domínio + setters
    tasks, setTasks,
    goals, setGoals,
    habits, setHabits,
    planning, setPlanning,
    reviews, setReviews,
    plans, setPlans,
    notes, setNotes,
    taskTemplates, setTaskTemplates,
    attachments, setAttachments,
    automationRules, setAutomationRules,
    aiSettings, setAiSettings,
    notificationPrefs, setNotificationPrefs,
    recentPlanningEntries,
    // Histórico
    activityLog, setActivityLog,
    activityLogLoading,
    activityLogHasMore,
    loadingMoreHistory,
    // Handlers
    recordActivity,
    handleLoadMoreHistory,
  };
}
