/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/types/requests.ts
 * 
 * Tipos TypeScript para bodies de request dos endpoints.
 * Move de inline em server.ts para reutilização e documentação.
 */

// ---------------------------------------------------------------------------
// Chat & AI
// ---------------------------------------------------------------------------

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatContext {
  todayStr?: string;
  activeTab?: string;
  tasks?: Array<{
    id: string;
    title: string;
    status?: string;
    priority?: string;
    category?: string;
    dueDate?: string;
  }>;
  goals?: Array<{
    id: string;
    title: string;
    progress?: number;
    targetDate?: string;
    category?: string;
  }>;
  habits?: Array<{
    title: string;
    streak?: number;
    category?: string;
  }>;
  notes?: Array<{
    title?: string;
    content?: string;
  }>;
  plans?: Array<{
    title: string;
    status?: string;
    duration?: string;
    category?: string;
  }>;
  attachments?: Array<{
    fileName: string;
  }>;
  templates?: Array<{
    title: string;
  }>;
  planning?: Array<{
    date?: string;
    mainFocus?: string;
    priorities?: Array<{ text: string }>;
  }>;
  reviews?: Array<{
    weekEndDate?: string;
    lessonsLearned?: string;
    focusNextWeek?: Array<{ text: string }>;
  }>;
}

export interface ChatRequestBody {
  messages: ChatMessage[];
  context?: ChatContext;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
  summarizedContext?: string;
  skillSystemPrompt?: string;
  agent?: {
    id: string;
    name: string;
    systemPrompt?: string;
    allowedActions?: string[];
  };
}

export interface SummarizeRequestBody {
  messages: ChatMessage[];
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

// ---------------------------------------------------------------------------
// Legacy AI Endpoints (generate-review, suggest-task, detect-patterns, onboarding)
// ---------------------------------------------------------------------------

export interface TaskItem {
  title: string;
  status: string;
  priority: string;
  category: string;
}

export interface GoalItem {
  title: string;
  category: string;
  progress: number;
  targetDate: string;
}

export interface HabitItem {
  id: string;
  title: string;
  streak: number;
  category: string;
  history?: string[];
}

export interface ReviewRequestBody {
  tasks?: TaskItem[];
  goals?: GoalItem[];
  habits?: HabitItem[];
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

export interface RecentTaskSummary {
  title: string;
  category: string;
  priority: string;
}

export interface SuggestTaskRequestBody {
  title: string;
  recentTasks?: RecentTaskSummary[];
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

export interface DetectPatternsRequestBody {
  habits?: HabitItem[];
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

export interface OnboardingPlanRequestBody {
  area: string;
  horizonte: string;
  todayStr?: string;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}
