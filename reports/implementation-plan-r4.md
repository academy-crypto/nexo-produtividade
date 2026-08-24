# Plano de Implementação — Rodada 4

Baseado na investigação (`reports/architecture-map-r4.md`). Ordem: isolamento multi-tenant primeiro (segurança), depois contrato de feedback.

## Achados confirmados

| ID | Achado | Severidade | Status |
|---|---|---|---|
| R4-F1 | `automation.service.ts` muta tasks por id sem `.eq('user_id')`; automation_runs sem coluna/dado user_id | Crítico (cross-tenant) | CONFIRMADO |
| R4-F2 | `statsHandler` retorna telemetria/feedback agregados sem filtro de userId | Alto (cross-tenant) | CONFIRMADO |
| R4-F3 | Contrato feedback: frontend pode enviar `{rating}` sem provider (400); `AIFeedbackRequestBody` órfão; backend sem messageId | Médio (funcional) | CONFIRMADO (nuance: frontend envia `{provider,rating}`, não `{messageId,rating}` como dizia a auditoria) |
| R4-F4 | Integração Vercel↔git: históricos desconectados, sem remote | Operacional | DOCUMENTADO |

## Lote 1 — Isolamento multi-tenant

### 1.1 `automation.service.ts`
1. Update de tasks (L99-102): `.update(mutation).eq('id', task.id)` → adicionar `.eq('user_id', userId)`.
2. Select de automation_runs (L58-64): adicionar `.eq('user_id', userId)`.
3. Insert de automation_runs (L93-95): adicionar `user_id: userId` ao payload.
- **NÃO** introduzir exigência de sessão/token — o ciclo roda autônomo via scheduler (design confirmado).

### 1.2 Migration nova (não-destrutiva, NÃO é fase_13)
`supabase_migrations/fase_14_automation_runs_user_id.sql`:
```sql
ALTER TABLE public.automation_runs
  ADD COLUMN IF NOT EXISTS user_id uuid;
CREATE INDEX IF NOT EXISTS idx_automation_runs_user_id ON public.automation_runs(user_id);
```

### 1.3 `telemetry.ts` — escopar por usuário
- `TelemetryRecord` ganha `userId: string | null`; `FeedbackRecord` ganha `userId: string | null`.
- `recordTelemetry(userId: string | null, provider, latencyMs, ok)`; `recordFeedback(userId: string | null, provider, rating)`.
- `getTelemetry(userId?)`, `getFeedback(userId?)`, `getTelemetryStats(userId?)` — filtro opcional por userId.
- Documentar: agregado global (userId null) fica para feature de admin futura.

### 1.4 `chat.ts` e `ai.controller.ts`
- `chat.ts` L163/L214: `recordTelemetry(userId, ...)` — userId vem de novo parâmetro opcional em `processChatStream` (ou do input).
- `ai.controller.ts`: `chatHandler` passa userId ao processChatStream; `statsHandler` filtra por userId (L184-186); `feedbackHandler` chama `recordFeedback(userId, ...)`.

### 1.5 Testes de isolamento (`src/__tests__/server/`)
- `automation-isolation.test.ts`:
  - Mock do supabaseAdmin capturando **argumentos** das queries (não só resultado).
  - 2 usuários com regras e tarefas → `runAutomationCycle` (ou `runAutomationForUser`) → cada mutação de tasks/insert de automation_runs/select de automation_runs inclui `user_id` correto da iteração.
  - Teste de execução autônoma: chamar `runAutomationForUser`/`runAutomationCycle` diretamente **sem** qualquer contexto HTTP/auth (prova que roda com app fechado).
- `stats-isolation.test.ts`:
  - Registrar telemetria/feedback para 2 usuários; `statsHandler` com token do usuário A → resposta não contém chamadas de B (comparar com resposta de B).

## Lote 2 — Contrato de feedback

### 2.1 Contrato compartilhado
`server/types/requests.ts` — implementar (não mais órfão):
```ts
export interface AIFeedbackRequestBody {
  messageId: string;
  rating: 'up' | 'down';
  provider?: string;
}
```

### 2.2 Backend `feedbackHandler` (ai.controller.ts L214-232)
- Validar `messageId` (string não vazia) + `rating` em ['up','down'] → 400 com mensagem clara se malformado.
- `provider` opcional → default 'unknown'.
- `recordFeedback(userId, provider ?? 'unknown', rating)` — e guardar messageId no registro.
- Caso normal → 200 `{ok: true}`.

### 2.3 Frontend `rateMessage` (useAIChat.ts L524-539)
- Enviar `{ messageId, rating, provider }` (provider pode ser undefined — backend tolera).

### 2.4 Testes (`src/__tests__/server/feedback-contract.test.ts`)
- Payload real do frontend (após correção): `{messageId, rating, provider?}` → **200**.
- Payload malformado: `{}`, `{rating:'meh'}`, sem messageId → **400 com mensagem útil** (nunca 500).

## Fase 4 — Verificação completa
- `npm run lint` (tsc --noEmit), `npm test` (107+ novos), `npm run build`, re-rodar `vercel-handler.test.ts`.

## Fase 5 — Verificação independente (sessão isolada) → `reports/independent-verification-r4.md`

## Fase 6 — Branch nova + commit + remoto + fetch + comparar + push branch nova (nunca main)
- Branch: `fix/multi-tenant-isolation-feedback-contract` (a partir de `f5d1dfc`).
- Remote: `https://github.com/academy-crypto/nexo-produtividade.git` (documentado).
- `git fetch origin` (nunca pull/push ainda); comparar com `origin/main` nos arquivos alterados.
- Push da branch nova → preview deployment Vercel. Nunca push/merge em main.

## Critérios de aceite (resumo)
1. Teste inspeciona query mockada: toda mutação/leitura de automação inclui `.eq('user_id', <userId da iteração>)`.
2. Ciclo de automação roda sem auth/HTTP (chamada direta do scheduler).
3. statsHandler: usuário A não vê dados de B (2 usuários mockados).
4. Feedback: payload real → 200; malformado → 400 claro (não 500).
5. Suíte Rodada 3 (107) continua passando + novos; typecheck e build passam.
6. Verificador independente PASS; Vercel↔git documentado; branch+commit criados; push só branch nova.
