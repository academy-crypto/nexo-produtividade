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

// ---------------------------------------------------------------------------
// Express setup & Middlewares
// ---------------------------------------------------------------------------

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '2mb' }));

app.use('/api/gemini/', aiLimiter);
app.use('/api/ai/', aiLimiter);

// ---------------------------------------------------------------------------
// Account Routes
// ---------------------------------------------------------------------------
app.post('/api/account/delete', accountDeleteLimiter, AccountController.deleteAccountHandler);

// ---------------------------------------------------------------------------
// Google Calendar Routes
// ---------------------------------------------------------------------------
app.post('/api/auth/google-token', calendarLimiter, CalendarController.storeGoogleTokenHandler);
app.post('/api/calendar/sync-task', calendarLimiter, CalendarController.syncTaskHandler);
app.post('/api/calendar/delete-task', calendarLimiter, CalendarController.unlinkTaskHandler);
app.get('/api/calendar/import-events', calendarLimiter, CalendarController.importEventsHandler);
app.get('/api/calendar/status', calendarLimiter, CalendarController.statusHandler);

// ---------------------------------------------------------------------------
// AI & NEXO CoPilot Routes
// ---------------------------------------------------------------------------
app.post('/api/ai/summarize', AIController.summarizeHandler);
app.post('/api/ai/test-key', AIController.testKeyHandler);
app.post('/api/ai/chat', AIController.chatHandler);
app.get('/api/ai/stats', AIController.statsHandler);
app.post('/api/ai/feedback', AIController.feedbackHandler);
app.post('/api/ai/semantic-search', aiLimiter, AIController.semanticSearchHandler);

// NEXO AI Notes Endpoints (Fase 0.2)
app.post('/api/ai/extract-tasks', aiLimiter, AIController.extractTasksFromNoteHandler);
app.post('/api/ai/summarize-note', aiLimiter, AIController.summarizeNoteHandler);

// NEXO AI Sessions & Catalog & Agents (Fase 1.2)
app.get('/api/ai/sessions', AIController.listSessionsHandler);
app.post('/api/ai/sessions', AIController.createSessionHandler);
app.patch('/api/ai/sessions/:id', AIController.updateSessionHandler);
app.delete('/api/ai/sessions/:id', AIController.deleteSessionHandler);
app.get('/api/ai/catalog', AIController.getCatalogHandler);
app.get('/api/ai/agents', AIController.listAgentsHandler);
app.post('/api/ai/agents', AIController.createAgentHandler);

// Legacy AI Endpoints
app.post('/api/gemini/generate-review', LegacyController.generateReviewHandler);
app.post('/api/gemini/suggest-task', LegacyController.suggestTaskHandler);
app.post('/api/gemini/detect-patterns', LegacyController.detectPatternsHandler);
app.post('/api/gemini/onboarding-plan', LegacyController.onboardingPlanHandler);

// ---------------------------------------------------------------------------
// Daily Digest & Proactive Briefing Routes
// ---------------------------------------------------------------------------
app.get('/api/digest/today', calendarLimiter, DigestController.getTodayBriefingHandler);
app.post('/api/digest/today/ai-touch', aiLimiter, DigestController.aiTouchBriefingHandler);

// ---------------------------------------------------------------------------
// Server Bootstrap & Fallback Handlers
// ---------------------------------------------------------------------------

async function startServer() {
  // Guarda de API: qualquer /api/* não correspondido devolve JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Rota de API não encontrada.' });
  });

  // Handler de erro global
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[server] Erro não tratado numa rota:', err);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  });

  process.on('unhandledRejection', (reason) => {
    console.error('[server] UnhandledRejection (rede/Supabase/Google?):', reason);
  });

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

startServer();