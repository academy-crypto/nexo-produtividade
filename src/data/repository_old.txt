/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repository.ts
 *
 * Data access layer for the Organiza application.
 * All reads/writes to Supabase and localStorage are centralised here.
 * App.tsx and components must never call `supabase` or `localStorage` directly —
 * they call these functions instead.
 *
 * This makes swapping the storage backend (e.g. from blob-JSON to relational
 * tables in Phase 0.2) a single-file operation with zero UI changes.
 */

import { supabase } from '../supabaseClient';
import {
  INITIAL_TASKS,
  INITIAL_GOALS,
  INITIAL_HABITS,
  INITIAL_DAILY_PLANNING,
  INITIAL_WEEKLY_REVIEWS,
  INITIAL_PLANS,
} from './mockData';
import {
  Task,
  TaskStatus,
  Goal,
  Habit,
  DailyPlanning,
  WeeklyReview,
  Plan,
  AISettings,
  Note,
  TaskTemplate,
  Attachment,
  ActivityLogEntry,
  ActivityEntityType,
  ActivityAction,
  AutomationRule,
  AutomationActionType,
  NotificationPreferences,
  AISession,
  AISessionMessage,
  AISkill,
  AIAgent,
  AIActivityItem,
} from '../types';
import { normalizePriorities } from './priorityUtils';
import { todayLocalStr, isoToLocalDateStr, toLocalDateStr } from './dateUtils';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface UserAppData {
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  planning: DailyPlanning;
  reviews: WeeklyReview[];
  plans: Plan[];
  notes: Note[];
  taskTemplates: TaskTemplate[];
}

// ---------------------------------------------------------------------------
// LocalStorage helpers
// (keyed with the same prefix as before, so existing data is preserved)
// ---------------------------------------------------------------------------

const LS_PREFIX = 'orga_app_';

export function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${LS_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function lsSet<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`${LS_PREFIX}${key}`, JSON.stringify(value));
  } catch (e) {
    console.error(`[repository] localStorage.setItem failed for key "${key}"`, e);
  }
}

// ---------------------------------------------------------------------------
// Supabase — read user data
// ---------------------------------------------------------------------------

/**
 * Fetches all application data for the authenticated user from Supabase using relational tables.
 */
export async function fetchUserData(userId: string): Promise<UserAppData | null> {
  if (userId === 'offline-dev-admin') {
    const offlineData = lsGet<UserAppData | null>('offline_dev_data', null);
    if (offlineData) return offlineData;
    return {
      tasks: INITIAL_TASKS,
      goals: INITIAL_GOALS,
      habits: INITIAL_HABITS,
      planning: INITIAL_DAILY_PLANNING,
      reviews: INITIAL_WEEKLY_REVIEWS,
      plans: INITIAL_PLANS,
      notes: [],
      taskTemplates: []
    };
  }

  try {
    // Fetch all entity data in parallel (excl. subtasks — see below)
    const [
      { data: goalsData, error: goalsError },
      { data: tasksData, error: tasksError },
      { data: habitsData, error: habitsError },
      { data: habitEntriesData, error: habitEntriesError },
      { data: planningData, error: planningError },
      { data: reviewsData, error: reviewsError },
      { data: plansData, error: plansError },
      { data: notesData, error: notesError },
      { data: templatesData, error: templatesError }
    ] = await Promise.all([
      supabase.from('goals').select('*').eq('user_id', userId),
      supabase.from('tasks').select('*').eq('user_id', userId),
      supabase.from('habits').select('*').eq('user_id', userId),
      supabase.from('habit_entries').select('habit_id, entry_date').eq('user_id', userId),
      supabase.from('planning').select('*').eq('user_id', userId),
      supabase.from('reviews').select('*').eq('user_id', userId),
      supabase.from('plans').select('*').eq('user_id', userId),
      supabase.from('notes').select('*').eq('user_id', userId),
      supabase.from('task_templates').select('*').eq('user_id', userId)
    ]);

    if (goalsError || tasksError || habitsError || habitEntriesError || planningError || reviewsError || plansError || notesError || templatesError) {
      console.error('[repository] Error fetching data:', {
        goalsError, tasksError, habitsError, habitEntriesError, planningError, reviewsError, plansError, notesError, templatesError
      });
      return null;
    }

    // Fetch subtasks filtered by the user's own task IDs only.
    // Done sequentially (after tasksData) to avoid loading other users' subtasks.
    // C-01 fix: never SELECT * on subtasks — always scope to this user's tasks.
    const userTaskIds = (tasksData || []).map(t => t.id);
    let subtasksData: { id: string; task_id: string; title: string; is_done: boolean; position: number | null }[] | null = [];
    if (userTaskIds.length > 0) {
      const { data: sData, error: subtasksError } = await supabase
        .from('subtasks')
        .select('*')
        .in('task_id', userTaskIds);
      if (subtasksError) {
        console.error('[repository] Error fetching subtasks:', subtasksError);
        return null;
      }
      subtasksData = sData;
    }

    // 1. Map Goals
    const goals: Goal[] = (goalsData || []).map(g => ({
      id: g.id,
      title: g.title,
      timeFrame: (g.time_frame || 'short') as any,
      category: (g.category || 'Trabalho') as any,
      progress: Number(g.progress) || 0,
      targetDate: g.due_date || '',
      milestones: Array.isArray(g.milestones) ? g.milestones : [],
      description: g.description || ''
    }));

    // 2. Map Tasks (with subtasks)
    const subtaskMap = new Map<string, typeof subtasksData>();
    if (subtasksData) {
      for (const s of subtasksData) {
        if (!subtaskMap.has(s.task_id)) {
          subtaskMap.set(s.task_id, []);
        }
        subtaskMap.get(s.task_id)!.push(s);
      }
    }

    const tasks: Task[] = (tasksData || []).map(t => {
      const rawSubs = subtaskMap.get(t.id) || [];
      const taskSubtasks = rawSubs
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
        .map(s => ({
          id: s.id,
          title: s.title,
          completed: s.is_done
        }));

      return {
        id: t.id,
        title: t.title,
        description: t.description || '',
        priority: (t.priority || 'medium') as any,
        status: (t.status || 'todo') as any,
        dueDate: t.due_date ? isoToLocalDateStr(t.due_date) : '',
        category: (t.category || 'Trabalho') as any,
        createdAt: t.created_at || new Date().toISOString(),
        recurrence: (t.recurrence || 'none') as any,
        goalId: t.goal_id || undefined,
        completedAt: t.completed_at || undefined,
        subtasks: taskSubtasks
      };
    });

    // 3. Map Habits — E11: histórico vem de habit_entries (tabela própria),
    // não mais do array habits.history. Fallback pro array antigo só cobre
    // o intervalo entre o deploy desta migration e o backfill terminar de
    // fato em produção; depois disso toda entrada já está em habit_entries.
    const entriesByHabit = new Map<string, string[]>();
    (habitEntriesData || []).forEach(e => {
      const list = entriesByHabit.get(e.habit_id) || [];
      list.push(e.entry_date);
      entriesByHabit.set(e.habit_id, list);
    });

    const habits: Habit[] = (habitsData || []).map(h => ({
      id: h.id,
      title: h.name,
      category: (h.category || 'Saúde') as any,
      streak: h.streak || 0,
      history: entriesByHabit.get(h.id) || (Array.isArray(h.history) ? h.history : []),
      frequency: (h.frequency || 'daily') as any,
      weeklyTarget: Number(h.weekly_target) || 5,
      goalId: h.goal_id || undefined,
    }));

    // 4. Map Planning (Find the latest entry for today, or fallback to the latest one available)
    const todayStr = todayLocalStr();
    let planning: DailyPlanning = INITIAL_DAILY_PLANNING;

    if (planningData && planningData.length > 0) {
      const todayPlanning = planningData.find(p => p.entry_date === todayStr);
      const chosenPlanning = todayPlanning || planningData[planningData.length - 1];

      planning = {
        date: chosenPlanning.entry_date || todayStr,
        mainFocus: chosenPlanning.content?.mainFocus || '',
        priorities: normalizePriorities(chosenPlanning.content?.priorities),
        quickNotes: chosenPlanning.content?.quickNotes || '',
        waterIntake: Number(chosenPlanning.content?.waterIntake) || 0,
        mood: chosenPlanning.content?.mood || 'focused'
      };
    }

    // 5. Map Reviews
    const reviews: WeeklyReview[] = (reviewsData || []).map(r => ({
      id: r.id,
      weekStartDate: r.period_start || '',
      weekEndDate: r.period_end || '',
      completedHighlights: r.content?.completedHighlights || [],
      pendingItems: r.content?.pendingItems || [],
      lessonsLearned: r.content?.lessonsLearned || '',
      focusNextWeek: normalizePriorities(r.content?.focusNextWeek),
      wellbeingScore: Number(r.content?.wellbeingScore) || 5
    }));

    // 6. Map Plans
    const plans: Plan[] = (plansData || []).map(p => ({
      id: p.id,
      title: p.title || '',
      description: p.content?.description || '',
      category: p.content?.category || 'Pessoal',
      duration: p.content?.duration || 'Curto Prazo',
      status: p.content?.status || 'active',
      goalId: p.content?.goalId || undefined,
      createdAt: p.created_at || new Date().toISOString()
    }));

    // 7. Map Notes
    const notes: Note[] = (notesData || []).map(n => ({
      id: n.id,
      title: n.title,
      content: n.content,
      linkedTaskId: n.linked_task_id || undefined,
      linkedGoalId: n.linked_goal_id || undefined,
      createdAt: n.created_at || new Date().toISOString(),
      updatedAt: n.updated_at || new Date().toISOString()
    }));

    // 8. Map Task Templates
    const taskTemplates: TaskTemplate[] = (templatesData || []).map(t => ({
      id: t.id,
      title: t.title,
      taskTitle: t.task_title,
      taskDescription: t.task_description || undefined,
      taskCategory: (t.task_category || 'Trabalho') as any,
      taskPriority: (t.task_priority || 'medium') as any,
      taskRecurrence: (t.task_recurrence || 'none') as any,
    }));

    return { tasks, goals, habits, planning, reviews, plans, notes, taskTemplates };
  } catch (err) {
    console.error('[repository] fetchUserData exception:', err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Supabase — initialise new user row (no-op for relational tables)
// ---------------------------------------------------------------------------

/**
 * Empty no-op, since new users don't need a single row in user_data anymore.
 */
export async function initUserData(_userId: string): Promise<void> {
  return Promise.resolve();
}

// ---------------------------------------------------------------------------
// Supabase — write (debounced upsert is managed by the caller)
// ---------------------------------------------------------------------------

/**
 * Persists the entire user state to Supabase by performing relational updates.
 */
export async function saveUserData(
  userId: string,
  data: UserAppData,
): Promise<void> {
  if (userId === 'offline-dev-admin') {
    lsSet('offline_dev_data', data);
    return;
  }

  const { tasks, goals, habits, planning, reviews, plans, notes, taskTemplates } = data;

  const handleErr = (err: any, stepName: string) => {
    if (err) {
      console.error(`[repository] saveUserData erro em ${stepName}:`, err);
      throw new Error(`[repository] Erro em ${stepName}: ${err.message || JSON.stringify(err)}`);
    }
  };

  try {
    const validGoalIds = new Set(goals.map(g => g.id));
    const validTaskIds = new Set(tasks.map(t => t.id));

    // 1. Sync Goals (Upsert active first, delete removed second)
    if (goals.length > 0) {
      const goalsToUpsert = goals.map(g => ({
        id: g.id,
        user_id: userId,
        title: g.title,
        description: g.description || null,
        progress: g.progress,
        due_date: g.targetDate || null,
        category: g.category,
        time_frame: g.timeFrame,
        milestones: g.milestones,
        updated_at: new Date().toISOString()
      }));
      const { error } = await supabase.from('goals').upsert(goalsToUpsert);
      handleErr(error, 'goals upsert');
    }

    const goalIds = goals.map(g => g.id);
    const { error: goalsDeleteErr } = goalIds.length > 0
      ? await supabase.from('goals').delete().eq('user_id', userId).not('id', 'in', `(${goalIds.join(',')})`)
      : await supabase.from('goals').delete().eq('user_id', userId);
    handleErr(goalsDeleteErr, 'goals delete');

    // 2. Sync Tasks & Subtasks (Upsert active first, delete removed second)
    if (tasks.length > 0) {
      const tasksToUpsert = tasks.map(t => {
        const goalId = (t.goalId && validGoalIds.has(t.goalId)) ? t.goalId : null;
        if (t.goalId && !validGoalIds.has(t.goalId)) {
          console.warn(`[repository] Task "${t.title}" tinha goal_id órfão (${t.goalId}) — desvinculado automaticamente.`);
        }
        return {
          id: t.id,
          user_id: userId,
          goal_id: goalId,
          title: t.title,
          description: t.description || null,
          category: t.category,
          priority: t.priority,
          status: t.status,
          due_date: t.dueDate ? new Date(t.dueDate).toISOString() : null,
          recurrence: t.recurrence,
          created_at: t.createdAt,
          completed_at: t.completedAt || null,
          updated_at: new Date().toISOString()
        };
      });
      const { error: tasksUpsertErr } = await supabase.from('tasks').upsert(tasksToUpsert);
      handleErr(tasksUpsertErr, 'tasks upsert');

      // Collect & upsert subtasks
      const allSubtasks = tasks.flatMap((t) => {
        const subs = t.subtasks || [];
        return subs.map((s, sIdx) => ({
          id: s.id,
          task_id: t.id,
          user_id: userId,
          title: s.title,
          is_done: s.completed,
          position: sIdx
        }));
      });

      if (allSubtasks.length > 0) {
        const { error: subtasksUpsertErr } = await supabase.from('subtasks').upsert(allSubtasks);
        handleErr(subtasksUpsertErr, 'subtasks upsert');
      }

      // Delete removed subtasks
      const subtaskIds = allSubtasks.map(s => s.id);
      const taskIds = tasks.map(t => t.id);
      if (taskIds.length > 0) {
        const { error: subtasksDeleteErr } = subtaskIds.length > 0
          ? await supabase.from('subtasks')
            .delete()
            .in('task_id', taskIds)
            .not('id', 'in', `(${subtaskIds.join(',')})`)
          : await supabase.from('subtasks')
            .delete()
            .in('task_id', taskIds);
        handleErr(subtasksDeleteErr, 'subtasks delete');
      }
    }

    // Delete removed tasks
    const taskIds = tasks.map(t => t.id);
    const { error: tasksDeleteErr } = taskIds.length > 0
      ? await supabase.from('tasks').delete().eq('user_id', userId).not('id', 'in', `(${taskIds.join(',')})`)
      : await supabase.from('tasks').delete().eq('user_id', userId);
    handleErr(tasksDeleteErr, 'tasks delete');

    // 3. Sync Habits & Habit Entries (Upsert active first, delete removed second)
    const habitIds = habits.map(h => h.id);

    if (habits.length > 0) {
      const habitsToUpsert = habits.map(h => {
        const goalId = (h.goalId && validGoalIds.has(h.goalId)) ? h.goalId : null;
        if (h.goalId && !validGoalIds.has(h.goalId)) {
          console.warn(`[repository] Hábito "${h.title}" tinha goal_id órfão (${h.goalId}) — desvinculado automaticamente.`);
        }
        return {
          id: h.id,
          user_id: userId,
          name: h.title,
          category: h.category,
          streak: h.streak,
          frequency: h.frequency,
          weekly_target: h.weeklyTarget,
          goal_id: goalId,
          updated_at: new Date().toISOString()
        };
      });
      const { error: habitsUpsertErr } = await supabase.from('habits').upsert(habitsToUpsert);
      handleErr(habitsUpsertErr, 'habits upsert');

      // Sync habit_entries
      const { data: existingEntries, error: habitEntriesSelectErr } = await supabase
        .from('habit_entries')
        .select('habit_id, entry_date')
        .eq('user_id', userId)
        .in('habit_id', habitIds);
      handleErr(habitEntriesSelectErr, 'habit_entries select');

      const existingKeys = new Set((existingEntries || []).map(e => `${e.habit_id}|${e.entry_date}`));
      const currentKeys = new Set<string>();
      const entriesToInsert: { user_id: string; habit_id: string; entry_date: string }[] = [];

      habits.forEach(h => {
        h.history.forEach(date => {
          const key = `${h.id}|${date}`;
          currentKeys.add(key);
          if (!existingKeys.has(key)) {
            entriesToInsert.push({ user_id: userId, habit_id: h.id, entry_date: date });
          }
        });
      });

      const entriesToDelete = (existingEntries || []).filter(
        e => !currentKeys.has(`${e.habit_id}|${e.entry_date}`)
      );

      if (entriesToInsert.length > 0) {
        const { error: entriesUpsertErr } = await supabase.from('habit_entries').upsert(entriesToInsert, { onConflict: 'habit_id,entry_date' });
        handleErr(entriesUpsertErr, 'habit_entries upsert');
      }
      if (entriesToDelete.length > 0) {
        await Promise.all(
          entriesToDelete.map(async e => {
            const { error: delErr } = await supabase.from('habit_entries').delete().eq('habit_id', e.habit_id).eq('entry_date', e.entry_date);
            handleErr(delErr, 'habit_entries delete single');
          })
        );
      }
    }

    // Delete removed habits
    const { error: habitsDeleteErr } = habitIds.length > 0
      ? await supabase.from('habits').delete().eq('user_id', userId).not('id', 'in', `(${habitIds.join(',')})`)
      : await supabase.from('habits').delete().eq('user_id', userId);
    handleErr(habitsDeleteErr, 'habits delete');

    // 4. Sync Planning
    const planningDate = planning.date || todayLocalStr();

    const { data: existingPlannings, error: planningSelectErr } = await supabase
      .from('planning')
      .select('id')
      .eq('user_id', userId)
      .eq('entry_date', planningDate)
      .limit(1);
    handleErr(planningSelectErr, 'planning select');

    const planningId = existingPlannings?.[0]?.id;
    const { error: planningUpsertErr } = await supabase.from('planning').upsert({
      id: planningId || undefined,
      user_id: userId,
      entry_date: planningDate,
      content: {
        mainFocus: planning.mainFocus,
        priorities: planning.priorities,
        quickNotes: planning.quickNotes,
        waterIntake: planning.waterIntake,
        mood: planning.mood
      },
      updated_at: new Date().toISOString()
    });
    handleErr(planningUpsertErr, 'planning upsert');

    // 5. Sync Reviews
    if (reviews.length > 0) {
      const reviewsToUpsert = reviews.map(r => ({
        id: r.id,
        user_id: userId,
        period_start: r.weekStartDate || null,
        period_end: r.weekEndDate || null,
        content: {
          completedHighlights: r.completedHighlights,
          pendingItems: r.pendingItems,
          lessonsLearned: r.lessonsLearned,
          focusNextWeek: r.focusNextWeek,
          wellbeingScore: r.wellbeingScore
        },
        updated_at: new Date().toISOString()
      }));
      const { error: reviewsUpsertErr } = await supabase.from('reviews').upsert(reviewsToUpsert);
      handleErr(reviewsUpsertErr, 'reviews upsert');
    }

    const reviewIds = reviews.map(r => r.id);
    const { error: reviewsDeleteErr } = reviewIds.length > 0
      ? await supabase.from('reviews').delete().eq('user_id', userId).not('id', 'in', `(${reviewIds.join(',')})`)
      : await supabase.from('reviews').delete().eq('user_id', userId);
    handleErr(reviewsDeleteErr, 'reviews delete');

    // 6. Sync Plans
    if (plans.length > 0) {
      const plansToUpsert = plans.map(p => {
        const goalId = (p.goalId && validGoalIds.has(p.goalId)) ? p.goalId : null;
        if (p.goalId && !validGoalIds.has(p.goalId)) {
          console.warn(`[repository] Plano "${p.title}" tinha goalId órfão (${p.goalId}) — desvinculado automaticamente.`);
        }
        return {
          id: p.id,
          user_id: userId,
          title: p.title,
          content: {
            description: p.description,
            category: p.category,
            duration: p.duration,
            status: p.status,
            goalId: goalId
          },
          updated_at: new Date().toISOString()
        };
      });
      const { error: plansUpsertErr } = await supabase.from('plans').upsert(plansToUpsert);
      handleErr(plansUpsertErr, 'plans upsert');
    }

    const planIds = plans.map(p => p.id);
    const { error: plansDeleteErr } = planIds.length > 0
      ? await supabase.from('plans').delete().eq('user_id', userId).not('id', 'in', `(${planIds.join(',')})`)
      : await supabase.from('plans').delete().eq('user_id', userId);
    handleErr(plansDeleteErr, 'plans delete');

    // 7. Sync Notes
    if (notes.length > 0) {
      const notesToUpsert = notes.map(n => {
        const linkedGoalId = (n.linkedGoalId && validGoalIds.has(n.linkedGoalId)) ? n.linkedGoalId : null;
        const linkedTaskId = (n.linkedTaskId && validTaskIds.has(n.linkedTaskId)) ? n.linkedTaskId : null;
        if (n.linkedGoalId && !validGoalIds.has(n.linkedGoalId)) {
          console.warn(`[repository] Nota "${n.title}" tinha linked_goal_id órfão (${n.linkedGoalId}) — desvinculado automaticamente.`);
        }
        if (n.linkedTaskId && !validTaskIds.has(n.linkedTaskId)) {
          console.warn(`[repository] Nota "${n.title}" tinha linked_task_id órfão (${n.linkedTaskId}) — desvinculado automaticamente.`);
        }
        return {
          id: n.id,
          user_id: userId,
          title: n.title,
          content: n.content,
          linked_task_id: linkedTaskId,
          linked_goal_id: linkedGoalId,
          created_at: n.createdAt,
          updated_at: new Date().toISOString()
        };
      });
      const { error: notesUpsertErr } = await supabase.from('notes').upsert(notesToUpsert);
      handleErr(notesUpsertErr, 'notes upsert');
    }

    const noteIds = notes.map(n => n.id);
    const { error: notesDeleteErr } = noteIds.length > 0
      ? await supabase.from('notes').delete().eq('user_id', userId).not('id', 'in', `(${noteIds.join(',')})`)
      : await supabase.from('notes').delete().eq('user_id', userId);
    handleErr(notesDeleteErr, 'notes delete');

    // 8. Sync Task Templates
    if (taskTemplates.length > 0) {
      const templatesToUpsert = taskTemplates.map(t => ({
        id: t.id,
        user_id: userId,
        title: t.title,
        task_title: t.taskTitle,
        task_description: t.taskDescription || null,
        task_category: t.taskCategory || null,
        task_priority: t.taskPriority || 'medium',
        task_recurrence: t.taskRecurrence || 'none',
        updated_at: new Date().toISOString()
      }));
      const { error: templatesUpsertErr } = await supabase.from('task_templates').upsert(templatesToUpsert);
      handleErr(templatesUpsertErr, 'task_templates upsert');
    }

    const templateIds = taskTemplates.map(t => t.id);
    const { error: taskTemplatesDeleteErr } = templateIds.length > 0
      ? await supabase.from('task_templates').delete().eq('user_id', userId).not('id', 'in', `(${templateIds.join(',')})`)
      : await supabase.from('task_templates').delete().eq('user_id', userId);
    handleErr(taskTemplatesDeleteErr, 'task_templates delete');
  } catch (err) {
    console.error('[repository] saveUserData exception:', err);
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Fase 5.2 — Anexos e Gestão de Ficheiros
// Ficam FORA do ciclo saveUserData/fetchUserData de propósito: anexos são
// operações imediatas (upload/delete), não estado de formulário que se
// sincroniza a cada 1.5s. Cada função aqui já efetiva a mudança no Supabase.
// ---------------------------------------------------------------------------

const ATTACHMENTS_BUCKET = 'attachments';

/**
 * Busca todos os anexos do utilizador (metadados). Chamado uma vez no load
 * inicial; o App.tsx mantém a lista em estado e a atualiza após cada
 * upload/exclusão, sem precisar rebuscar tudo de novo.
 */
export async function fetchAttachments(userId: string): Promise<Attachment[]> {
  if (userId === 'offline-dev-admin') return [];

  const { data, error } = await supabase
    .from('attachments')
    .select('*')
    .eq('user_id', userId);

  if (error) {
    console.error('[repository] fetchAttachments error:', error);
    return [];
  }

  return (data || []).map(a => ({
    id: a.id,
    fileName: a.file_name,
    filePath: a.file_path,
    fileSize: a.file_size || undefined,
    mimeType: a.mime_type || undefined,
    linkedTaskId: a.linked_task_id || undefined,
    linkedNoteId: a.linked_note_id || undefined,
    linkedGoalId: a.linked_goal_id || undefined,
    createdAt: a.created_at || new Date().toISOString(),
  }));
}

/**
 * Faz upload de um ficheiro para o bucket privado e regista os metadados.
 * Path adotado: "{userId}/{uuid}-{nomeOriginal}" — necessário para a política
 * de Storage RLS (compara o primeiro segmento do path com auth.uid()).
 */
export async function uploadAttachment(
  userId: string,
  file: File,
  linked: { taskId?: string; noteId?: string; goalId?: string }
): Promise<Attachment | null> {
  try {
    const uniquePrefix = Math.random().toString(36).substring(2, 10);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `${userId}/${uniquePrefix}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from(ATTACHMENTS_BUCKET)
      .upload(filePath, file, { cacheControl: '3600', upsert: false });

    if (uploadError) {
      console.error('[repository] uploadAttachment storage error:', uploadError);
      return null;
    }

    const { data, error: insertError } = await supabase
      .from('attachments')
      .insert({
        user_id: userId,
        linked_task_id: linked.taskId || null,
        linked_note_id: linked.noteId || null,
        linked_goal_id: linked.goalId || null,
        file_name: file.name,
        file_path: filePath,
        file_size: file.size,
        mime_type: file.type || null,
      })
      .select()
      .single();

    if (insertError || !data) {
      console.error('[repository] uploadAttachment insert error:', insertError);
      // Ficheiro já subiu mas o registo falhou — remove o órfão do Storage
      await supabase.storage.from(ATTACHMENTS_BUCKET).remove([filePath]);
      return null;
    }

    return {
      id: data.id,
      fileName: data.file_name,
      filePath: data.file_path,
      fileSize: data.file_size || undefined,
      mimeType: data.mime_type || undefined,
      linkedTaskId: data.linked_task_id || undefined,
      linkedNoteId: data.linked_note_id || undefined,
      linkedGoalId: data.linked_goal_id || undefined,
      createdAt: data.created_at || new Date().toISOString(),
    };
  } catch (err) {
    console.error('[repository] uploadAttachment exception:', err);
    return null;
  }
}

/** Remove o ficheiro do Storage e o registo de metadados. */
export async function deleteAttachmentFile(attachment: Attachment): Promise<boolean> {
  try {
    await supabase.storage.from(ATTACHMENTS_BUCKET).remove([attachment.filePath]);
    const { error } = await supabase.from('attachments').delete().eq('id', attachment.id);
    if (error) {
      console.error('[repository] deleteAttachmentFile db error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[repository] deleteAttachmentFile exception:', err);
    return false;
  }
}

/**
 * Fase 6.2 — Desvincula um anexo de uma tarefa/nota sem apagar o ficheiro.
 * Usado quando o usuário exclui a tarefa/nota mas escolhe manter o anexo
 * (fica sem vínculo, mas não é perdido do Storage nem da tabela).
 */
export async function unlinkAttachment(attachmentId: string): Promise<boolean> {
  const { error } = await supabase
    .from('attachments')
    .update({ linked_task_id: null, linked_note_id: null, linked_goal_id: null })
    .eq('id', attachmentId);

  if (error) {
    console.error('[repository] unlinkAttachment error:', error);
    return false;
  }
  return true;
}

/** Gera uma URL assinada temporária (60 min) para pré-visualizar/baixar o ficheiro privado. */
export async function getAttachmentSignedUrl(filePath: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(ATTACHMENTS_BUCKET)
    .createSignedUrl(filePath, 60 * 60);

  if (error || !data) {
    console.error('[repository] getAttachmentSignedUrl error:', error);
    return null;
  }
  return data.signedUrl;
}

// ---------------------------------------------------------------------------
// LocalStorage — UI preferences (not synced to Supabase)
// ---------------------------------------------------------------------------

// ============================================================
// Fase 3.1 — Histórico e Auditoria
// ============================================================

/**
 * Busca as últimas entradas do histórico, mais recentes primeiro.
 * `cursor` (ISO string opcional) = createdAt da última entrada já carregada,
 * ignora essa e carrega as próximas.
 * `limit` default 50 — paginação de página em página.
 */
export async function fetchActivityLog(
  userId: string,
  limit = 50,
  cursor?: string,
): Promise<ActivityLogEntry[]> {
  let query = supabase
    .from('activity_log')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (cursor) {
    query = query.lt('created_at', cursor);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[repository] fetchActivityLog error:', error);
    return [];
  }

  return (data || []).map(row => ({
    id: row.id,
    entityType: row.entity_type as ActivityEntityType,
    entityId: row.entity_id,
    entityTitle: row.entity_title,
    action: row.action as ActivityAction,
    details: row.details || undefined,
    createdAt: row.created_at,
  }));
}

/**
 * Grava uma entrada no histórico. É "fire-and-forget" por design — quem
 * chama não precisa aguardar nem tratar falha: uma linha de auditoria
 * perdida por erro de rede não pode travar a ação principal do usuário
 * (concluir uma tarefa não pode falhar por causa do log). Por isso não
 * lança erro, só regista no console se algo falhar.
 */
export async function logActivity(
  userId: string,
  entry: { entityType: ActivityEntityType; entityId: string; entityTitle: string; action: ActivityAction; details?: string }
): Promise<void> {
  const { error } = await supabase.from('activity_log').insert({
    user_id: userId,
    entity_type: entry.entityType,
    entity_id: entry.entityId,
    entity_title: entry.entityTitle,
    action: entry.action,
    details: entry.details || null,
  });

  if (error) {
    console.error('[repository] logActivity error:', error);
  }
}

// ============================================================
// Fase 3.2 — Motor de Automação
// ============================================================

export async function fetchAutomationRules(userId: string): Promise<AutomationRule[]> {
  const { data, error } = await supabase
    .from('automation_rules')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[repository] fetchAutomationRules error:', error);
    return [];
  }

  return (data || []).map(row => ({
    id: row.id,
    name: row.name,
    enabled: row.enabled,
    // Fase 11.1 (D1): trigger_type pode não existir ainda em bases que não rodaram
    // a migration — default 'overdue' preserva o comportamento anterior.
    triggerType: (row.trigger_type as AutomationRule['triggerType']) || 'overdue',
    triggerDays: row.trigger_days,
    actionType: row.action_type as AutomationActionType,
    actionValue: (row.action_value as TaskStatus) || undefined,
    createdAt: row.created_at,
  }));
}

export async function createAutomationRule(
  userId: string,
  rule: { name: string; enabled: boolean; triggerType: AutomationRule['triggerType']; triggerDays: number; actionType: AutomationActionType; actionValue?: TaskStatus }
): Promise<AutomationRule | null> {
  const { data, error } = await supabase
    .from('automation_rules')
    .insert({
      user_id: userId,
      name: rule.name,
      enabled: rule.enabled,
      trigger_type: rule.triggerType,
      trigger_days: rule.triggerDays,
      action_type: rule.actionType,
      action_value: rule.actionValue || null,
    })
    .select()
    .single();

  if (error || !data) {
    console.error('[repository] createAutomationRule error:', error);
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    enabled: data.enabled,
    triggerType: (data.trigger_type as AutomationRule['triggerType']) || 'overdue',
    triggerDays: data.trigger_days,
    actionType: data.action_type as AutomationActionType,
    actionValue: (data.action_value as TaskStatus) || undefined,
    createdAt: data.created_at,
  };
}

export async function updateAutomationRuleEnabled(ruleId: string, enabled: boolean): Promise<boolean> {
  const { error } = await supabase.from('automation_rules').update({ enabled }).eq('id', ruleId);
  if (error) {
    console.error('[repository] updateAutomationRuleEnabled error:', error);
    return false;
  }
  return true;
}

export async function deleteAutomationRule(ruleId: string): Promise<boolean> {
  const { error } = await supabase.from('automation_rules').delete().eq('id', ruleId);
  if (error) {
    console.error('[repository] deleteAutomationRule error:', error);
    return false;
  }
  return true;
}

/**
 * Fase 12.1 — automation_runs: idempotência real do motor de automação.
 * Substitui o parsing de string no activity_log por uma tabela dedicada
 * com UNIQUE (rule_id, task_id, run_date).
 */

export interface AutomationRun {
  id: string;
  ruleId: string;
  taskId: string;
  runDate: string;
  createdAt: string;
}

/** Regista que uma regra foi aplicada a uma tarefa hoje. Retorna false se houver conflito (já aplicada). */
export async function recordAutomationRun(ruleId: string, taskId: string): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10);
  const { error } = await supabase
    .from('automation_runs')
    .insert({ rule_id: ruleId, task_id: taskId, run_date: today });

  if (error) {
    // 23505 = unique violation → já aplicada hoje
    if (error.code === '23505') return false;
    console.error('[repository] recordAutomationRun error:', error);
    return false;
  }
  return true;
}

/** Verifica se uma regra já foi aplicada a uma tarefa hoje. */
export async function hasAutomationRunToday(ruleId: string, taskId: string): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from('automation_runs')
    .select('id')
    .eq('rule_id', ruleId)
    .eq('task_id', taskId)
    .eq('run_date', today)
    .maybeSingle();

  if (error) {
    console.error('[repository] hasAutomationRunToday error:', error);
    return false;
  }
  return !!data;
}

/** Busca as runs de uma regra específica (últimos 30 dias). */
export async function fetchAutomationRuns(ruleId: string, days = 30): Promise<AutomationRun[]> {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data, error } = await supabase
    .from('automation_runs')
    .select('*')
    .eq('rule_id', ruleId)
    .gte('run_date', since.toISOString().slice(0, 10))
    .order('run_date', { ascending: false });

  if (error || !data) return [];

  return data.map(row => ({
    id: row.id,
    ruleId: row.rule_id,
    taskId: row.task_id,
    runDate: row.run_date,
    createdAt: row.created_at,
  }));
}

// ============================================================
// Fase 11.2 — Notificações (preferências reais, substituem os toggles
// decorativos que só viviam em localStorage). O envio em si (digest por
// email) é responsabilidade do backend/scheduler em server.ts; aqui só
// lemos/gravamos a preferência do usuário, protegida por RLS.
// ============================================================

const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  email: '',
  emailEnabled: false,
  dailyDigest: true,
  streakRiskAlert: true,
  weeklyReviewReminder: true,
};

export async function fetchNotificationPreferences(userId: string): Promise<NotificationPreferences> {
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('[repository] fetchNotificationPreferences error:', error);
    return DEFAULT_NOTIFICATION_PREFS;
  }
  if (!data) return DEFAULT_NOTIFICATION_PREFS;

  return {
    email: data.email || '',
    emailEnabled: !!data.email_enabled,
    dailyDigest: data.daily_digest ?? true,
    streakRiskAlert: data.streak_risk_alert ?? true,
    weeklyReviewReminder: data.weekly_review_reminder ?? true,
  };
}

export async function saveNotificationPreferences(userId: string, prefs: NotificationPreferences): Promise<boolean> {
  const { error } = await supabase.from('notification_preferences').upsert({
    user_id: userId,
    email: prefs.email || null,
    email_enabled: prefs.emailEnabled,
    daily_digest: prefs.dailyDigest,
    streak_risk_alert: prefs.streakRiskAlert,
    weekly_review_reminder: prefs.weeklyReviewReminder,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    console.error('[repository] saveNotificationPreferences error:', error);
    return false;
  }
  return true;
}

// ============================================================
// F8: histórico recente de planejamento diário (waterIntake/mood), usado
// pra alimentar o card de bem-estar semanal na Revisão — antes esses dois
// campos eram coletados todo dia e nunca apareciam em nenhum insight.
// ============================================================

export async function fetchRecentPlanningEntries(
  userId: string,
  days: number = 14
): Promise<{ date: string; waterIntake: number; mood: DailyPlanning['mood'] }[]> {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceStr = toLocalDateStr(since);

  const { data, error } = await supabase
    .from('planning')
    .select('entry_date, content')
    .eq('user_id', userId)
    .gte('entry_date', sinceStr)
    .order('entry_date', { ascending: true });

  if (error) {
    console.error('[repository] fetchRecentPlanningEntries error:', error);
    return [];
  }

  return (data || []).map(row => ({
    date: row.entry_date,
    waterIntake: Number(row.content?.waterIntake) || 0,
    mood: (row.content?.mood as DailyPlanning['mood']) || 'focused',
  }));
}



// ---------------------------------------------------------------------------
// Conta do usuário: trocar senha e excluir conta
// ---------------------------------------------------------------------------

export async function changePassword(newPassword: string): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { success: false, error: error.message };
  }
  return { success: true };
}

/**
 * Exclui a conta permanentemente. O anon key não tem permissão pra isso,
 * então essa função passa o access_token da sessão atual pro backend
 * (server.ts), que usa a service role key pra fazer a exclusão de verdade.
 */
export async function deleteAccount(): Promise<{ success: boolean; error?: string }> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;

  if (!token) {
    return { success: false, error: 'Sessão não encontrada. Faz login de novo e tenta outra vez.' };
  }

  try {
    const res = await fetch('/api/account/delete', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });

    const body = await res.json().catch(() => ({}));

    if (!res.ok) {
      return { success: false, error: body?.error || 'Não foi possível excluir a conta.' };
    }

    return { success: true };
  } catch (error) {
    console.error('[repository] deleteAccount error:', error);
    return { success: false, error: 'Erro de conexão ao excluir conta.' };
  }
}

// ---------------------------------------------------------------------------
// Fase 8 — Integração Google Calendar
// ---------------------------------------------------------------------------

/**
 * Guarda o provider_refresh_token do Google no backend, logo após um login
 * novo de verdade. Sem isso o backend não consegue renovar o acesso ao
 * Calendar depois que o token original (de curta duração) expira.
 */
export async function saveGoogleRefreshToken(
  accessToken: string,
  refreshToken: string
): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/google-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ refreshToken }),
    });
    return res.ok;
  } catch (error) {
    console.error('[repository] saveGoogleRefreshToken error:', error);
    return false;
  }
}

export interface CalendarSyncResult {
  success: boolean;
  googleEventId?: string;
  error?: string;
}

/**
 * Cria ou atualiza o evento no Google Calendar correspondente a uma task.
 * O backend é quem decide se é criação ou atualização (consulta o próprio
 * vínculo persistido) — o cliente só manda o que a task é hoje. Falha de
 * forma silenciosa do ponto de vista do chamador: a task nunca deixa de
 * existir no Organiza só porque o Calendar não respondeu.
 */
export async function syncTaskToGoogleCalendar(task: {
  id: string;
  title: string;
  description?: string;
  dueDate: string;
}): Promise<CalendarSyncResult> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) return { success: false, error: 'Sessão não encontrada.' };

  try {
    const res = await fetch('/api/calendar/sync-task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        taskId: task.id,
        title: task.title,
        description: task.description,
        dueDate: task.dueDate,
      }),
    });

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, error: body?.error || 'Falha ao sincronizar com o Google Calendar.' };
    }
    return { success: true, googleEventId: body.googleEventId };
  } catch (error) {
    console.error('[repository] syncTaskToGoogleCalendar error:', error);
    return { success: false, error: 'Erro de conexão com o Google Calendar.' };
  }
}

/**
 * Apaga o evento no Google Calendar correspondente a uma task excluída.
 * Recebe só o taskId — o backend consulta o próprio vínculo pra saber se
 * existe evento a apagar, então é seguro chamar mesmo sem saber se essa
 * task chegou a sincronizar.
 */
export async function deleteTaskFromGoogleCalendar(taskId: string): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) return false;

  try {
    const res = await fetch('/api/calendar/delete-task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ taskId }),
    });
    return res.ok;
  } catch (error) {
    console.error('[repository] deleteTaskFromGoogleCalendar error:', error);
    return false;
  }
}

export interface CalendarLinkStatus {
  taskId: string;
  syncedDueDate: string;
}

/**
 * Consulta, em lote, os vínculos reais de sincronização com o Google
 * Calendar pras tasks passadas. Devolve só as que têm vínculo — o chamador
 * cruza com o dueDate de cada task pra saber se está sincronizado, pendente
 * ou desatualizado. Substitui o badge fixo "📅 GCal" que antes não checava
 * nada (E14/S11).
 */
export async function fetchCalendarSyncStatus(taskIds: string[]): Promise<CalendarLinkStatus[]> {
  if (taskIds.length === 0) return [];

  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) return [];

  try {
    const res = await fetch(`/api/calendar/status?taskIds=${encodeURIComponent(taskIds.join(','))}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const body = await res.json().catch(() => ({ links: [] }));
    const links = (body?.links || []) as Array<{ task_id: string; synced_due_date: string }>;
    return links.map(l => ({ taskId: l.task_id, syncedDueDate: l.synced_due_date }));
  } catch (error) {
    console.error('[repository] fetchCalendarSyncStatus error:', error);
    return [];
  }
}

export interface GoogleCalendarEvent {
  id: string;
  title: string;
  startDate: string | null;
  endDate: string | null;
  startDateTime: string | null;
  endDateTime: string | null;
  isAllDay: boolean;
}

/**
 * Importa eventos do Google Calendar do utilizador (apenas leitura).
 * @param days - número de dias para os quais importar eventos (default 14, max 90)
 */
export async function fetchGoogleCalendarEvents(days = 14): Promise<GoogleCalendarEvent[]> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) return [];

  try {
    const res = await fetch(`/api/calendar/import-events?days=${days}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const body = await res.json().catch(() => ({ events: [] }));
    return (body?.events || []) as GoogleCalendarEvent[];
  } catch (error) {
    console.error('[repository] fetchGoogleCalendarEvents error:', error);
    return [];
  }
}

// ---------------------------------------------------------------------------
// AI Conversations Persistence (C1)
// ---------------------------------------------------------------------------
export async function fetchAIConversation(userId: string): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('ai_conversations')
      .select('messages')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('[repository] Error fetching AI conversation:', error);
    }
    return data?.messages || [];
  } catch {
    return [];
  }
}

export async function saveAIConversation(userId: string, messages: any[]): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('ai_conversations')
      .upsert({
        user_id: userId,
        messages: messages.slice(-30), // Limita às últimas 30 mensagens para performance (C3)
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });

    if (error) {
      console.error('[repository] Error saving AI conversation:', error);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export const prefs = {
  getDarkMode: (): boolean => lsGet('dark_mode', true),
  setDarkMode: (v: boolean): void => lsSet('dark_mode', v),

  getSidebarCollapsed: (): boolean => lsGet('sidebar_collapsed', false),
  setSidebarCollapsed: (v: boolean): void => lsSet('sidebar_collapsed', v),

  getUserName: (): string => lsGet('user_name', ''),
  setUserName: (v: string): void => lsSet('user_name', v),

  getUserEmail: (): string => lsGet('user_email', ''),
  setUserEmail: (v: string): void => lsSet('user_email', v),

  // Guarda o id do último usuário autenticado. Usado pra detectar troca de
  // conta (ex: logout e login com outra conta Google) e limpar o cache de
  // perfil (nome/email) que, sem isso, ficava "grudado" da conta anterior.
  getLastUserId: (): string => lsGet('last_user_id', ''),
  setLastUserId: (v: string): void => lsSet('last_user_id', v),

  getAiSettings: (): AISettings => lsGet('ai_settings', { provider: 'integrated', apiKey: '' }),
  setAiSettings: (v: AISettings): void => lsSet('ai_settings', v),

  getAlertaTarefasCriticas: (): boolean => lsGet('pref_alerta_tarefas_criticas', true),
  setAlertaTarefasCriticas: (v: boolean): void => lsSet('pref_alerta_tarefas_criticas', v),

  getSequenciaHabitos: (): boolean => lsGet('pref_sequencia_habitos', true),
  setSequenciaHabitos: (v: boolean): void => lsSet('pref_sequencia_habitos', v),

  getLembreteHidratacao: (): boolean => lsGet('pref_lembrete_hidratacao', true),
  setLembreteHidratacao: (v: boolean): void => lsSet('pref_lembrete_hidratacao', v),

  getHasEnteredApp: (): boolean => {
    if (lsGet('has_entered_app', false)) return true;
    // Legacy key check (backwards compatible)
    return !!(
      localStorage.getItem('orga_app_tasks') ||
      localStorage.getItem('orga_app_habits') ||
      localStorage.getItem('orga_app_goals')
    );
  },
  setHasEnteredApp: (): void => lsSet('has_entered_app', true),

  /** C6: cache de insights de hábitos gerados por IA, removido do
   *  DashboardView para respeitar a camada de dados do LRD 1.2.
   *  A chave inclui userId para isolar por conta no mesmo navegador. */
  getHabitInsightsCache: <T>(userId: string): T | null => {
    const key = `habit_insights_cache_${userId}`;
    const saved = localStorage.getItem(key);
    if (!saved) return null;
    try {
      const parsed = JSON.parse(saved);
      // TTL de 24h: se expirou, limpa e retorna null
      if (parsed.savedAt && Date.now() - parsed.savedAt > 24 * 60 * 60 * 1000) {
        localStorage.removeItem(key);
        return null;
      }
      return parsed as T;
    } catch {
      return null;
    }
  },
  setHabitInsightsCache: <T>(userId: string, data: T): void => {
    const key = `habit_insights_cache_${userId}`;
    localStorage.setItem(key, JSON.stringify(data));
  },
  clearHabitInsightsCache: (userId?: string): void => {
    if (userId) {
      localStorage.removeItem(`habit_insights_cache_${userId}`);
    } else {
      // Fallback: limpa chaves legado (sem userId) e todas com prefixo
      localStorage.removeItem('orga_app_habit_insights');
      Object.keys(localStorage)
        .filter(k => k.startsWith('habit_insights_cache_'))
        .forEach(k => localStorage.removeItem(k));
    }
  },
  getTimezone: (): string => lsGet('timezone', Intl.DateTimeFormat().resolvedOptions().timeZone),
  setTimezone: (v: string): void => lsSet('timezone', v),
  getWeekStartsOn: (): number => lsGet('week_starts_on', 1),
  setWeekStartsOn: (v: number): void => lsSet('week_starts_on', v),
} as const;

// ---------------------------------------------------------------------------
// NEXO AI — Repository Helpers (Sessions, Skills, Agents, Activity)
// ---------------------------------------------------------------------------

export const NATIVE_SKILLS: AISkill[] = [
  {
    id: 'skill_revisao_semanal',
    slug: 'revisao-semanal',
    name: 'Revisão Semanal',
    description: 'Analisa o que foi feito na semana, extrai lições e gera o plano de foco da próxima semana.',
    icon: 'summarize',
    systemPrompt: 'Você é um facilitador de revisão semanal. Analise as tarefas concluídas, hábitos e metas do usuário para estruturar um balanço semanal produtivo com lições aprendidas e prioridades.',
    enabled: true,
  },
  {
    id: 'skill_meta_guiada',
    slug: 'meta-guiada',
    name: 'Meta Guiada com Marcos',
    description: 'Transforma um objetivo amplo em uma meta estruturada com 3-5 marcos e tarefas iniciais.',
    icon: 'flag',
    systemPrompt: 'Você é um estrategista de metas. Ajude o usuário a decompor um objetivo em marcos mensuráveis e tarefas acionáveis com prazos realistas.',
    enabled: true,
  },
  {
    id: 'skill_detectar_padroes',
    slug: 'detectar-padroes',
    name: 'Detectar Padrões e Gargalos',
    description: 'Identifica hábitos interrompidos, tarefas frequentemente adiadas e sugere correções de fluxo.',
    icon: 'monitoring',
    systemPrompt: 'Você é um cientista de dados de produtividade pessoal. Identifique gargalos e padrões no histórico do usuário e apresente diagnósticos precisos.',
    enabled: true,
    isBeta: true,
  },
  {
    id: 'skill_planejar_dia',
    slug: 'planejar-dia',
    name: 'Planejar o Dia de Hoje',
    description: 'Filtra as tarefas urgentes do dia, sugere o foco principal e metas de hidratação e hábitos.',
    icon: 'today',
    systemPrompt: 'Você é um assistente de planejamento diário. Ajude o usuário a escolher no máximo 3 prioridades essenciais para o dia de hoje com base nos prazos.',
    enabled: true,
  },
  {
    id: 'skill_resumo_contexto',
    slug: 'resumo-contexto',
    name: 'Resumir Estado do Workspace',
    description: 'Gera um panorama instantâneo de tarefas pendentes, metas ativas e status geral.',
    icon: 'auto_stories',
    systemPrompt: 'Você é o sintetizador do workspace. Apresente um resumo claro e conciso da situação atual das tarefas, metas e projetos do usuário.',
    enabled: true,
  },
  {
    id: 'skill_criar_automacao',
    slug: 'criar-automacao',
    name: 'Propor Automação Inteligente',
    description: 'Transforma rotinas manuais repetitivas em regras de automação ativadas por atraso ou estagnação.',
    icon: 'bolt',
    systemPrompt: 'Você é um especialista em automações de produtividade. Ajude o usuário a criar regras automatizadas para elevação de prioridade e transição de status.',
    enabled: true,
  },
];

export const PRESET_AGENTS: AIAgent[] = [
  {
    id: 'agent_planejamento_estrategico',
    name: 'Superagente de Planejamento',
    description: 'Especialista em alinhar as tarefas do dia a dia com as metas de médio e longo prazo.',
    goal: 'Assegurar que todas as tarefas diárias contribuam diretamente para as metas estratégicas ativas.',
    systemPrompt: 'Você atua como um Agente de Planejamento Estratégico. Priorize tarefas que tenham vínculo com metas e alerte quando o usuário estiver focado apenas em urgências sem impacto estratégico.',
    allowedActions: ['suggest_task', 'link_task_goal', 'create_goal'],
    defaultModel: 'gemini-1.5-flash',
    status: 'active',
    icon: 'strategy',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'agent_triagem_organizacao',
    name: 'Superagente de Triagem e Limpeza',
    description: 'Detecta tarefas acumuladas, sugere adiamentos realistas e reorganiza prazos sobrecarregados.',
    goal: 'Eliminar a sobrecarga mental reorganizando e reagendando tarefas atrasadas em lotes equilibrados.',
    systemPrompt: 'Você é o Agente de Triagem. Identifique acúmulos de tarefas no mesmo dia e proponha redistribuições em lote para evitar burnout.',
    allowedActions: ['reschedule_batch', 'complete_batch', 'set_priority'],
    defaultModel: 'llama-3.1-8b-instant',
    status: 'active',
    icon: 'cleaning_services',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'agent_auditoria_performance',
    name: 'Superagente de Performance e Hábitos',
    description: 'Monitora sequências de hábitos (streaks), identifica risco de quebra e oferece reforço positivo.',
    goal: 'Manter a consistência de hábitos essenciais do usuário com alertas preventivos.',
    systemPrompt: 'Você é o Agente de Performance. Acompanhe a evolução dos hábitos e ofereça orientações acionáveis para evitar a perda de sequências.',
    allowedActions: ['create_habit', 'log_habit', 'propose_automation'],
    defaultModel: 'gemini-1.5-flash',
    status: 'active',
    icon: 'flame',
    createdAt: new Date().toISOString(),
  },
];

export async function fetchAISessions(userId: string): Promise<AISession[]> {
  if (userId === 'offline-dev-admin') {
    return lsGet<AISession[]>(`ai_sessions_${userId}`, []);
  }

  const { data, error } = await supabase
    .from('ai_sessions')
    .select('*')
    .eq('user_id', userId)
    .is('archived_at', null)
    .order('last_message_at', { ascending: false });

  if (error || !data) {
    return lsGet<AISession[]>(`ai_sessions_${userId}`, []);
  }

  return data.map(row => ({
    id: row.id,
    userId: row.user_id,
    title: row.title,
    summary: row.summary,
    mode: row.mode || 'ask',
    provider: row.provider,
    model: row.model,
    skillId: row.skill_id,
    agentId: row.agent_id,
    lastMessageAt: row.last_message_at || row.created_at,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function createAISession(
  userId: string,
  session: Partial<AISession>
): Promise<AISession> {
  const newSession: AISession = {
    id: session.id || 'sess_' + Math.random().toString(36).substring(2, 9),
    userId,
    title: session.title || 'Nova conversa',
    summary: session.summary || '',
    mode: session.mode || 'ask',
    provider: session.provider || 'integrated',
    model: session.model || '',
    skillId: session.skillId,
    agentId: session.agentId,
    lastMessageAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };

  if (userId !== 'offline-dev-admin') {
    await supabase.from('ai_sessions').insert({
      id: newSession.id,
      user_id: newSession.userId,
      title: newSession.title,
      summary: newSession.summary,
      mode: newSession.mode,
      provider: newSession.provider,
      model: newSession.model,
      skill_id: newSession.skillId,
      agent_id: newSession.agentId,
      last_message_at: newSession.lastMessageAt,
      created_at: newSession.createdAt,
    });
  }

  const existing = lsGet<AISession[]>(`ai_sessions_${userId}`, []);
  lsSet(`ai_sessions_${userId}`, [newSession, ...existing.filter(s => s.id !== newSession.id)]);
  return newSession;
}

export async function updateAISession(
  sessionId: string,
  updates: Partial<AISession>,
  userId: string
): Promise<void> {
  if (userId !== 'offline-dev-admin') {
    const payload: Record<string, unknown> = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.summary !== undefined) payload.summary = updates.summary;
    if (updates.lastMessageAt !== undefined) payload.last_message_at = updates.lastMessageAt;
    if (updates.archivedAt !== undefined) payload.archived_at = updates.archivedAt;

    if (Object.keys(payload).length > 0) {
      await supabase.from('ai_sessions').update(payload).eq('id', sessionId);
    }
  }

  const existing = lsGet<AISession[]>(`ai_sessions_${userId}`, []);
  const updated = existing.map(s => (s.id === sessionId ? { ...s, ...updates } : s));
  lsSet(`ai_sessions_${userId}`, updated);
}

export async function deleteAISession(sessionId: string, userId: string): Promise<void> {
  if (userId !== 'offline-dev-admin') {
    await supabase.from('ai_session_messages').delete().eq('session_id', sessionId);
    await supabase.from('ai_sessions').delete().eq('id', sessionId);
  }

  const existing = lsGet<AISession[]>(`ai_sessions_${userId}`, []);
  lsSet(`ai_sessions_${userId}`, existing.filter(s => s.id !== sessionId));
  localStorage.removeItem(`ai_messages_${sessionId}`);
}

export async function fetchAISessionMessages(sessionId: string): Promise<AISessionMessage[]> {
  const { data, error } = await supabase
    .from('ai_session_messages')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });

  if (error || !data || data.length === 0) {
    return lsGet<AISessionMessage[]>(`ai_messages_${sessionId}`, []);
  }

  return data.map(row => ({
    id: row.id,
    sessionId: row.session_id,
    role: row.role,
    content: row.content,
    provider: row.provider,
    model: row.model,
    suggestedTask: row.suggested_task || row.structured_payload?.suggestedTask || null,
    compositeAction: row.composite_action || row.structured_payload?.compositeAction || null,
    confirmableAction: row.confirmable_action || row.structured_payload?.confirmableAction || null,
    proposedAutomation: row.proposed_automation || row.structured_payload?.proposedAutomation || null,
    sources: row.sources || row.structured_payload?.sources || null,
    structuredPayload: row.structured_payload,
    createdAt: row.created_at,
  }));
}

export async function saveAISessionMessage(message: AISessionMessage): Promise<void> {
  await supabase.from('ai_session_messages').insert({
    id: message.id,
    session_id: message.sessionId,
    role: message.role,
    content: message.content,
    provider: message.provider,
    model: message.model,
    structured_payload: {
      suggestedTask: message.suggestedTask,
      compositeAction: message.compositeAction,
      confirmableAction: message.confirmableAction,
      proposedAutomation: message.proposedAutomation,
      sources: message.sources,
    },
    created_at: message.createdAt,
  });

  const existing = lsGet<AISessionMessage[]>(`ai_messages_${message.sessionId}`, []);
  lsSet(`ai_messages_${message.sessionId}`, [...existing, message]);
}

export async function fetchAIAgents(userId: string): Promise<AIAgent[]> {
  if (userId === 'offline-dev-admin') {
    const custom = lsGet<AIAgent[]>(`ai_custom_agents_${userId}`, []);
    return [...PRESET_AGENTS, ...custom];
  }

  const { data, error } = await supabase
    .from('ai_agents')
    .select('*')
    .or(`user_id.eq.${userId},user_id.is.null`)
    .order('created_at', { ascending: false });

  if (error || !data || data.length === 0) {
    const custom = lsGet<AIAgent[]>(`ai_custom_agents_${userId}`, []);
    return [...PRESET_AGENTS, ...custom];
  }

  const loaded: AIAgent[] = data.map(row => ({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description,
    goal: row.goal,
    systemPrompt: row.system_prompt,
    allowedActions: row.allowed_actions,
    defaultModel: row.default_model,
    status: row.status || 'active',
    icon: row.icon || 'smart_toy',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

  // Combinar presets se não existirem no DB
  const loadedIds = new Set(loaded.map(a => a.id));
  const missingPresets = PRESET_AGENTS.filter(p => !loadedIds.has(p.id));
  return [...missingPresets, ...loaded];
}

export async function createAIAgent(userId: string, agentData: Partial<AIAgent>): Promise<AIAgent> {
  const newAgent: AIAgent = {
    id: 'agent_' + Math.random().toString(36).substring(2, 9),
    userId,
    name: agentData.name || 'Novo Superagente',
    description: agentData.description || 'Superagente configurável de produtividade.',
    goal: agentData.goal || 'Auxiliar em rotinas automatizadas.',
    systemPrompt: agentData.systemPrompt || 'Você é um assistente especializado.',
    allowedActions: agentData.allowedActions || [],
    defaultModel: agentData.defaultModel || 'gemini-1.5-flash',
    status: 'active',
    icon: agentData.icon || 'smart_toy',
    createdAt: new Date().toISOString(),
  };

  if (userId !== 'offline-dev-admin') {
    await supabase.from('ai_agents').insert({
      id: newAgent.id,
      user_id: newAgent.userId,
      name: newAgent.name,
      description: newAgent.description,
      goal: newAgent.goal,
      system_prompt: newAgent.systemPrompt,
      allowed_actions: newAgent.allowedActions,
      default_model: newAgent.defaultModel,
      status: newAgent.status,
      icon: newAgent.icon,
      created_at: newAgent.createdAt,
    });
  }

  const custom = lsGet<AIAgent[]>(`ai_custom_agents_${userId}`, []);
  lsSet(`ai_custom_agents_${userId}`, [newAgent, ...custom]);

  return newAgent;
}

export async function deleteAIAgent(agentId: string, userId: string): Promise<void> {
  if (userId !== 'offline-dev-admin') {
    await supabase.from('ai_agents').delete().eq('id', agentId).eq('user_id', userId);
  }

  const custom = lsGet<AIAgent[]>(`ai_custom_agents_${userId}`, []);
  lsSet(`ai_custom_agents_${userId}`, custom.filter(a => a.id !== agentId));
}

export async function fetchAIActivityLog(userId: string): Promise<AIActivityItem[]> {
  if (userId === 'offline-dev-admin') {
    return lsGet<AIActivityItem[]>(`ai_activity_${userId}`, []);
  }

  const { data, error } = await supabase
    .from('ai_activity_log')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error || !data) {
    return lsGet<AIActivityItem[]>(`ai_activity_${userId}`, []);
  }

  return data.map(row => ({
    id: row.id,
    userId: row.user_id,
    sessionId: row.session_id,
    messageId: row.message_id,
    activityType: row.activity_type,
    title: row.title || row.details?.title || 'Atividade da IA',
    details: typeof row.details === 'string' ? row.details : JSON.stringify(row.details),
    provider: row.provider,
    createdAt: row.created_at,
  }));
}

export async function logAIActivity(
  userId: string,
  activity: Omit<AIActivityItem, 'id' | 'createdAt' | 'userId'>
): Promise<void> {
  const item: AIActivityItem = {
    id: 'act_' + Math.random().toString(36).substring(2, 9),
    userId,
    ...activity,
    createdAt: new Date().toISOString(),
  };

  if (userId !== 'offline-dev-admin') {
    await supabase.from('ai_activity_log').insert({
      id: item.id,
      user_id: item.userId,
      session_id: item.sessionId,
      message_id: item.messageId,
      activity_type: item.activityType,
      title: item.title,
      details: item.details,
      provider: item.provider,
      created_at: item.createdAt,
    });
  }

  const existing = lsGet<AIActivityItem[]>(`ai_activity_${userId}`, []);
  lsSet(`ai_activity_${userId}`, [item, ...existing.slice(0, 49)]);
}

