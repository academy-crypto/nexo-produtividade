## M20 — Middleware (auth, apiGuard, errorHandler, async)

### 1. Função no produto/sistema
Camada transversal de segurança e robustez do Express: validação de sessão via token Supabase (`auth.ts`), guarda 404 JSON para rotas de API não mapeadas (`apiGuard.ts`), captura de rejeições de handlers assíncronos (`async.ts`) e tratamento global de erros sem vazar stacktrace (`errorHandler.ts`).

### 2. O que já existe
Evidência direta:
- **`middleware/auth.ts` (55 linhas):** `getAuthenticatedUserId(req)` — lê `Authorization: Bearer <token>`, chama `supabaseAdmin.auth.getUser(token)`, devolve `data.user.id`; retorna `null` se token ausente/malformado/inválido, se `supabaseAdmin` for `null`, ou em erro de rede (com `console.warn`). Comentário explícito: "Nunca confia num userId vindo do corpo da requisição — sempre valida o token."
- **`middleware/apiGuard.ts` (24):** `apiGuard(_req, res)` → `res.status(404).json({ error: 'Rota de API não encontrada.' })`.
- **`middleware/async.ts` (29):** `asyncRoute(fn)` — wrapper que encaminha rejeições para `next(err)`.
- **`middleware/errorHandler.ts` (49):** `errorHandler(err, req, res, next)` — `console.error('[server] Erro não tratado numa rota:', err)`; se `res.headersSent` retorna sem agir; senão `res.status(500).json({ error: 'Erro interno do servidor.' })`. **Contém também uma segunda definição de `asyncRoute` (L43-49), idêntica à de `async.ts`.**
- **`middleware/index.ts` (14):** barrel exporta `errorHandler`, `auth`, `apiGuard` — **não exporta `async.ts`**.
- Uso real: `server.ts` importa `{ asyncRoute, errorHandler }` do barrel e aplica `asyncRoute(...)` em todas as rotas; o 404 de `/api/*` é feito inline (server.ts:104-106), não via `apiGuard`.

### 3. Avaliação crítica
1. **Auth é chamada manualmente por handler, não como middleware de rota.** `getAuthenticatedUserId` é invocada dentro de cada controller (calendar/account/ai) em vez de um `requireAuth` aplicado por rota — padrão verboso e propenso a esquecimento (na Rodada 2 havia 4 endpoints legacy sem auth; revalidação do M21 confirma o estado atual por controller).
2. **Cada chamada a `getAuthenticatedUserId` é uma chamada de rede ao Supabase** (sem cache do token verificado, sem JWKS local). Uma tela que dispara N endpoints faz N round-trips ao auth; sem TTL, nem o access_token curto precisa de cache, mas o padrão de mercado (supabase-auth-helpers / JWT verificação local) evita a latência.
3. **`apiGuard.ts` e `async.ts` são código morto** (confirmado por grep): `apiGuard` nunca importado (server.ts usa versão inline); `async.ts` não exportado no barrel — o `asyncRoute` em uso é o duplicado dentro de `errorHandler.ts`. Duas definições da mesma função, uma morta; a guarda 404 em duas versões.
4. **`errorHandler` loga o erro inteiro sem contexto de rota.** `console.error('[server] Erro não tratado numa rota:', err)` não imprime método/path/userId/request-id; em produção não dá para correlacionar o erro com a requisição que o causou.
5. **`getAuthenticatedUserId` engole erro de rede como 401.** Se o Supabase estiver inalcançável, devolve `null` → a rota responde 401 (ou 400) em vez de 503 — o cliente trata como "sessão inválida" e pode deslogar o usuário indevidamente durante um blip de rede.
6. **Sem distinção de status:** token expirado vs token inválido vs rede — tudo vira `null`/401. Impossível o frontend distinguir "reautentique" de "tente de novo".

### 4. Comparação com o padrão do mercado/engenharia
- **OWASP A01 (broken auth):** o padrão é `requireAuth` como middleware com `req.userId` anexado e rota protegida declarativamente (`router.post('/x', requireAuth, handler)`); aqui é função manual — mesmo efeito, mais risco de esquecimento.
- **Boas práticas:** `res.headersSent` respeitado (SSE não quebra); erro genérico sem stacktrace vazando; fail-closed quando admin ausente (401 em vez de operar sem auth).
- **Faltam:** request-id/log estruturado, tratamento de 401 vs 503, caching de validação de token, centralização via middleware.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Middleware de auth declarativo por rota | Melhoria relevante | Padrão manual propenso a esquecimento |
| Distinção 401 (token) vs 503 (rede) | Melhoria relevante | Cliente desloga em blip de rede |
| Cache/validação local de token | Otimização opcional | Latência por chamada de rede |
| Contexto de rota no log de erro | Melhoria relevante | Debug em produção |

### 6. Melhorias recomendadas
1. Criar `requireAuth` middleware que chama `getAuthenticatedUserId`, anexa `req.userId` e responde 401 JSON; aplicar por rota (ou grupo) no `server.ts` — e adicionar `authRequired`/`authOptional` como opções.
2. Em `getAuthenticatedUserId`, distinguir falha de rede (devolver erro 503 via `next`) de token inválido (401) — ex.: retornar `{ userId | null, networkError: boolean }`.
3. Remover o `asyncRoute` duplicado de `errorHandler.ts`; exportar `async.ts` no barrel; usar `apiGuard` do middleware no lugar do inline do `server.ts`.
4. Enriquecer `errorHandler` com request id + método + path + duração (sem logar body/token) e manter o corpo da resposta genérico.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Distinção 401/503 | Robustez | Médio | Baixo | **Média** | Blip de rede não deve deslogar |
| requireAuth declarativo | Segurança | Médio | Médio | **Média** | Reduz esquecimento (4 endpoints legacy) |
| Unificar duplicatas (asyncRoute/apiGuard) | Higiene | Baixo | Baixo | **Média** | Código morto |
| Request id no log | Observabilidade | Médio | Baixo | **Média** | Correlação de incidente |

### 8. Veredito do módulo
**Nota: 6,5/10.** Middleware correto nos princípios (nunca confia em userId do corpo, erro genérico sem vazamento, headersSent respeitado) mas incompleto no padrão: auth manual por controller, 401/503 indistinguíveis e duas duplicatas mortas (apiGuard/async.ts) — a camada funciona, o desenho é frágil.

### Conflitos documentais
- Comentário em `errorHandler.ts` e `async.ts` dizem "Express 4 não reencaminha rejeições de handlers async" e se apresentam como a solução — verdade, mas a solução em uso é o duplicado; o arquivo `async.ts` inteiro é morto.
- `middleware/index.ts` não exporta `async.ts` — o doc/barrel contradiz a intenção de "tudo de middleware/ para imports limpos" (deixa a única função assíncrona de fora).
