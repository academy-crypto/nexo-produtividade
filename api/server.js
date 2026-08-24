// Vercel Serverless Function wrapper for Express (ESM)
//
// FIX-DEPLOY (Rodada 3): o server.ts agora EXPORTA "app" (e "startServer").
// O bundle CJS (dist/server.cjs) expõe esses exports em module.exports.
// Este wrapper obtém o app e delega (req, res) para ele — o Express
// processa a rota e responde. O serverless NUNCA chama startServer()
// (guard process.env.VERCEL no server.ts), então app.listen() não é
// executado durante a importação.
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

let cachedApp = null;

function getApp() {
  if (cachedApp) return cachedApp;
  // Resolução robusta: primeiro a partir do próprio arquivo (Vercel),
  // depois fallback para o cwd (testes locais que importam com query string).
  const candidates = [
    path.join(__dirname, '../dist/server.cjs'),
    path.resolve(process.cwd(), 'dist/server.cjs'),
  ];
  let compiled = null;
  let lastError = null;
  for (const serverPath of candidates) {
    try {
      compiled = require(serverPath);
      if (compiled && typeof compiled.app === 'function') break;
    } catch (err) {
      lastError = err;
    }
  }
  if (!compiled || typeof compiled.app !== 'function') {
    throw new Error(
      '[deploy] dist/server.cjs não exporta "app". Rebuild necessário: npm run build' +
      (lastError ? ` (causa: ${lastError.message})` : '')
    );
  }
  cachedApp = compiled.app;
  return cachedApp;
}

export default function handler(req, res) {
  try {
    return getApp()(req, res);
  } catch (error) {
    console.error('Failed to initialize server:', error);
    if (!res.headersSent) {
      res.statusCode = 500;
      if (typeof res.json === 'function') {
        return res.json({ error: 'Server initialization failed' });
      }
      // ServerResponse nativo (testes HTTP): sem .json()
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ error: 'Server initialization failed' }));
    }
    return undefined;
  }
}
