/**
 * Teste de regressão — Deploy Vercel (FIX-DEPLOY Rodada 3)
 *
 * Critérios de aceite (do loop de implementação):
 * 1. O handler (api/server.js) é uma função válida.
 * 2. O handler responde corretamente a uma chamada real simulada
 *    (status E corpo esperados — não apenas "não lançou exceção").
 * 3. A importação do módulo serverless NÃO executa `app.listen()`
 *    (verificado via spy de console — nenhum log de servidor/scheduler no import).
 * 4. `app.listen()` só roda quando `startServer()` é chamado explicitamente.
 *
 * O teste reconstrói dist/server.cjs a partir do server.ts atual via esbuild
 * (programático, sem depender de build manual prévio). As chamadas ao handler
 * são feitas através de um servidor HTTP real que delega (req, res) para o
 * wrapper da Vercel — a mesma interface que a plataforma usa.
 */

import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { build } from 'esbuild';
import http from 'http';
import path from 'path';

const BUNDLE_PATH = path.resolve(process.cwd(), 'dist/server.cjs');
const WRAPPER_PATH = path.resolve(process.cwd(), 'api/server.js');

beforeAll(async () => {
  await build({
    entryPoints: [path.resolve(process.cwd(), 'server.ts')],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    packages: 'external',
    sourcemap: true,
    outfile: BUNDLE_PATH,
  });
}, 60000);

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.VERCEL;
  delete process.env.NODE_ENV;
});

// Bundles CJS — importação síncrona com cache-busting
function freshBundleImport() {
  delete require.cache[BUNDLE_PATH];
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require(BUNDLE_PATH);
}

// Wrapper é ESM (export default) — import dinâmico com reset de módulos
async function freshWrapperImport() {
  vi.resetModules();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  delete require.cache[BUNDLE_PATH];
  const mod = await import(/* @vite-ignore */ `${WRAPPER_PATH}?t=${Date.now()}`);
  return mod.default;
}

/**
 * Sobe um servidor HTTP real cujo request handler é o wrapper da Vercel
 * (mesma delegação que a plataforma faz: handler(req, res)) e devolve a base
 * URL. O teste fecha o servidor após a requisição.
 */
async function withServer(handler: (req: http.IncomingMessage, res: http.ServerResponse) => void, fn: (base: string) => Promise<void>) {
  const server = http.createServer((req, res) => handler(req, res));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    server.close();
    throw new Error('Falha ao obter porta do servidor de teste');
  }
  const base = `http://127.0.0.1:${address.port}`;
  try {
    await fn(base);
  } finally {
    server.close();
  }
}

describe('Deploy Vercel — handler serverless', () => {
  it('exporta `app` e `startServer` do bundle compilado (CJS)', () => {
    process.env.VERCEL = '1';
    const mod = freshBundleImport();
    expect(typeof mod.app).toBe('function');
    expect(typeof mod.startServer).toBe('function');
    expect(Object.keys(mod).sort()).toEqual(['app', 'startServer'].sort());
  });

  it('api/server.js exporta um handler que é função', async () => {
    process.env.VERCEL = '1';
    const handler = await freshWrapperImport();
    expect(typeof handler).toBe('function');
  });

  it('o handler responde a uma chamada real simulada com status E corpo (401 sem token)', async () => {
    process.env.VERCEL = '1';
    const handler = await freshWrapperImport();

    await withServer(handler, async (base) => {
      const response = await fetch(`${base}/api/ai/stats`);
      expect(response.status).toBe(401);
      const body = await response.json();
      expect(body).toEqual({ error: 'Unauthorized' });
    });
  });

  it('o handler responde 404 JSON para rota de API desconhecida', async () => {
    process.env.VERCEL = '1';
    const handler = await freshWrapperImport();

    await withServer(handler, async (base) => {
      const response = await fetch(`${base}/api/rota-que-nao-existe`);
      expect(response.status).toBe(404);
      const body = await response.json();
      expect(body).toEqual({ error: 'Rota de API não encontrada.' });
    });
  });

  it('a importação serverless NÃO executa app.listen() (nenhum log de servidor/scheduler)', () => {
    process.env.VERCEL = '1';
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    const mod = freshBundleImport();

    const calls = logSpy.mock.calls.map((c) => String(c[0]));
    const hasServerLog = calls.some((c) => c.includes('[FULL-STACK] Express server running'));
    const hasSchedulerLog = calls.some((c) => c.includes('[scheduler]'));
    expect(hasServerLog).toBe(false);
    expect(hasSchedulerLog).toBe(false);
    expect(typeof mod.app).toBe('function');
    logSpy.mockRestore();
  });

  it('app.listen() roda somente quando startServer() é chamado explicitamente', async () => {
    process.env.VERCEL = '1';
    process.env.NODE_ENV = 'production';
    const mod = freshBundleImport();

    // Espiona app.listen do app exportado (não abre porta de verdade)
    const listenSpy = vi.spyOn(mod.app, 'listen').mockImplementation((() => ({})) as never);

    await mod.startServer();

    expect(listenSpy).toHaveBeenCalled();
    listenSpy.mockRestore();
  });
});
