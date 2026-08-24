# M21 - Controllers (ai, legacy, calendar, account, digest)

## 1. Funcao no produto/sistema

Os controllers são a camada HTTP do backend do Organiza Hub: recebem `Request`/`Response` do Express, extraem a identidade do usuário via `getAuthenticatedUserId` (server/middleware/auth.ts), validam superficialmente o corpo, chamam os services (`callLLM`, `processChatStream`, `semanticSearch`, services de sessão/agente/calendário/conta/briefing) e devolvem JSON ou SSE. São registrados centralmente em `server.ts` (rotas em 51–96). Cobrem cinco grupos: IA/NEXO (ai.controller.ts, 372 linhas), IA legada `/api/gemini/*` (legacy.controller.ts, 251 linhas), Google Calendar (calendar.controller.ts, 164 linhas), exclusão de conta (account.controller.ts, 30 linhas) e digest/briefing proativo (digest.controller.ts, 112 linhas). A rota `/api/auth/google-token` também vive em calendar.controller.ts. O comentário do header de cada arquivo declara o contrato: "Separa lógica HTTP (validação, SSE, error handling) dos services".

## 2. O que ja existe (evidencia direta, sem opiniao)

**Autenticação — todos os handlers checam o userId:**
- ai.controller.ts: `chatHandler` L41-42, `summarizeHandler` L122-123, `testKeyHandler` L155-156, `statsHandler` L181-182, `feedbackHandler` L215-216, `listSessionsHandler` L239-240, `createSessionHandler` L246-247, `updateSessionHandler` L253-254, `deleteSessionHandler` L261-262, `getCatalogHandler` L269-270, `listAgentsHandler` L276-277, `createAgentHandler` L283-284, `deleteAgentHandler` L290-291, `semanticSearchHandler` L304-305, `extractTasksFromNoteHandler` L326-327, `summarizeNoteHandler` L355-356.
- legacy.controller.ts: `generateReviewHandler` L100-101, `suggestTaskHandler` L135-136, `detectPatternsHandler` L162-163, `onboardingPlanHandler` L185-186.
- calendar.controller.ts: `storeGoogleTokenHandler` L26-29, `syncTaskHandler` L54-57, `unlinkTaskHandler` L96-99, `importEventsHandler` L124-127, `statusHandler` L150-153.
- digest.controller.ts: `getTodayBriefingHandler` L19-23, `aiTouchBriefingHandler` L47-51.
- Todos retornam 401 com JSON quando `userId` é nulo.

**`getAuthenticatedUserId`** (server/middleware/auth.ts L28-55): valida o token `Bearer` via `supabaseAdmin.auth.getUser(token)`; nunca confia em userId vindo do corpo; devolve `null` em token ausente, inválido ou Supabase inalcançável.

**Registro das rotas em server.ts:** todos os handlers são enrolados com `asyncRoute(...)` (server.ts L51, 56-60, 65-90, 95-96), importado do barrel `./server/middleware` (L34). `errorHandler` é importado (L34) e aplicado como middleware global após o guarda `/api` 404 (L110). Rate limiters por grupo: `aiLimiter` em `/api/gemini/` e `/api/ai/` (L45-46) + aplicado individualmente em semantic-search (L70), extract-tasks (L73), summarize-note (L74), ai-touch (L96); `calendarLimiter` em todas as rotas de calendar (L56-60) e digest/today (L95); `accountDeleteLimiter` em /api/account/delete (L51).

**Validação manual inline:** chat exige `messages.length > 0` (L55-56); summarize idem (L128-130); testKey exige `apiKey` (L164-166); feedback valida `rating ∈ {up, down}` (L221-223); semanticSearch exige `query` + `items` array (L309-311); extractTasks/summarizeNote exigem `text` (L331-333, L360-362); legacy exige `title` (suggest-task L141-143) e `area` (onboarding-plan L191-193); calendar exige `taskId/title/dueDate` (L66-68) e `taskId` (L102-104); storeGoogleToken exige `refreshToken` (L32-34); digest valida `todayStr` com regex (L26-28, L60-61).

**Sanitização forte no onboarding-plan:** legacy.controller.ts L210-243 aplica enum fallback (VALID_PRIORITIES/VALID_CATEGORIES/VALID_TIMEFRAMES), regex de data, cap de 5 tarefas e 5 marcos, filtro de vazios — com comentário explícito do porquê (L204-209).

**Rate limit por IP:** rateLimits.ts usa `rateLimit` do express-rate-limit sem customizar o keyGenerator (L18-24, L31-37, L48-54) — padrão é por `req.ip`.

**Idempotência parcial:** `syncTaskHandler` — se já sincronizado, o service retorna `result.eventId` existente e o controller responde 200 (calendar.controller.ts L77-84); não duplica evento. `unlinkTaskHandler` idem (L106-112).

**Conflitos documentais:** calendar.controller.ts importa `getAuthenticatedUserId, isSupabaseAdminAvailable` de `../services/auth.service` (L14), enquanto digest.controller.ts e ai.controller.ts importam `getAuthenticatedUserId` de `../middleware/auth` (digest L8, ai L15). Dois caminhos de import para o mesmo conceito; é necessário verificar se services/auth.service reexporta o mesmo middleware (informação insuficiente — services/auth.service.ts não foi auditada neste módulo).

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **4 endpoints legacy SEM auth (Rodada 2: [RESOLVIDO]).** Os 4 handlers (generateReview L100, suggestTask L135, detectPatterns L162, onboardingPlan L185) agora chamam `getAuthenticatedUserId` e respondem 401. Antes podiam queimar tokens LLM anonimamente.

2. **aiTouchBriefingHandler aceitava briefing sem auth quando corpo fornecido (Rodada 2: [RESOLVIDO]).** A verificação de sessão (digest.controller.ts L47-51) agora acontece ANTES de processar `briefing` do corpo; o próprio código documenta a correção no comentário L44-46 ("S2 (auditoria Rodada 2): auth obrigatório em todos os caminhos").

3. **asyncRoute jamais usado (Rodada 2: [RESOLVIDO]).** server.ts importa `asyncRoute` (L34) e o aplica na REGISTRAÇÃO de cada rota (L51, 56-60, 65-90, 95-96); a definição (errorHandler.ts L43-49) faz `.catch(next)`, então rejeições de handlers async chegam ao errorHandler global em vez de deixar o request preso.

4. **errorHandler nunca importado (Rodada 2: [RESOLVIDO]).** server.ts importa o barrel `./server/middleware` (L34) e usa `app.use(errorHandler)` (L110) — não mais handler inline. O errorHandler (errorHandler.ts L19-35) respeita `res.headersSent` (importante para SSE já iniciado no chat).

5. **deleteAccountHandler extrai token manualmente (Rodada 2: [ALTERADO] — parcialmente justificado).** account.controller.ts L11-12 extrai o token do header `Authorization` manualmente e o passa para `deleteAccountService(token)` (L19) — não usa `getAuthenticatedUserId`. Diferente dos demais controllers; verifica-se que o service precisa do token JWT cru (não só do userId) para operações admin, mas o padrão de auth fica duplicado e a rota é protegida por rate limit próprio. Não é mais um bypass de auth, mas é inconsistência arquitetural.

6. **validateEnv não valida LLM keys (Rodada 2: [PERSISTE]).** env.ts L42-54 só valida `VITE_SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`. `GROQ_API_KEY` e `GEMINI_API_KEY` (L23-24) não estão na lista `required` — o servidor inicia mesmo sem nenhuma chave LLM configurada, e os endpoints de IA falham em runtime (ou usam chave do usuário) em vez de falhar rápido no startup.

7. **Rate limits por IP, não por usuário (Rodada 2: [PERSISTE]).** Nenhum limiter customiza `keyGenerator` (rateLimits.ts L18-24, L31-37, L48-54). Atrás de NAT/proxy todos os usuários dividem o mesmo bucket; um único usuário autenticado pode consumir o orçamento de 30 req/10min de todos (aiLimiter L18-24). E o `chatHandler` (rota mais cara, streaming LLM) NÃO tem `aiLimiter` na rota (server.ts L67) — só o prefixo `/api/ai/` tem, mas note: o prefixo cobre `/api/ai/chat`? Sim — `app.use('/api/ai/', aiLimiter)` (L46) aplica a TODAS as rotas sob `/api/ai/`, incluindo chat, summarize, test-key, stats, feedback, sessions, catalog, agents. Ou seja, o limiter cobre, mas é por IP e o limite de 30/10min é compartilhado entre TODOS os endpoints `/api/ai/*` — um usuário que faz 30 chamadas de chat em 10 min bloqueia summarize/test-key/sessions de todos os IPs no mesmo bucket.

8. **Validação de entrada é manual e não-schematizada.** Nenhum controller usa schema library (zod/ajv/celebrate). Cada handler valida campo a campo com `if`. Isso gera: (a) tipos `AIChatRequestBody` importados mas o corpo é usado como `any` em `processChatStream` (ai.controller.ts L77 `context: context as any`); (b) `summarizeHandler` monta prompt a partir de `m.content` sem limitar tamanho (L132-134); (c) `semanticSearchHandler` aceita `items` de tamanho arbitrário (L308-313) sob o limite global de 2mb (server.ts L43) — sem cap por endpoint.

9. **Erro do LLM vaza mensagem bruta para o cliente.** Padrão `error instanceof Error ? error.message : 'Internal Server Error'` devolve a mensagem de erro do provider (que pode conter detalhes de configuração, chaves parciais ou respostas do provider) — em `chatHandler` via SSE `event: error` (ai.controller.ts L101-104), e nos demais via 500 JSON (L138-142, L171-173, L227-231, L314-318, L348-351, L368-371; legacy L123-127, L150-154, L173-177, L246-250; digest L107-111). `testKeyHandler` ainda engole o erro e devolve `{ ok: false, error: err.message }` com status 200 (ai.controller.ts L171-173) — semanticamente errado (falha de validação não é 200).

10. **stats/feedback são globais, não por usuário.** `statsHandler` chama `getTelemetryStats()`, `getTelemetry()`, `getFeedback()` sem filtro de userId (ai.controller.ts L184-186) — qualquer usuário autenticado vê estatísticas agregadas de TODOS os usuários. Não há vazamento de PII direto (contagens), mas expõe métricas de uso global.

11. **importEventsHandler engole erro e devolve 200 com lista vazia.** calendar.controller.ts L136-138: qualquer falha vira `res.json({ events: [] })` com status 200 — o frontend não consegue distinguir "não há eventos" de "a integração falhou". Contrato de erro mascarado.

12. **SSE do chat: headers enviados antes da validação profunda.** `chatHandler` chama `res.writeHead(200, ...)` (L59-64) antes de saber se `processChatStream` vai funcionar; erros são comunicados via `event: error` com status HTTP já 200 (L104). Aceitável para SSE, mas erros de validação de corpo (400) são retornados antes do writeHead (L55-57) — correto.

13. **accountDeleteLimiter aplicado apenas à rota de delete, não a outras ações destrutivas.** account.controller.ts delete (server.ts L51) — ok; mas não há rate limit em `/api/ai/agents/:id` DELETE nem `/api/ai/sessions/:id` DELETE (server.ts L79-80, L84), que caem no `aiLimiter` de prefixo de 30/10min (por IP).

## 4. Comparacao com o padrao do mercado (OWASP Top 10, praticas REST, Express patterns)

- **OWASP A01 (Broken Access Control):** parcialmente tratado — toda rota verifica userId; mas `statsHandler` expõe métricas globais de todos os usuários a qualquer autenticado (dados de outro tenant). Endpoints de sessão/agente passam `userId` aos services com filtro `.eq('user_id', userId)` (session.service.ts L100-101) — o controller não assume RLS do lado do cliente; a checagem é no service. Correto.
- **OWASP A02 (Cryptographic Failures) / A05 (Security Misconfiguration):** chaves de API (`userApiKey`) são aceitas no corpo de chat/summarize/test-key/legacy/digest (ex.: ai.controller.ts L47-49) e usadas apenas em memória em `callLLM`; não são retornadas no corpo de resposta — ok. Porém o padrão de "trazer sua própria chave" via corpo amplia superfície: sem HTTPS obrigatório e sem key rotation do lado do servidor (informação insuficiente sobre TLS).
- **OWASP A09 (Security Logging and Monitoring):** `console.error` em todos os catches (ex.: ai.controller.ts L103, L140) com o objeto `error` completo no log do servidor; mensagem sanitizada vai ao cliente — divisão correta. Mas a mensagem bruta `err.message` que vai ao cliente NÃO é sanitizada (item 9).
- **REST/HTTP semantics:** `testKeyHandler` devolve falha com 200 (ai.controller.ts L171-173) — viola semântica de status; `importEventsHandler` mascara erro com 200 (calendar L136-138); `deleteAgentHandler` usa 500 para "falha ao excluir" (ai.controller.ts L295) quando 404 seria mais preciso — status codes imprecisos em 3 pontos.
- **Express patterns:** `asyncRoute` agora é aplicado consistentemente na camada de registro (padrão correto de Express 4); `errorHandler` global com `res.headersSent` guard é o padrão de mercado. Controllers ainda fazem try/catch local redundante (o wrapper já entrega rejeições ao errorHandler), duplicando o tratamento de erro — aceitável, mas inconsistente com o intent do middleware.
- **Validação:** mercado usa schema-first (zod/joi/ajv) antes de tocar o banco; aqui é manual inline — atrás do padrão para uma API com 25+ endpoints.
- **Rate limiting:** OWASP A04 (Insecure Design)/DoS: express-rate-limit por IP com janela curta e sem key por usuário — prática inferior ao padrão (limiter por identidade autenticada + Redis para multi-instância). `chatHandler` é o endpoint mais caro (streaming LLM) e está no bucket de 30/10min compartilhado com todos os endpoints `/api/ai/*`.

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Sem schema de validação de entrada (zod/ajv) em nenhum controller | Errado | Campos `any` (ai.controller.ts L77), prompts montados sem caps, `items` sem limite por endpoint; erros de forma só aparecem em runtime |
| Rate limit por IP, não por usuário | Errado | Buckets compartilhados atrás de NAT; um usuário consome o orçamento de todos; limiter de 30/10min cobre todos os /api/ai/* juntos |
| validateEnv não valida LLM keys (GROQ/GEMINI) | Errado | Startup "ok" com zero chaves LLM; endpoints de IA falham em runtime sem fail-fast |
| statsHandler expõe telemetria global (não filtrada por userId) | Errado | Vazamento entre tenants de métricas de uso; viola isolamento por usuário |
| testKeyHandler devolve falha com status 200 | Errado | Semântica HTTP quebrada; clientes não distinguem sucesso de falha sem inspecionar corpo |
| importEventsHandler mascara erro com 200 + lista vazia | Incompleto | Frontend não detecta falha de integração; troubleshooting cego |
| Mensagem de erro bruta do provider vazada ao cliente (SSE e 500) | Errado | Pode expor detalhes de infra/config; OWASP A05 (exposure) — deveria logar internamente e devolver genérico |
| Sem idempotency key em endpoints que criam/disparam (createSession, createAgent, chat, summarize, test-key) | Incompleto | Chamada dupla (retry de rede/cliente) duplica sessões, agentes e queima tokens LLM |
| Sem caps por endpoint em corpos grandes (semantic-search items, summarize messages) | Incompleto | Sob limite global de 2mb (server.ts L43) mas sem cap por rota; custo LLM proporcional ao corpo |
| auth duplicado em account.controller (token manual vs getAuthenticatedUserId) | Atras-do-mercado | Dois padrões de auth no mesmo código; manutenção e auditoria mais caras |
| Sem schema/contrato de tipos compartilhado entre backend e frontend para respostas (ex.: goal/tasks do onboarding-plan) | Atras-do-mercado | Contratos implícitos; quebras silenciosas quando o LLM muda forma de resposta |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Schema-first validation (zod ou ajv)**: criar `server/schemas/*.ts` (ex.: `chatSchema`, `summarizeSchema`, `feedbackSchema`, `calendarSyncSchema`, `onboardingPlanSchema`) e validar em cada handler antes de tocar o banco/LLM; devolver 400 com erros estruturados.
2. **Rate limit por usuário + janela por endpoint**: customizar `keyGenerator` do express-rate-limit para usar `req.userId` quando autenticado (com fallback por IP); separar buckets para `/api/ai/chat` (mais restritivo, ex.: 10/10min) e demais endpoints (ex.: 60/10min), em vez de um bucket único de 30.
3. **validateEnv**: incluir `GROQ_API_KEY`/`GEMINI_API_KEY` na lista `required` (env.ts L43-46) — ou ao menos avisar (warn) no startup quando nenhuma chave LLM estiver configurada.
4. **Escopar stats/feedback por usuário**: `statsHandler` deve filtrar por `userId` (telemetria por usuário), com flag de admin para agregado global.
5. **Sanitizar erro ao cliente**: manter log interno completo (`console.error`), devolver `{ error: 'Internal Server Error' }` genérico ao cliente; em `testKeyHandler`, devolver 400/502 em vez de 200 com `ok:false` e nunca repassar `err.message`.
6. **importEventsHandler**: devolver 500 com `{ error }` em falha (ou 200 com flag `{ events: [], degraded: true }`) para o frontend diferenciar vazio de erro.
7. **Unificar auth do account.controller**: usar `getAuthenticatedUserId` para validar a sessão; passar o token ao service apenas se o fluxo admin exigir — padroniza com os demais controllers.
8. **Idempotency**: aceitar `Idempotency-Key` (header) em `createSession`/`createAgent`/`chat` e persistir resposta por chave; documentar retry-safe em legacy.
9. **Caps por endpoint**: limite explícito de `items` (ex.: 100) no semantic-search e de mensagens/caracteres no summarize antes de montar o prompt.
10. **Limitar clientDisconnected/backpressure no SSE**: chatHandler já marca `clientDisconnected` (ai.controller.ts L70-71); adicionar `res.on('error')` e timeout de inatividade para liberar recursos de streams órfãos.

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Rate limit por usuário + bucket separado p/ /api/ai/chat | Segurança | Alto | Baixo | P0 | Endpoint LLM mais caro protegido só por IP compartilhado; risco de abuso/DoS e bloqueio coletivo |
| Escopar stats/feedback por userId | Segurança | Alto | Baixo | P0 | Vazamento de métricas entre usuários (OWASP A01) |
| Sanitizar erro ao cliente (SSE + 500) | Segurança | Alto | Baixo | P0 | `err.message` do provider pode expor config; hoje vai cru em chat/summarize/legacy/digest |
| testKeyHandler: status code correto | Correção | Médio | Baixo | P1 | Semântica HTTP 200-enquanto-falha engana clientes |
| importEventsHandler: não mascarar erro | Correção | Médio | Baixo | P1 | Falha de integração invisível ao usuário |
| Schema-first validation (zod) | Robustez | Médio | Médio | P1 | Elimina `any`, prompts sem cap e erros de forma em runtime |
| validateEnv com LLM keys | Operacional | Médio | Baixo | P1 | Fail-fast no startup evita runtime errors surpresa |
| Unificar auth em account.controller | Manutenção | Baixo | Baixo | P2 | Dois padrões de auth; risco de regressão |
| Idempotency keys em create/chat | Robustez | Médio | Alto | P2 | Retries duplicam sessões/agentes e queimam tokens |
| Caps por endpoint (semantic-search, summarize) | Custo | Médio | Baixo | P2 | Limita custo LLM proporcional ao corpo |

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 7.0/10** — A Rodada 2 corrigiu os 4 problemas críticos de autenticação (legacy sem auth, ai-touch sem auth, asyncRoute e errorHandler agora efetivos), e o padrão de auth por handler com `getAuthenticatedUserId` está consistente e correto; o que rebaixa a nota são os problemas estruturais que persistem: rate limiting por IP (não por usuário) num endpoint LLM de streaming caro, telemetria global exposta a qualquer usuário, erros brutos do provider vazando ao cliente, validação de entrada manual sem schema e `validateEnv` que ignora as chaves LLM — problemas de segurança/custo que independem do bom trabalho de sanitização já feito no onboarding-plan.

### Conflitos documentais (subsecao final)

- **Import de auth em dois caminhos:** calendar.controller.ts L14 importa `getAuthenticatedUserId, isSupabaseAdminAvailable` de `../services/auth.service`, enquanto ai.controller.ts L15 e digest.controller.ts L8 importam `getAuthenticatedUserId` de `../middleware/auth`. Não confirmado se `services/auth.service` reexporta o mesmo middleware ou tem implementação própria — informação insuficiente (services/auth.service.ts não auditado neste módulo).
- **Comentário "validation sets (movidos de server.ts)"** em legacy.controller.ts L64-66: declara que a validação foi movida do server.ts para o controller, mas `VALID_PRIORITIES`/`VALID_CATEGORIES`/`VALID_TIMEFRAMES` são usados APENAS no onboarding-plan (L223-238); generate-review, suggest-task e detect-patterns não aplicam esses sets — a validação não é uniforme entre os 4 legacy.
- **Rodada 2 item (5):** o item de revalidação dizia "deleteAccountHandler extrai token manualmente em vez de getAuthenticatedUserId" — o código atual mantém a extração manual (account.controller.ts L11-12), classificado [ALTERADO] porque a rota agora é protegida por `accountDeleteLimiter` + `asyncRoute` (server.ts L51) e o fluxo não é mais um bypass de auth; a divergência é arquitetural, não de segurança. Para classificação definitiva, verificar se `deleteAccountService` precisa do token JWT cru (informação insuficiente — account.service.ts não auditado).
- **statsHandler vs comentário de arquivo:** o header de ai.controller.ts L10 declara "Separa lógica HTTP dos services", mas statsHandler chama 3 services de telemetria sem filtrar por usuário — o comentário não documenta que a telemetria é global.
