import React, { createContext, useContext } from 'react';
import { useAIChat, SendMessageOptions } from '../hooks/useAIChat';
import type { ChatMessage, Task, Goal, Habit, Note, Plan, Attachment, TaskTemplate, DailyPlanning, WeeklyReview, AISettings, ActivityLogEntry, AutomationRule, AutomationActionType } from '../types';

interface AIChatProviderProps {
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  notes: Note[];
  plans: Plan[];
  attachments: Attachment[];
  taskTemplates: TaskTemplate[];
  planning?: DailyPlanning[];
  reviews?: WeeklyReview[];
  activityLog?: ActivityLogEntry[];
  aiSettings: AISettings;
  userId?: string;
  activeTab?: string;
  onCompleteTask?: (taskId: string) => void;
  onRescheduleTask?: (taskId: string, newDueDate: string) => void;
  onLinkTaskToGoal?: (taskId: string, goalId: string, goalTitle: string) => void;
  onCreateHabit?: (title: string, category: string, frequency: string, weeklyTarget?: number) => void;
  onCreateNote?: (title: string, content: string) => void;
  /** Fase 4.1 — Handlers em lote */
  onRescheduleBatch?: (taskIds: string[], newDueDate: string) => void;
  onCompleteBatch?: (taskIds: string[]) => void;
  onRestoreTaskStatus?: (taskId: string, status: Task['status']) => void;
  /** F6.1 — Cria uma regra de automação proposta pela IA */
  onCreateAutomationRule?: (rule: { name: string; triggerType: AutomationRule['triggerType']; triggerDays: number; actionType: AutomationActionType; actionValue?: Task['status'] }) => void;
  onUpdateAiSettings?: (settings: AISettings) => void;
  children: React.ReactNode;
}

export interface AIChatContextValue {
  messages: ChatMessage[];
  input: string;
  setInput: (v: string) => void;
  isLoading: boolean;
  streamingMessageId: string | null;
  confirmedActionIds: Set<string>;
  sendMessage: (text: string, replaceLast?: boolean, options?: SendMessageOptions) => Promise<void>;
  handleConfirmAction: (msg: ChatMessage, filteredIds?: string[]) => void;
  handleConfirmAutomation: (msg: ChatMessage) => void;
  handleClearHistory: () => void;
  handleUndo: (msgId: string) => void;
  handleRegenerate: () => Promise<void> | void;
  /** F6.2 — regista feedback 👍/👎 numa resposta do assistente. */
  rateMessage: (messageId: string, rating: 'up' | 'down') => void;
  abort: () => void;
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  notes: Note[];
  aiSettings: AISettings;
  onUpdateAiSettings?: (settings: AISettings) => void;
  userId?: string;
  lastContextSnapshot: {
    tasksCount: number; goalsCount: number; habitsCount: number;
    notesCount: number; plansCount: number; messagesCount: number;
  } | null;
  undoableIds: ReadonlySet<string>;
}

const AIChatContext = createContext<AIChatContextValue | null>(null);

export function AIChatProvider({
  tasks, goals, habits, notes, plans, attachments, taskTemplates,
  planning = [], reviews = [], activityLog = [], aiSettings, onUpdateAiSettings, userId, activeTab,
  onCompleteTask, onRescheduleTask, onLinkTaskToGoal,
  onCreateHabit, onCreateNote,
  onRescheduleBatch, onCompleteBatch, onRestoreTaskStatus, onCreateAutomationRule,
  children,
}: AIChatProviderProps) {
  const chat = useAIChat({
    tasks, goals, habits, notes, plans, attachments, taskTemplates,
    planning, reviews, activityLog, aiSettings, userId, activeTab,
    onCompleteTask, onRescheduleTask, onLinkTaskToGoal,
    onCreateHabit, onCreateNote,
    onRescheduleBatch, onCompleteBatch, onRestoreTaskStatus, onCreateAutomationRule,
  });

  return (
    <AIChatContext.Provider value={{
      ...chat,
      tasks, goals, habits, notes, aiSettings, onUpdateAiSettings, userId,
      undoableIds: new Set(chat.undoSnapshots.keys()),
    }}>
      {children}
    </AIChatContext.Provider>
  );
}

export function useAIChatContext(): AIChatContextValue {
  const ctx = useContext(AIChatContext);
  if (!ctx) throw new Error('useAIChatContext must be used within AIChatProvider');
  return ctx;
}
