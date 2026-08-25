/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/types/requests.ts
 * 
 * Tipos TypeScript para bodies de request dos endpoints.
 * Move de inline em server.ts para reutilizaÃ§Ã£o e documentaÃ§Ã£o.
 */

// ---------------------------------------------------------------------------
// Chat & AI
// ---------------------------------------------------------------------------

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatContext {
  userName?: string;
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
    priorities?: Array<{ id: string; text: string; completed?: boolean }>;
  }>;
  reviews?: Array<{
    weekStartDate?: string;
    weekEndDate?: string;
    lessonsLearned?: string;
    wellbeingScore?: number;
  }>;
  recentActivity?: Array<{
    entityType: string;
    action: string;
    entityTitle?: string;
    timestamp?: string;
  }>;
}

export interface AIChatRequestBody {
  messages: ChatMessage[];
  context?: ChatContext;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
  summarizedContext?: string;
  skillSystemPrompt?: string;
  agent?: {
    /** Id do agente persistido (quando houver) — R5 [AGT-01]: se presente e
     * encontrado no banco do usuário, a definição do banco prevalece. */
    id?: string;
    name: string;
    systemPrompt?: string;
    allowedActions?: string[];
  };
}

export interface AISummarizeRequestBody {
  messages: ChatMessage[];
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

export interface AITestKeyRequestBody {
  apiKey: string;
  provider: string;
}

export interface AIFeedbackRequestBody {
  /** Id da mensagem do assistente que recebeu o feedback (gerado no frontend). */
  messageId: string;
  rating: 'up' | 'down';
  /** Provider que respondeu (opcional — nem toda mensagem tem provider persistido). */
  provider?: string;
}

export interface AISemanticSearchRequestBody {
  query: string;
}

export interface AIExtractTasksRequestBody {
  text: string;
}

export interface AISummarizeNoteRequestBody {
  text: string;
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export interface CreateSessionRequestBody {
  title?: string;
  mode?: string;
  provider?: string;
  model?: string;
  systemPrompt?: string;
}

export interface UpdateSessionRequestBody {
  title?: string;
  mode?: string;
  provider?: string;
  model?: string;
}

// ---------------------------------------------------------------------------
// Agents
// ---------------------------------------------------------------------------

export interface CreateAgentRequestBody {
  name: string;
  description?: string;
  goal?: string;
  systemPrompt: string;
  defaultModel?: string;
  allowedActions?: string[];
  avatarUrl?: string;
}

