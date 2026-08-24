// ---------------------------------------------------------------------------
// Chat Service — Orquestração do streaming de conversação com IA
// ---------------------------------------------------------------------------

import { callLLMStream } from '../../integrations/llm/router';
import { recordTelemetry } from './telemetry';
import { buildWorkspaceSnapshot } from './context';
import { buildChatSystemPrompt } from './prompts';
import {
  extractSuggestedTask,
  extractCompositeReview,
  extractConfirmableAction,
  extractProposedAutomation,
  stripRawActionMarkers,
  createMarkerSafeChunkFilter,
} from './extractors';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface WorkspaceContext {
  tasks?: unknown[];
  goals?: unknown[];
  habits?: unknown[];
  integrations?: unknown[];
  weeklyReviews?: unknown[];
  user?: unknown;
  [key: string]: unknown;
}

interface AgentConfig {
  name: string;
  systemPrompt?: string;
  allowedActions?: string[];
}

interface ChatServiceInput {
  userId?: string;
  messages: ChatMessage[];
  context: WorkspaceContext;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
  summarizedContext?: string;
  skillSystemPrompt?: string;
  agent?: AgentConfig;
}

type ConfirmableActionResult =
  | { type: 'complete_task'; taskId: string; taskTitle: string }
  | { type: 'reschedule_task'; taskId: string; taskTitle: string; newDueDate: string }
  | { type: 'link_task_goal'; taskId: string; taskTitle: string; goalId: string; goalTitle: string }
  | { type: 'reschedule_batch'; taskIds: string[]; taskTitles: string[]; newDueDate: string }
  | { type: 'complete_batch'; taskIds: string[]; taskTitles: string[] };

interface ChatServiceOutput {
  reply: string;
  suggestedTask: ReturnType<typeof extractSuggestedTask>['suggestedTask'];
  compositeAction: ReturnType<typeof extractCompositeReview>['compositeAction'];
  confirmableAction: ConfirmableActionResult | null;
  proposedAutomation: ReturnType<typeof extractProposedAutomation>['proposedAutomation'];
  sources: Array<{ noteTitle: string }>;
  provider: string;
}

// ---------------------------------------------------------------------------
// F6.4 — Extração de citações de fonte [[FONTE nota="..."]]
// ---------------------------------------------------------------------------

function extractSources(text: string): {
  cleanText: string;
  sources: Array<{ noteTitle: string }>;
} {
  const sources: Array<{ noteTitle: string }> = [];
  const markerRegex = /\[\[FONTE\s+nota="([^"]*)"\]\]\s*/g;
  
  let match;
  while ((match = markerRegex.exec(text)) !== null) {
    const noteTitle = match[1]?.trim();
    if (noteTitle) {
      sources.push({ noteTitle });
    }
  }

  const cleanText = text.replace(markerRegex, '').trim();
  return { cleanText, sources };
}

// ---------------------------------------------------------------------------
// Core Chat Orchestration
// ---------------------------------------------------------------------------

export async function processChatStream(
  input: ChatServiceInput,
  onChunk: (text: string) => void
): Promise<ChatServiceOutput> {
  const {
    userId,
    messages,
    context,
    userApiKey,
    userProvider,
    userModel,
    summarizedContext,
    skillSystemPrompt,
    agent,
  } = input;

  const lastUserMessage = messages[messages.length - 1]?.content ?? '';
  const contextStr = buildWorkspaceSnapshot(context as any, lastUserMessage);
  let effectiveSystemPrompt = buildChatSystemPrompt({ contextStr, agent, skillSystemPrompt });

  // Fase 2.2 — Janela Deslizante de Histórico (Sliding Window)
  // Em conversas longas (> 8 mensagens), seleciona as 6 mensagens mais recentes
  // e condensa as mensagens anteriores para economizar tokens sem perder o fio da meada.
  const MAX_ACTIVE_MESSAGES = 6;
  const previousMessages = messages.slice(0, -1);
  
  let historyStr = '';
  let autoSummaryStr = summarizedContext || '';

  if (previousMessages.length > MAX_ACTIVE_MESSAGES) {
    const olderMessages = previousMessages.slice(0, previousMessages.length - MAX_ACTIVE_MESSAGES);
    const recentMessages = previousMessages.slice(previousMessages.length - MAX_ACTIVE_MESSAGES);

    const compressedOlderText = olderMessages
      .map(m => `${m.role === 'user' ? 'Usuário' : 'Assistente'}: ${m.content.slice(0, 150)}...`)
      .join(' | ');

    autoSummaryStr = autoSummaryStr
      ? `${autoSummaryStr} + [Tópicos anteriores: ${compressedOlderText}]`
      : `[Tópicos da conversa anterior: ${compressedOlderText}]`;

    historyStr = recentMessages
      .map(m => `${m.role === 'user' ? 'Usuário' : 'Assistente'}: ${m.content}`)
      .join('\n');
  } else {
    historyStr = previousMessages
      .map(m => `${m.role === 'user' ? 'Usuário' : 'Assistente'}: ${m.content}`)
      .join('\n');
  }

  const summaryPrefix = autoSummaryStr ? `[Contexto resumido da conversa anterior: ${autoSummaryStr}]\n\n` : '';
  const fullPrompt = summaryPrefix + (historyStr ? `${historyStr}\nUsuário: ${lastUserMessage}` : lastUserMessage);

  const emitSafeChunk = createMarkerSafeChunkFilter(onChunk);
  const llmStartedAt = Date.now();
  
  try {
    const { fullText, provider } = await callLLMStream(
      fullPrompt,
      effectiveSystemPrompt,
      emitSafeChunk,
      userApiKey,
      userProvider,
      userModel
    );
    
    recordTelemetry(userId ?? null, provider, Date.now() - llmStartedAt, true);

    const { cleanText, compositeAction } = extractCompositeReview(fullText);

    let reply = cleanText;
    let suggestedTask: ReturnType<typeof extractSuggestedTask>['suggestedTask'] = null;
    let confirmableAction: ConfirmableActionResult | null = null;
    let proposedAutomation: ReturnType<typeof extractProposedAutomation>['proposedAutomation'] = null;

    if (!compositeAction) {
      const confirmableResult = extractConfirmableAction(reply);
      if (confirmableResult.confirmableAction) {
        reply = confirmableResult.cleanText;
        confirmableAction = confirmableResult.confirmableAction;
      } else {
        const automationResult = extractProposedAutomation(reply);
        if (automationResult.proposedAutomation) {
          reply = automationResult.cleanText;
          proposedAutomation = automationResult.proposedAutomation;
        } else {
          const suggestedResult = extractSuggestedTask(reply);
          reply = suggestedResult.reply;
          suggestedTask = suggestedResult.suggestedTask;
        }
      }
    }

    const agentAllowed =
      agent?.allowedActions && agent.allowedActions.length > 0 ? new Set(agent.allowedActions) : null;
    const agentAllows = (kind: string) => !agentAllowed || agentAllowed.has(kind);
    
    if (confirmableAction && !agentAllows(confirmableAction.type)) confirmableAction = null;
    if (suggestedTask && !agentAllows('suggest_task')) suggestedTask = null;
    if (proposedAutomation && !agentAllows('propose_automation')) proposedAutomation = null;

    const sourceResult = extractSources(reply);
    reply = sourceResult.cleanText;
    reply = stripRawActionMarkers(reply);

    return {
      reply,
      suggestedTask,
      compositeAction: compositeAction || null,
      confirmableAction,
      proposedAutomation,
      sources: sourceResult.sources,
      provider,
    };

  } catch (error: any) {
    const latency = Date.now() - llmStartedAt;
    recordTelemetry(userId ?? null, userProvider || 'unknown', latency, false);
    
    const msg = error?.message || String(error);
    if (msg.includes('429') || msg.includes('quota') || msg.includes('limit') || msg.includes('RESOURCE_EXHAUSTED')) {
      throw new Error('Limite de uso do provedor de IA atingido (Rate Limit / Cota). Por favor, aguarde alguns instantes ou troque de modelo / chave de API nas configurações.');
    }
    if (msg.includes('503') || msg.includes('overloaded') || msg.includes('UNAVAILABLE')) {
      throw new Error('O provedor de IA está temporariamente indisponível ou sobrecarregado. Tente novamente em alguns segundos.');
    }
    
    throw error;
  }
}
