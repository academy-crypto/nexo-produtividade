/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  CheckSquare,
  Target,
  Flame,
  TrendingUp,
  Activity,
  Award,
  AlertTriangle,
  ArrowUpRight,
  Plus,
  Clock,
  Sparkles,
  RefreshCw,
  StickyNote,
  Layers,
  Paperclip,
  CalendarClock,
  BarChart2,
  Star
} from 'lucide-react';
import { Task, Goal, Habit, DailyPlanning, ActiveTab, Note, Plan, Attachment, WeeklyReview, AISettings } from '../types';
import { todayLocalStr, toLocalDateStr } from '../data/dateUtils';
import { prefs } from '../data/repository';
import DailyBriefingCard from './DailyBriefingCard';
import DailyTimelineCard from './DailyTimelineCard';
import ExecutionChainCard from './ExecutionChainCard';
import PlanReviewReminder from './PlanReviewReminder';
import { useDashboardLayout } from '../hooks/useDashboardLayout';
import DashboardEditorToolbar from './DashboardEditorToolbar';

interface DashboardViewProps {
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  notes: Note[];
  plans: Plan[];
  attachments: Attachment[];
  planning: DailyPlanning;
  /** Fase 3 — Insights Pessoais: histórico de revisões semanais para calcular
   *  tendência de wellbeing e produção semanal no card de métricas. */
  reviews?: WeeklyReview[];
  setActiveTab: (tab: ActiveTab) => void;
  toggleTaskStatus: (id: string) => void;
  toggleHabitForDate: (id: string, date: string) => void;
  onCreateQuickTask: (title: string, priority: 'low' | 'medium' | 'high' | 'critical', category: 'Trabalho' | 'Pessoal' | 'Saúde' | 'Finanças' | 'Estudos') => void;
  /** FASE 1.1 — Permite alternar conclusão de prioridades sem tarefa vinculada. */
  setPlanning: React.Dispatch<React.SetStateAction<DailyPlanning>>;
  /** Id do utilizador autenticado. Usado para isolar a cache de insights de IA entre contas
   *  (auditoria: cache em localStorage sem escopo por conta é vazamento de dados). Opcional
   *  para não quebrar quem ainda não passa esta prop; sem ela, a cache cai num balde partilhado. */
  userId?: string;
  /** Preferências de IA do utilizador (provider escolhido, etc.), reenviadas nas chamadas de
   *  sugestão de tarefa e análise de hábitos (auditoria: aiSettings hoje não chega ao backend). */
  aiSettings?: AISettings;
  /** Reagenda uma tarefa para uma nova data. Sem esta prop, o bloco de Atrasadas oferece
   *  apenas navegação até a aba Tarefas em vez do atalho "Adiar para hoje". */
  onRescheduleTask?: (id: string, newDate: string) => void;
}

// --- Funções puras de apoio -------------------------------------------------
// Candidatas a mover para ../data/taskUtils quando outro ecrã precisar da mesma
// lógica (a auditoria pede exatamente isso para "atrasadas" virar conceito de
// primeira classe em vez de reimplementado card a card).

/** Normaliza `dueDate` para YYYY-MM-DD mesmo que venha com componente de hora
 *  (timestamptz). Sem isto, `dueDate === todayStr` falha silenciosamente para
 *  qualquer tarefa com hora gravada. */
function getDateOnly(dateStr?: string | null): string {
  if (!dateStr) return '';
  return dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
}

function isOverdue(task: Task, todayStr: string): boolean {
  const due = getDateOnly(task.dueDate);
  return task.status !== 'completed' && !!due && due < todayStr;
}

function formatLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Devolve as 7 datas (segunda a domingo) da semana corrente, calculadas em
 *  horário local — mesmo cuidado do `todayLocalStr`, para não reabrir o risco
 *  de fuso já corrigido no resto do componente. */
function getCurrentWeekDates(todayStr: string): string[] {
  const base = new Date(`${todayStr}T12:00:00`);
  const dow = base.getDay(); // 0 = domingo .. 6 = sábado
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(base);
  monday.setDate(base.getDate() + mondayOffset);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return formatLocalDate(d);
  });
}

function daysLate(dueDate: string, todayStr: string): number {
  const due = new Date(`${getDateOnly(dueDate)}T12:00:00`);
  const today = new Date(`${todayStr}T12:00:00`);
  return Math.max(1, Math.round((today.getTime() - due.getTime()) / 86_400_000));
}

const MAX_CRITICAL_VISIBLE = 5;
const MAX_NEXT_STEPS_VISIBLE = 4;
const MAX_OVERDUE_VISIBLE = 5;

export default function DashboardView({
  tasks,
  goals,
  habits,
  notes,
  plans,
  attachments,
  planning,
  setPlanning,
  reviews = [],
  setActiveTab,
  toggleTaskStatus,
  toggleHabitForDate,
  onCreateQuickTask,
  userId,
  aiSettings,
  onRescheduleTask,
}: DashboardViewProps) {

  // Item 2 (Auditoria) — Data reativa: atualiza à meia-noite e ao retomar foco
  const [now, setNow] = React.useState<Date>(new Date());
  React.useEffect(() => {
    const calcMsToMidnight = () => {
      const n = new Date();
      const midnight = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1);
      return midnight.getTime() - n.getTime();
    };
    let t: ReturnType<typeof setTimeout>;
    const schedule = () => { t = setTimeout(() => { setNow(new Date()); schedule(); }, calcMsToMidnight()); };
    schedule();
    const onVisible = () => { if (document.visibilityState === 'visible') setNow(new Date()); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  const todayStr = toLocalDateStr(now);
  const effectiveUserId = userId ?? 'default';

  // Item 12 (Auditoria) — Widgets personalizaveis
  const layout = useDashboardLayout();
  const show = (id: typeof layout.visible[number]) => layout.visible.includes(id);

  // 1. Cálculos -------------------------------------------------------------
  const todayTasks = tasks.filter(t => getDateOnly(t.dueDate) === todayStr);
  const completedTodayTasksCount = todayTasks.filter(t => t.status === 'completed').length;
  const totalTodayTasksCount = todayTasks.length;
  const todayTaskPercent = totalTodayTasksCount > 0
    ? Math.round((completedTodayTasksCount / totalTodayTasksCount) * 100)
    : 0;

  // FIX (auditoria — "Tarefas atrasadas são invisíveis"): antes, nada com
  // dueDate < hoje entrava em qualquer contador. Agora é conceito de primeira
  // classe, com data normalizada (getDateOnly) para não quebrar em datas com hora.
  const overdueTasks = [...tasks]
    .filter(t => isOverdue(t, todayStr))
    .sort((a, b) => getDateOnly(a.dueDate).localeCompare(getDateOnly(b.dueDate)));

  const criticalTasks = tasks.filter(t => t.priority === 'critical' && t.status !== 'completed');
  const incompleteTasks = tasks.filter(t => t.status !== 'completed');

  // FIX (auditoria — "Próximos Passos sem ordenação" + duplicação com Atrasadas):
  // ordenado por dueDate (sem data vai para o fim) e sem repetir tarefas já
  // mostradas no bloco de Atrasadas, que agora tem destino próprio.
  const nextStepsTasks = [...tasks]
    .filter(t => t.status !== 'completed' && t.priority !== 'critical' && !isOverdue(t, todayStr))
    .sort((a, b) => {
      const da = getDateOnly(a.dueDate) || '9999-99-99';
      const db = getDateOnly(b.dueDate) || '9999-99-99';
      return da.localeCompare(db);
    })
    .slice(0, criticalTasks.length > 0 ? 2 : MAX_NEXT_STEPS_VISIBLE);

  // Hábitos — taxa de conclusão diária
  // M-01 fix: contar só hábitos 'daily' nos completados, para que o
  // denominador e o numerador sejam comparáveis (ambos daily).
  // Só inclui hábitos ativos (exclui pausados/arquivados)
  const activeHabits = habits.filter(h => (h.habitStatus ?? 'active') === 'active');
  const completedHabitsToday = activeHabits.filter(h => h.frequency === 'daily' && h.history.includes(todayStr));
  const dailyHabitsCount = activeHabits.filter(h => h.frequency === 'daily').length;
  const habitPercent = dailyHabitsCount > 0
    ? Math.round((completedHabitsToday.length / dailyHabitsCount) * 100)
    : 0;

  // FIX (auditoria — "Hábitos semanais desaparecem do Dashboard"): sub-bloco
  // "Semanais" adicionado para mostrar progresso semanal (dias / weeklyTarget).
  const weeklyHabits = activeHabits.filter(h => h.frequency === 'weekly');
  const currentWeekDates = getCurrentWeekDates(todayStr);

  // FIX (auditoria — "Metas em Progresso inclui metas concluídas" + sem
  // ordenação): o próprio AIAssistant já filtra progress < 100; o Dashboard
  // estava mais burro que o assistente sobre o mesmo dado.
  const goalsInProgress = [...goals]
    .filter(g => g.progress < 100 && (g.status ?? 'active') === 'active')
    .sort((a, b) => (a.targetDate || '').localeCompare(b.targetDate || ''))
    .slice(0, 3);

  // Prioridades do dia carregam o planejamento mais recente (RN11) mesmo que
  // não seja de hoje — então o título precisa avisar quando isso acontece.
  const isPlanningStale = !!planning.date && planning.date !== todayStr;

  // AI-powered states for quick task capture and habit analysis
  const [quickTaskTitle, setQuickTaskTitle] = React.useState('');
  const [quickTaskCategory, setQuickTaskCategory] = React.useState<'Trabalho' | 'Pessoal' | 'Saúde' | 'Finanças' | 'Estudos'>('Trabalho');
  const [suggestedPriority, setSuggestedPriority] = React.useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [isSuggestingTask, setIsSuggestingTask] = React.useState(false);
  const [taskSuggestError, setTaskSuggestError] = React.useState<string | null>(null);

  const [insights, setInsights] = React.useState<{
    insights: { habitId: string; habitTitle: string; text: string }[];
    generalRecommendations: string;
  } | null>(() => prefs.getHabitInsightsCache(effectiveUserId));
  const [isAnalyzingHabits, setIsAnalyzingHabits] = React.useState(false);
  const [habitAnalysisError, setHabitAnalysisError] = React.useState<string | null>(null);

  const handleAISuggestTask = async () => {
    if (!quickTaskTitle.trim()) return;
    setIsSuggestingTask(true);
    setTaskSuggestError(null);
    try {
      const response = await fetch('/api/gemini/suggest-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // FIX (auditoria — "enviar aiSettings nas chamadas do Dashboard"):
        // sem isto, a preferência de provider do utilizador não tinha efeito aqui.
        body: JSON.stringify({ title: quickTaskTitle, ...(aiSettings ? { aiSettings } : {}) })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.category) setQuickTaskCategory(data.category);
        if (data.priority) setSuggestedPriority(data.priority);
      } else {
        setTaskSuggestError('Não consegui obter sugestões da IA.');
      }
    } catch (e) {
      console.error(e);
      setTaskSuggestError('Erro de conexão ao sugerir tarefa.');
    } finally {
      setIsSuggestingTask(false);
    }
  };

  const handleQuickTaskSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (quickTaskTitle.trim()) {
      const priorityToSave = suggestedPriority;
      onCreateQuickTask(
        quickTaskTitle.trim(),
        priorityToSave,
        quickTaskCategory
      );
      setQuickTaskTitle('');
      setSuggestedPriority('medium');
      setTaskSuggestError(null);
    }
  };

  const handleAnalyzeHabits = async () => {
    setIsAnalyzingHabits(true);
    setHabitAnalysisError(null);
    try {
      const response = await fetch('/api/gemini/detect-patterns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ habits, ...(aiSettings ? { aiSettings } : {}) })
      });
      if (response.ok) {
        const data = await response.json();
        const payload = { ...data, savedAt: Date.now() };
        setInsights(payload);
        prefs.setHabitInsightsCache(effectiveUserId, payload);
      } else {
        setHabitAnalysisError('Não foi possível analisar seus hábitos agora.');
      }
    } catch (e) {
      console.error(e);
      setHabitAnalysisError('Erro de conexão com o servidor de IA.');
    } finally {
      setIsAnalyzingHabits(false);
    }
  };

  const handleReschedule = (taskId: string) => {
    if (onRescheduleTask) {
      onRescheduleTask(taskId, todayStr);
    } else {
      setActiveTab('tasks');
    }
  };

  return (
    <div className="space-y-6">

      {/* Item 12 (Auditoria) — Toolbar de edicao do Dashboard */}
      <DashboardEditorToolbar
        editing={layout.editing}
        onToggleEdit={layout.toggleEdit}
        hiddenWidgets={layout.hidden}
        visibleWidgets={layout.visible}
        onShowWidget={layout.show}
        onHideWidget={layout.hide}
        onApplyPreset={layout.applyPreset}
        onReset={layout.reset}
      />

      {/* 1. Header Hero / Welcome Panel */}
      <div className="bg-primary-soft text-ink rounded-lg p-5 shadow-sm">
        <div className="max-w-3xl">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-micro font-bold tracking-wider text-primary font-mono uppercase">
              {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </span>
          </div>
          <h2 className="text-xl font-display font-bold tracking-tight leading-tight">
            Seu Foco do Dia
          </h2>
          <p className="text-primary text-xs mt-1.5 leading-relaxed max-w-2xl italic">
            "{planning.mainFocus || 'Defina seu foco principal do dia no Planejamento Diário para começar.'}"
          </p>

          <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pt-3 border-t border-strong text-micro font-mono text-primary">
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-success" />
                <span>{completedTodayTasksCount} de {totalTodayTasksCount} tarefas concluídas hoje</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-info" />
                <span>{completedHabitsToday.length} de {dailyHabitsCount} hábitos diários mantidos</span>
              </div>
              {/* FIX (auditoria — "mostrar atrasadas no hero"): único sinal de
                  urgência passiva do produto além dos badges da sidebar. */}
              {overdueTasks.length > 0 && (
                <button
                  onClick={() => setActiveTab('tasks')}
                  className="flex items-center gap-2 text-error hover-text-ink transition-colors"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-error" />
                  <span>{overdueTasks.length} tarefa{overdueTasks.length > 1 ? 's' : ''} atrasada{overdueTasks.length > 1 ? 's' : ''}</span>
                </button>
              )}
            </div>

            {/* Q12: Cartão/Botão discreto de lembrete da Revisão Semanal */}
            <button
              onClick={() => setActiveTab('review')}
              className="btn btn-sm btn-secondary"
            >
              <Activity className="w-3.5 h-3.5 text-warning" />
              <span>Revisão Semanal →</span>
            </button>
          </div>
        </div>
      </div>

      {/* Widget: dailyBriefing */}
      {show('dailyBriefing') && (
        <DailyBriefingCard
          aiSettings={aiSettings}
          tasks={tasks}
          habits={habits}
          toggleTaskStatus={toggleTaskStatus}
          toggleHabitForDate={toggleHabitForDate}
          onRescheduleTask={onRescheduleTask}
          onCreateQuickTask={onCreateQuickTask}
          setActiveTab={setActiveTab}
        />
      )}

      {/* Widget: timeline */}
      {show('timeline') && (
        <DailyTimelineCard tasks={tasks} todayStr={todayStr} />
      )}

      {/* Widget: wellbeing */}
      {show('wellbeing') && planning.date === todayStr && (planning.waterIntake > 0 || planning.mood) && (
        <div className="bg-info-soft border border-[color:var(--color-info)]/30 rounded-lg p-3 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="p-1 rounded-md bg-info-soft text-info">
                <BarChart2 className="w-3.5 h-3.5" />
              </div>
              <span className="text-micro font-bold text-info uppercase tracking-wider font-mono">Bem-estar Hoje</span>
            </div>
            {planning.waterIntake > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                <span className="text-micro font-bold text-info uppercase tracking-wider font-mono">💧 Hidratação</span>
                <span className="font-semibold text-ink">{planning.waterIntake}/10</span>
                <span className="w-16 h-1.5 rounded-full bg-border overflow-hidden">
                  <span className="block h-full rounded-full bg-info" style={{ width: `${Math.min(planning.waterIntake / 10 * 100, 100)}%` }} />
                </span>
              </div>
            )}
            {planning.mood && (
              <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                <span className="text-micro font-bold text-info uppercase tracking-wider font-mono">😊 Humor</span>
                <span className="font-semibold text-ink capitalize">{planning.mood}</span>
              </div>
            )}
            <button
              onClick={() => setActiveTab('planning')}
              className="ml-auto text-micro text-info hover:underline font-semibold transition-colors"
            >
              Registrar →
            </button>
          </div>
        </div>
      )}

      {/* FASE 3.2 — Cadeia de Execução (Plano → Meta → Tarefa) */}
      {show('executionChain') && (
        <ExecutionChainCard tasks={tasks} goals={goals} plans={plans} planning={planning} />
      )}

      {/* FASE 3.4 — Lembretes de Revisão de Planos */}
      <PlanReviewReminder
        plans={plans}
        staleDays={90}
        onNavigateToPlans={() => setActiveTab('plans')}
      />

      {/* Widget: overdue */}
      {show('overdue') && overdueTasks.length > 0 && (
        <div className="bg-error-soft border border-[color:var(--color-error)]/30 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-[color:var(--color-error)]/30 mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-error-soft text-error">
                <CalendarClock className="w-4 h-4" />
              </div>
              <h3 className="text-micro uppercase font-bold text-error tracking-wider font-sans">
                Atrasadas
              </h3>
            </div>
            <button
              onClick={() => setActiveTab('tasks')}
              className="text-micro text-error hover:underline flex items-center gap-0.5 font-semibold transition-colors"
            >
              Ver todas <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-1.5">
            {overdueTasks.slice(0, MAX_OVERDUE_VISIBLE).map(task => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 p-2 rounded-md bg-[var(--color-surface)]/60"
              >
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-ink-strong truncate block">
                    {task.title}
                  </span>
                  <span className="text-micro text-error font-mono">
                    {daysLate(task.dueDate, todayStr)} dia{daysLate(task.dueDate, todayStr) > 1 ? 's' : ''} de atraso • {task.category}
                  </span>
                </div>
                <button
                  onClick={() => handleReschedule(task.id)}
                  className="text-micro font-semibold text-error border border-[color:var(--color-error)]/30 rounded-md px-2 py-1 hover-bg-error-soft transition-colors shrink-0"
                >
                  {onRescheduleTask ? 'Adiar para hoje' : 'Ver tarefa'}
                </button>
              </div>
            ))}
            {overdueTasks.length > MAX_OVERDUE_VISIBLE && (
              <p className="text-micro text-error font-mono pt-1">
                +{overdueTasks.length - MAX_OVERDUE_VISIBLE} atrasada{overdueTasks.length - MAX_OVERDUE_VISIBLE > 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>
      )}

      {/* 2. Bento Grid Area */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

        {/* Widget: priorities */}
        {show('priorities') && (
          <div className="bg-surface border border-default rounded-lg p-4 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-soft mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-md bg-primary-softer text-primary">
                    <Award className="w-4 h-4" />
                  </div>
                  <h3 className="text-micro uppercase font-bold text-ink-muted tracking-wider font-sans">
                    3 Prioridades{isPlanningStale ? '' : ' de Hoje'}
                  </h3>
                  {isPlanningStale && (
                    <span className="badge badge-warning">plano antigo</span>
                  )}
                </div>
                <button onClick={() => setActiveTab('planning')} className="text-micro text-primary hover:underline flex items-center gap-0.5 font-semibold transition-colors">
                  Ajustar <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-2">
                {planning.priorities && planning.priorities.some(p => p.text.trim()) ? (
                  planning.priorities.map((priority, index) => {
                    if (!priority.text.trim()) return null;
                    const linkedTask = priority.taskId ? tasks.find(t => t.id === priority.taskId) : undefined;
                    const isDoneByTask = linkedTask?.status === 'completed';
                    const isDoneByCheck = !linkedTask && priority.completed === true;
                    const isDone = isDoneByTask || isDoneByCheck;
                    const handleToggle = () => {
                      if (linkedTask) {
                        toggleTaskStatus(linkedTask.id);
                      } else {
                        // FASE 1.1 — Toggle de prioridade sem tarefa vinculada
                        setPlanning(prev => ({
                          ...prev,
                          priorities: prev.priorities.map((p, i) =>
                            i === index ? { ...p, completed: !p.completed } : p
                          ),
                        }));
                      }
                    };
                    return (
                      <div key={index} className="flex gap-2.5 p-2 rounded-md bg-surface-sunken border border-soft">
                        <button
                          onClick={handleToggle}
                          title={linkedTask ? 'Marcar tarefa vinculada como concluída' : 'Marcar prioridade como concluída'}
                          aria-pressed={isDone}
                          className={`w-5 h-5 rounded flex items-center justify-center font-mono text-micro font-bold shrink-0 border transition-colors hover:scale-110 active:scale-95 ${isDone ? 'bg-success-soft border-success text-success' : 'bg-primary border-transparent text-success'}`}
                        >
                          {isDone ? '✓' : index + 1}
                        </button>
                        <p className={`text-xs font-medium leading-relaxed transition-all ${isDone ? 'text-ink-soft line-through' : 'text-ink'}`}>{priority.text}</p>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-ink-soft text-xs">Nenhuma prioridade listada para hoje. Defina-as na aba Planejamento.</div>
                )}
              </div>
            </div>
            <div className={`mt-4 pt-3 border-t border-soft flex items-center gap-2 text-micro font-mono ${isPlanningStale ? 'text-warning' : 'text-ink-muted'}`}>
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{planning.date ? `Planeamento de ${new Date(planning.date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' })}` : 'Sem planeamento para hoje'}</span>
            </div>
          </div>
        )}

        {/* Box B: Habit Progress Drawer */}
        <div className="bg-surface border border-default rounded-lg p-4 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-soft mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-warning-soft text-warning">
                  <Flame className="w-4 h-4 fill-[var(--color-warning)]/20" />
                </div>
                <h3 className="text-micro uppercase font-bold text-ink-muted tracking-wider font-sans">
                  Hábitos Diários
                </h3>
              </div>
              <button
                onClick={() => setActiveTab('habits')}
                className="text-micro text-primary hover:underline flex items-center gap-0.5 font-semibold transition-colors"
              >
                Ver todos <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>

            {/* Quick check indicators */}
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
              {activeHabits.filter(h => h.frequency === 'daily').map((habit) => {
                const isCompletedToday = habit.history.includes(todayStr);
                return (
                  <div
                    key={habit.id}
                    className="flex items-center justify-between p-1.5 rounded-md bg-surface-sunken hover-bg-sunken transition-all"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        id={`dash-habit-check-${habit.id}`}
                        onClick={() => toggleHabitForDate(habit.id, todayStr)}
                        aria-pressed={isCompletedToday}
                        aria-label={`Marcar hábito ${habit.title} como concluído hoje`}
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${isCompletedToday
                          ? 'bg-primary border-primary text-on-primary'
                          : 'border-strong hover-border-primary'
                          }`}
                      >
                        {isCompletedToday && <span className="w-1.5 h-1.5 rounded-full bg-surface" />}
                      </button>
                      <span className={`text-xs font-medium truncate ${isCompletedToday ? 'line-through text-ink-soft' : 'text-ink'}`}>
                        {habit.title}
                      </span>
                    </div>

                    {(() => {
                      const isMilestone = habit.streak > 0 && ([3, 7, 14, 21, 30, 45, 60, 90, 100, 365].includes(habit.streak) || (habit.streak > 30 && habit.streak % 30 === 0));
                      return (
                        <span className={`flex items-center gap-0.5 font-mono text-micro font-bold px-1.5 py-0.5 rounded ${isMilestone
                          ? 'text-warning bg-warning-soft'
                          : 'text-warning bg-warning-soft'
                          }`}>
                          <Flame className="w-2.5 h-2.5 fill-[var(--color-warning)] stroke-[var(--color-warning)]" />
                          <span className="tabular-nums">{habit.streak}d</span>
                        </span>
                      );
                    })()}
                  </div>
                );
              })}
              {dailyHabitsCount === 0 && (
                <p className="text-xs text-ink-soft italic py-1">Nenhum hábito diário cadastrado.</p>
              )}
            </div>

            {/* FIX (auditoria — "hábitos semanais desaparecem do Dashboard"):
                lista curta separada, sem mexer no cálculo de habitPercent (que
                continua só sobre daily, preservando o fix M-01). */}
            {weeklyHabits.length > 0 && (
              <div className="mt-3 pt-2 border-t border-dashed border-soft">
                <p className="text-micro uppercase font-bold text-ink-soft tracking-wider font-mono mb-1.5">
                  Semanais
                </p>
                <div className="space-y-1">
                  {weeklyHabits.map(habit => {
                    const timesThisWeek = habit.history.filter(d => currentWeekDates.includes(d)).length;
                    return (
                      <div key={habit.id} className="flex items-center justify-between text-xs">
                        <span className="text-ink truncate pr-2">{habit.title}</span>
                        <span className="font-mono text-micro text-ink-muted shrink-0 tabular-nums">{timesThisWeek}x esta semana</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="mt-3 pt-2 border-t border-soft">
            <div className="flex justify-between items-center text-micro text-ink-muted mb-1 font-mono font-bold">
              <span>Aproveitamento diário</span>
              <span className="tabular-nums">{habitPercent}%</span>
            </div>
            <div className="w-full bg-surface-sunken h-1.5 rounded-full relative">
              <div
                className="bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-success)] h-full transition-all duration-500 rounded-full"
                style={{ width: `${habitPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Box C: Realtime Task Circular Progress & Stats */}
        <div className="bg-surface border border-default rounded-lg p-4 shadow-sm flex flex-col justify-between md:col-span-2 lg:col-span-1">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-soft mb-3">
              <div className="flex items-center gap-2">
                {/* FIX: text-success não existe na paleta Tailwind (só 50..900,950); virava classe morta e caía no preto/cinza padrão. */}
                <div className="p-1.5 rounded-md bg-success-soft text-success">
                  <Activity className="w-4 h-4" />
                </div>
                <h3 className="text-micro uppercase font-bold text-ink-muted tracking-wider font-sans">
                  Tarefas de Hoje
                </h3>
              </div>
              <button
                onClick={() => setActiveTab('tasks')}
                className="text-micro text-primary hover:underline flex items-center gap-0.5 font-semibold transition-colors"
              >
                Gerenciar <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-center justify-center gap-5 py-1">
              {/* Circular SVG Progress */}
              <div className="relative w-20 h-20 shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <defs>
                    <linearGradient id="indigo-emerald-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="var(--color-primary)" />
                      <stop offset="100%" stopColor="var(--color-success)" />
                    </linearGradient>
                  </defs>
                  <path
                    className="text-ink"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="transition-all duration-500"
                    strokeDasharray={`${todayTaskPercent}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="url(#indigo-emerald-ring)"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  {totalTodayTasksCount === 0 ? (
                    <>
                      <span className="text-lg font-bold text-ink-soft font-mono">—</span>
                      <span className="text-micro text-ink-soft mt-0.5 font-mono uppercase tracking-wider">Sem tarefas</span>
                    </>
                  ) : (
                    <>
                      <span className="text-sm font-bold text-ink-strong font-mono leading-none tabular-nums">{todayTaskPercent}%</span>
                      <span className="text-micro text-ink-soft mt-0.5 font-mono uppercase tracking-wider">Foco</span>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-0.5 text-ink-muted text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary-graphic inline-block shrink-0" />
                  <span className="font-semibold text-ink">
                    <span className="tabular-nums font-bold">{completedTodayTasksCount}</span> concluídas
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-border inline-block shrink-0" />
                  <span>
                    <span className="tabular-nums font-bold">{totalTodayTasksCount - completedTodayTasksCount}</span> pendentes
                  </span>
                </div>
                <div className="text-micro text-ink-soft pt-1 font-mono font-bold">
                  TOTAL HOJE: <span className="tabular-nums">{totalTodayTasksCount}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-soft space-y-2">
            {/* Quick Capture Task Box */}
            <form onSubmit={handleQuickTaskSubmit} className="flex gap-1.5">
              <div className="flex-1 relative flex items-center">
                <input aria-label="Capturar tarefa para hoje"
                  name="quickTaskTitle"
                  type="text"
                  value={quickTaskTitle}
                  onChange={(e) => setQuickTaskTitle(e.target.value)}
                  placeholder="Capturar tarefa para hoje..."
                  className="input w-full"
                />
                <button
                  type="button"
                  onClick={handleAISuggestTask}
                  disabled={isSuggestingTask || !quickTaskTitle.trim()}
                  className="absolute right-1.5 p-0.5 text-primary hover-text-primary disabled:opacity-40 cursor-pointer"
                  title="Sugerir categoria e prioridade com IA"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isSuggestingTask ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <select
                name="quickTaskCategory"
                value={quickTaskCategory}
                onChange={(e) => setQuickTaskCategory(e.target.value as any)}
                aria-label="Categoria da tarefa"
                className="select"
              >
                <option value="Trabalho">Trabalho</option>
                <option value="Pessoal">Pessoal</option>
                <option value="Saúde">Saúde</option>
                <option value="Finanças">Finanças</option>
                <option value="Estudos">Estudos</option>
              </select>
              <button
                type="submit"
                className="bg-primary text-on-primary p-1.5 rounded-md hover-bg-primary shrink-0 cursor-pointer"
                title="Capturar"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>
            {suggestedPriority !== 'medium' && (
              <p className="text-micro font-mono font-bold text-primary">
                IA sugeriu prioridade: {suggestedPriority === 'critical' ? 'Crítica' : suggestedPriority === 'high' ? 'Alta' : 'Baixa'}
              </p>
            )}
            {taskSuggestError && (
              <p className="text-micro font-mono font-bold text-error" role="alert">
                {taskSuggestError}
              </p>
            )}
          </div>
        </div>

      </div>

      {/* AI Habit Insights Panel */}
      <div className="bg-surface border border-default rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-soft">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-primary-softer text-primary">
              <Sparkles className="w-4 h-4 text-warning fill-[var(--color-warning)]" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-ink uppercase tracking-wide">
                Análise de Padrões e Consistência (IA)
              </h3>
              {/* FIX: não existe (paleta vai até 950 em passos fixos); caía sem cor definida. */}
              <p className="text-micro text-ink-soft font-mono mt-0.5">
                Detecte tendências de falhas, gargalos semanais e conquistas reais nos seus hábitos.
              </p>
            </div>
          </div>

          <button
            onClick={handleAnalyzeHabits}
            disabled={isAnalyzingHabits}
            className="btn btn-sm btn-primary"
          >
            {isAnalyzingHabits ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Analisando Histórico...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-warning" />
                <span>Analisar com IA</span>
              </>
            )}
          </button>
        </div>

        {habitAnalysisError && (
          // FIX: border-[color:var(--color-error)]/30 e text-error não existem na paleta (passos fixos: 50,100,200...900,950).
          <div className="p-3.5 bg-error-soft border border-[color:var(--color-error)]/30 rounded-lg text-xs font-semibold text-error" role="alert">
            {habitAnalysisError}
          </div>
        )}

        {insights ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Left/Middle cols: List of specific habit insights */}
            <div className="md:col-span-2 space-y-3 max-h-[220px] overflow-y-auto pr-1">
              {insights.insights && insights.insights.length > 0 ? (
                insights.insights.map((ins, index) => (
                  <div
                    key={index}
                    className="p-3 rounded-lg border border-default bg-[var(--color-canvas)]/50 text-xs flex gap-2.5 items-start"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-graphic mt-1.5 shrink-0" />
                    <div className="space-y-0.5">
                      <span className="font-bold text-ink">
                        {ins.habitTitle}:
                      </span>
                      <p className="text-ink-muted leading-relaxed font-semibold">
                        {ins.text}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-ink-soft italic">
                  Nenhum padrão detectado ainda. Registre mais histórico de conclusão para obter análises detalhadas por hábito.
                </p>
              )}
            </div>

            {/* Right col: General recommendations */}
            <div className="p-4 rounded-lg bg-primary-soft border border-[color:var(--color-primary)]/30 flex flex-col justify-between">
              <div>
                <h4 className="text-micro font-bold text-primary font-mono uppercase tracking-wider mb-2">
                  Recomendação Geral
                </h4>
                <p className="text-xs text-ink leading-relaxed font-semibold">
                  {insights.generalRecommendations}
                </p>
              </div>
              <span className="text-micro text-ink-soft font-mono tracking-wide mt-3 uppercase font-bold text-right">
                Análise Comportamental • Gemini
              </span>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-ink-soft border border-dashed border-default rounded-lg">
            <Sparkles className="w-7 h-7 mx-auto stroke-1 text-ink-soft mb-1.5" />
            <p className="text-xs font-bold">Sem insights calculados</p>
            <p className="text-micro text-ink-soft mt-1 font-mono">Clique em "Analisar com IA" para examinar seu histórico de hábitos de forma automatizada.</p>
          </div>
        )}
      </div>

      {/* 3. Bottom Row: Critical items & Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Left 2 Cols: Critical tasks and Next actions */}
        <div className="bg-surface border border-default rounded-lg p-4 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between pb-2 border-b border-soft mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-error-soft text-error">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <h3 className="text-micro uppercase font-bold text-ink-muted tracking-wider font-sans">
                Tarefas Críticas e Próximos Passos
              </h3>
            </div>
            <span className="font-mono text-micro text-ink-soft font-bold uppercase">
              {incompleteTasks.length} PENDENTES
            </span>
          </div>

          <div className="space-y-2">
            {/* FIX (auditoria — "listas sem limite"): com 20 tarefas críticas
                este card empurrava Metas pra fora do viewport. */}
            {criticalTasks.slice(0, MAX_CRITICAL_VISIBLE).map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between p-3 rounded-lg border border-[color:var(--color-error)]/30 bg-error-soft hover-bg-error-soft transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    id={`dash-task-check-${task.id}`}
                    onClick={() => toggleTaskStatus(task.id)}
                    aria-label={`Marcar tarefa crítica ${task.title} como concluída`}
                    className="w-4 h-4 rounded border border-[color:var(--color-error)]/30 flex items-center justify-center shrink-0 hover-border-error transition-colors"
                  >
                    {task.status === 'completed' && <span className="w-1.5 h-1.5 rounded-sm bg-error" />}
                  </button>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-ink-strong truncate block">
                      {task.title}
                    </span>
                    <span className="text-micro text-error font-medium font-mono">
                      Ação Crítica • {task.category} • Vence em: {task.dueDate}
                    </span>
                  </div>
                </div>

                <span className="badge badge-error shrink-0">
                  Crítico
                </span>
              </div>
            ))}
            {criticalTasks.length > MAX_CRITICAL_VISIBLE && (
              <p className="text-micro text-error font-mono px-1">
                +{criticalTasks.length - MAX_CRITICAL_VISIBLE} tarefa{criticalTasks.length - MAX_CRITICAL_VISIBLE > 1 ? 's' : ''} crítica{criticalTasks.length - MAX_CRITICAL_VISIBLE > 1 ? 's' : ''}
              </p>
            )}

            {/* Other high or medium tasks to fill up if critical tasks are empty.
                Agora ordenadas por dueDate e sem repetir o que já apareceu no
                bloco de Atrasadas (fix: "Próximos Passos sem ordenação"). */}
            {nextStepsTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between p-3 rounded-lg border border-soft bg-[var(--color-surface-sunken)]/50 hover-bg-sunken transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    id={`dash-task-check-other-${task.id}`}
                    onClick={() => toggleTaskStatus(task.id)}
                    aria-label={`Marcar tarefa ${task.title} como concluída`}
                    className="w-4 h-4 rounded border border-strong flex items-center justify-center shrink-0 hover-border-strong transition-colors"
                  >
                    {task.status === 'completed' && <span className="w-1.5 h-1.5 rounded bg-primary-graphic" />}
                  </button>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-ink truncate block">
                      {task.title}
                    </span>
                    <span className="text-micro text-ink-muted font-mono">
                      Prazos: {task.dueDate || 'sem prazo'} • Categoria: {task.category}
                    </span>
                  </div>
                </div>

                <span className={`text-micro font-semibold font-mono px-2 py-0.5 rounded-full shrink-0 ${task.priority === 'high'
                  ? 'text-warning bg-warning-soft'
                  : 'text-ink-muted bg-surface-sunken'
                  }`}>
                  {task.priority === 'high' ? 'Alta' : task.priority === 'medium' ? 'Média' : 'Baixa'}
                </span>
              </div>
            ))}

            {criticalTasks.length === 0 && nextStepsTasks.length === 0 && (
              <div className="text-center py-8 text-ink-soft text-xs">
                Excelente! Você não possui nenhuma tarefa pendente.
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Goal milestones / active track */}
        <div className="bg-surface border border-default rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-soft mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-primary-softer text-primary">
                <Target className="w-4 h-4" />
              </div>
              <h3 className="text-micro uppercase font-bold text-ink-muted tracking-wider font-sans">
                Metas em Progresso
              </h3>
            </div>
            <button
              onClick={() => setActiveTab('goals')}
              className="text-micro text-primary hover:underline flex items-center gap-0.5 font-semibold transition-colors"
            >
              Focar <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3.5">
            {/* FIX (auditoria — "Metas em Progresso inclui metas concluídas"):
                agora filtra progress < 100 e ordena por targetDate, igual o AIAssistant já fazia. */}
            {goalsInProgress.map((goal) => {
              const isFinance = goal.category === 'Finanças';
              return (
                <div key={goal.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-ink truncate pr-2">
                      {goal.title}
                    </span>
                    <span className="font-mono text-ink-muted font-bold shrink-0">
                      {goal.progress}%
                    </span>
                  </div>

                  {/* Custom Progress Bar */}
                  <div className="w-full bg-surface-sunken h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${isFinance ? 'bg-success' : 'bg-primary'}`}
                      style={{ width: `${goal.progress}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-micro text-ink-soft font-mono">
                    <span>CATEGORIA: {goal.category.toUpperCase()}</span>
                    <span>META: {goal.targetDate}</span>
                  </div>
                </div>
              );
            })}
            {goalsInProgress.length === 0 && (
              <p className="text-xs text-ink-soft italic py-2">
                {goals.length > 0 ? 'Todas as metas estão concluídas. 🎉' : 'Nenhuma meta cadastrada ainda.'}
              </p>
            )}
          </div>
        </div>

      </div>

      {/* Fase 3 — Painel de Insights Pessoais: métricas de produtividade
          agregadas dos últimos 4 revisões semanais. Exibe tendência de
          well-being, média de tarefas por semana e horas de foco estimadas. */}
      {reviews.length > 0 && (() => {
        const recent = reviews.slice(0, 4);
        const avgWellbeing = Math.round((recent.reduce((s, r) => s + (r.wellbeingScore ?? 0), 0) / recent.length) * 10) / 10;
        const avgCompleted = Math.round(recent.reduce((s, r) => s + (r.completedHighlights?.length ?? 0), 0) / recent.length);
        const wellbeingTrend = recent.length >= 2 ? (recent[0].wellbeingScore ?? 0) - (recent[recent.length - 1].wellbeingScore ?? 0) : 0;
        const WELLBEING_LABELS: Record<number, string> = { 1: 'Esgotado', 2: 'Cansado', 3: 'Regular', 4: 'Bem', 5: 'Excelente' };

        return (
          <div className="bg-surface border border-default rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-soft mb-4">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-primary-softer text-primary">
                  <BarChart2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-ink uppercase tracking-wide">
                    Sua Semana em Números
                  </h3>
                  <p className="text-micro text-ink-soft font-mono mt-0.5">
                    Métricas das últimas {recent.length} revisões semanais
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('review')}
                className="text-micro text-primary hover:underline flex items-center gap-0.5 font-semibold transition-colors"
              >
                Ver Revisões <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {/* Métrica 1: Well-being Médio */}
              <div className="text-center p-3 rounded-lg bg-primary-soft border border-[color:var(--color-primary)]/50">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Star className="w-3.5 h-3.5 text-primary fill-[var(--color-primary)]/40" />
                  <span className="text-micro font-bold text-primary uppercase tracking-wider font-mono">Bem-estar Méd.</span>
                </div>
                <p className="text-xl font-bold text-ink-strong tabular-nums">{avgWellbeing}</p>
                <p className="text-micro text-ink-muted font-mono mt-0.5">{WELLBEING_LABELS[Math.round(avgWellbeing)] ?? ''}</p>
                {wellbeingTrend !== 0 && (
                  <span className={`text-micro font-bold font-mono ${wellbeingTrend > 0 ? 'text-success' : 'text-error'}`}>
                    {wellbeingTrend > 0 ? '↑' : '↓'} {Math.abs(wellbeingTrend)} vs. antes
                  </span>
                )}
              </div>

              {/* Métrica 2: Média de Tarefas Concluídas */}
              <div className="text-center p-3 rounded-lg bg-success-soft border border-[color:var(--color-success)]/50">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <CheckSquare className="w-3.5 h-3.5 text-success" />
                  <span className="text-micro font-bold text-success uppercase tracking-wider font-mono">Tarefas/Sem.</span>
                </div>
                <p className="text-xl font-bold text-ink-strong tabular-nums">{avgCompleted}</p>
                <p className="text-micro text-ink-muted font-mono mt-0.5">concluídas em média</p>
              </div>

              {/* Métrica 3: Consistência de Hábitos (semana atual) */}
              <div className="text-center p-3 rounded-lg bg-warning-soft border border-[color:var(--color-warning)]/50">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Flame className="w-3.5 h-3.5 text-warning" />
                  <span className="text-micro font-bold text-warning uppercase tracking-wider font-mono">Hábitos Hoje</span>
                </div>
                <p className="text-xl font-bold text-ink-strong tabular-nums">{habitPercent}%</p>
                <p className="text-micro text-ink-muted font-mono mt-0.5">{completedHabitsToday.length} de {dailyHabitsCount} diários</p>
              </div>
            </div>

            {/* Mini spark-bar das últimas semanas */}
            {recent.length >= 2 && (
              <div className="mt-4 pt-3 border-t border-soft">
                <p className="text-micro font-bold text-ink-soft uppercase tracking-wider font-mono mb-2">Tendência de Bem-estar</p>
                <div className="flex items-end gap-1.5 h-8">
                  {[...recent].reverse().map((r, i) => {
                    const pct = ((r.wellbeingScore ?? 1) / 5) * 100;
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1" title={`Semana de ${r.weekStartDate}: ${r.wellbeingScore}/5`}>
                        <div
                          className="w-full rounded-sm bg-[var(--color-primary)]/70 transition-all"
                          style={{ height: `${pct}%` }}
                        />
                        <span className="text-micro text-ink-soft font-mono">
                          {r.weekStartDate.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* 4. Fase 6.7 — Dashboard como Visão Real de Tudo: notas, planos e anexos recentes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        {/* Notas Recentes */}
        <div className="bg-surface border border-default rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-soft mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-warning-soft text-warning">
                <StickyNote className="w-4 h-4" />
              </div>
              <h3 className="text-micro uppercase font-bold text-ink-muted tracking-wider font-sans">
                Notas Recentes
              </h3>
            </div>
            <button
              onClick={() => setActiveTab('notes')}
              className="text-micro text-primary hover:underline flex items-center gap-0.5 font-semibold transition-colors"
            >
              Ver todas <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-1.5">
            {[...notes]
              .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
              .slice(0, 4)
              .map(note => (
                <button
                  key={note.id}
                  onClick={() => setActiveTab('notes')}
                  className="w-full text-left p-2 rounded-md bg-[var(--color-surface-sunken)]/50 hover-bg-sunken transition-colors"
                >
                  <span className="text-xs font-semibold text-ink truncate block">
                    {note.title || note.content.slice(0, 40) || '(sem título)'}
                  </span>
                </button>
              ))}
            {notes.length === 0 && (
              <p className="text-xs text-ink-soft italic py-2">Nenhuma nota criada ainda.</p>
            )}
          </div>
        </div>

        {/* Planos Ativos */}
        <div className="bg-surface border border-default rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-soft mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-success-soft text-success">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="text-micro uppercase font-bold text-ink-muted tracking-wider font-sans">
                Planos Ativos
              </h3>
            </div>
            <button
              onClick={() => setActiveTab('plans')}
              className="text-micro text-primary hover:underline flex items-center gap-0.5 font-semibold transition-colors"
            >
              Ver todos <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-1.5">
            {plans
              .filter(p => p.status !== 'archived' && p.status !== 'completed')
              .slice(0, 4)
              .map(plan => (
                <button
                  key={plan.id}
                  onClick={() => setActiveTab('plans')}
                  className="w-full text-left p-2 rounded-md bg-[var(--color-surface-sunken)]/50 hover-bg-sunken transition-colors"
                >
                  <span className="text-xs font-semibold text-ink truncate block">
                    {plan.title}
                  </span>
                  <span className="text-micro text-ink-muted font-mono">
                    {plan.category} • {plan.duration}
                  </span>
                </button>
              ))}
            {plans.filter(p => p.status !== 'archived' && p.status !== 'completed').length === 0 && (
              <p className="text-xs text-ink-soft italic py-2">Nenhum plano ativo no momento.</p>
            )}
          </div>
        </div>

        {/* Anexos Recentes */}
        <div className="bg-surface border border-default rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-soft mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-info-soft text-info">
                <Paperclip className="w-4 h-4" />
              </div>
              <h3 className="text-micro uppercase font-bold text-ink-muted tracking-wider font-sans">
                Anexos Recentes
              </h3>
            </div>
            <button
              onClick={() => setActiveTab('attachments')}
              className="text-micro text-primary hover:underline flex items-center gap-0.5 font-semibold transition-colors"
            >
              Ver todas <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-1.5">
            {[...attachments]
              .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
              .slice(0, 4)
              .map(att => {
                const targetTab: ActiveTab = att.linkedTaskId ? 'tasks' : att.linkedNoteId ? 'notes' : att.linkedGoalId ? 'goals' : 'dashboard';
                return (
                  <button
                    key={att.id}
                    onClick={() => setActiveTab(targetTab)}
                    className="w-full text-left p-2 rounded-md bg-[var(--color-surface-sunken)]/50 hover-bg-sunken transition-colors"
                  >
                    <span className="text-xs font-semibold text-ink truncate block">
                      {att.fileName}
                    </span>
                  </button>
                );
              })}
            {attachments.length === 0 && (
              <p className="text-xs text-ink-soft italic py-2">Nenhum anexo enviado ainda.</p>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}