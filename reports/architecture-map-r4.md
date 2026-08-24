# Mapa de Arquitetura — Rodada 4 (Isolamento Multi-Tenant + Contrato de API)

Investigação realizada com leitura direta do código (sem alterações).

## F1. `automation.service.ts` — isolamento multi-tenant (CONFIRMADO)

Arquivo: `server/services/automation.service.ts` (156 linhas). Fluxo:
- `runAutomationCycle()` (L126-155): itera usuários com regras ativas (`automation_rules.user_id`, L134-141) e chama `runAutomationForUser(userId, todayStr)` por usuário — **sem nenhuma sessão HTTP/token** (scheduler autônomo).
- `runAutomationForUser(userId, todayStr)` (L12-124): carrega regras e tarefas **do usuário da iteração** e aplica mutações.

Análise query por query (evidência real):

| Linha | Tabela | Operação | Filtro user_id? | Veredito |
|---|---|---|---|---|
| L15-19 | automation_rules | SELECT | ✅ `.eq('user_id', userId)` | Correto |
| L23-27 | tasks | SELECT | ✅ `.eq('user_id', userId)` | Correto |
| L58-64 | automation_runs | SELECT (idempotência) | ❌ filtra por `rule_id`/`task_id`/`run_date`, sem user_id | **FALHA — escopo indireto via rule_id** |
| L93-95 | automation_runs | INSERT (idempotência) | ❌ sem `user_id` no payload (tabela não tem coluna) | **FALHA — dado órfão sem dono** |
| L99-102 | tasks | UPDATE | ❌ `.eq('id', task.id)` **sem `.eq('user_id', userId)`** | **FALHA CRÍTICA — mutação por id sem tenant** |
| L109-116 | activity_log | INSERT | ✅ `user_id: userId` | Correto |

**Conclusão:** o risco real é a mutação em `tasks` (L99-102): atualiza por `id` sem revalidar `user_id` — se um `task.id` vazar da iteração errada, a mutação atinge tarefa de outro usuário. `automation_runs` não tem coluna `user_id` (migration fase_12_1 cria a tabela sem ela; RLS usa JOIN com automation_rules, L38-56). Correção: (a) adicionar `.eq('user_id', userId)` no update de tasks; (b) adicionar coluna `user_id` em `automation_runs` (migration nova, não-destrutiva) e incluir `user_id` no insert/select. **NÃO** introduzir exigência de sessão/token — o ciclo roda autônomo por design (confirmado L126-155).

## F2. `statsHandler` — telemetria cross-tenant (CONFIRMADO, com nuance)

Arquivo: `server/controllers/ai.controller.ts` L180-203 + `server/services/ai/telemetry.ts` (97 linhas).

- `statsHandler` exige usuário autenticado (L181-182, 401 sem token) — **correto**, é endpoint HTTP de usuário logado.
- PORÉM: retorna `getTelemetryStats()`, `getTelemetry()`, `getFeedback()` **sem filtrar por userId** (L184-186).
- `telemetry.ts`: registros **não têm userId** (`TelemetryRecord = {provider, latencyMs, ok, ts}` L21-26; `FeedbackRecord = {provider, rating, ts}` L28-32). São buffers **globais do processo** (L38-40). `recordTelemetry` é chamado em `chat.ts` L163/L214 sem userId; `recordFeedback` em `ai.controller.ts` L225 sem userId.
- Comentário de design (L12-15): "telemetria agregada para decisões de modelo/limites, não auditoria por usuário".

**Conclusão:** CONFIRMADO que qualquer usuário autenticado vê métricas agregadas de todos (contagens por provider, feedback global). Não há PII direto (só contagens/latência/rating), mas viola isolamento de tenant. Decisão do usuário nesta rodada: escopar por `userId` do token (o endpoint é HTTP de usuário logado — diferente da automação) **ou** documentar decisão de agregado. Decisão tomada: **escopar por userId** — adicionar `userId` aos registros de telemetria/feedback, filtrar no statsHandler, e documentar que agregado global (sem usuário) fica para feature de admin futura.

## F3. Contrato de feedback — DIVERGÊNCIA CONFIRMADA (com nuance importante)

Evidência real dos DOIS lados:

**Frontend** (`src/hooks/useAIChat.ts` L524-539, `rateMessage`):
```ts
const provider = messages.find(m => m.id === messageId)?.provider;
fetch('/api/ai/feedback', { method: 'POST', body: JSON.stringify({ provider, rating }) });
```
→ envia `{provider, rating}`. **Se `provider` for `undefined`** (mensagem de erro L394-400, histórico sem provider persistido, mensagem antiga), `JSON.stringify` omite a chave → body vira `{"rating":"up"}` → backend valida `!provider` → **400**.

**Backend** (`server/controllers/ai.controller.ts` L214-232):
```ts
const { provider, rating } = req.body as FeedbackRequestBody;
if (!provider || !rating || !['up','down'].includes(rating)) {
  return res.status(400).json({ error: 'Provider and rating (up|down) are required.' });
}
```
→ exige `provider` obrigatório + `rating` up|down.

**Tipo declarado vs real:** `AIFeedbackRequestBody` em `server/types/requests.ts` L108-112 declara `{messageId, rating, conversationId?}` — **órfão** (nenhum import; o controller usa `FeedbackRequestBody` inline L209-212). A auditoria da Rodada 3 registrou "frontend envia `{messageId, rating}`" — **isso está desatualizado**: o frontend atual envia `{provider, rating}`; o `messageId` só é usado localmente para buscar o provider.

**Conclusão:** a divergência real é: (1) `provider` pode ser `undefined` no frontend → 400 sempre nesses casos; (2) contrato sem `messageId` no backend, apesar do tipo declarado; (3) `AIFeedbackRequestBody` órfão. Correção: contrato compartilhado `{messageId, rating, provider?}` (messageId obrigatório — o frontend TEM ele; provider opcional default 'unknown'); validação explícita 400 com mensagem clara; caso normal 200. Frontend passa a enviar `{messageId, rating, provider}`.

## F4. Integração Vercel ↔ git (documentado em `reports/deploy-integration-check.md`)

- Históricos desconectados: `f5d1dfc` é raiz local (385 arquivos); GitHub real tem histórico próprio de ~7 dias atrás.
- Sem remote configurado; URL documentada: `https://github.com/academy-crypto/nexo-produtividade.git` (doc/COMANDOS_RAPIDOS.md:72,198).
- Estratégia: fetch-only → comparar → push só branch nova → nunca main.

## Mapa de impacto das correções

| Arquivo | Mudança | Riscos de quebra |
|---|---|---|
| `server/services/automation.service.ts` | `.eq('user_id')` no update tasks; user_id no insert/select automation_runs | Nenhum — só restringe mais; idempotência preservada (UNIQUE rule_id+task_id+run_date) |
| `supabase_migrations/fase_14_...sql` | ADD COLUMN user_id em automation_runs | Não-destrutiva; RLS existente continua (JOIN automation_rules) |
| `server/services/ai/telemetry.ts` | Registros ganham userId; getters aceitam filtro userId | Assinaturas mudam → atualizar callers (chat.ts, ai.controller.ts) |
| `server/services/ai/chat.ts` | recordTelemetry(userId, ...) — userId vem do handler | Assinatura interna; um caller |
| `server/controllers/ai.controller.ts` | statsHandler filtra por userId; feedbackHandler valida messageId+rating+provider? | Contrato muda: frontend precisa enviar messageId |
| `server/types/requests.ts` | AIFeedbackRequestBody implementado `{messageId, rating, provider?}` | Deixa de ser órfão |
| `src/hooks/useAIChat.ts` | rateMessage envia `{messageId, rating, provider}` | Alinhado ao backend |
| Testes novos | 3 arquivos (automation-isolation, stats-isolation, feedback-contract) | — |
| `src/__tests__/server/vercel-handler.test.ts` | Rever se /api/ai/stats ainda responde 401 (sim, statsHandler mantém auth) | Sem mudança necessária |
