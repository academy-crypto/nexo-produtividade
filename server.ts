/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// CRÍTICO: dotenv/config DEVE ser o primeiro import
// Isso garante que process.env seja populado antes de qualquer outro módulo ler
import 'dotenv/config';

// CRÍTICO: WebSocket deve ser definido ANTES de importar qualquer módulo que use Supabase
// porque Supabase Realtime precisa dele no Node.js v20
import WebSocket from 'ws';
(globalThis as any).WebSocket = WebSocket;

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

// Controllers modulares
import * as AIController from './server/controllers/ai.controller';
import * as LegacyController from './server/controllers/legacy.controller';
import * as CalendarController from './server/controllers/calendar.controller';
import * as AccountController from './server/controllers/account.controller';
import * as DigestController from './server/controllers/digest.controller';

// Services & Config
import { startNotificationScheduler } from './server/services/scheduler.service';
import { aiLimiter, accountDeleteLimiter, calendarLimiter } from './server/config/rateLimits';
import { env } from './server/config/env';

// C4 (auditoria Rodada 2): asyncRoute/errorHandler já existiam em
// server/middleware mas nunca eram usados — o server.ts tinha um error
// handler inline. Importamos o barrel para usá-los de verdade.
import { asyncRoute, errorHandler } from './server/middleware';

// ---------------------------------------------------------------------------
// Express setup & Middlewares
// ---------------------------------------------------------------------------

// FIX-DEPLOY (Rodada 3): `app` é exportado para que ambientes serverless
// (Vercel) importem a aplicação sem disparar `app.listen()`. O modo local
// chama `startServer()` no fim do arquivo (guard por process.env.VERCEL).
export const app = express();
const PORT = env.PORT;

// R5 [API-04] (auditoria): headers de segurança de linha de base.
// Registrado no top-level para o `app` exportado (serverless Vercel) também
// incluí-los. Sem CSP restritiva por enquanto: o index.html tem <script>
// inline e a Vite injeta scripts no dev; CSP com hashes fica para rodada
// dedicada. Estes três não afetam funcionalidade alguma do SPA/SSE.
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// R5 [API] (auditoria): respostas de API nunca devem ser cacheáveis — dados
// autenticados por Bearer não têm negócio em cache compartilhado. O SSE do
// chat sobrescreve com o próprio Cache-Control no writeHead (comportamento
// preservado).
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.use(express.json({ limit: '2mb' }));

app.use('/api/gemini/', aiLimiter);
app.use('/api/ai/', aiLimiter);

// ---------------------------------------------------------------------------
// Account Routes
// ---------------------------------------------------------------------------
app.post('/api/account/delete', accountDeleteLimiter, asyncRoute(AccountController.deleteAccountHandler));

// ---------------------------------------------------------------------------
// Google Calendar Routes
// ---------------------------------------------------------------------------
app.post('/api/auth/google-token', calendarLimiter, asyncRoute(CalendarController.storeGoogleTokenHandler));
app.post('/api/calendar/sync-task', calendarLimiter, asyncRoute(CalendarController.syncTaskHandler));
app.post('/api/calendar/delete-task', calendarLimiter, asyncRoute(CalendarController.unlinkTaskHandler));
app.get('/api/calendar/import-events', calendarLimiter, asyncRoute(CalendarController.importEventsHandler));
app.get('/api/calendar/status', calendarLimiter, asyncRoute(CalendarController.statusHandler));

// ---------------------------------------------------------------------------
// AI & NEXO CoPilot Routes
// ---------------------------------------------------------------------------
app.post('/api/ai/summarize', asyncRoute(AIController.summarizeHandler));
app.post('/api/ai/test-key', asyncRoute(AIController.testKeyHandler));
app.post('/api/ai/chat', asyncRoute(AIController.chatHandler));
app.get('/api/ai/stats', asyncRoute(AIController.statsHandler));
app.post('/api/ai/feedback', asyncRoute(AIController.feedbackHandler));
app.post('/api/ai/semantic-search', aiLimiter, asyncRoute(AIController.semanticSearchHandler));

// NEXO AI Notes Endpoints (Fase 0.2)
app.post('/api/ai/extract-tasks', aiLimiter, asyncRoute(AIController.extractTasksFromNoteHandler));
app.post('/api/ai/summarize-note', aiLimiter, asyncRoute(AIController.summarizeNoteHandler));

// NEXO AI Sessions & Catalog & Agents (Fase 1.2)
app.get('/api/ai/sessions', asyncRoute(AIController.listSessionsHandler));
app.post('/api/ai/sessions', asyncRoute(AIController.createSessionHandler));
app.patch('/api/ai/sessions/:id', asyncRoute(AIController.updateSessionHandler));
app.delete('/api/ai/sessions/:id', asyncRoute(AIController.deleteSessionHandler));
app.get('/api/ai/catalog', asyncRoute(AIController.getCatalogHandler));
app.get('/api/ai/agents', asyncRoute(AIController.listAgentsHandler));
app.post('/api/ai/agents', asyncRoute(AIController.createAgentHandler));
app.delete('/api/ai/agents/:id', asyncRoute(AIController.deleteAgentHandler));

// Legacy AI Endpoints
app.post('/api/gemini/generate-review', asyncRoute(LegacyController.generateReviewHandler));
app.post('/api/gemini/suggest-task', asyncRoute(LegacyController.suggestTaskHandler));
app.post('/api/gemini/detect-patterns', asyncRoute(LegacyController.detectPatternsHandler));
app.post('/api/gemini/onboarding-plan', asyncRoute(LegacyController.onboardingPlanHandler));

// ---------------------------------------------------------------------------
// Daily Digest & Proactive Briefing Routes
// ---------------------------------------------------------------------------
app.get('/api/digest/today', calendarLimiter, asyncRoute(DigestController.getTodayBriefingHandler));
app.post('/api/digest/today/ai-touch', aiLimiter, asyncRoute(DigestController.aiTouchBriefingHandler));

// ---------------------------------------------------------------------------
// Server Bootstrap & Fallback Handlers
// ---------------------------------------------------------------------------

// FIX-DEPLOY (Rodada 3): o guard 404, o errorHandler e o tratamento de
// unhandledRejection ficam registrados no app no top-level — assim o `app`
// exportado (usado pelo serverless da Vercel) já carrega esses middlewares,
// sem depender de startServer() ser executado.
//
// Guarda de API: qualquer /api/* não correspondido devolve JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Rota de API não encontrada.' });
});

// Handler de erro global (C4: usa o errorHandler centralizado do middleware,
// que devolve JSON 500 e respeita res.headersSent para SSE já iniciado)
app.use(errorHandler);

process.on('unhandledRejection', (reason) => {
  console.error('[server] UnhandledRejection (rede/Supabase/Google?):', reason);
});

/**
 * FIX-DEPLOY (Rodada 3): startServer() agora é a ÚNICA função que abre porta.
 * Ele assume que `app` já está configurado (rotas + fallbacks no top-level).
 * No modo serverless (Vercel) startServer() NÃO é chamado — o api/server.js
 * importa o `app` exportado e delega (req, res) para ele.
 */
export async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    
    // CRÍTICO: express.static deve vir ANTES do catch-all
    // Isso permite que arquivos estáticos (incluindo googleaa50508c97d4ce85.html)
    // sejam servidos diretamente sem passar pelo React Router
    app.use(express.static(distPath));
    
    // Catch-all para SPA: serve index.html apenas se nenhum arquivo estático foi encontrado
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  startNotificationScheduler();

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`[FULL-STACK] Express server running on http://0.0.0.0:${PORT}`);
  });
}

// FIX-DEPLOY (Rodada 3): no Vercel o processo é efêmero e a porta é gerenciada
// pela plataforma — NUNCA abrir listen ao importar o módulo em serverless.
// A Vercel seta process.env.VERCEL = '1'. Fora dela (dev/prod Node), o
// startServer() roda normalmente.
if (!process.env.VERCEL) {
  startServer();
}