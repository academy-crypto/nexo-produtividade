# Mapa de Arquitetura e Impacto

## 1. Estrutura do projeto
```
/
├── api/server.js          → wrapper Vercel (require dist/server.cjs, espera handler)
├── server.ts              → entry point Express (app, rotas, startServer)
├── server/
│   ├── config/            → env.ts, rateLimits.ts, supabase.ts
│   ├── controllers/       → ai, legacy, calendar, account, digest
│   ├── middleware/
│   │   ├── async.ts       → asyncRoute (NUNCA importado — código morto)
│   │   ├── errorHandler.ts → errorHandler + asyncRoute (duplicata, USADO via barrel)
│   │   ├── auth.ts        → getAuthenticatedUserId
│   │   ├── apiGuard.ts    → 404 JSON (NUNCA importado — código morto)
│   │   └── index.ts       → barrel: export * from errorHandler, auth, apiGuard
│   ├── services/          → account, agent, auth, automation, calendar, notification, scheduler, session
│   │   └── ai/            → chat, context, extractors, prompts, semanticSearch, telemetry
│   └── integrations/      → llm/ (router, providers, filters, streaming), google/ (calendar)
├── src/
│   ├── components/        → React components (KanbanView, TasksView, AIReviewFlow, etc.)
│   ├── data/repositories/ → core, preferences, activity, attachments, automations, account, calendar, ai-*
│   ├── hooks/             → useDataHandlers, useAIChat, useAppAuth, etc.
│   └── types.ts           → interfaces Task, Goal, Habit, etc.
├── dist/
│   └── server.cjs         → CJS bundle de server.ts (sem exports — termina em startServer())
├── supabase_migrations/   → 17 migrations SQL
├── scripts/               → verify-deploy.cjs, setup-git.cjs
├── vite.config.ts         → Vite config + vitest config (test env: node, include: src/**/__tests__/**/*.test.ts)
├── tsconfig.json          → ESNext, bundler resolution, noEmit (lint only)
├── vercel.json            → rewrites: /api/(.*) → /api/server, /(.*) → /$1
├── package.json           → type: module, build: vite + esbuild CJS, test: vitest, lint: tsc --noEmit
├── .gitignore             → .env, dist, node_modules, /src/h
├── .vercelignore          → (não lido, mas existe)
└── reports/               → (criado nesta sessão)
```

## 2. Cadeia de build e deploy
- **Dev:** `tsx server.ts` (executa TS diretamente com tsx)
- **Build:** `vite build` (frontend → dist/) + `esbuild server.ts --bundle --platform=node --format=cjs --packages=external --outfile=dist/server.cjs`
- **Start:** `node dist/server.cjs` (executa o bundle — chama startServer() → app.listen)
- **Vercel deploy:** `vercel-build` = `npm run build`; Vercel usa `api/server.js` como serverless function
- **Test:** `vitest run` (config in vite.config.ts: environment=node, include=src/**/__tests__/*.test.ts)
- **Lint:** `tsc --noEmit` (typecheck, não gera arquivos)

## 3. Fluxo de inicialização do servidor (diagrama)
```
server.ts (ECMAScript module, "type": "module")
│
├── import 'dotenv/config'           ← side-effect: carrega .env
├── import WebSocket from 'ws'       ← side-effect: globalThis.WebSocket = ...
├── import express, controllers, config, middleware
│
├── const app = express()            ← Express app criado (L40)
├── app.use(express.json, limiters)  ← middlewares (L43-46)
├── app.use('/api/ai/*', rotas)      ← todas as rotas EXCETO fallback 404 (L51-96)
│
└── async function startServer() {   ← definido (L102), chamado no top-level (L143)
    └── app.use('/api', 404 guard)   ← inline (L104-106)
    └── app.use(errorHandler)        ← importado do barrel (L110)
    └── process.on('unhandledRejection')  ← L112-114
    └── if (dev) vite.middlewares    ← L116-121
    └── else { express.static('dist') + catch-all SPA }  ← L122-134
    └── startNotificationScheduler() ← L136
    └── app.listen(PORT, '0.0.0.0')  ← L138-140
    }
}

**Problema:** Nada é exportado. O CJS bundle termina em `startServer();` sem `module.exports`.
```

## 4. Middleware e exports
| Arquivo | Exporta | Importado onde? | Vivo? |
|---|---|---|---|
| `async.ts` | `asyncRoute` | NUNCA importado (barrel index.ts não re-exporta) | **MORTO** |
| `errorHandler.ts` | `errorHandler`, `asyncRoute` | Barrel re-exporta ambos; server.ts importa `asyncRoute` e `errorHandler` do barrel | **VIVO** (asyncRoute duplicado) |
| `auth.ts` | `getAuthenticatedUserId` | Controllers (importam diretamente ou via barrel) | **VIVO** |
| `apiGuard.ts` | `apiGuard` | NUNCA importado (server.ts usa inline) | **MORTO** |
| `index.ts` | `* from errorHandler, auth, apiGuard` | server.ts | **VIVO** |

## 5. Mapa de impacto por correção

### A — Deploy Vercel (createApp/startServer)
- **Arquivos afetados:** `server.ts` (refatorar), `api/server.js` (atualizar wrapper), `dist/server.cjs` (rebuild)
- **Relações:** server.ts → build → dist/server.cjs → api/server.js require → Vercel
- **Riscos:** quebrar modo local (dev) se a separação createApp/startServer não preservar Vite middleware; quebrar rotas se o guard 404/errorHandler ficar de fora do app exportado
- **Dependências:** nenhuma (pode ser feito primeiro)
- **Testes necessários:** handler é função; import não dispara listen; app responde rota real

### B — Persistência parentTaskId
- **Arquivos afetados:** `supabase_migrations/fase_13_add_parent_task_id.sql` (nova), `src/data/repositories/core.repository.ts` (load + upsert), `src/types.ts` (já tem parentTaskId)
- **Relações:** types → repository (load/upsert) → migration
- **Riscos:** se dados antigos não tiverem coluna, load retorna undefined (compatível com optional)
- **Dependências:** nenhuma
- **Testes:** round-trip de task com parentTaskId setado

### C — Kanban (triplo-drop)
- **NÃO CONFIRMADO.** `updateTaskStatus` (useDataHandlers.ts:143-149) usa `{...t, status: newStatus}` — spread preserva todos os campos. `toggleTaskStatus` (L109-141) também usa spread. Nenhum drop identificado.
- **Decisão:** não implementar correção para triplo-drop. O achado da auditoria não se confirma no código atual.

### D — Código morto
- **async.ts:** remover arquivo. Barrel não o exporta. Nada importa dele. A função asyncRoute em errorHandler.ts é a usada.
- **AIReviewFlow.tsx:** PRESERVAR. Documentado como fluxo pretendido em `doc/README.md` (lista de componentes) e `doc/PLANO_IMPLEMENTACAO_ASSISTENTE_IA.md` (planos de correção detalhados). Não é importado atualmente, mas há intenção documentada.
- **apiGuard.ts:** código morto (server.ts usa inline). Remover ou deixar? Deixar por enquanto — não está no escopo dos 4 itens principais. O plano pode incluir na Fase 1+.
- **src/h:** gitignorado como `/src/h`. Orfão de 13KB. Remover.

## 6. Infra de testes existente
- **9 arquivos de teste:** `src/data/__tests__/*.test.ts` (cascade, cleanText, dateUtils, goalProgress, noteSearch, priorityUtils, search, streakUtils, workloadUtils) + `src/hooks/__tests__/useAIChat.test.ts`
- **Config:** vitest via vite.config.ts (environment=node, include=src/**/__tests__/*.test.ts)
- **Nenhum teste do servidor:** não há testes para server.ts, controllers, ou middleware
- **Nenhum teste de deploy:** não há teste que verifique o handler Vercel
- **supertest:** NÃO instalado (node_modules/supertest não existe)
- **npm.cmd:** funciona (v11.17.0)

## 7. Estado do Git
- **Não há repositório git** na raiz do projeto
- `scripts/setup-git.cjs` existe — provavelmente inicializa git
- **Fase 6 requer:** `git init` + branch + commit

## 8. Resumo do mapa de impacto
| Correção | Arquivos | Risco | Depende de | Prioridade |
|---|---|---|---|---|
| Deploy Vercel | server.ts, api/server.js, build | Médio (quebrar dev) | Nada | P0 |
| parentTaskId | migration, core.repository, types | Baixo (ADD COLUMN) | Nada | P1 |
| Kanban triplo-drop | NENHUM (não confirmado) | — | — | Cancelado |
| async.ts remover | async.ts | Mínimo (nada importa) | Nada | P1 |
| AIReviewFlow | NENHUM (preservar) | — | — | Documentado |
| src/h remover | src/h | Mínimo (gitignorado) | Nada | P1 |