/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/core.repository.ts
 *
 * Core entities repository - handles main application data.
 * Manages CRUD operations for: tasks, goals, habits, planning, reviews, plans, notes, templates.
 * 
 * This is the largest repository, containing the main fetchUserData() and saveUserData() logic.
 */

import { supabase } from '../../supabaseClient';
import type {
  Task,
  Goal,
  Habit,
  DailyPlanning,
  WeeklyReview,
  Plan,
  Note,
  TaskTemplate,
} from '../../types';
import { normalizePriorities } from '../priorityUtils';
import { todayLocalStr, isoToLocalDateStr, toLocalDateStr } from '../dateUtils';
import { lsGet, lsSet } from './preferences.repository';

// Dados de exemplo inline (mockData.ts foi removido — dados reais vêm do Supabase)
const INITIAL_TASKS: any[] = [];
const INITIAL_GOALS: any[] = [];
const INITIAL_HABITS: any[] = [];
const INITIAL_WEEKLY_REVIEWS: any[] = [];
const INITIAL_PLANS: any[] = [];
const INITIAL_DAILY_PLANNING = {
  date: todayLocalStr(),
  mainFocus: '',
  priorities: [],
  quickNotes: '',
  waterIntake: 0,
  mood: 'balanced' as const,
};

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
      console.error('[core] Error fetching data:', {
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
        console.error('[core] Error fetching subtasks:', subtasksError);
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
        parentTaskId: t.parent_task_id || undefined,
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
    console.error('[core] fetchUserData exception:', err);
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
      console.error(`[core] saveUserData erro em ${stepName}:`, err);
      throw new Error(`[core] Erro em ${stepName}: ${err.message || JSON.stringify(err)}`);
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
          console.warn(`[core] Task "${t.title}" tinha goal_id órfão (${t.goalId}) — desvinculado automaticamente.`);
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
          parent_task_id: t.parentTaskId || null,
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
          console.warn(`[core] Hábito "${h.title}" tinha goal_id órfão (${h.goalId}) — desvinculado automaticamente.`);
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
          console.warn(`[core] Plano "${p.title}" tinha goalId órfão (${p.goalId}) — desvinculado automaticamente.`);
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
          console.warn(`[core] Nota "${n.title}" tinha linked_goal_id órfão (${n.linkedGoalId}) — desvinculado automaticamente.`);
        }
        if (n.linkedTaskId && !validTaskIds.has(n.linkedTaskId)) {
          console.warn(`[core] Nota "${n.title}" tinha linked_task_id órfão (${n.linkedTaskId}) — desvinculado automaticamente.`);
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
    console.error('[core] saveUserData exception:', err);
    throw err;
  }
}

// ---------------------------------------------------------------------------
// F8: histórico recente de planejamento diário (waterIntake/mood)
// ---------------------------------------------------------------------------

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
    console.error('[core] fetchRecentPlanningEntries error:', error);
    return [];
  }

  return (data || []).map(row => ({
    date: row.entry_date,
    waterIntake: row.content?.waterIntake || 0,
    mood: row.content?.mood || 'focused',
  }));
}
