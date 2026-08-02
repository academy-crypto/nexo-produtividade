/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import DashboardView from './components/DashboardView';
import TasksView from './components/TasksView';
import GoalsView from './components/GoalsView';
import HabitsView from './components/HabitsView';
import PlanningView from './components/PlanningView';
import ReviewView from './components/ReviewView';
import SettingsView from './components/SettingsView';
import CalendarView from './components/CalendarView';
import LandingView from './components/LandingView';
import NotesView from './components/NotesView';
import KanbanView from './components/KanbanView';
import HistoryView from './components/HistoryView';
import AutomationView from './components/AutomationView';
import AuthView from './components/AuthView';
import { AIChatProvider } from './components/AIChatProvider';
import AIAssistant from './components/AIAssistant';
import AIHubView from './components/AIHubView';
import ConfirmDialog from './components/ConfirmDialog';
import ToastUndo from './components/ToastUndo';
import QuickCaptureModal from './components/QuickCaptureModal';
import { supabase } from './supabaseClient';
import type { Session } from '@supabase/supabase-js';

import { ActiveTab, Task, TaskStatus, Goal, Habit, DailyPlanning, WeeklyReview, Plan, AISettings, Note, TaskTemplate, Attachment, ActivityLogEntry, ActivityEntityType, ActivityAction, AutomationRule, AutomationActionType, NotificationPreferences, CompositeReviewAction, Category } from './types';
import {
  INITIAL_TASKS,
  INITIAL_GOALS,
  INITIAL_HABITS,
  INITIAL_DAILY_PLANNING,
  INITIAL_WEEKLY_REVIEWS,
  INITIAL_PLANS,
} from './data/mockData';
import {
  fetchUserData,
  initUserData,
  saveUserData,
  prefs,
  fetchAttachments,
  uploadAttachment,
  deleteAttachmentFile,
  unlinkAttachment,
  getAttachmentSignedUrl,
  fetchActivityLog,
  logActivity,
  fetchAutomationRules,
  createAutomationRule,
  updateAutomationRuleEnabled,
  deleteAutomationRule,
  fetchNotificationPreferences,
  saveNotificationPreferences,
  fetchRecentPlanningEntries,
  saveGoogleRefreshToken,
  syncTaskToGoogleCalendar,
  deleteTaskFromGoogleCalendar,
  fetchCalendarSyncStatus,
} from './data/repository';
import { computeGoalProgress } from './data/goalSync';
import { unlinkTasksFromGoal, unlinkNotesFromGoal, unlinkNotesFromTask, unlinkPlansFromGoal } from './data/cascade';
import { todayLocalStr, toLocalDateStr } from './data/dateUtils';
import { calculateStreak } from './data/streakUtils';

export default function App() {
  const todayStr = todayLocalStr();

  // Routing State for Public Landing Page support
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);

  // Auth state
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [undoToast, setUndoToast] = useState<{ open: boolean; message: string; onUndo: () => void } | null>(null);
  const [attachmentConfirmState, setAttachmentConfirmState] = useState<{
    open: boolean;
    linked: Attachment[];
    resolve?: (wantsDelete: boolean) => void;
  }>({ open: false, linked: [] });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);

      // Repopula nome/email a partir do Google em todo login novo de
      // verdade (SIGNED_IN) — não em restauração de sessão existente
      // (INITIAL_SESSION) nem em refresh de token, pra não sobrescrever
      // uma edição manual a cada reload de página, só a cada novo login.
      if (event === 'SIGNED_IN' && session?.user) {
        const googleName = session.user.user_metadata?.full_name as string | undefined;
        prefs.setLastUserId(session.user.id);
        setUserName(googleName || session.user.email?.split('@')[0] || '');
        setUserEmail(session.user.email || '');

        // provider_refresh_token só vem num login novo de verdade (não em
        // refresh de sessão) — guarda no backend pra permitir sincronizar
        // tasks com o Google Calendar mesmo depois que esse token original
        // expirar. Ausente se o usuário logou por email/senha (sem Google)
        // ou já tinha concedido o escopo antes sem access_type=offline.
        const providerRefreshToken = (session as unknown as { provider_refresh_token?: string })
          .provider_refresh_token;
        if (providerRefreshToken && session.access_token) {
          saveGoogleRefreshToken(session.access_token, providerRefreshToken);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Logout centralizado: limpa o cache local de perfil (nome/email/last_user_id)
  // antes de encerrar a sessão, pra próxima conta que logar no mesmo browser
  // não herdar dados da anterior enquanto a troca de sessão propaga.
  const handleLogout = async () => {
    prefs.setUserName('');
    prefs.setUserEmail('');
    prefs.setLastUserId('');
    setUserName('');
    setUserEmail('');
    await supabase.auth.signOut();
  };

  const [hasEnteredApp, setHasEnteredApp] = useState(() => prefs.getHasEnteredApp());
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const enterApp = (mode: 'login' | 'register' = 'login') => {
    setAuthMode(mode);
    prefs.setHasEnteredApp();
    setHasEnteredApp(true);
    window.history.pushState({}, '', '/');
  };

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handleLocationChange);

    // Patch history pushState/replaceState
    const originalPushState = window.history.pushState;
    window.history.pushState = function (...args) {
      originalPushState.apply(this, args);
      handleLocationChange();
    };

    const originalReplaceState = window.history.replaceState;
    window.history.replaceState = function (...args) {
      originalReplaceState.apply(this, args);
      handleLocationChange();
    };

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
    };
  }, []);

  // F5: atalho global de captura rápida (Ctrl/Cmd + Shift + K), de qualquer aba.
  // Antes disputava o Cmd+K com o foco de busca do Header e só trocava pra aba
  // de tarefas — não criava nada. Agora abre o QuickCaptureModal de verdade.
  const [showQuickCapture, setShowQuickCapture] = useState(false);
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowQuickCapture(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // 1. Orchestrated States (hydrated from localStorage or default mocks)
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  // B2/Q11: meta que deve pré-preencher a criação de tarefa quando o usuário
  // vem de "+ Criar Tarefa Vinculada" no GoalsView, em vez de só trocar de aba.
  const [prefillGoalId, setPrefillGoalId] = useState<string | null>(null);
  const handleCreateTaskForGoal = (goalId: string) => {
    setPrefillGoalId(goalId);
    setActiveTab('tasks');
  };
  const [darkMode, setDarkMode] = useState<boolean>(() => prefs.getDarkMode());
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => prefs.getSidebarCollapsed());

  const [userName, setUserName] = useState<string>(() => prefs.getUserName());
  const [userEmail, setUserEmail] = useState<string>(() => prefs.getUserEmail());

  // Fallback: garante que o email fica preenchido mesmo se, por algum
  // motivo, o SIGNED_IN não tiver disparado a repopulação (ex: sessão já
  // existente mas cache local vazio, ex: localStorage limpo manualmente).
  useEffect(() => {
    if (session?.user?.email && !userEmail) {
      setUserEmail(session.user.email);
    }
  }, [session]);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [planning, setPlanning] = useState<DailyPlanning>(INITIAL_DAILY_PLANNING);
  const [reviews, setReviews] = useState<WeeklyReview[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [taskTemplates, setTaskTemplates] = useState<TaskTemplate[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);
  const [activityLogLoading, setActivityLogLoading] = useState(true);
  const [activityLogHasMore, setActivityLogHasMore] = useState(true);
  const [loadingMoreHistory, setLoadingMoreHistory] = useState(false);

  const handleLoadMoreHistory = async () => {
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
      // silencioso
    } finally {
      setLoadingMoreHistory(false);
    }
  };
  const [automationRules, setAutomationRules] = useState<AutomationRule[]>([]);
  const [aiSettings, setAiSettings] = useState<AISettings>(() => prefs.getAiSettings());
  // Fase 11.2 (Notificações): preferências reais persistidas em BD — substituem
  // os antigos toggles que só viviam em localStorage.
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>({
    email: '',
    emailEnabled: false,
    dailyDigest: true,
    streakRiskAlert: true,
    weeklyReviewReminder: true,
  });
  // F8: histórico recente de planejamento (waterIntake/mood) pro card de bem-estar semanal na Revisão.
  const [recentPlanningEntries, setRecentPlanningEntries] = useState<{ date: string; waterIntake: number; mood: DailyPlanning['mood'] }[]>([]);


  // 2. Dark Mode and UI Preferences — persist via repository
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    prefs.setDarkMode(darkMode);
  }, [darkMode]);

  useEffect(() => { prefs.setUserName(userName); }, [userName]);
  useEffect(() => { prefs.setUserEmail(userEmail); }, [userEmail]);
  useEffect(() => { prefs.setAiSettings(aiSettings); }, [aiSettings]);
  useEffect(() => { prefs.setSidebarCollapsed(isSidebarCollapsed); }, [isSidebarCollapsed]);

  // Fetch initial data via repository
  useEffect(() => {
    const load = async () => {
      if (!session?.user?.id) return;

      const data = await fetchUserData(session.user.id);
      const attachmentsData = await fetchAttachments(session.user.id);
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
        // New user — create empty row in Supabase
        await initUserData(session.user.id);
        setTasks([]);
        setGoals([]);
        setHabits([]);
        setReviews([]);
        setPlans([]);
        setNotes([]);
        setTaskTemplates([]);
      }

      setIsDataLoaded(true);
    };

    if (session) load();
  }, [session]);

  // Sync state changes back to Supabase via repository (debounced 1.5 s).
  // E6: se salvar falhar (rede caiu, Supabase fora do ar), tenta de novo
  // sozinho com backoff (1s, 3s, 8s) antes de desistir e deixar o indicador
  // em "erro" — sem isso, uma falha de rede de um segundo virava perda de
  // dados silenciosa até a próxima edição do usuário disparar outro save.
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

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [tasks, goals, habits, planning, reviews, plans, notes, taskTemplates, session, isDataLoaded]);

  // E6: avisa antes de fechar/recarregar a aba enquanto há alterações que
  // ainda não foram confirmadas como salvas (salvando ou em erro/retry).
  const saveStatusRef = useRef(saveStatus);
  saveStatusRef.current = saveStatus;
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

  // Fase 8 — Sincronização automática de tasks com o Google Calendar.
  // Toda task com dueDate vira um evento; se a data mudar, o evento é
  // atualizado; se a task for apagada, o evento também é (decisão do
  // usuário: sem escopo por task, é automático e a exclusão é replicada).
  //
  // O vínculo task↔evento (googleEventId, última data sincronizada) vive
  // só no backend (tabela task_calendar_links), nunca no snapshot local —
  // foi exatamente esse dado vivendo só em memória/localStorage sujeito a
  // debounce que causou eventos duplicados num teste real (reload no meio
  // do caminho perdia o vínculo e a task era resincronizada do zero). Aqui
  // o cache de "dueDate já visto" é só uma otimização pra não bater na rede
  // à toa; se ele se perder (reload, F5), o pior caso é uma chamada extra
  // que o backend responde sem duplicar nada.
  const lastSeenDueDateRef = useRef<Map<string, string>>(new Map());
  const prevTaskIdsRef = useRef<Set<string>>(new Set());
  const syncingTaskIdsRef = useRef<Set<string>>(new Set());

  // E14/S11 — estado real de sincronização, pro badge do Calendar em
  // TasksView parar de mostrar "sincronizado" sempre. calendarLinks vem do
  // backend (fonte de verdade); calendarSyncErrors é local, populado quando
  // uma tentativa falha, e limpo assim que uma tentativa seguinte funciona.
  const [calendarLinks, setCalendarLinks] = useState<Record<string, string>>({});
  const [calendarSyncErrors, setCalendarSyncErrors] = useState<Record<string, string>>({});

  const refreshCalendarStatus = useCallback((taskIds: string[]) => {
    if (taskIds.length === 0) return;
    fetchCalendarSyncStatus(taskIds).then(links => {
      setCalendarLinks(prev => {
        const next = { ...prev };
        links.forEach(l => { next[l.taskId] = l.syncedDueDate; });
        return next;
      });
    });
  }, []);

  const retryCalendarSync = useCallback((task: { id: string; title: string; description?: string; dueDate: string }) => {
    if (syncingTaskIdsRef.current.has(task.id)) return;
    syncingTaskIdsRef.current.add(task.id);
    syncTaskToGoogleCalendar(task).then(result => {
      syncingTaskIdsRef.current.delete(task.id);
      if (result.success) {
        lastSeenDueDateRef.current.set(task.id, task.dueDate);
        setCalendarSyncErrors(prev => {
          if (!(task.id in prev)) return prev;
          const { [task.id]: _removed, ...rest } = prev;
          return rest;
        });
        refreshCalendarStatus([task.id]);
      } else {
        setCalendarSyncErrors(prev => ({ ...prev, [task.id]: result.error || 'Falha ao sincronizar.' }));
      }
    });
  }, [refreshCalendarStatus]);

  const checkedStatusTaskIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!session?.user?.id || !isDataLoaded) return;

    // Check status only for tasks that haven't been checked yet
    const uncheckedTaskIds = tasks
      .filter(t => t.dueDate && !checkedStatusTaskIdsRef.current.has(t.id))
      .map(t => t.id);

    if (uncheckedTaskIds.length > 0) {
      uncheckedTaskIds.forEach(id => checkedStatusTaskIdsRef.current.add(id));
      refreshCalendarStatus(uncheckedTaskIds);
    }

    const timeoutId = setTimeout(() => {
      const currentIds = new Set(tasks.map(t => t.id));

      // Tasks que sumiram desde a última checagem → avisa o backend, que
      // consulta o próprio vínculo e apaga o evento se existir.
      prevTaskIdsRef.current.forEach(taskId => {
        if (!currentIds.has(taskId)) {
          deleteTaskFromGoogleCalendar(taskId);
          lastSeenDueDateRef.current.delete(taskId);
          checkedStatusTaskIdsRef.current.delete(taskId);
          setCalendarSyncErrors(prev => {
            if (!(taskId in prev)) return prev;
            const { [taskId]: _removed, ...rest } = prev;
            return rest;
          });
        }
      });

      // Tasks novas ou com dueDate diferente do último visto → sincroniza.
      const toSync = tasks.filter(task => {
        const needsSync = task.dueDate && lastSeenDueDateRef.current.get(task.id) !== task.dueDate;
        return needsSync && !syncingTaskIdsRef.current.has(task.id);
      });

      toSync.forEach(task => {
        syncingTaskIdsRef.current.add(task.id);
        // Marca a data como vista para evitar tentar em loop a cada 1.5s caso a API falhe/retorne 429
        lastSeenDueDateRef.current.set(task.id, task.dueDate);

        syncTaskToGoogleCalendar({
          id: task.id,
          title: task.title,
          description: task.description,
          dueDate: task.dueDate,
        }).then(result => {
          syncingTaskIdsRef.current.delete(task.id);
          if (result.success) {
            setCalendarSyncErrors(prev => {
              if (!(task.id in prev)) return prev;
              const { [task.id]: _removed, ...rest } = prev;
              return rest;
            });
          } else {
            setCalendarSyncErrors(prev => ({ ...prev, [task.id]: result.error || 'Falha ao sincronizar.' }));
          }
        });
      });

      if (toSync.length > 0) {
        // Dá um respiro pro backend terminar antes de reconsultar o estado.
        setTimeout(() => refreshCalendarStatus(toSync.map(t => t.id)), 2000);
      }

      prevTaskIdsRef.current = currentIds;
    }, 1500);

    return () => clearTimeout(timeoutId);
  }, [tasks, session, isDataLoaded, refreshCalendarStatus]);

  // Fase 6.1 — Progresso de Meta Derivado de Tarefas Ligadas.
  // Roda sempre que `tasks` muda (conclusão, criação, exclusão, reatribuição
  // de goalId). Só mexe em metas que têm ao menos uma tarefa vinculada; metas
  // sem tarefa ligada continuam dependendo só de milestones ou do valor manual.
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

  // 3. calculateStreak foi extraída pra ./data/streakUtils.ts (ver import
  // acima) pra poder ser testada isoladamente, sem precisar montar o App
  // inteiro. Lógica idêntica à anterior.

  // Fase 3.1 — Histórico e Auditoria.
  // Atualiza o estado local na hora (otimista, pra "Histórico" já mostrar a
  // entrada sem esperar round-trip) e grava no Supabase em segundo plano.
  // Se a gravação falhar, a entrada some da próxima vez que a lista for
  // buscada de novo — não trava a ação principal do usuário por causa disso.
  const recordActivity = (
    entityType: ActivityEntityType,
    entityId: string,
    entityTitle: string,
    action: ActivityAction,
    details?: string
  ) => {
    if (!session?.user?.id) return;
    const entry: ActivityLogEntry = {
      id: 'log_' + Math.random().toString(36).substr(2, 9),
      entityType,
      entityId,
      entityTitle,
      action,
      details,
      createdAt: new Date().toISOString(),
    };
    setActivityLog(prev => [entry, ...prev]);
    logActivity(session.user.id, { entityType, entityId, entityTitle, action, details });
  };

  // 4. Core Shared Business Actions
  // `source` só afeta o texto gravado em activity_log (autoria) — a mutação
  // e a lógica de recorrência são idênticas nos dois casos. Fase 18: o
  // assistente de IA reusa esta função pra "concluir tarefa" em vez de
  // duplicar a lógica de recorrência, só passando source='assistant'.
  const toggleTaskStatus = (id: string, source: 'user' | 'assistant' = 'user') => {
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
          ? (source === 'assistant' ? 'Concluída via assistente de IA' : undefined)
          : `${currentTask.status} → ${nextStatus}${sourceSuffix}`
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
        if (taskToToggle.recurrence === 'daily') {
          nextDate.setDate(nextDate.getDate() + 1);
        } else if (taskToToggle.recurrence === 'weekly') {
          nextDate.setDate(nextDate.getDate() + 7);
        } else if (taskToToggle.recurrence === 'monthly') {
          nextDate.setMonth(nextDate.getMonth() + 1);
        }

        const nextDateStr = toLocalDateStr(nextDate);

        const exists = prev.some(t => (t.parentTaskId === taskToToggle.id || t.id === taskToToggle.parentTaskId || t.title === taskToToggle.title) && t.dueDate === nextDateStr && t.recurrence === taskToToggle.recurrence);

        if (!exists) {
          const recurredTask: Task = {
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
          };
          additionalTasks.push(recurredTask);
        }
      }

      const updated = prev.map(t => {
        if (t.id !== id) return t;
        return {
          ...t,
          status: nextStatus,
          completedAt: nextStatus === 'completed' ? new Date().toISOString() : undefined,
        };
      });

      return [...additionalTasks, ...updated];
    });
  };

  // Fase 3.3 — Kanban. Mover um cartão entre colunas troca o status da
  // tarefa. Quando o destino é "completed" reaproveita toggleTaskStatus
  // (já cuida de gerar a próxima ocorrência se a tarefa for recorrente);
  // pra qualquer outro destino é só troca direta de status.
  const updateTaskStatus = (taskId: string, newStatus: TaskStatus) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.status === newStatus) return;

    if (newStatus === 'completed') {
      toggleTaskStatus(taskId);
      return;
    }

    recordActivity('task', task.id, task.title, 'status_changed', `${task.status} → ${newStatus}`);
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, status: newStatus } : t)));
  };

  // Fase 3.2 — Motor de Automação.
  // Roda sempre que `tasks`, `automationRules` ou `activityLog` mudam.
  //
  // Fase 11.1 (D1): agora suporta dois tipos de gatilho —
  // 'overdue' (tarefa atrasada N dias, comportamento original) e
  // 'stale_in_progress' (tarefa presa em "Em Andamento" há N dias desde a
  // criação, mesmo sem dueDate vencido — pega tarefas sem prazo que nunca
  // avançam).
  //
  // A guarda de "já apliquei isso hoje" é derivada do `activityLog`, que
  // vem do Supabase — não de uma variável em memória. Isso importa porque
  // o gatilho normal do motor é justamente recarregar a página, e qualquer
  // guarda que vivesse só em memória (useRef, useState) seria perdida a
  // cada reload e reaplicaria a regra de novo, escalando a prioridade
  // repetidamente na mesma sessão. Usando o histórico persistido, o motor
  // consegue "lembrar" o que já fez mesmo depois de recarregar.
  //
  // Fase 11.1 (D3): a guarda antes comparava `entry.details?.startsWith`
  // contra o NOME da regra — se o usuário renomeasse a regra, a guarda
  // parava de reconhecer aplicações passadas e reaplicava a ação no mesmo
  // dia. Agora cada entrada de log carrega uma marcação estável com o ID
  // da regra (`#automation:<ruleId>`), imune a renomeação.
  const PRIORITY_ORDER: Task['priority'][] = ['low', 'medium', 'high', 'critical'];
  const automationTag = (ruleId: string) => `#automation:${ruleId}`;

  useEffect(() => {
    if (!isDataLoaded || activityLogLoading || automationRules.length === 0) return;

    const activeRules = automationRules.filter(r => r.enabled);
    if (activeRules.length === 0) return;

    // A-03 fix: calcular todas as mutações antes de chamar setTasks, para
    // garantir que múltiplas regras sobre a mesma tarefa não se sobrepõem
    // através de closures desactualizados. Um único setTasks aplica tudo.
    type Mutation = { taskId: string; changes: Partial<Task>; logArgs: Parameters<typeof recordActivity> };
    const mutations: Mutation[] = [];

    tasks.forEach(task => {
      if (task.status === 'completed') return;

      const daysOverdue = task.dueDate && task.dueDate < todayStr
        ? Math.floor((new Date(todayStr + 'T12:00:00').getTime() - new Date(task.dueDate + 'T12:00:00').getTime()) / 86400000)
        : null;

      const createdDateStr = task.createdAt ? task.createdAt.slice(0, 10) : null;
      const daysSinceCreated = createdDateStr
        ? Math.floor((new Date(todayStr + 'T12:00:00').getTime() - new Date(createdDateStr + 'T12:00:00').getTime()) / 86400000)
        : null;

      activeRules.forEach(rule => {
        const triggerType = rule.triggerType || 'overdue';

        if (triggerType === 'overdue') {
          if (daysOverdue === null || daysOverdue < rule.triggerDays) return;
        } else if (triggerType === 'stale_in_progress') {
          if (task.status !== 'in_progress') return;
          if (daysSinceCreated === null || daysSinceCreated < rule.triggerDays) return;
        }

        const alreadyAppliedToday = activityLog.some(entry =>
          entry.entityId === task.id &&
          entry.action === 'status_changed' &&
          entry.details?.includes(automationTag(rule.id)) &&
          entry.createdAt.slice(0, 10) === todayStr
        );
        if (alreadyAppliedToday) return;

        if (rule.actionType === 'raise_priority') {
          const currentIndex = PRIORITY_ORDER.indexOf(task.priority);
          if (currentIndex >= PRIORITY_ORDER.length - 1) return;
          const nextPriority = PRIORITY_ORDER[currentIndex + 1];
          mutations.push({
            taskId: task.id,
            changes: { priority: nextPriority },
            logArgs: ['task', task.id, task.title, 'status_changed', `automação "${rule.name}": prioridade ${task.priority} → ${nextPriority} ${automationTag(rule.id)}`],
          });
        } else if (rule.actionType === 'set_status' && rule.actionValue && rule.actionValue !== task.status) {
          const targetStatus = rule.actionValue;
          mutations.push({
            taskId: task.id,
            changes: { status: targetStatus },
            logArgs: ['task', task.id, task.title, 'status_changed', `automação "${rule.name}": status ${task.status} → ${targetStatus} ${automationTag(rule.id)}`],
          });
        } else if (rule.actionType === 'reschedule') {
          const today = todayLocalStr();
          // Move dueDate N dias à frente a partir de hoje
          const newDate = new Date(today + 'T12:00:00');
          newDate.setDate(newDate.getDate() + rule.triggerDays);
          const newDateStr = toLocalDateStr(newDate);
          if (task.dueDate === newDateStr) return;
          mutations.push({
            taskId: task.id,
            changes: { dueDate: newDateStr },
            logArgs: ['task', task.id, task.title, 'rescheduled', `automação "${rule.name}": reagendada ${task.dueDate} → ${newDateStr} ${automationTag(rule.id)}`],
          });
        }
      });
    });

    if (mutations.length === 0) return;

    // Aplicar todas as mutações num único setState
    setTasks(prev => {
      let next = [...prev];
      mutations.forEach(({ taskId, changes }) => {
        next = next.map(t => (t.id === taskId ? { ...t, ...changes } : t));
      });
      return next;
    });

    // Registar no log após o setState (fire-and-forget, como o restante do sistema)
    mutations.forEach(({ logArgs }) => recordActivity(...logArgs));

  }, [tasks, automationRules, activityLog, activityLogLoading, isDataLoaded]);

  const handleCreateRule = (rule: { name: string; enabled: boolean; triggerType: AutomationRule['triggerType']; triggerDays: number; actionType: AutomationActionType; actionValue?: TaskStatus }) => {
    if (!session?.user?.id) return;
    createAutomationRule(session.user.id, rule).then(created => {
      if (created) setAutomationRules(prev => [...prev, created]);
    });
  };

  // F6.1 — automação proposta pela IA: reutiliza handleCreateRule (mesma
  // persistência), sempre com enabled: true. A regra fica disponível na vista
  // de Automação para desativar/apagar depois.
  const handleCreateAutomationRuleFromAI = (rule: { name: string; triggerType: AutomationRule['triggerType']; triggerDays: number; actionType: AutomationActionType; actionValue?: TaskStatus }) => {
    handleCreateRule({ ...rule, enabled: true });
  };

  const handleToggleRule = (ruleId: string, enabled: boolean) => {
    setAutomationRules(prev => prev.map(r => (r.id === ruleId ? { ...r, enabled } : r)));
    updateAutomationRuleEnabled(ruleId, enabled);
  };

  const handleUpdateRule = (ruleId: string, updates: Partial<AutomationRule>) => {
    setAutomationRules(prev => prev.map(r => (r.id === ruleId ? { ...r, ...updates } : r)));
  };

  const handleDeleteRule = (ruleId: string) => {
    setAutomationRules(prev => prev.filter(r => r.id !== ruleId));
    deleteAutomationRule(ruleId);
  };

  // Fase 11.2 — grava a preferência otimisticamente no estado local e persiste
  // em BD; se falhar, o pior caso é o usuário ver a UI "adiantada" até o
  // próximo load, não uma perda de dados (mesmo padrão usado no resto do app).
  const handleSaveNotificationPrefs = (updated: NotificationPreferences) => {
    setNotificationPrefs(updated);
    if (session?.user?.id) {
      saveNotificationPreferences(session.user.id, updated);
    }
  };

  const toggleHabitForDate = (habitId: string, dateStr: string) => {
    const habit = habits.find(h => h.id === habitId);
    if (habit && dateStr === todayStr && !habit.history.includes(dateStr)) {
      recordActivity('habit', habit.id, habit.title, 'completed');
    }

    setHabits(prev => prev.map(h => {
      if (h.id !== habitId) return h;

      const exists = h.history.includes(dateStr);
      const nextHistory = exists
        ? h.history.filter(d => d !== dateStr)
        : [...h.history, dateStr];

      // Calculate streak relative to today
      const streak = calculateStreak(nextHistory, todayStr, h.frequency, h.weeklyTarget);

      // Track personal best: if current streak exceeds previous best,
      // update bestStreak automatically so AccountOverview shows the truth.
      const bestStreak = Math.max(streak, h.bestStreak ?? h.streak ?? 0);

      return {
        ...h,
        history: nextHistory,
        streak,
        bestStreak: bestStreak > (h.bestStreak ?? 0) ? bestStreak : h.bestStreak,
      };
    }));
  };

  const handleCreateQuickTask = (
    title: string,
    priority: Task['priority'],
    category: Task['category']
  ) => {
    const newTask: Task = {
      id: 't_quick_' + Math.random().toString(36).substr(2, 9),
      title,
      priority,
      status: 'todo',
      dueDate: todayStr,
      category,
      createdAt: new Date().toISOString()
    };
    setTasks(prev => [newTask, ...prev]);
    recordActivity('task', newTask.id, newTask.title, 'created');
  };

  // Fase 19 — Hub de IA / onboarding guiado. Cria a meta e já linka cada
  // tarefa a ela via goalId. Fase 6.6: a meta vem com MARCOS INTERMÉDIOS
  // (milestones) gerados pela IA e editáveis na prévia; o progresso passa a
  // derivar da média entre esses marcos e as tarefas ligadas
  // (computeGoalProgress). Só é chamado depois do clique de confirmação no
  // AIHubView, nunca a partir da resposta da IA sozinha.
  const handleCreateGoalWithTasks = (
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
  };

  // Fase 3 — Copiloto de Ações Compostas: cria ou substitui a revisão semanal
  // da semana correspondente, preservando highlights e pendentes calculados
  // a partir das tarefas reais (consistente com ReviewView). Extraído aqui
  // pra ser reaproveitado tanto pelo `onSaveReview` do balão/chat (revisão
  // vinda de conversa livre) quanto pelo card "Revisar minha semana" do Hub
  // de IA (Fase 19, revisão vinda do fluxo guiado) — é a mesma operação,
  // só muda de onde a `CompositeReviewAction` veio.
  const handleSaveReviewDraft = (action: CompositeReviewAction) => {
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

    // Navega para a aba de Revisão após salvar
    setActiveTab('review');
  };

  // Handlers do assistente de IA (chat) — extraídos aqui pra serem
  // reaproveitados pelo balão flutuante (`AIAssistant`) e pelo Hub de IA
  // (`AssistantWorkspacePage`, via `AIChatProvider`), já que os dois surfaces
  // de chat consomem o mesmo estado compartilhado.
  const handleQuickCreateTaskFromAI = (title: string, priority?: string, category?: string, dueDate?: string, goalId?: string) => {
    const newTask: Task = {
      id: 't_ai_' + Math.random().toString(36).substring(2, 9),
      title,
      description: 'Criado via sugestão da IA',
      priority: (priority as Task['priority']) || 'medium',
      status: 'todo',
      dueDate: dueDate || todayLocalStr(),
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
  };

  const handleCompleteTaskFromAI = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    // Tarefa já apagada/concluída entretanto (ex.: usuário concluiu manualmente
    // enquanto a resposta da IA ainda estava chegando) — nada a fazer.
    if (!task || task.status === 'completed') return;
    toggleTaskStatus(taskId, 'assistant');
  };

  const handleRescheduleTaskFromAI = (taskId: string, newDueDate: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    recordActivity('task', task.id, task.title, 'rescheduled', `${task.dueDate} → ${newDueDate} (via assistente de IA)`);
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, dueDate: newDueDate } : t)));
  };

  const handleLinkTaskToGoalFromAI = (taskId: string, goalId: string, goalTitle: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    recordActivity('task', task.id, task.title, 'linked_to_goal', `Ligada à meta "${goalTitle}" (via assistente de IA)`);
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, goalId } : t)));
  };

  const handleCreateHabitFromAI = (title: string, category: string, frequency: string, weeklyTarget?: number) => {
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
  };

  const handleCreateNoteFromAI = (title: string, content: string) => {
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
  };

  // F4.1 — Handlers em lote para ações confirmáveis da IA
  const handleRescheduleBatchFromAI = (taskIds: string[], newDueDate: string) => {
    taskIds.forEach(id => {
      const task = tasks.find(t => t.id === id);
      if (task) {
        recordActivity('task', task.id, task.title, 'rescheduled', `${task.dueDate} → ${newDueDate} (via assistente de IA — lote)`);
      }
    });
    setTasks(prev => prev.map(t => taskIds.includes(t.id) ? { ...t, dueDate: newDueDate } : t));
  };

  const handleCompleteBatchFromAI = (taskIds: string[]) => {
    taskIds.forEach(id => {
      const task = tasks.find(t => t.id === id);
      if (task && task.status !== 'completed') {
        toggleTaskStatus(id, 'assistant');
      }
    });
  };

  // F4.1 — Restaura estado anterior de uma tarefa (usado pelo undo)
  const handleRestoreTaskStatus = (taskId: string, status: Task['status']) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status } : t));
  };

  // Fase 11 (F6): antes só existia "Restaurar Dados Originais de Fábrica",
  // que na prática sempre recarregava os dados de EXEMPLO (INITIAL_*) — não
  // havia como o usuário só limpar tudo e começar de uma base vazia.
  // Agora as duas ações existem separadas.
  const handleLoadExampleData = () => {
    setTasks(INITIAL_TASKS);
    setGoals(INITIAL_GOALS);
    setHabits(INITIAL_HABITS);
    setPlanning(INITIAL_DAILY_PLANNING);
    setReviews(INITIAL_WEEKLY_REVIEWS);
    setPlans(INITIAL_PLANS);
    setNotes([]);
    setTaskTemplates([]);
    setAttachments([]);
    setActivityLog([]);
    setAutomationRules([]);
    // Nome/email são identidade da conta (vêm do Google), não conteúdo de
    // demonstração — carregar exemplo não deve sobrescrevê-los.
  };

  const handleClearAllData = () => {
    setTasks([]);
    setGoals([]);
    setHabits([]);
    setPlanning({
      date: todayStr,
      mainFocus: '',
      priorities: [],
      quickNotes: '',
      waterIntake: 0,
      mood: 'balanced',
    });
    setReviews([]);
    setPlans([]);
    setNotes([]);
    setTaskTemplates([]);
    setAttachments([]);
    setActivityLog([]);
    setAutomationRules([]);
  };

  // Export state to JSON
  // Fase 5.2 — Anexos e Gestão de Ficheiros
  const handleUploadAttachment = async (file: File, linked: { taskId?: string; noteId?: string; goalId?: string }) => {
    if (!session?.user?.id) return;
    const uploaded = await uploadAttachment(session.user.id, file, linked);
    if (uploaded) {
      setAttachments(prev => [uploaded, ...prev]);
    }
    return uploaded;
  };

  const handleDeleteAttachment = async (attachment: Attachment) => {
    const ok = await deleteAttachmentFile(attachment);
    if (ok) {
      setAttachments(prev => prev.filter(a => a.id !== attachment.id));
    }
    return ok;
  };

  // Fase 6.2 — Exclusão em Cascata.
  // Antes de apagar anexos vinculados, pergunta ao usuário (decisão de produto:
  // "perguntar antes de apagar"). Se ele recusar, o anexo continua existindo,
  // só perde o vínculo com a tarefa/nota apagada.
  const confirmAndResolveAttachments = async (linked: Attachment[]): Promise<void> => {
    if (linked.length === 0) return;
    const wantsDelete = await new Promise<boolean>((resolve) => {
      setAttachmentConfirmState({ open: true, linked, resolve });
    });
    if (wantsDelete) {
      for (const att of linked) {
        await handleDeleteAttachment(att);
      }
    } else {
      for (const att of linked) {
        const ok = await unlinkAttachment(att.id);
        if (ok) {
          setAttachments(prev => prev.map(a => (a.id === att.id ? { ...a, linkedTaskId: undefined, linkedNoteId: undefined, linkedGoalId: undefined } : a)));
        }
      }
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    const goal = goals.find(g => g.id === goalId);
    const linkedAttachments = attachments.filter(a => a.linkedGoalId === goalId);
    await confirmAndResolveAttachments(linkedAttachments);
    setGoals(prev => prev.filter(g => g.id !== goalId));
    setTasks(prev => unlinkTasksFromGoal(prev, goalId));
    setNotes(prev => unlinkNotesFromGoal(prev, goalId));
    setPlans(prev => unlinkPlansFromGoal(prev, goalId));
    if (goal) recordActivity('goal', goal.id, goal.title, 'deleted');
  };

  const handleDeleteTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    const linkedAttachments = attachments.filter(a => a.linkedTaskId === taskId);
    await confirmAndResolveAttachments(linkedAttachments);

    // F2/S13: Optimistic removal + undo toast (5s window)
    setTasks(prev => prev.filter(t => t.id !== taskId));
    setNotes(prev => unlinkNotesFromTask(prev, taskId));

    let committed = false;
    const commitDelete = () => {
      if (!committed) {
        committed = true;
        if (task) recordActivity('task', task.id, task.title, 'deleted');
      }
    };

    setUndoToast({
      open: true,
      message: `Tarefa "${task?.title ?? 'sem título'}" excluída`,
      onUndo: () => {
        committed = true; // Prevent commitDelete from firing
        if (task) {
          setTasks(prev => [task, ...prev]);
          setNotes(prev => prev.map(n => n.linkedTaskId === undefined && task.id ? n : n));
        }
      },
    });

    // Commit after 5.5s (toast is 5s + small buffer)
    setTimeout(commitDelete, 5500);
  };

  /** P1 — Cria tarefa com sourceNoteId (proveniência nota→tarefa) */
  const handleCreateTaskWithSource = (t: { title: string; priority: string; category: string; dueDate?: string; sourceNoteId: string }) => {
    const newTask: Task = {
      id: 't_ai_' + Math.random().toString(36).substr(2, 9),
      title: t.title,
      priority: t.priority as Task['priority'],
      status: 'todo',
      dueDate: t.dueDate || todayStr,
      category: t.category as Task['category'],
      createdAt: new Date().toISOString(),
    };
    setTasks(prev => [newTask, ...prev]);
    recordActivity('task', newTask.id, newTask.title, 'created', `Extraída da nota "${t.sourceNoteId}" por IA`);
  };

  const handleDeleteNote = async (noteId: string) => {
    const note = notes.find(n => n.id === noteId);
    const linkedAttachments = attachments.filter(a => a.linkedNoteId === noteId);
    await confirmAndResolveAttachments(linkedAttachments);
    setNotes(prev => prev.filter(n => n.id !== noteId));
    if (note) recordActivity('note', note.id, note.title, 'deleted');
  };

  const handleExportData = (): string => {
    const backup = {
      schemaVersion: '2.0',
      exportedAt: new Date().toISOString(),
      userName,
      userEmail,
      tasks,
      goals,
      habits,
      planning,
      reviews,
      plans,
      notes,
      taskTemplates,
      // Fase 12.2 — Backup v2: inclui dados antes excluídos
      automationRules,
      notificationPrefs,
      activityLog: activityLog.slice(0, 500), // últimas 500 entradas
      attachments: attachments.map(a => ({
        id: a.id,
        fileName: a.fileName,
        filePath: a.filePath,
        fileSize: a.fileSize,
        mimeType: a.mimeType,
        linkedTaskId: a.linkedTaskId,
        linkedNoteId: a.linkedNoteId,
        linkedGoalId: a.linkedGoalId,
        createdAt: a.createdAt,
      })),
      preferences: {
        timezone: prefs.getTimezone(),
        weekStartsOn: prefs.getWeekStartsOn(),
        darkMode: prefs.getDarkMode(),
      },
    };
    return JSON.stringify(backup, null, 2);
  };

  // Fase 5.3 — Exportação CSV (complementa o backup JSON já existente)
  const handleExportCSV = (): string => {
    const escapeCsvField = (value: unknown): string => {
      const str = value === null || value === undefined ? '' : String(value);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const toCsvSection = (title: string, headers: string[], rows: unknown[][]): string => {
      const lines = [
        `# ${title}`,
        headers.map(escapeCsvField).join(','),
        ...rows.map(row => row.map(escapeCsvField).join(',')),
      ];
      return lines.join('\n');
    };

    const sections = [
      toCsvSection(
        'Tarefas',
        ['id', 'titulo', 'categoria', 'prioridade', 'status', 'data_limite', 'meta_vinculada', 'recorrencia'],
        tasks.map(t => [t.id, t.title, t.category, t.priority, t.status, t.dueDate, t.goalId || '', t.recurrence || ''])
      ),
      toCsvSection(
        'Metas',
        ['id', 'titulo', 'categoria', 'prazo', 'progresso_percentual', 'periodo'],
        goals.map(g => [g.id, g.title, g.category, g.targetDate, g.progress, g.timeFrame])
      ),
      toCsvSection(
        'Habitos',
        ['id', 'titulo', 'categoria', 'sequencia_atual', 'frequencia'],
        habits.map(h => [h.id, h.title, h.category, h.streak, h.frequency])
      ),
      toCsvSection(
        'Notas',
        ['id', 'titulo', 'conteudo', 'tarefa_vinculada', 'meta_vinculada', 'criado_em'],
        notes.map(n => [n.id, n.title, n.content, n.linkedTaskId || '', n.linkedGoalId || '', n.createdAt])
      ),
    ];

    return sections.join('\n\n');
  };

  // Import state from JSON
  const handleImportData = (jsonData: string): boolean => {
    try {
      const backup = JSON.parse(jsonData);
      if (backup && backup.tasks && backup.goals && backup.habits) {
        setTasks(backup.tasks);
        setGoals(backup.goals);
        setHabits(backup.habits);
        if (backup.planning) setPlanning(backup.planning);
        if (backup.reviews) setReviews(backup.reviews);
        if (backup.plans) setPlans(backup.plans);
        if (backup.notes) setNotes(backup.notes);
        if (backup.taskTemplates) setTaskTemplates(backup.taskTemplates);
        // Fase 12.2 — Backup v2: restaura campos adicionais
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
    } catch (e) {
      console.error('Failed to import JSON data', e);
      return false;
    }
  };

  // 5. Active View Switcher
  const renderActiveView = () => {
    switch (activeTab) {
      case 'ai_hub':
        return (
          <AIHubView
            onCreateGoalWithTasks={handleCreateGoalWithTasks}
            onSaveReviewDraft={handleSaveReviewDraft}
            onQuickCreateTask={handleQuickCreateTaskFromAI}
            onNavigateTab={(tab) => setActiveTab(tab as ActiveTab)}
          />
        );
      case 'dashboard':
        return (
          <DashboardView
            tasks={tasks}
            goals={goals}
            habits={habits}
            notes={notes}
            plans={plans}
            attachments={attachments}
            planning={planning}
            reviews={reviews}
            setActiveTab={setActiveTab}
            toggleTaskStatus={toggleTaskStatus}
            toggleHabitForDate={toggleHabitForDate}
            onCreateQuickTask={handleCreateQuickTask}
            userId={session?.user?.id}
            aiSettings={aiSettings}
            onRescheduleTask={(id, newDate) => {
              setTasks(prev => prev.map(t => t.id === id ? { ...t, dueDate: newDate } : t));
            }}
          />
        );
      case 'tasks':
        return (
          <TasksView
            tasks={tasks}
            setTasks={setTasks}
            goals={goals}
            taskTemplates={taskTemplates}
            setTaskTemplates={setTaskTemplates}
            selectedTaskId={selectedTaskId}
            setSelectedTaskId={setSelectedTaskId}
            notes={notes}
            setNotes={setNotes}
            attachments={attachments}
            onUploadAttachment={handleUploadAttachment}
            onDeleteAttachment={handleDeleteAttachment}
            onDeleteTask={handleDeleteTask}
            onDeleteNote={handleDeleteNote}
            onToggleTaskStatus={toggleTaskStatus}
            calendarLinks={calendarLinks}
            calendarSyncErrors={calendarSyncErrors}
            onRetryCalendarSync={retryCalendarSync}
            prefillGoalId={prefillGoalId}
            setPrefillGoalId={setPrefillGoalId}
          />
        );
      case 'kanban':
        return (
          <KanbanView
            tasks={tasks}
            goals={goals}
            onMoveTask={updateTaskStatus}
            onOpenTask={(taskId) => {
              setSelectedTaskId(taskId);
              setActiveTab('tasks');
            }}
            onDeleteTask={handleDeleteTask}
          />
        );
      case 'goals':
        return (
          <GoalsView
            goals={goals}
            setGoals={setGoals}
            notes={notes}
            setNotes={setNotes}
            tasks={tasks}
            plans={plans}
            setActiveTab={setActiveTab}
            onDeleteGoal={handleDeleteGoal}
            onDeleteNote={handleDeleteNote}
            attachments={attachments}
            onUploadAttachment={handleUploadAttachment}
            onDeleteAttachment={handleDeleteAttachment}
            onCreateTaskForGoal={handleCreateTaskForGoal}
          />
        );
      case 'habits':
        return (
          <HabitsView
            habits={habits}
            setHabits={setHabits}
            toggleHabitForDate={toggleHabitForDate}
            goals={goals}
          />
        );
      case 'planning':
        return (
          <PlanningView
            planning={planning}
            setPlanning={setPlanning}
            tasks={tasks}
            plans={plans}
            setPlans={setPlans}
            goals={goals}
            initialTab="daily"
          />
        );
      case 'calendar':
        return (
          <CalendarView
            tasks={tasks}
            setTasks={setTasks}
            toggleTaskStatus={toggleTaskStatus}
            onDeleteTask={handleDeleteTask}
            habits={habits}
            toggleHabitForDate={toggleHabitForDate}
            currentPlanning={planning}
            setCurrentPlanning={setPlanning}
          />
        );
      case 'review':
        return (
          <ReviewView
            reviews={reviews}
            setReviews={setReviews}
            tasks={tasks}
            setTasks={setTasks}
            goals={goals}
            habits={habits}
            recentPlanningEntries={recentPlanningEntries}
          />
        );
      case 'plans':
        return (
          <PlanningView
            planning={planning}
            setPlanning={setPlanning}
            tasks={tasks}
            plans={plans}
            setPlans={setPlans}
            goals={goals}
            initialTab="plans"
          />
        );
      case 'notes':
        return (
          <NotesView
            notes={notes}
            setNotes={setNotes}
            tasks={tasks}
            goals={goals}
            attachments={attachments}
            onUploadAttachment={handleUploadAttachment}
            onDeleteAttachment={handleDeleteAttachment}
            onDeleteNote={handleDeleteNote}
            onCreateTaskWithSource={handleCreateTaskWithSource}
            aiSettings={aiSettings}
            onCreateTaskViaAI={(t) => {
              const newTask: Task = {
                id: 't_ai_' + Math.random().toString(36).substr(2, 9),
                title: t.title,
                priority: t.priority as Task['priority'],
                status: 'todo',
                dueDate: t.dueDate || todayStr,
                category: t.category as Task['category'],
                createdAt: new Date().toISOString(),
              };
              setTasks(prev => [newTask, ...prev]);
              recordActivity('task', newTask.id, newTask.title, 'created', 'Extraída de nota por IA');
            }}
          />
        );
      case 'history':
        return (
          <HistoryView
            entries={activityLog}
            loading={activityLogLoading}
            onLoadMore={handleLoadMoreHistory}
            hasMore={activityLog.length >= 50}
          />
        );
      case 'automation':
        return (
          <AutomationView
            rules={automationRules}
            tasks={tasks}
            onCreateRule={handleCreateRule}
            onUpdateRule={handleUpdateRule}
            onToggleRule={handleToggleRule}
            onDeleteRule={handleDeleteRule}
          />
        );
      case 'settings':
        return (
          <SettingsView
            userName={userName}
            setUserName={setUserName}
            userEmail={userEmail}
            setUserEmail={setUserEmail}
            onClearAllData={handleClearAllData}
            onLoadExampleData={handleLoadExampleData}
            onExportData={handleExportData}
            onExportCSV={handleExportCSV}
            onImportData={handleImportData}
            aiSettings={aiSettings}
            setAiSettings={setAiSettings}
            notificationPrefs={notificationPrefs}
            onSaveNotificationPrefs={handleSaveNotificationPrefs}
            tasks={tasks}
            habits={habits}
            notes={notes}
            setActiveTab={setActiveTab}
            onLogout={handleLogout}
          />
        );
      default:
        return null;
    }
  };

  if (currentPath === '/landing' || (currentPath === '/' && !hasEnteredApp)) {
    return (
      <LandingView
        onEnterApp={enterApp}
      />
    );
  }

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-zinc-500">Carregando...</div>;
  }

  const handleOfflineLogin = () => {
    const mockSession = {
      access_token: 'mock-offline-token',
      token_type: 'bearer',
      user: {
        id: 'offline-dev-admin',
        email: 'admin23@local.dev',
        user_metadata: { full_name: 'Admin Dev' },
        app_metadata: {},
        aud: 'authenticated',
        created_at: new Date().toISOString(),
      },
      expires_in: 3600,
    } as unknown as Session;

    prefs.setLastUserId('offline-dev-admin');
    setUserName('Admin Dev');
    setUserEmail('admin23@local.dev');
    setSession(mockSession);
    setAuthLoading(false);
  };

  if (!session) {
    return <AuthView initialMode={authMode} onOfflineLogin={handleOfflineLogin} />;
  }

  return (
    <AIChatProvider
      tasks={tasks}
      goals={goals}
      habits={habits}
      notes={notes}
      plans={plans}
      attachments={attachments}
      taskTemplates={taskTemplates}
      planning={planning ? [planning] : []}
      reviews={reviews}
      activityLog={activityLog}
      aiSettings={aiSettings}
      onUpdateAiSettings={setAiSettings}
      userId={session?.user?.id}
      activeTab={activeTab}
      onCompleteTask={handleCompleteTaskFromAI}
      onRescheduleTask={handleRescheduleTaskFromAI}
      onLinkTaskToGoal={handleLinkTaskToGoalFromAI}
      onRescheduleBatch={handleRescheduleBatchFromAI}
      onCompleteBatch={handleCompleteBatchFromAI}
      onCreateHabit={handleCreateHabitFromAI}
      onCreateNote={handleCreateNoteFromAI}
      onRestoreTaskStatus={handleRestoreTaskStatus}
      onCreateAutomationRule={handleCreateAutomationRuleFromAI}
    >
      <div id="app-root-container" className="flex h-screen bg-[#F8F9FA] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans antialiased">

        {/* 1. Sidebar Nav */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          userName={userName}
          isOpen={isSidebarOpen}
          setIsOpen={setIsSidebarOpen}
          tasks={tasks}
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
          onLogout={handleLogout}
        />

        {/* 2. Main Workspace Layout */}
        <div id="main-viewport" className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">

          {/* Dynamic Header */}
          <Header
            darkMode={darkMode}
            setDarkMode={setDarkMode}
            onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)}
            tasks={tasks}
            goals={goals}
            habits={habits}
            notes={notes}
            plans={plans}
            attachments={attachments}
            taskTemplates={taskTemplates}
            setActiveTab={setActiveTab}
            setSelectedTaskId={setSelectedTaskId}
            saveStatus={saveStatus}
            onOpenQuickCapture={() => setShowQuickCapture(true)}
          />

          {/* Dynamic Screen Viewport with elegant scroll container */}
          <main id="view-scroller" className={`flex-1 ${activeTab === 'ai_hub' ? 'overflow-hidden p-0' : 'overflow-y-auto px-4 py-6 md:px-8 md:py-8'}`}>
            <div className={`h-full ${activeTab === 'ai_hub' ? 'w-full' : 'max-w-7xl mx-auto'}`}>
              {renderActiveView()}
            </div>
          </main>
        </div>

        {/* Floating AI Assistant (hidden when inside dedicated AI Hub) */}
        {activeTab !== 'ai_hub' && (
          <AIAssistant
            onNavigateTab={setActiveTab}
            onQuickCreateTask={handleQuickCreateTaskFromAI}
            onSaveReview={handleSaveReviewDraft}
          />
        )}

        {/* Modal de confirmação para exclusão de anexos */}
        <ConfirmDialog
          open={attachmentConfirmState.open}
          title="Anexos Vinculados"
          message={`Esta entidade tem ${attachmentConfirmState.linked.length} anexo(s) vinculado(s). Deseja apagar o(s) anexo(s) definitivamente do armazenamento?`}
          confirmLabel="Apagar Anexo(s)"
          cancelLabel="Apenas Desvincular"
          variant="danger"
          onConfirm={() => {
            attachmentConfirmState.resolve?.(true);
            setAttachmentConfirmState({ open: false, linked: [] });
          }}
          onCancel={() => {
            attachmentConfirmState.resolve?.(false);
            setAttachmentConfirmState({ open: false, linked: [] });
          }}
        />

        {/* F5: captura rápida de tarefa via ⌘⇧K, de qualquer aba */}
        <QuickCaptureModal
          open={showQuickCapture}
          onClose={() => setShowQuickCapture(false)}
          onSubmit={(title, priority, category) => {
            handleCreateQuickTask(title, priority, category);
            setShowQuickCapture(false);
          }}
        />

        {/* F2/S13: Toast de Desfazer Ação */}
        {undoToast && undoToast.open && (
          <ToastUndo
            message={undoToast.message}
            onUndo={undoToast.onUndo}
            onClose={() => setUndoToast(null)}
          />
        )}

      </div>
    </AIChatProvider>
  );
}