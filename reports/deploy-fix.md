# Fix do Deploy Vercel — Implementação (Lote 1)

## 1. O que foi feito

### server.ts
- `export const app = express();` — o app agora é **exportado** (antes nada era exportado).
- O guard 404 (`app.use('/api', ...)`), o `app.use(errorHandler)` e o `process.on('unhandledRejection')` foram **movidos do corpo de startServer() para o top-level** — assim o app exportado já carrega esses middlewares sem depender de startServer() rodar.
- `startServer()` agora é `export async function startServer()` e contém **apenas**: Vite middleware (dev) / static+catch-all (prod), scheduler e `app.listen()`.
- Guard serverless no fim do arquivo:
  if (!process.env.VERCEL) { startServer(); }
- Antes havia `startServer();` incondicional (linha 165) que ignorava o guard — **removido**.

### api/server.js
- Reescrito como **ESM** (`export default function handler(req, res)`), compatível com `"type": "module"` do package.json (antes era CJS com `require`/`module.exports` — o Node tratava `.js` como ESM e quebrava).
- Usa `createRequire(import.meta.url)` para carregar `dist/server.cjs`.
- Obtém o `app` exportado pelo bundle e delega `app(req, res)`.
- Resolução de caminho robusta (2 candidatos) e resposta de erro compatível com `res.json()` **ou** `ServerResponse` nativo.

### Build
- `npx esbuild server.ts --bundle --platform=node --format=cjs --packages=external --outfile=dist/server.cjs` — o bundle agora termina com module.exports = __toCommonJS(server_exports) expondo { app, startServer }.
- Confirmação: Object.keys(require('./dist/server.cjs')) → ['app', 'startServer'].

## 2. Evidência de funcionamento

### Teste real via HTTP (com VERCEL=1, app importado diretamente)
chaves: app,startServer
GET /api/ai/stats     → 401 {"error":"Unauthorized"}
GET /api/nao-existe   → 404 {"error":"Rota de API não encontrada."}
Nenhum log [FULL-STACK]/[scheduler] durante o import (startServer não rodou).

### Teste automatizado (novo arquivo src/__tests__/server/vercel-handler.test.ts, 6 testes)
| Teste | Resultado |
|---|---|
| exporta app e startServer do bundle CJS | PASS |
| api/server.js exporta handler função | PASS |
| handler responde 401 {error:Unauthorized} (req real simulada) | PASS |
| handler responde 404 JSON para rota desconhecida | PASS |
| import serverless NÃO executa app.listen() (spy de console) | PASS |
| app.listen() roda somente quando startServer() é chamado explicitamente | PASS |

O teste **reconstrói o bundle via esbuild programático** no beforeAll (não depende de build manual) e usa servidor HTTP real delegando para o wrapper — mesma interface que a Vercel usa.

### Suíte completa
npm test → **11 test files, 104/104 tests passing** (98 existentes + 6 novos do handler).

## 3. Decisões de arquitetura
- **CJS para o bundle do servidor** (esbuild --format=cjs) — mantido; o ESM do código-fonte vira CJS no artefato.
- **ESM para o wrapper da Vercel** (api/server.js) — necessário por causa do "type": "module"; Vercel suporta export default de função.
- **app exportado + startServer separado** — o serverless importa o app sem abrir porta; o modo local chama startServer().
- **Guard process.env.VERCEL** — padrão da plataforma para detectar ambiente serverless.

## 4. Riscos residuais
- O handler serverless importa o bundle a cada warm start (cache em cachedApp do wrapper) — primeira chamada fria faz require do bundle (~110KB), aceitável.
- O guard depende de a Vercel setar process.env.VERCEL='1' (padrão documentado da plataforma).
- A rota /api/ai/stats usada no teste responde 401 determinístico sem rede (getAuthenticatedUserId retorna null sem token) — não testa autenticação real (que exige Supabase), fora do escopo.
