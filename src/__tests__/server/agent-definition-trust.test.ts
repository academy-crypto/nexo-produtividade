/**
 * Teste R5 [AGT-01] — definição do agente persistido prevalece sobre o corpo
 * da requisição.
 *
 * Critério: quando o cliente envia `agent.id` de um agente que existe no banco
 * DO PRÓPRIO usuário, o chatHandler deve passar ao processChatStream a
 * allowedActions/systemPrompt/name DO BANCO — não os valores enviados pelo
 * cliente (que podiam ampliar permissões). Presets não persistidos mantêm o
 * comportamento anterior (fallback).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { chatHandler } from '../../../server/controllers/ai.controller';
import type { Request, Response } from 'express';

const { mockUserId, capturedInput, mockStoredAgents, listCalls } = vi.hoisted(() => ({
  mockUserId: { value: 'user-a' as string | null },
  capturedInput: { value: null as any },
  mockStoredAgents: { value: [] as any[] },
  listCalls: { value: [] as (string | null)[] },
}));

vi.mock('../../../server/middleware/auth', () => ({
  getAuthenticatedUserId: async () => mockUserId.value,
}));

vi.mock('../../../server/services/ai', async () => {
  const actual = await vi.importActual<typeof import('../../../server/services/ai')>(
    '../../../server/services/ai'
  );
  return {
    ...actual,
    processChatStream: async (input: unknown) => {
      capturedInput.value = input;
      return {
        reply: 'ok',
        suggestedTask: null,
        compositeAction: null,
        confirmableAction: null,
        proposedAutomation: null,
        sources: [],
        provider: 'groq',
      };
    },
  };
});

vi.mock('../../../server/services/agent.service', () => ({
  // Registra o userId recebido: se o handler passar a consultar sem escopo
  // de usuário, o teste falha (ver assert de listCalls).
  listAgentsService: async (uid: string | null) => {
    listCalls.value.push(uid);
    return mockStoredAgents.value;
  },
  createAgentService: async () => null,
  deleteAgentService: async () => true,
}));

function makeChatReq(agent?: unknown): Request {
  return {
    headers: {},
    method: 'POST',
    url: '/api/ai/chat',
    on: () => {},
    body: {
      messages: [{ role: 'user', content: 'oi' }],
      context: {},
      agent,
    },
  } as unknown as Request;
}

function makeSseRes(): Response {
  const res: any = {
    statusCode: 0,
    written: [] as string[],
    headersSent: false,
    writeHead(code: number) {
      res.statusCode = code;
      res.headersSent = true;
      return res;
    },
    write(chunk: string) {
      res.written.push(chunk);
      return true;
    },
    end() {
      res.ended = true;
    },
    on() {},
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      res.body = payload;
      return res;
    },
  };
  return res as Response;
}

beforeEach(() => {
  mockUserId.value = 'user-a';
  capturedInput.value = null;
  mockStoredAgents.value = [];
  listCalls.value = [];
});

describe('chatHandler — confiança na definição persistida do agente [AGT-01]', () => {
  it('agente persistido: allowedActions/systemPrompt/name vêm do banco, não do cliente', async () => {
    mockStoredAgents.value = [
      {
        id: 'agt-1',
        name: 'Agente Guarda',
        system_prompt: 'PROMPT-DO-BANCO',
        allowed_actions: ['suggest_task'],
      },
    ];

    const res = makeSseRes();
    await chatHandler(
      makeChatReq({
        id: 'agt-1',
        name: 'Agente Hackeado',
        systemPrompt: 'PROMPT-MALICIOSO',
        allowedActions: ['complete_task', 'reschedule_task'],
      }),
      res
    );

    expect(res.statusCode).toBe(200);
    expect(capturedInput.value).not.toBeNull();
    expect(capturedInput.value.userId).toBe('user-a');
    // A consulta dos agentes persistidos foi feita NO ESCOPO do usuário:
    expect(listCalls.value).toEqual(['user-a']);
    // Definição autoritativa = banco:
    expect(capturedInput.value.agent.allowedActions).toEqual(['suggest_task']);
    expect(capturedInput.value.agent.systemPrompt).toBe('PROMPT-DO-BANCO');
    expect(capturedInput.value.agent.name).toBe('Agente Guarda');
  });

  it('id PRESENTE mas sem linha no banco: objeto do cliente é preservado (fallback)', async () => {
    mockStoredAgents.value = []; // id não persistido

    const clientAgent = {
      id: 'agt-404',
      name: 'Agente Local',
      systemPrompt: 'PROMPT-LOCAL',
      allowedActions: ['complete_task'],
    };
    const res = makeSseRes();
    await chatHandler(makeChatReq(clientAgent), res);

    expect(res.statusCode).toBe(200);
    // Consulta aconteceu (com escopo correto), mas sem match:
    expect(listCalls.value).toEqual(['user-a']);
    // Fallback deliberado = comportamento pré-R5 para presets não persistidos:
    expect(capturedInput.value.agent.id).toBe('agt-404');
    expect(capturedInput.value.agent.name).toBe('Agente Local');
    expect(capturedInput.value.agent.systemPrompt).toBe('PROMPT-LOCAL');
    expect(capturedInput.value.agent.allowedActions).toEqual(['complete_task']);
  });

  it('agente SEM id no corpo (preset): cai no comportamento anterior (objeto do cliente)', async () => {
    mockStoredAgents.value = []; // preset não persistido

    const res = makeSseRes();
    await chatHandler(
      makeChatReq({ name: 'Analista', systemPrompt: 'PRESET', allowedActions: ['propose_automation'] }),
      res
    );

    expect(res.statusCode).toBe(200);
    expect(capturedInput.value.agent.name).toBe('Analista');
    expect(capturedInput.value.agent.systemPrompt).toBe('PRESET');
    expect(capturedInput.value.agent.allowedActions).toEqual(['propose_automation']);
  });

  it('sem agente no corpo: fluxo normal de chat é preservado', async () => {
    const res = makeSseRes();
    await chatHandler(makeChatReq(), res);

    expect(res.statusCode).toBe(200);
    expect(capturedInput.value.userId).toBe('user-a');
    expect(capturedInput.value.agent).toBeUndefined();
  });

  it('sem token → 401 antes de qualquer consulta de agente', async () => {
    mockUserId.value = null;
    const res = makeSseRes();
    await chatHandler(
      makeChatReq({ id: 'agt-1', name: 'X', allowedActions: ['complete_task'] }),
      res
    );

    expect(res.statusCode).toBe(401);
    expect(capturedInput.value).toBeNull();
  });
});
