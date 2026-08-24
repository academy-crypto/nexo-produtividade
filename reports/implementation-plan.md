# Plano de Implementação — Loop de Correção (Fase 2)

## Achados consolidados (Fase 1)

| # | Achado | Status após investigação | Prioridade |
|---|---|---|---|
| A1 | Handler Vercel quebrado (`handler is not a function`) | **CONFIRMADO** — dist/server.cjs termina em `startServer()`, sem exports | **P0** |
| A2 | `parentTaskId` nunca persistido | **CONFIRMADO** — sem coluna no banco, sem mapeamento no repository (load L164-178 e upsert L339-359) | **P1** |
| A3 | Triplo-drop de campos no Kanban | **NÃO CONFIRMADO** — `updateTaskStatus` (useDataHandlers:143-149) e `toggleTaskStatus` (L109-141) usam spread `{...t, status}` que preserva todos os campos | **CANCELADO** (documentado) |
| A4 | `middleware/async.ts` código morto | **CONFIRMADO** — barrel index.ts não re-exporta; nenhum import; função duplicada em errorHandler.ts (viva) | **P1** |
| A5 | `AIReviewFlow.tsx` sem uso | **CONFIRMADO como não-importado**, mas **intenção documentada** em doc/README.md e doc/PLANO_IMPLEMENTACAO_ASSISTENTE_IA.md | **PRESERVAR** (decisão documentada) |
| A6 | `src/h` órfão | **CONFIRMADO** — 13KB, gitignorado (`/src/h`), cópia de useCommandPalette | **P1** (remover) |

## Ordem de implementação (prioridade obrigatória do prompt)

1. **Lote 1 — Deploy Vercel (A1):** separar `createApp()`/`startServer()`, exportar `app`, guard `process.env.VERCEL`, atualizar `api/server.js`, build, teste de invocação real.
2. **Lote 2 — Persistência parentTaskId (A2):** migration `fase_13`, mapear load+upsert no core.repository, teste de round-trip.
3. **Lote 3 — Código morto (A4, A6):** remover `server/middleware/async.ts` e `src/h`; documentar preservação de `AIReviewFlow.tsx`. (A3 cancelado com justificativa.)
4. **Lote 4 — Testes completos:** rodar suíte vitest existente + typecheck (`tsc --noEmit`) + build completo + novos testes.
5. **Lote 5 — Verificação independente** (sessão isolada).

## Lote 1 — Deploy (detalhe técnico)

### server.ts
```typescript
// Manter no top-level (sem listen):
export const app = express();
// ... rotas existentes ...
app.use('/api', (_req, res) => { res.status(404).json({ error: 'Rota de API não encontrada.' }); });   // mover do startServer
app.use(errorHandler);                                                                            // mover do startServer
process.on('unhandledRejection', ...);                                                             // mover do startServer

export async function startServer() {
  // Vite (dev) / static+catch-all (prod)
  startNotificationScheduler();
  app.listen(Number(PORT), '0.0.0.0', ...);
}

if (!process.env.VERCEL) { startServer(); }   // auto-start só fora do serverless
```

### api/server.js
```javascript
const path = require('path');
const { app } = require(path.join(__dirname, '../dist/server.cjs'));
module.exports = (req, res) => { app(req, res); };
```

### Teste (novo arquivo `scripts/test-vercel-handler.cjs` ou vitest em `src/__tests__/server`)
- **Teste 1 — handler é função e responde:** montar `req`/`res` mocks (ou usar `node:http`), chamar o handler com `GET /api/ai/stats` SEM token → esperar 401 `{ error: 'Unauthorized' }` (determinístico, sem rede).
- **Teste 2 — listen NÃO chamado no import:** espionar `app.listen` (mock) antes de importar o módulo compilado e verificar que não foi invocado; só é invocado quando `startServer()` é chamado explicitamente.
- **Teste 3 — rota desconhecida:** `GET /api/nao-existe` → 404 JSON `{ error: 'Rota de API não encontrada.' }` (valida o guard de API exportado).

## Lote 2 — Persistência parentTaskId (detalhe técnico)

### Nova migration `supabase_migrations/fase_13_add_parent_task_id.sql`
```sql
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS parent_task_id text;
```

### core.repository.ts
- **load (L164-178):** adicionar `parentTaskId: t.parent_task_id || undefined,`
- **upsert (L339-359):** adicionar `parent_task_id: t.parentTaskId || null,`

### Teste
- Round-trip: criar Task com `parentTaskId`, simular upsert/load (mock do supabase ou teste de mapeamento puro), verificar que o campo sobrevive.

## Lote 3 — Código morto (detalhe técnico)
- Remover `server/middleware/async.ts` (arquivo)
- Remover `src/h` (arquivo)
- **Preservar** `src/components/AIReviewFlow.tsx` — documentar decisão em reports/dead-code-cleanup.md (já feito)
- Verificar que `tsc --noEmit` continua passando após remoção

## Critérios de aceite (do prompt)
1. Handler Vercel é função válida E responde corretamente a chamada real simulada (status+corpo)
2. Importação serverless NÃO chama `app.listen()`
3. Modo local continua funcionando (`tsx server.ts` / `node dist/server.cjs`)
4. Build produz artefatos necessários (dist/assets + dist/server.cjs com exports)
5. `parentTaskId` preservado de ponta a ponta (types → repository → banco → repository → types)
6. Campos do Kanban preservados (verificado: spread operator; teste de regressão)
7. Código morto removido ou justificado (async.ts removido; AIReviewFlow justificado; src/h removido)
8. Testes unitários passam (vitest)
9. Testes de integração passam (novos testes do handler)
10. Typecheck passa (`tsc --noEmit`)
11. Lint passa (npm run lint = tsc --noEmit — mesmo comando)
12. Verificador independente retorna PASS
13. Risco residual documentado
14. Branch + commit criados na Fase 6

## Riscos
| Risco | Mitigação |
|---|---|
| Quebrar modo dev ao mover middleware | Mesma ordem de registro; testar com `tsx server.ts` boot |
| Build CJS não exportar `app` corretamente | Verificar `module.exports.app` no bundle após build |
| Teste do handler depender de rede | Usar rota 401 determinística (sem token → sem chamada Supabase) |
| Migration nova sem teste em DB real | Teste unitário de mapeamento; migration ADD COLUMN não-destrutiva |
