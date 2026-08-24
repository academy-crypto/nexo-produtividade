import type { Task, Goal, Habit, Note, Plan, Attachment, TaskTemplate, DailyPlanning, WeeklyReview } from '../types';
import { normalizeDueDate } from './dateUtils';

export interface GlobalSearchSources {
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  notes: Note[];
  plans: Plan[];
  attachments: Attachment[];
  templates: TaskTemplate[];
  planning?: DailyPlanning[];
  reviews?: WeeklyReview[];
}

export interface GlobalSearchResult {
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  notes: Note[];
  plans: Plan[];
  attachments: Attachment[];
  templates: TaskTemplate[];
  planning?: DailyPlanning[];
  reviews?: WeeklyReview[];
  totalMatches: number;
}

function normalize(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function getRecency(dateStr?: string): number {
  if (!dateStr) return 0;
  // T3 (auditoria Rodada 2): `new Date(dateStr)` em YYYY-MM-DD puro é
  // interpretado como UTC — perto da meia-noite local a recência podia ser
  // de "ontem". Normaliza para YYYY-MM-DD e avalia ao meio-dia local.
  const normalized = normalizeDueDate(dateStr);
  if (!normalized) {
    const t = new Date(dateStr).getTime();
    return isNaN(t) ? 0 : t;
  }
  return new Date(normalized + 'T12:00:00').getTime();
}

function scoreItem(nq: string, titleFields: string[], bodyFields: string[]): number {
  let score = 0;
  for (const raw of titleFields) {
    const nf = normalize(raw);
    if (nf === nq) return 100;
    if (nf.startsWith(nq)) score = Math.max(score, 80);
    if (nf.includes(nq)) score = Math.max(score, 50);
  }
  if (score < 80) {
    for (const raw of bodyFields) {
      if (normalize(raw).includes(nq)) { score = Math.max(score, 20); }
    }
  }
  return score;
}

export function globalSearch(
  query: string,
  sources: GlobalSearchSources,
  limitsPerGroup: number = 4
): GlobalSearchResult {
  const trimmed = query.trim();
  if (!trimmed) {
    return {
      tasks: [], goals: [], habits: [], notes: [], plans: [], attachments: [], templates: [],
      ...(sources.planning !== undefined ? { planning: [] } : {}),
      ...(sources.reviews !== undefined ? { reviews: [] } : {}),
      totalMatches: 0,
    };
  }

  const nq = normalize(trimmed);
  let totalMatches = 0;

  function processGroup<T>(
    items: T[],
    titleFields: (item: T) => string[],
    bodyFields: (item: T) => string[],
    recencyFn: (item: T) => number
  ): T[] {
    const scored = items
      .map(item => ({
        item,
        score: scoreItem(nq, titleFields(item), bodyFields(item)),
        recency: recencyFn(item),
      }))
      .filter(r => r.score > 0);

    totalMatches += scored.length;

    return scored
      .sort((a, b) => b.score - a.score || b.recency - a.recency)
      .slice(0, limitsPerGroup)
      .map(r => r.item);
  }

  return {
    tasks: processGroup(
      sources.tasks,
      t => [t.title],
      t => [t.description ?? ''],
      t => getRecency(t.createdAt)
    ),
    goals: processGroup(
      sources.goals,
      g => [g.title],
      () => [],
      () => 0
    ),
    habits: processGroup(
      sources.habits,
      h => [h.title],
      () => [],
      () => 0
    ),
    notes: processGroup(
      sources.notes,
      n => [n.title],
      n => [n.content],
      n => getRecency(n.createdAt)
    ),
    plans: processGroup(
      sources.plans,
      p => [p.title],
      p => [p.description],
      p => getRecency(p.createdAt)
    ),
    attachments: processGroup(
      sources.attachments,
      a => [a.fileName],
      () => [],
      a => getRecency(a.createdAt)
    ),
    templates: processGroup(
      sources.templates,
      t => [t.title, t.taskTitle],
      () => [],
      () => 0
    ),
    ...(sources.planning !== undefined ? {
      planning: processGroup(
        sources.planning,
        p => [p.mainFocus, p.quickNotes, ...p.priorities.map(pr => pr.text)],
        () => [],
        p => getRecency(p.date)
      ),
    } : {}),
    ...(sources.reviews !== undefined ? {
      reviews: processGroup(
        sources.reviews,
        r => [r.lessonsLearned],
        r => [...r.completedHighlights, ...r.pendingItems, ...r.focusNextWeek.map(f => f.text)],
        r => getRecency(r.weekStartDate)
      ),
    } : {}),
    totalMatches,
  };
}
