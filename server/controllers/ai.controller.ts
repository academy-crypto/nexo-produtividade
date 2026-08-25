/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/controllers/ai.controller.ts
 * 
 * Controllers para endpoints de IA.
 * Separa lÃ³gica HTTP (validaÃ§Ã£o, SSE, error handling) dos services.
 */

import { Request, Response } from 'express';
import { callLLM } from '../integrations/llm/router';
import { getAuthenticatedUserId } from '../middleware/auth';
import {
  processChatStream,
  recordTelemetry,
  recordFeedback,
  getTelemetryStats,
  getTelemetry,
  getFeedback,
  SUMMARIZE_SYSTEM_PROMPT,
} from '../services/ai';
import { semanticSearch } from '../services/ai/semanticSearch.service';
import {
  listSessionsService,
  createSessionService,
  updateSessionService,
  deleteSessionService,
  getAICatalogService,
} from '../services/session.service';
import { listAgentsService, createAgentService, deleteAgentService } from '../services/agent.service';
import type { AIChatRequestBody, AIFeedbackRequestBody } from '../types/requests';

// ---------------------------------------------------------------------------
// POST /api/ai/chat â€” Streaming contextual chat
// ---------------------------------------------------------------------------

export async function chatHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const {
    messages = [],
    context = {},
    userApiKey,
    userProvider,
    userModel,
    summarizedContext,
    skillSystemPrompt,
    agent
  } = req.body as AIChatRequestBody;

  // R5 [AGT-01] (auditoria): quando o chat roda com um agente customizado
  // PERSISTIDO, a definição autoritativa vem do banco do próprio usuário —
  // não do objeto enviado pelo cliente (que podia ampliar allowedActions ou
  // trocar o systemPrompt livremente). Presets não persistidos (sem linha em
  // ai_agents) preservam o comportamento anterior. Impacto cross-tenant:
  // nenhum (a execução já era confirmada pelo usuário sob RLS); aqui fecha-se
  // a quebra da promessa de contenção do agente.
  let effectiveAgent = agent;
  if (agent && typeof agent.id === 'string' && agent.id.trim() !== '') {
    try {
      const storedAgents = await listAgentsService(userId);
      const match = (storedAgents || []).find(a => a.id === agent!.id);
      if (match) {
        effectiveAgent = {
          id: match.id,
          name: match.name,
          systemPrompt: match.system_prompt,
          allowedActions: Array.isArray(match.allowed_actions) ? match.allowed_actions : [],
        };
      }
    } catch {
      // Falha ao carregar definições persistidas: mantém o agente do cliente
      // (comportamento pré-R5) em vez de bloquear o chat inteiro.
    }
  }

  if (!messages || messages.length === 0) {
    return res.status(400).json({ error: 'Messages are required.' });
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  const sendEvent = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  let clientDisconnected = false;
  req.on('close', () => { clientDisconnected = true; });

  try {
    const result = await processChatStream(
      {
        userId,
        messages,
        context: context as any,
        userApiKey,
        userProvider,
        userModel,
        summarizedContext,
        skillSystemPrompt,
        agent: effectiveAgent,
      },
      (text) => {
        if (!clientDisconnected) sendEvent('chunk', { text });
      }
    );

    if (!clientDisconnected) {
      sendEvent('done', {
        reply: result.reply,
        suggestedTask: result.suggestedTask,
        compositeAction: result.compositeAction,
        confirmableAction: result.confirmableAction,
        proposedAutomation: result.proposedAutomation,
        sources: result.sources,
        provider: result.provider,
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('[chat] Error:', error);
    if (!clientDisconnected) sendEvent('error', { error: message });
  } finally {
    res.end();
  }
}

// ---------------------------------------------------------------------------
// POST /api/ai/summarize â€” Summarize conversation
// ---------------------------------------------------------------------------

interface SummarizeRequestBody {
  messages: Array<{ role: string; content: string }>;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

export async function summarizeHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { messages, userApiKey, userProvider, userModel } = req.body as SummarizeRequestBody;

    if (!messages || messages.length === 0) {
      return res.status(400).json({ error: 'Messages are required.' });
    }

    const prompt = messages
      .map(m => `${m.role === 'user' ? 'UsuÃ¡rio' : 'Assistente'}: ${m.content}`)
      .join('\n');

    const result = await callLLM(prompt, SUMMARIZE_SYSTEM_PROMPT, userApiKey, userProvider, userModel);
    res.json({ summary: result.text });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('[summarize] Error:', error);
    res.status(500).json({ error: message });
  }
}

// ---------------------------------------------------------------------------
// POST /api/ai/test-key â€” Test API key validity
// ---------------------------------------------------------------------------

interface TestKeyRequestBody {
  apiKey?: string;
  provider?: string;
}

export async function testKeyHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ ok: false, error: 'Unauthorized' });

  const { apiKey, provider } = req.body as TestKeyRequestBody || {};

  if (provider === 'integrated') {
    return res.json({ ok: true, message: 'Provedor integrado ativo e pronto para uso.' });
  }

  if (!apiKey || !apiKey.trim()) {
    return res.status(400).json({ ok: false, error: 'Chave API nÃ£o informada.' });
  }

  try {
    const result = await callLLM('Teste de conexÃ£o', 'Responda apenas: OK', apiKey.trim(), provider);
    return res.json({ ok: true, message: `ConexÃ£o bem-sucedida com ${provider} (${result.provider}).` });
  } catch (err: any) {
    return res.json({ ok: false, error: err.message || 'Falha ao validar a chave API.' });
  }
}

// ---------------------------------------------------------------------------
// GET /api/ai/stats â€” Telemetry statistics
// ---------------------------------------------------------------------------

export async function statsHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  // RODADA 4: escopo por usuÃ¡rio autenticado â€” nenhum dado agregado de outros
  // usuÃ¡rios Ã© retornado. Agregado global (todos os usuÃ¡rios) permanece interno
  // e sÃ³ seria exposto com feature de admin (futuro).
  const stats = getTelemetryStats(userId);
  const telemetryRecords = getTelemetry(userId);
  const feedbackRecords = getFeedback(userId);

  const up = feedbackRecords.filter(f => f.rating === 'up').length;
  const down = feedbackRecords.filter(f => f.rating === 'down').length;

  const providers = Object.entries(stats).map(([provider, data]) => ({
    provider,
    calls: data.count,
    errors: Math.round(data.count * (1 - data.successRate)),
    avgLatencyMs: data.avgLatency,
  })).sort((a, b) => b.calls - a.calls);

  res.status(200).json({
    providers,
    feedback: { up, down },
    totalCalls: telemetryRecords.length,
  });
}

// ---------------------------------------------------------------------------
// POST /api/ai/feedback â€” Record user feedback
// ---------------------------------------------------------------------------

export async function feedbackHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { messageId, provider, rating } = req.body as AIFeedbackRequestBody;

    if (typeof messageId !== 'string' || messageId.trim() === '') {
      return res.status(400).json({ error: 'messageId is required.' });
    }
    if (!rating || !['up', 'down'].includes(rating)) {
      return res.status(400).json({ error: 'Rating must be up or down.' });
    }

    recordFeedback(userId, messageId, provider || 'unknown', rating);
    res.status(200).json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('[feedback] Error:', error);
    res.status(500).json({ error: message });
  }
}

// ---------------------------------------------------------------------------
// NEXO AI â€” Sessions & Catalog & Custom Agents
// ---------------------------------------------------------------------------

export async function listSessionsHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const sessions = await listSessionsService(userId);
  res.json({ sessions });
}

export async function createSessionHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const session = await createSessionService(userId, req.body || {});
  res.json({ session });
}

export async function updateSessionHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const sessionId = req.params.id;
  await updateSessionService(userId, sessionId, req.body || {});
  res.json({ ok: true });
}

export async function deleteSessionHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const sessionId = req.params.id;
  await deleteSessionService(userId, sessionId);
  res.json({ ok: true });
}

export async function getCatalogHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const skills = getAICatalogService();
  res.json({ skills });
}

export async function listAgentsHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const agents = await listAgentsService(userId);
  res.json({ agents });
}

export async function createAgentHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const agent = await createAgentService(userId, req.body || {});
  res.json({ agent });
}

export async function deleteAgentHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const agentId = req.params.id;
  if (!agentId) return res.status(400).json({ error: 'Agent id is required.' });
  const ok = await deleteAgentService(userId, agentId);
  if (!ok) return res.status(500).json({ error: 'Falha ao excluir agente.' });
  res.json({ ok: true });
}

// ---------------------------------------------------------------------------
// Item 10 (Auditoria) â€” POST /api/ai/semantic-search
// ---------------------------------------------------------------------------

export async function semanticSearchHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { query, items, userApiKey, userProvider, userModel } = req.body || {};
    if (!query || !items || !Array.isArray(items)) {
      return res.status(400).json({ error: 'Query and items array are required.' });
    }
    const results = await semanticSearch({ query, items, userApiKey, userProvider, userModel });
    res.json({ results });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('[semantic-search] Error:', error);
    res.status(500).json({ error: message });
  }
}

// ---------------------------------------------------------------------------
// Note AI Handlers (Fase 0.2)
// ---------------------------------------------------------------------------

export async function extractTasksFromNoteHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { text, provider, apiKey, userModel } = req.body || {};
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'O texto da nota Ã© obrigatÃ³rio.' });
    }

    const prompt = `Extraia as tarefas acionÃ¡veis do seguinte texto:\n\n${text.trim()}`;
    const result = await callLLM(prompt, 'VocÃª Ã© um assistente de produtividade. Retorne tarefas em formato JSON.', apiKey, provider, userModel);

    let tasks: any[] = [];
    try {
      const cleaned = result.text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed.tasks)) tasks = parsed.tasks;
    } catch {
      tasks = [];
    }

    res.json({ tasks });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    res.status(500).json({ error: message });
  }
}

export async function summarizeNoteHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { text, provider, apiKey, userModel } = req.body || {};
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'O texto da nota Ã© obrigatÃ³rio.' });
    }

    const prompt = `Resuma a seguinte nota em linguagem clara:\n\n${text.trim()}`;
    const result = await callLLM(prompt, 'VocÃª Ã© um assistente de sÃ­ntese e resumos de texto.', apiKey, provider, userModel);

    res.json({ summary: result.text });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    res.status(500).json({ error: message });
  }
}



