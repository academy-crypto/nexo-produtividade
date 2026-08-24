/**
 * Teste de isolamento â€” statsHandler (Rodada 4, Lote 1)
 *
 * CritÃ©rio: requisiÃ§Ã£o autenticada como usuÃ¡rio A nÃ£o deve retornar nenhum
 * dado atribuÃ­vel ao usuÃ¡rio B. Usa dois usuÃ¡rios com telemetria/feedback
 * diferentes e compara as respostas.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { recordTelemetry, recordFeedback, getTelemetryStats, getTelemetry, getFeedback } from '../../../server/services/ai/telemetry';
import { statsHandler } from '../../../server/controllers/ai.controller';
import type { Request, Response } from 'express';

// ---------------------------------------------------------------------------
// Mock do auth â€” statsHandler usa getAuthenticatedUserId(req)
// ---------------------------------------------------------------------------

const { mockUserId } = vi.hoisted(() => ({ mockUserId: { value: 'user-a' as string | null } }));

vi.mock('../../../server/middleware/auth', () => ({
  getAuthenticatedUserId: async () => mockUserId.value,
}));

function makeReq(): Request {
  return { headers: {}, method: "GET", url: "/api/ai/stats" } as unknown as Request;
}

function makeRes(): Response {
  return {
    statusCode: 0,
    body: null,
    headersSent: false,
    status(code: number) {
      (this as any).statusCode = code;
      return this;
    },
    json(payload: unknown) {
      (this as any).body = payload;
      return this;
    },
  } as unknown as Response;
}

beforeEach(() => {
  // NÃ£o Ã© possÃ­vel limpar os buffers em memÃ³ria (privados) â€” entÃ£o o teste
  // usa dados distintos por usuÃ¡rio e compara que A nÃ£o vÃª contagens de B.
  mockUserId.value = 'user-a';
});

describe('statsHandler â€” isolamento por usuÃ¡rio', () => {
  it('usuÃ¡rio A nÃ£o vÃª contagens atribuÃ­veis ao usuÃ¡rio B', async () => {
    // Registra telemetria e feedback distintos por usuÃ¡rio
    recordTelemetry('user-a', 'groq', 120, true);
    recordTelemetry('user-a', 'groq', 200, false);
    recordTelemetry('user-b', 'openai', 9999, true); // B tem provider 'openai' que A nunca usou

    recordFeedback('user-a', 'msg-a1', 'groq', 'up');
    recordFeedback('user-b', 'msg-b1', 'openai', 'down');

    // Controle: os getters filtrados por usuÃ¡rio devem separar os dados
    const statsA = getTelemetryStats('user-a');
    const statsB = getTelemetryStats('user-b');

    // A nÃ£o deve ver o provider 'openai' (sÃ³ de B)
    expect(statsA.openai).toBeUndefined();
    // B vÃª openai
    expect(statsB.openai).toBeDefined();
    expect(statsB.openai!.count).toBe(1);

    // Feedback: A nÃ£o vÃª o feedback de B
    const feedbackA = getFeedback('user-a');
    expect(feedbackA.every(f => f.userId === 'user-a')).toBe(true);
    expect(feedbackA.some(f => f.messageId === 'msg-b1')).toBe(false);

    // Telemetria crua: A nÃ£o vÃª registros de B
    const telemetryA = getTelemetry('user-a');
    expect(telemetryA.every(t => t.userId === 'user-a')).toBe(true);

    // Handler HTTP: mocka usuÃ¡rio A
    mockUserId.value = 'user-a';
    const reqA = makeReq();
    const resA = makeRes() as any;
    await statsHandler(reqA as Request, resA);

    expect(resA.statusCode).toBe(200);
    // providers de A: groq presente, openai ausente
    const providers = (resA.body.providers as Array<{ provider: string; calls: number }>);
    expect(providers.some(p => p.provider === 'openai')).toBe(false);
    expect(providers.some(p => p.provider === 'groq')).toBe(true);

    // Handler HTTP: mocka usuÃ¡rio B
    mockUserId.value = 'user-b';
    const reqB = makeReq();
    const resB = makeRes() as any;
    await statsHandler(reqB as Request, resB);

    expect(resB.statusCode).toBe(200);
    const providersB = (resB.body.providers as Array<{ provider: string; calls: number }>);
    // B deve ver openai (dele) â€” e o feedback de B
    expect(providersB.some(p => p.provider === 'openai')).toBe(true);
    expect(resB.body.feedback.down).toBeGreaterThanOrEqual(1);
  });

  it('sem token â†’ 401 (nenhum dado retornado)', async () => {
    mockUserId.value = null;
    const req = makeReq();
    const res = makeRes() as any;
    await statsHandler(req as Request, res);
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });
});

