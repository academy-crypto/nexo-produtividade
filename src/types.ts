/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Category = 'Trabalho' | 'Pessoal' | 'Saúde' | 'Finanças' | 'Estudos';

export type Priority = 'low' | 'medium' | 'high' | 'critical';

export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'postponed';

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: Priority;
  status: TaskStatus;
  dueDate: string;
  category: Category;
  createdAt: string;
  subtasks?: SubTask[];
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly';
  /** Optional link to a Goal — enables the task→goal traceability chain */
  goalId?: string;
  /** FASE 2.5 — Optional link to a Plan — enables the task→plan execution chain. */
  planId?: string;
  /** M-05: Optional link to original Task ID for recurring instances */
  parentTaskId?: string;
  /** Timestamp when task was completed (A2) */
  completedAt?: string;
  /** Hora do dia (HH:MM) — opcional, permite time blocking. */
  dueTime?: string;
  /** Estimativa de esforço em minutos — opcional, habilita workload real. */
  estimateMinutes?: number;
}

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
}

export type TimeFrame = 'short' | 'medium' | 'long';

export type GoalStatus = 'active' | 'paused' | 'completed' | 'archived';

export type ProgressMode = 'milestones' | 'tasks' | 'manual' | 'numeric';

export interface Goal {
  id: string;
  title: string;
  timeFrame: TimeFrame;
  category: Category;
  progress: number; // 0 to 100
  targetDate: string;
  milestones: Milestone[];
  description?: string;
  /** Fase 6.9 — estado da meta: ativa, pausada, concluída ou arquivada.
   *  Controla se a meta aparece nos filtros padrão do Dashboard e GoalsView. */
  status?: GoalStatus;
  /** Fase 6.9 — modo de cálculo de progresso. `milestones` (padrão) usa
   *  marcos; `tasks` deriva de tarefas vinculadas; `manual` usa o valor
   *  definido manualmente; `numeric` usa targetValue/currentValue. */
  progressMode?: ProgressMode;
  /** Fase 6.9 — modo numérico: valor atual e meta (ex.: 750/1000 livros). */
  currentValue?: number;
  targetValue?: number;
  unit?: string;
}

export type HabitStatus = 'active' | 'paused' | 'archived';

export interface Habit {
  id: string;
  title: string;
  category: Category;
  streak: number; // Current streak of consecutive days
  /** Best historical streak ever achieved. Updated automatically when a new
   *  personal record is set on habit completion. Falls back to `streak` if
   *  not yet persisted (data created before this field existed). */
  bestStreak?: number;
  history: string[]; // Array of dates ('YYYY-MM-DD') when completed
  frequency: 'daily' | 'weekly';
  weeklyTarget: number; // days per week, e.g. 5
  /** Optional link to a Goal — enables Habit → Goal impact (B4, Q4) */
  goalId?: string;
  /** Fase 6.9 — estado do hábito: ativo, pausado ou arquivado.
   *  Controla se aparece nos filtros padrão do HabitsView e Dashboard. */
  habitStatus?: HabitStatus;
  /** A2 — meta quantitativa por dia (ex: 8 copos, 30 min, 5 km).
   *  Quando definido, o hábito deixa de ser só binário e aceita valor. */
  targetPerDay?: number;
  /** A2 — unidade de medida (ex: copos, min, km, páginas). */
  unit?: string;
  /** A2 — check-ins individuais com valor por dia em vez de só data. */
  checkins?: { date: string; value: number }[];
  /** A2 — dias da semana (0=Dom…6=Sáb) que não contam como falha.
   *  Ex: [0,6] para hábito de corrida com descanso ao fim‑de‑semana. */
  restDays?: number[];
}

/**
 * Fase 6.4 — cada prioridade (do dia ou da próxima semana) pode ficar como
 * texto livre OU apontar pra uma tarefa real via taskId. Quando linkada, o
 * texto é só um espelho do título da task no momento em que foi escolhida.
 */
export interface PriorityItem {
  text: string;
  taskId?: string;
  /** FASE 1.1 — Permite concluir prioridades sem tarefa vinculada no Dashboard. */
  completed?: boolean;
  /** FASE 3.3 — Time slot HH:MM para time blocking da prioridade. */
  timeSlot?: string;
}

export interface DailyPlanning {
  date: string; // YYYY-MM-DD
  mainFocus: string;
  priorities: PriorityItem[]; // Até 3 prioridades
  quickNotes: string;
  waterIntake: number; // glasses of water (0-10)
  mood: 'productive' | 'focused' | 'balanced' | 'tired' | 'stressed' | 'happy';
}

export interface WeeklyReview {
  id: string;
  weekStartDate: string; // YYYY-MM-DD
  weekEndDate: string; // YYYY-MM-DD
  completedHighlights: string[]; // Main items completed
  pendingItems: string[]; // Items postponed/pending
  lessonsLearned: string;
  focusNextWeek: PriorityItem[]; // Top priorities for next week
  wellbeingScore: number; // 1 to 5
}

export interface SearchFilter {
  query: string;
  category: Category | 'All';
  priority: Priority | 'All';
  status: TaskStatus | 'All';
}

export type PlanCategory = 'Pessoal' | 'Familiar' | 'Profissional' | 'Financeiro' | 'Saúde' | 'Estudos';

export type PlanDuration = 'Curto Prazo' | 'Médio Prazo' | 'Longo Prazo';

export type PlanStatus = 'active' | 'completed' | 'archived';

export interface Plan {
  id: string;
  title: string;
  description: string;
  category: PlanCategory;
  duration: PlanDuration;
  status: PlanStatus;
  goalId?: string; // Fase 6.5 — plano de longo prazo pode apontar pra uma meta
  /** FASE 1.2 — Data de início do plano (opcional, YYYY-MM-DD). */
  startDate?: string;
  /** FASE 1.2 — Data alvo de conclusão (opcional, YYYY-MM-DD). */
  targetDate?: string;
  /** FASE 2.1 — Etapas do plano, reaproveita estrutura de Milestone das Metas. */
  milestones?: Milestone[];
  createdAt: string;
}

export type ActiveTab = 'dashboard' | 'tasks' | 'goals' | 'habits' | 'planning' | 'review' | 'calendar' | 'plans' | 'settings' | 'notes' | 'kanban' | 'history' | 'automation' | 'attachments' | 'ai_hub';

export type LLMProvider = 'integrated' | 'openai' | 'groq' | 'gemini' | 'openrouter';

export interface AISettings {
  provider: LLMProvider;
  apiKey: string;
  model?: string;
  providerKeys?: Partial<Record<LLMProvider, string>>;
}

export interface CompositeReviewAction {
  type: 'save_weekly_review';
  weekStartDate: string;
  weekEndDate: string;
  lessonsLearned: string;
  wellbeingScore: number;
  focusNextWeek: PriorityItem[];
}

/**
 * Fase 18 (roadmap médio prazo) — Ações confirmáveis da IA. Diferente do
 * `suggestedTask` (que CRIA uma tarefa nova) e do `compositeAction` (que
 * grava a revisão semanal inteira), estas ações mutam uma tarefa/meta
 * EXISTENTE — por isso sempre carregam o `taskId` real, que o backend só
 * pode ter tirado do snapshot do workspace (nunca inventado pelo modelo).
 * Nunca são aplicadas automaticamente: a UI sempre exige um clique de
 * confirmação explícito antes de chamar a mutação de verdade.
 */
export type ConfirmableAIAction =
  | { type: 'complete_task'; taskId: string; taskTitle: string }
  | { type: 'reschedule_task'; taskId: string; taskTitle: string; newDueDate: string }
  | { type: 'link_task_goal'; taskId: string; taskTitle: string; goalId: string; goalTitle: string }
  | { type: 'create_habit'; habitTitle: string; habitCategory: Category; habitFrequency: 'daily' | 'weekly'; weeklyTarget?: number }
  | { type: 'create_note'; noteTitle: string; noteContent: string }
  // Fase 4.1 — Ações em lote
  | { type: 'reschedule_batch'; taskIds: string[]; taskTitles: string[]; newDueDate: string }
  | { type: 'complete_batch'; taskIds: string[]; taskTitles: string[] };

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  /** Fase 2.2 — origem da mensagem. 'hub' = sessão do Hub de IA (vive em
   * `ai_session_messages`, NÃO deve ir para a thread global nem para o balão);
   * 'bubble' = conversa do balão flutuante (thread global). Ausente = antiga. */
  origin?: 'hub' | 'bubble';
  /** C2: sugestão de tarefa estruturada, extraída da resposta da IA — só existe quando a IA de fato sugeriu uma tarefa concreta. */
  suggestedTask?: { title: string; priority: Priority; category: Category; dueDate?: string; goalId?: string } | null;
  /** C5: qual provider de fato respondeu (ex.: 'groq', 'gemini', 'openai') — só em mensagens do assistente. */
  provider?: string;
  /** Fase 3 — Copiloto de Ações Compostas: ação estruturada sugerida pela IA (ex: salvar revisão semanal). */
  compositeAction?: CompositeReviewAction | null;
  /** Fase 18 — ação confirmável sobre uma tarefa/meta existente (concluir, reagendar, ligar a uma meta). */
  confirmableAction?: ConfirmableAIAction | null;
  /** Fase 6.1 — automação proposta pela IA (só em mensagens do assistente), confirmável pelo utilizador. */
  proposedAutomation?: ProposedAutomation | null;
  /** Fase 6.4 — fontes citadas na resposta (notas cujo conteúdo embasou a resposta). */
  sources?: ChatSource[] | null;
  /** Fase 6.2 — feedback do utilizador sobre esta resposta (👍/👎). */
  feedback?: 'up' | 'down' | null;
  /** Item 9 (Auditoria) — entidades referenciadas pela IA, renderizadas como chips clicaveis. */
  referencedEntities?: ReferencedEntity[] | null;
}

/** Fase 6.4 — fonte citada numa resposta da IA (ex.: conteúdo de uma nota). */
export interface ChatSource {
  title: string;
}

/**
 * Item 9 (Auditoria) — Entidade referenciada pela IA na resposta.
 * Permite chips clicaveis abaixo da resposta para navegar ate a entidade citada.
 */
export type ReferencedEntityType = 'task' | 'goal' | 'habit' | 'note' | 'plan';

export interface ReferencedEntity {
  type: ReferencedEntityType;
  id: string;
  title: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  linkedTaskId?: string;
  linkedGoalId?: string;
  category?: Category;
  /** P1 — Tags múltiplas para organização além de categoria única. */
  tags?: string[];
  /** P1 — Nota fixada no topo da lista. */
  pinned?: boolean;
  /** P1 — Nota arquivada (não aparece nos filtros padrão). */
  archived?: boolean;
  /** P2 — Lixeira: soft-delete com data de exclusão. */
  isDeleted?: boolean;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/** P2 — Template de nota para acelerar captura recorrente. */
export interface NoteTemplate {
  id: string;
  title: string;
  content: string;
  suggestedCategory?: Category;
  suggestedTags?: string[];
  icon?: string;
}

export interface Attachment {
  id: string;
  fileName: string;
  filePath: string; // caminho dentro do bucket privado do Supabase Storage
  fileSize?: number;
  mimeType?: string;
  linkedTaskId?: string;
  linkedNoteId?: string;
  linkedGoalId?: string;
  createdAt: string;
}

export type TaskTemplate = {
  id: string;
  title: string;
  taskTitle: string;
  taskDescription?: string;
  taskCategory?: Category;
  taskPriority?: Priority;
  taskRecurrence?: 'none' | 'daily' | 'weekly' | 'monthly';
  subtasks?: { id: string; title: string; completed: boolean }[];
};

/** FASE 2.3 — Template de planejamento diário. */
export interface PlanningTemplate {
  id: string;
  title: string;
  mainFocus: string;
  priorities: PriorityItem[];
  quickNotes: string;
  waterTarget: number;
  mood: DailyPlanning['mood'];
  createdAt: string;
}

/** FASE 2.3 — Template de plano de longo prazo. */
export interface PlanTemplate {
  id: string;
  title: string;
  description: string;
  category: PlanCategory;
  duration: PlanDuration;
  milestones: Milestone[];
  createdAt: string;
}

/**
 * Fase 3.1 — Histórico e Auditoria.
 * Tabela genérica: qualquer entidade (task, goal, habit, note, plan) grava
 * uma linha aqui quando é criada, concluída, tem status alterado ou é
 * apagada. `entityTitle` é sempre um snapshot no momento da ação — assim o
 * histórico continua legível mesmo depois de a entidade original ter sido
 * apagada.
 */
export type ActivityEntityType = 'task' | 'goal' | 'habit' | 'note' | 'plan';
export type ActivityAction = 'created' | 'completed' | 'status_changed' | 'deleted' | 'rescheduled' | 'linked_to_goal';

export interface ActivityLogEntry {
  id: string;
  entityType: ActivityEntityType;
  entityId: string;
  entityTitle: string;
  action: ActivityAction;
  details?: string;
  createdAt: string;
}

/**
 * Fase 3.2 — Motor de Automação.
 * Regra simples de gatilho→ação sobre tarefas atrasadas. Hoje só cobre
 * atraso por dias (o caso de uso original: "se tarefa atrasar N dias →
 * elevar prioridade"), mas o formato comporta novas ações no futuro sem
 * quebrar o que já existe.
 *
 * Fase 11.1 (D1): `triggerType` acrescenta uma segunda condição de disparo
 * além do atraso de prazo — 'stale_in_progress' pega tarefas presas em
 * "Em Andamento" há N dias, mesmo sem dueDate vencido. 'overdue' é o
 * comportamento original e o default de qualquer regra já existente.
 */
export type AutomationActionType = 'raise_priority' | 'set_status' | 'reschedule';
export type AutomationTriggerType = 'overdue' | 'stale_in_progress';

export interface AutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  triggerType: AutomationTriggerType;
  triggerDays: number; // dias de atraso (overdue) ou dias parado em "Em Andamento" (stale_in_progress)
  actionType: AutomationActionType;
  actionValue?: TaskStatus; // usado só quando actionType === 'set_status'
  createdAt: string;
}

/**
 * Fase 6.1 — Automação proposta pela IA (marcador [[PROPOR_AUTOMACAO ...]]).
 * A IA descreve um padrão repetitivo e propõe a regra; o utilizador confirma
 * no chat e o frontend chama `createAutomationRule`, que já existe.
 */
export interface ProposedAutomation {
  name: string;
  triggerType: AutomationTriggerType;
  triggerDays: number;
  actionType: AutomationActionType;
  actionValue?: TaskStatus; // usado só quando actionType === 'set_status'
}

/**
 * Fase 11.2 — Notificações. Preferências reais, persistidas em BD
 * (`notification_preferences`), que o backend usa pra decidir quem recebe
 * o digest diário e os alertas de sequência em risco. Substituem os
 * antigos toggles decorativos que só viviam em localStorage.
 */
export interface NotificationPreferences {
  email: string;
  emailEnabled: boolean;
  dailyDigest: boolean;
  streakRiskAlert: boolean;
  weeklyReviewReminder: boolean;
}

/**
 * NEXO AI Evolution — Sessões, Skills, Agentes e Atividade da IA
 */
export type AISessionMode = 'ask' | 'agent' | 'skill';

export interface AISession {
  id: string;
  userId: string;
  title: string;
  summary?: string;
  mode: AISessionMode;
  provider?: string;
  model?: string;
  skillId?: string;
  agentId?: string;
  lastMessageAt: string;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AISessionMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  provider?: string;
  model?: string;
  suggestedTask?: { title: string; priority: Priority; category: Category; dueDate?: string; goalId?: string } | null;
  compositeAction?: CompositeReviewAction | null;
  confirmableAction?: ConfirmableAIAction | null;
  proposedAutomation?: ProposedAutomation | null;
  sources?: ChatSource[] | null;
  structuredPayload?: Record<string, unknown> | null;
  createdAt: string;
}

export interface AISkill {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  category?: string;
  systemPrompt: string;
  defaultContextScope?: string;
  enabled: boolean;
  isBeta?: boolean;
}

export interface AIAgent {
  id: string;
  userId?: string;
  name: string;
  description: string;
  goal: string;
  systemPrompt: string;
  allowedActions?: string[];
  defaultModel?: string;
  status: 'active' | 'paused' | 'draft';
  icon?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AIActivityItem {
  id: string;
  userId: string;
  sessionId?: string;
  messageId?: string;
  activityType: 'chat' | 'action_executed' | 'skill_used' | 'agent_run' | 'automation_proposed';
  title: string;
  details?: string;
  provider?: string;
  createdAt: string;
}