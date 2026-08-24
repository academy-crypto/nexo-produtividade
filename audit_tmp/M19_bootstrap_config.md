## M19 — Bootstrap e config (server.ts, server/config/*, api/server.js, vercel.json)

### 1. Função no produto/sistema
Camada que sobe o servidor Express que serve o SPA e as APIs de IA/Calendar/Account/Digest, centraliza variáveis de ambiente tipadas, rate limiters e o cliente Supabase admin (service role). Em produção, o bundle `dist/server.cjs` roda como servidor Node; o `api/server.js` é o wrapper que tenta adaptar esse servidor ao ambiente serverless da Vercel.

### 2. O que já existe
Evidência direta:
- **`server.ts` (143 linhas):** `import 'dotenv/config'` como primeiro import; `WebSocket` de `ws` atribuído a `globalThis.WebSocket` antes de importar Supabase (necessário para Realtime no Node 20); Express com `express.json({ limit: '2mb' })`; `aiLimiter` aplicado via `app.use('/api/gemini/', aiLimiter)` e `app.use('/api/ai/', aiLimiter)`; rotas de Account (delete), Calendar (5 rotas), AI (summarize/test-key/chat/stats/feedback/semantic-search/extract-tasks/summarize-note/sessions CRUD/catalog/agents CRUD), Legacy (`/api/gemini/generate-review|suggest-task|detect-patterns|onboarding-plan`), Digest (today + ai-touch); todas as rotas registradas com `asyncRoute(handler)`; `app.use('/api', 404 JSON)` inline; `app.use(errorHandler)`; `process.on('unhandledRejection')` só loga; em dev usa Vite `middlewareMode`; em prod `express.static(dist)` + catch-all `app.get('*')` → `index.html` (com comentário sobre `googleaa50508c97d4ce85.html`); `startNotificationScheduler()`; `app.listen(PORT, '0.0.0.0')`.
- **`server/config/env.ts` (54):** getters tipados de `process.env` (NODE_ENV, PORT, VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GROQ_API_KEY, GEMINI_API_KEY, GOOGLE_CLIENT_ID/SECRET, RESEND_API_KEY, RESEND_FROM_EMAIL, DIGEST_HOUR_UTC); `validateEnv()` valida apenas `VITE_SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
- **`server/config/rateLimits.ts` (54):** `aiLimiter` 30 req/10min; `accountDeleteLimiter` 5 req/h; `calendarLimiter` 600 req/h (comentário admite que 120/h gerava falsos 429 em localhost single-user).
- **`server/config/supabase.ts` (57):** singleton `getSupabaseAdmin()` com service role; retorna `null` se credenciais ausentes (com warn); `autoRefreshToken: false`, `persistSession: false`; transport WebSocket.
- **`api/server.js` (21):** wrapper Vercel que `require` `dist/server.cjs` no primeiro request e delega `handler(req, res)`.
- **`vercel.json` (12):** rewrites `/api/(.*)` → `/api/server` e `/(.*)` → `/$1`.
- **`package.json`:** `name: "react-example"`; scripts dev/build/start/lint/test/vercel-build/deploy/verify-deploy; deps incluem `@dnd-kit/*`, `@google/genai`, `express`, `express-rate-limit`, `react 19`, `vite 6`; devDeps `playwright`, `vitest 4`, `tsx`, `esbuild`.
- **`public/`:** contém `favicon.svg` e `googleaa50508c97d4ce85.html` (arquivo de verificação do Google OAuth — o comentário do server.ts está correto).

### 3. Avaliação crítica
1. **[CRÍTICO] `api/server.js` é incompatível com o build — deploy Vercel quebrado ou fora de sincronia.** `server.ts` não exporta nada (termina em `startServer()`); o bundle `dist/server.cjs` confirma: termina em `startServer();` sem `module.exports`. O wrapper faz `handler = require(serverPath)` (objeto vazio) e depois `handler(req, res)` → `TypeError: handler is not a function`. Mesmo que fosse função, `app.listen` num ambiente serverless não entrega a requisição ao app. Ou o deploy usa outro caminho (não auditável aqui) ou a Vercel está fora do ar — o `scripts/verify-deploy.cjs` existe justamente para testar isso.
2. **`validateEnv()` nunca é chamado.** Só aparece na própria definição (env.ts:42). O servidor sobe sem `SUPABASE_SERVICE_ROLE_KEY` (warn silencioso) e sem chaves de LLM — falha em runtime por rota, contrariando o propósito documentado ("falhar rápido no startup").
3. **`apiGuard.ts` é código morto; `server.ts` usa versão inline.** O 404 JSON de `/api/*` está duplicado: exportado em `middleware/apiGuard.ts` (nunca importado) e inline em server.ts:104-106. Duas fontes da mesma regra.
4. **`middleware/async.ts` é código morto; `errorHandler.ts` duplica `asyncRoute`.** O barrel `middleware/index.ts` exporta apenas errorHandler/auth/apiGuard; o `asyncRoute` usado por server.ts é o duplicado dentro de `errorHandler.ts` (L43-49). Duas definições idênticas, uma nunca importada.
5. **Rate limits por IP, não por usuário.** `express-rate-limit` usa `req.ip` por padrão. `calendarLimiter` 600/h: usuários atrás do mesmo NAT/IP compartilham cota e um deles pode bloquear os demais (o próprio comentário reconhece o problema em produção multi-usuário). `aiLimiter` 30/10min cobre todas as rotas `/api/ai/*`, inclusive as baratas (sessions, catalog, agents) — navegação normal no Hub pode estourar a cota e derrubar o chat.
6. **Sem observabilidade de requisição.** Sem request id, sem log estruturado de método/rota/status; `unhandledRejection` e `errorHandler` só fazem `console.error(err)` — depurar um incidente em produção (qual rota, qual usuário, qual payload) é inviável com o estado atual.
7. **Sem Helmet/security headers e sem compression.** Express exposto sem `X-Content-Type-Options`, sem CSP (o errorHandler não define headers de segurança); sem gzip.
8. **`vercel.json`: rewrite `/(.*)` → `/$1` é um no-op e não há fallback SPA.** Rotas profundas fora de `/api/*` (ex.: `/dashboard`, `/revisao`) não chegam ao Express nem a um arquivo estático — no Vercel tendem a 404 (não há `output`/cleanUrls/fallback configurado). O servidor Node auto-hospedado cobre isso (catch-all `app.get('*')`), mas o deploy Vercel não.
9. **`package.json` `name: "react-example"`** — identidade do projeto nunca renomeada; `clean` remove `'server.js'` na raiz (arquivo que não existe; o real é `api/server.js`) — script legacy enganoso.
10. **Dependências mortas:** `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` no package.json, mas o layout foi reescrito sem dnd-kit (confirmado na Rodada 2 e no `useDashboardLayout` atual).
11. **`.env` local com segredos reais** (GEMINI_API_KEY, GROQ_API_KEY, SUPABASE_SERVICE_ROLE_KEY, GOOGLE_CLIENT_SECRET, RESEND_API_KEY) — protegido pelo `.gitignore` (OK), mas `APP_URL` presente no `.env` não é exposto pelo `env.ts` (variável órfã — ninguém a lê no backend).

### 4. Comparação com o padrão do mercado/engenharia
- **12-Factor:** config por ambiente OK (env.ts), mas o "fail fast" (validateEnv) não é invocado; log estruturado ausente (fator "logs"); processo sem graceful shutdown (fator "processos").
- **Deploy serverless:** o padrão é exportar o app Express (`module.exports = app`) e NÃO chamar `listen` no topo; aqui o build chama `listen` e não exporta nada — antí-padrão clássico de "funciona no meu Node, quebra na Vercel".
- **Segurança de aplicações Node/Express:** falta Helmet/headers, rate limit por usuário (OWASP: rate limiting deve ser por identidade quando disponível), sem observabilidade (OWASP A09 logging).
- **Bom:** `dotenv` primeiro, `express.json` com limite explícito, API guard 404 JSON (nunca HTML), errorHandler genérico sem vazar stacktrace, supabase admin como singleton lazy.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Wrapper Vercel incompatível com o build | Lacuna crítica | Deploy serverless não serve requisições |
| validateEnv nunca invocado | Melhoria relevante | Startup não falha rápido |
| Observabilidade (request id, logs estruturados) | Lacuna crítica | Incidente de produção indepurável |
| Rate limit por usuário | Melhoria relevante | NAT compartilhado bloqueia usuários |
| Helmet/security headers | Melhoria relevante | Hardening básico ausente |
| Graceful shutdown | Otimização opcional | Drops de requisição em deploy |
| Fallback SPA no Vercel | Melhoria relevante | Deep links 404 no serverless |

### 6. Melhorias recomendadas
1. **Corrigir o contrato Vercel:** exportar `app` de `server.ts` (ex.: `export const app = express()` + `startServer()` só quando `!process.env.VERCEL`), e no wrapper `api/server.js` importar esse export em vez de chamar `handler(req,res)`; ou remover o caminho Vercel e documentar deploy auto-hospedado (`node dist/server.cjs`) como oficial.
2. **Chamar `validateEnv()` no boot** de `server.ts` (após `dotenv/config`) e abortar com lista das variáveis faltantes — antes de `startServer()`.
3. **Unificar:** usar `apiGuard` do middleware no `server.ts` (remover inline) e eliminar o `asyncRoute` duplicado de `errorHandler.ts` (manter só o de `async.ts`, exportá-lo no barrel).
4. **Rate limit por userId quando autenticado** (keyGenerator que usa `req.headers.authorization` hasheado quando presente, senão IP).
5. **Adicionar request logging estruturado** (morgan/pino) com request id e tempo de resposta, sem logar payloads sensíveis; correlacionar com o `userId` quando disponível.
6. **Adicionar Helmet** (`helmet()`), `app.disable('x-powered-by')` e compression (`compression()`).
7. **Revisar `vercel.json`** com fallback SPA real (ex.: rewrite `/(.*)` → `/index.html` para não-`/api`) ou documentar a limitação; renomear `package.json` (`name`, `clean` script).

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Contrato Vercel (export app / sem listen serverless) | Bug de deploy | Alto | Baixo | **Crítica** | Sem isso o deploy serverless não funciona |
| validateEnv no boot | Robustez | Médio | Mínimo | **Alta** | Fail fast documentado mas inativo |
| Observabilidade | Operação | Alto | Médio | **Alta** | Sem logs não há debugging em produção |
| Unificar apiGuard/asyncRoute | Higiene | Baixo | Baixo | **Média** | Código morto + duplicação |
| Rate limit por usuário | Segurança | Médio | Médio | **Média** | Bloqueio entre usuários no mesmo IP |
| Helmet/compression | Segurança/Perf | Médio | Baixo | **Média** | Hardening básico |
| vercel.json fallback SPA | Deploy | Médio | Baixo | **Média** | Deep links 404 |

### 8. Veredito do módulo
**Nota: 5,0/10.** Bootstrap limpo e organizado (env tipado, limiters consolidados, admin lazy), mas o contrato de deploy serverless está quebrado (build sem export + wrapper que chama handler inexistente), o fail-fast documentado não é invocado e não há observabilidade — é um servidor que sobe bem e se comporta mal quando o ambiente muda.

### Conflitos documentais
- `env.ts` doc diz "Chama no startup do servidor para falhar rápido se algo faltar" — ninguém chama `validateEnv` no startup; a fonte de verdade é o código (não chamado); corrigir o doc ou o boot.
- `rateLimits.ts` doc justifica 600/h por "single-user localhost" — o produto é multi-conta; atualizar o comentário e reconsiderar o limite.
- `package.json` `name: "react-example"` vs nome real do produto (Organiza Hub) — renomear.
