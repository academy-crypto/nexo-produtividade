/**
 * Teste de regressÃ£o â€” contrato de feedback (Rodada 4, Lote 2)
 *
 * CritÃ©rios:
 * 1. Payload real do frontend (apÃ³s correÃ§Ã£o):
 *    {messageId, rating, provider?} â†’ 200 {ok: true}
 * 2. Payload malformado: {} / {rating:'meh'} / sem messageId â†’ 400 com mensagem Ãºtil
 * 3. Nunca 500 para payload malformado (erro tratado, nÃ£o exceÃ§Ã£o)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { feedbackHandler } from '../../../server/controllers/ai.controller';
import type { Request, Response } from 'express';

// ---------------------------------------------------------------------------
// Mock do auth â€” feedbackHandler usa getAuthenticatedUserId(req)
// ---------------------------------------------------------------------------

const { mockUserId } = vi.hoisted(() => ({ mockUserId: { value: 'user-1' as string | null } }));

vi.mock('../../../server/middleware/auth', () => ({
  getAuthenticatedUserId: async () => mockUserId.value,
}));

function makeReq(body: unknown): Request {
  return { headers: {}, method: "POST", url: "/api/ai/feedback", body } as unknown as Request;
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
  mockUserId.value = 'user-1';
});

describe('Feedback â€” contrato de API', () => {
  it('payload real do frontend (messageId + rating + provider) â†’ 200', async () => {
    const req = makeReq({ messageId: 'msg-abc', rating: 'up', provider: 'groq' });
    const res = makeRes() as any;
    await feedbackHandler(req as Request, res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('payload sem provider (opcional) â†’ 200', async () => {
    const req = makeReq({ messageId: 'msg-abc', rating: 'up' });
    const res = makeRes() as any;
    await feedbackHandler(req as Request, res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('payload sem messageId â†’ 400', async () => {
    const req = makeReq({ rating: 'up' });
    const res = makeRes() as any;
    await feedbackHandler(req as Request, res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toContain('messageId');
  });

  it('payload com rating invÃ¡lido â†’ 400', async () => {
    const req = makeReq({ messageId: 'msg-abc', rating: 'meh' });
    const res = makeRes() as any;
    await feedbackHandler(req as Request, res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toContain('Rating');
  });

  it('payload vazio â†’ 400', async () => {
    const req = makeReq({});
    const res = makeRes() as any;
    await feedbackHandler(req as Request, res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toContain('messageId');
  });

  it('sem token â†’ 401', async () => {
    mockUserId.value = null;
    const req = makeReq({ messageId: 'msg-abc', rating: 'up' });
    const res = makeRes() as any;
    await feedbackHandler(req as Request, res);
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });
});

