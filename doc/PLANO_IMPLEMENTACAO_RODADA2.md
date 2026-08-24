# Plano de Implementação — Rodada 2 (Pós-Auditoria)

**Versão:** 1.0  
**Baseado na auditoria:** `AUDITORIA_RODADA2_COMPLETA.md` (24 seções, 1400+ linhas)  
**Escopo:** Correção de todas as lacunas identificadas — segurança, bugs de dados, cegueira temporal, arquitetura, diferenciação.  
**Documentos de referência:** `Organiza_PRD.md`, `Organiza_LRD.md`, `RELATORIO_AUDITORIA_COMPLETA_04082026.md`

---

## 1. Objetivo

Resolver sistematicamente as 8 lacunas transversais (6.1) e os bugs específicos de cada módulo, seguindo a ordem: segurança → dados → arquitetura → diferenciação.

---

## 2. Convenções do plano

| Prefixo | Significado | Exemplo |
|---|---|---|
| **S-** | Segurança | S1: Auth em endpoints legacy |
| **T-** | Cegueira temporal | T1: Sidebar badge |
| **D-** | Bug de dados | D1: Meta progress zera na edição |
| **A-** | Arquitetura | A1: Unificar motores de automação |
| **E-** | Diferenciação estratégica | E1: Review Semanal guiada |
| **C-** | Limpeza / higiene | C1: Pro Account remover |
| **F0-...** | Fase 0 (baseline) | F0.1: Rodar tsc --noEmit |

**Prioridade:** P0 (bloqueante, segurança), P1 (alto impacto), P2 (médio), P3 (baixo/estético)  
**Esforço:** S (≤ 1 dia), M (2–3 dias), L (1 semana), XL (2+ semanas)  
**Fase:** 0 (baseline), 1 (curto prazo), 2 (médio), 3 (longo)  

---

## 3. Fase 0 — Baseline de qualidade (semana 0)

Antes de qualquer correção, estabelecer um baseline que garanta que as mudanças não introduzam regressões.

| ID | Tarefa | Evidência | Solução | Esforço | Critério de aceitação |
|---|---|---|---|---|---|
| **F0.1** | Rodar `tsc --noEmit` e resolver erros | `tsc-errors.txt` (345 linhas, 345 arquivos tracked) | Executar `tsc --noEmit`; resolver ou documentar supressões; adicionar `tsc --noEmit` ao CI (package.json scripts) | M | `tsc --noEmit` sai com 0. Nenhum `// @ts-ignore` novo sem justificativa. |
| **F0.2** | Rodar testes existentes e adicionar CI | `streakUtils.test.ts`, `noteSearch.test.ts` (existem) | `vitest run`; adicionar ao CI; fixar testes quebrados | S | `vitest run` passa a 100%. |
| **F0.3** | Adicionar testes de regressão para bugs P0 | Antes de corrigir S1, D1, D3, T6, T4 | Teste unitário ou de integração que capture o bug (red-green) | M | Teste falha antes da correção, passa depois. |
| **F0.4** | Corrigir `.gitignore` para lixo tracked | `src/h` (13KB dump), `tsc-errors.txt` no git ls-files | Adicionar ao `.gitignore`; `git rm --cached` | S | `git ls-files` não mostra lixo. |
| **F0.5** | Desabilitar botão offline no build de produção | `useAppAuth.ts` L103-123, `AuthView.tsx` | Condicionar a `import.meta.env.DEV` (como o atalho DEV da Sidebar já faz) | S | Botão offline invisível em `NODE_ENV=production`. |

---

## 4. Fase 1 — Segurança, bugs de dados e cegueira temporal (semanas 1–3)

### 4.1 Segurança (P0, essencial)

| ID | Problema (evidência) | Solução | Arquivos afetados | Esforço | Critério de aceitação |
|---|---|---|---|---|---|
| **S1** | **4 endpoints legacy sem auth.** `generateReviewHandler`, `suggestTaskHandler`, `detectPatternsHandler`, `onboardingPlanHandler` não chamam `getAuthenticatedUserId`. Qualquer IP pode queimar tokens LLM (rate limit só 30/10min). (`legacy.controller.ts` L98-237) | Adicionar `const userId = await getAuthenticatedUserId(req); if (!userId) return res.status(401)...` no início de cada handler. | `server/controllers/legacy.controller.ts` | S | `curl -X POST localhost:3000/api/gemini/generate-review -H 'Content-Type: application/json' -d '{}'` → 401. Com token válido → 200. |
| **S2** | **aiTouchBriefingHandler sem auth quando briefing fornecido.** Se o corpo tem `briefing`, o handler pula auth. (`digest.controller.ts` L44-77) | Exigir auth sempre (remover o atalho `clientBriefing`). Ou, se o atalho for necessário para UX, exigir `userId` no briefing e verificar contra token. | `server/controllers/digest.controller.ts` | S | `curl -X POST .../api/digest/today/ai-touch -d '{"briefing":{...}}'` → 401. |
| **S3** | **Tabela `user_data` sem RLS.** Dados JSONB legados expostos a qualquer usuário autenticado. (`fase_0_core_schema.sql` L13-24) | Dropar a tabela (se sem dados ativos) ou adicionar `ALTER TABLE public.user_data ENABLE ROW LEVEL SECURITY; CREATE POLICY ... USING (auth.uid() = user_id);` | `supabase_migrations/fase_0_core_schema.sql` + migration nova | S | `SELECT * FROM user_data` via anon key só retorna linha do próprio usuário. |
| **S4** | **Offline login com `offline-dev-admin` hardcoded.** Qualquer instância com botão offline exposto permite login como admin dev sem senha. (`useAppAuth.ts` L103-123) | Envolver em `if (import.meta.env.DEV)`. | `src/hooks/useAppAuth.ts` | S | Em produção, botão offline não aparece. |
| **S5** | **Logout não limpa dados locais.** `handleLogout` (L59-66) não limpa: `recent_searches`, `dashboard_layout_v1`, `custom_ai_skills`, `read_notification_ids`, `orga_app_plannings_dict`, `orga_app_workload_limit`, `active_tab`, `dark_mode`, `habit_insights_cache_*`, `organiza:account:section`, `orga_app_command_palette_recent`, `organiza_hub_ai_agents_v1`. | Criar `clearAllLocalData()` que itera prefixos conhecidos (`orga_app_`, `organiza:`, `custom_ai_`, `habit_insights_cache_`, `read_notification_ids`) e chama `localStorage.removeItem`. Chamar no logout. | `src/hooks/useAppAuth.ts` | M | Após logout, `localStorage` não tem chaves com esses prefixos (exceto `dark_mode` e `theme` que são de sistema). |
| **S6** | **Logging expõe userId em produção.** `calendar.service.ts` L76-77: `console.log('refresh_token renovado com sucesso para userId=${userId}')` — loga userId em produção. | Substituir por `console.log(...'para usuário', userId.slice(0,8) + '...')` ou remover o userId. | `server/services/calendar.service.ts` | S | Logs de produção não contêm userId completos. |
| **S7** | **`deleteSessionService` apaga mensagens sem filtrar user_id.** `session.service.ts` L93: `.eq('session_id', sessionId)` sem `.eq('user_id', ...)`. | Adicionar `.eq('user_id', userId)` ao delete de `ai_session_messages`. | `server/services/session.service.ts` | S | Usuário A não pode apagar mensagens de sessão do usuário B mesmo sabendo o sessionId. |

### 4.2 Bugs de dados (P0–P1)

| ID | Problema (evidência) | Solução | Arquivos | Esforço | Critério de aceitação |
|---|---|---|---|---|---|
| **D1** | **Editar meta zera progresso.** `buildGoalFields` (L203) seta `progress: 0`; L222 faz spread `{...g, ...fields}` — sobrescreve o progresso real. Qualquer edição de meta com progressMode padrão derruba progresso de 80% → 0. (`GoalsView.tsx` L194-222) | Não sobrescrever `progress` no spread quando `fields.progress` é 0 e `g.progress > 0`. Ou recalcular via `computeGoalProgress` na edição. | `src/components/GoalsView.tsx` | S | Editar descrição de meta a 80% mantém 80%. |
| **D2** | **`progressMode` ignorado em `computeGoalProgress`.** `goalSync.ts` L14-42 calcula sempre a média milestones/tasks/habits ignorando `goal.progressMode`. Campo documentado (`types.ts` L53-70) sem efeito no cálculo. | Fazer `computeGoalProgress` respeitar `goal.progressMode`: se 'tasks' → só tasks; se 'numeric' → currentValue/targetValue; se 'manual' → goal.progress; se 'milestones' (padrão) → média (retro). | `src/data/goalSync.ts` | M | Meta com `progressMode: 'tasks'` e 5 milestones ativas mostra progresso derivado só de tarefas, não da média. |
| **D3** | **`restDays` ignorado em `calculateStreak`.** O tipo coleta `restDays` (types.ts L103-104), o modal permite configurar, mas `streakUtils.ts` não recebe nem usa. Hábito com dia de descanso quebra streak. | Adicionar parâmetro `restDays: number[]` a `calculateStreak`; pular esses dias no loop (não contam como falha). | `src/data/streakUtils.ts` + `streakUtils.test.ts` | S | Hábito diário com restDays=[0,6] (sáb/dom) mantém streak mesmo sem marcar sábado. |
| **D4** | **`checkins` (valor quantitativo/dia) nunca persistido.** O tipo declara `checkins?: {date, value}[]` (types.ts L102), o modal coleta `targetPerDay`/`unit`, mas `toggleHabitForDate` registra só data em `history`. Dead schema. | **Fase 1:** Criar coluna/tabela `habit_checkins` no banco. **Fase 3 (E4):** UI de input de valor ao marcar hábito. | `src/data/streakUtils.ts`, `src/hooks/useDataHandlers.ts`, `src/types.ts`, `src/components/HabitsView.tsx`, migration | M (fase 1) | Hábito com targetPerDay=8 copos: ao marcar, aparece input para 0-8. Valor persiste em `habit_checkins`. |
| **D5** | **`deleteAIAgent` só remove localStorage, nunca chama API.** `ai-agents.repository.ts` L124-128: `saveAgents(updated)` — sem API DELETE. Agente "excluído" reaparece no próximo fetch. | Adicionar `fetch('/api/ai/agents/' + id, { method: 'DELETE' })` antes de remover do localStorage. | `src/data/repositories/ai-agents.repository.ts` | S | Excluir agente → não aparece mais após refresh. |
| **D6** | **Recurrence triplicada com lógicas divergentes.** `handleSubmit` create (L369-397) e edit (L308-336) checam `exists` por title+dueDate+recurrence sem setar `parentTaskId`. `useDataHandlers.toggleTaskStatus` (L114-136) checa parentTaskId chain e seta parentTaskId. (TasksView.tsx) | Unificar em helper `deduplicateTask`; create sempre seta `parentTaskId` da tarefa original; edit só se recurrence mudou. | `src/components/TasksView.tsx`, `src/hooks/useDataHandlers.ts` | M | Tarefa recorrente gerada por create tem `parentTaskId`; edit sem mudar recurrence não cria duplicata. |
| **D7** | **`completedAt` não é setado no modal edit.** TasksView L337-348: `handleSubmit` no modal de edição não passa `completedAt` ao atualizar. | Incluir `completedAt: new Date().toISOString()` no update quando status muda para 'completed'. | `src/components/TasksView.tsx` | S | Editar tarefa para 'completed' no modal → `completedAt` tem timestamp. |
| **D8** | **`recordActivity` não chamado nos modais create/edit.** TasksView L308-397: create e edit não chamam `recordActivity`. O activity_log não registra criação/edição por modal. | Adicionar `recordActivity('task', newTask.id, newTask.title, 'created')` e similar para edit. | `src/components/TasksView.tsx`, `src/components/GoalsView.tsx`, `src/components/HabitsView.tsx` | M | Criar tarefa pelo modal → entrada no activity_log. |
| **D9** | **"Gerar sugestão com IA" é heurística local (setTimeout 800ms).** DailyPlanningSection L78-133: o botão promete IA mas chama heurística determinística (overdue→plans→metas). | Substituir por chamada real a `/api/ai/chat` com snapshot enxuto, ou renomear botão para "Sugestão automática". | `src/components/planning/DailyPlanningSection.tsx` | M | Botão "Sugestão com IA" → resposta da IA (ou renomeado). |
| **D10** | **Milestones não editáveis (renomear/reordenar).** GoalsView modal de edição (L168-183) não carrega milestones existentes. | Carregar milestones no modal (`setMilestonesInput(goal.milestones.map(m => m.title).join('\n'))`) e permitir edição inline. | `src/components/GoalsView.tsx` | M | Editar meta → milestones carregados; renomear → salva. |
| **D11** | **Heatmap consolidado ignora `habitStatus`.** HabitsView L206-212: `habits.flatMap(h => h.history)` sem filtrar por status — hábitos arquivados/pausados contam. | Filtrar `habits.filter(h => h.habitStatus === 'active')` no heatmap. | `src/components/HabitsView.tsx` | S | Heatmap só mostra hábitos ativos. |

### 4.3 Cegueira temporal (P0–P1)

**Princípio:** criar um helper central `isSameDay(dateStr: string, targetDateStr: string): boolean` e `isOverdueToday(dateStr: string): boolean` em `dateUtils.ts` que usa `getDateOnly()` (já existe) e T12:00:00 para datas timestamptz. Aplicar em todos os pontos.

| ID | Ponto | Arquivo:linha | Helper | Esforço |
|---|---|---|---|---|
| **T0** | Criar helpers `isSameDay`, `isOverdueToday`, `isBeforeDay` | `src/data/dateUtils.ts` | Funções que usam `getDateOnly()` + T12:00:00 para math | S |
| **T1** | Sidebar badge tarefas | `Sidebar.tsx` L114 | Trocar `t.dueDate <= todayStr` por `isOverdueToday(t.dueDate)` | S |
| **T2** | DailyTimelineCard | `DailyTimelineCard.tsx` L32 | Trocar `t.dueDate === todayStr` por `isSameDay(t.dueDate, todayStr)` | S |
| **T3** | search.ts getRecency | `src/data/search.ts` L137-143 | Trocar `new Date(dateStr).getTime()` por `new Date(getDateOnly(dateStr) + 'T12:00:00').getTime()` | S |
| **T4** | Kanban isOverdue | `KanbanView.tsx` L58-59 | Trocar `dueDate < todayLocalStr()` por `isOverdueToday(dueDate)` | S |
| **T5** | CalendarView task count | `CalendarView.tsx` L102-110 | Trocar `t.dueDate === dateStr` por `isSameDay(t.dueDate, dateStr)` | S |
| **T6** | PlanReviewReminder daysSince | `PlanReviewReminder.tsx` L16-20 | Trocar `dateStr + 'T12:00:00'` por `dateStr.includes('T') ? dateStr : dateStr + 'T12:00:00'` | S |
| **T7** | Motor automação frontend | `useAutomationEngine.ts` L80-85 | Trocar `task.dueDate < todayStr` por `isOverdueToday(task.dueDate)` | S |
| **T8** | (opcional) Lint rule | `.eslintrc` | Adicionar regra que proíbe `=== todayStr`/`< todayStr` com `dueDate` sem `getDateOnly()` | M |

### 4.4 Limpeza / higiene (P1)

| ID | Problema | Solução | Arquivos | Esforço |
|---|---|---|---|---|
| **C1** | "Pro Account" / "Plano Foco PRO" hard-coded sem sistema de billing | Remover ou substituir por placeholder genérico | `src/components/Header.tsx` (L751), buscar outros | S |
| **C2** | ~~Prop `setTasks` morta em ReviewView~~ (verificado: a prop é usada em L682/688/749/754 para converter pendingItems em tarefas). Nenhuma ação necessária. Auditoria original superestimou. | N/D | `src/components/ReviewView.tsx` | — |
| **C3** | Widget executionChain: declarado, rotulado, invisível | Adicionar a `ALL_WIDGETS` ou remover do `WidgetId` | `src/hooks/useDashboardLayout.ts` L13-18, L35-40 | S |
| **C4** | `asyncRoute` + `errorHandler` não usados (server.ts L102-105 inline) | Importar barrel do middleware, registrar `app.use(errorHandler)` e usar `asyncRoute` em todos os controllers | `server.ts`, todos os controllers | M |
| **C5** | `env.ts` centralizado não usado em todos os lugares | Migrar `process.env` direto em `notification.service.ts` L8, `calendar.service.ts` L22-23, `server.ts` L35 para `env.ts` | `server/services/notification.service.ts`, `server/services/calendar.service.ts`, `server.ts` | M |

---

## 5. Fase 2 — Arquitetura e consistência (meses 1–3)

### 5.1 Unificação de fontes de verdade

| ID | Problema | Solução | Arquivos | Esforço | Critério de aceitação |
|---|---|---|---|---|---|
| **A1** | **Dois motores de automação** (frontend useAutomationEngine + backend automation.service) com idempotências diferentes. Dupla aplicação potencial. | Desativar `useAutomationEngine` (remover o useEffect). Manter scheduler do backend. Se reação imediata for necessária, usar Supabase Realtime (já configurado, server.ts L12-13) para notificar o frontend de mudanças. | `src/hooks/useAutomationEngine.ts` (ou manter como fallback condicional), `server/services/automation.service.ts` | L | Regra de automação aplica 1x/dia mesmo com app fechado. Frontend não aplica regras. Supabase Realtime (opcional) reflete mudanças. |
| **A2** | **Backend importa código do frontend.** `context.ts` L15: `import { retrieveRelevantNotes } from '../../../src/data/noteSearch'` — acoplamento server↔client. | Mover `noteSearch.ts` para `shared/` (ou copiar lógica no server). Criar `shared/noteSearch.ts` importado por ambos. | `server/services/ai/context.ts`, `src/data/noteSearch.ts`, novo `shared/noteSearch.ts` | M | `server/services/ai/context.ts` não importa de `src/`. |
| **A3** | **Tipos server/frontend divergentes.** `ChatContext` em `server/types/requests.ts` sem correspondente em `src/types.ts`. Contrato frouxo. | Criar `shared/types.ts` com `ChatContext`, `Task`, `Goal`, `Habit` (subconjunto estável). Importar de ambos. | `server/types/requests.ts`, `src/types.ts`, novo `shared/types.ts` | M | `server/types/requests.ts` e `src/types.ts` importam de `shared/types.ts`. |
| **A4** | **Planning duplicado: estado do App vs `orga_app_plannings_dict` no CalendarView.** Dados divergem entre telas. | Eliminar `orga_app_plannings_dict` (localStorage). Unificar no estado do App via `planning` do repository, indexado por data. | `src/components/CalendarView.tsx` (L59-72, L113-115), `src/components/PlanningView.tsx` | M | Planejar no Calendário → aparece no Planejamento Diário e vice-versa. |
| **A5** | **Mensagens de chat em duas fontes:** `localSessionMessages` (useAISessionManager) vs `chatContext.messages` (useAIChat). Sincronização frágil. | Remover `localSessionMessages`. Usar `chatContext.messages` como fonte única; salvar no BD após cada chunk de conclusão. | `src/hooks/useAISessionManager.ts` | M | Mensagens de chat consistentes entre Hub e bubble. |
| **A6** | **Telemetria LLM em memória** — perdida em restart. `getTelemetryStats()` mantém stats em variável. | Persistir em tabela `llm_telemetry` no Supabase (user_id, provider, model, latency_ms, success, timestamp). | `server/services/ai/telemetry.ts`, migration | M | Após restart, stats continuam disponíveis. |

### 5.2 Migração de dados e centralização

| ID | Problema | Solução | Arquivos | Esforço |
|---|---|---|---|---|
| **A7** | **localStorage sem userId em 7 pontos** (L2 transversal). | Refatorar cada ponto para usar `prefs.get(key, userId)` com chave prefixada por userId. **Migração lazy:** ler chave antiga, migrar para nova, remover antiga. | `src/hooks/useDashboardLayout.ts`, `src/hooks/useCommandPalette.tsx`, `src/components/Header.tsx`, `src/hooks/useCustomSkills.ts`, `src/components/CalendarView.tsx`, `src/components/SettingsView.tsx` | L |
| **A8** | **Cobertura activity_log incompleta.** Modais não registram ações. | Adicionar `recordActivity` em todos os handlers de create/edit/delete/toggle dos modais. | `src/components/TasksView.tsx`, `src/components/GoalsView.tsx`, `src/components/HabitsView.tsx`, `src/components/notes/*` | M |
| **A9** | **Command Palette não montada** (263 linhas de código morto). | 1. Corrigir import `.jsx` (L18: `'../hooks/useCommandPalette.jsx'` → `'../hooks/useCommandPalette'`) 2. Montar em App.tsx 3. Centralizar ⌘K (disputa com Header e AIAssistant) | `src/components/CommandPalette.tsx`, `src/App.tsx`, `src/components/Header.tsx`, `src/components/AIAssistant.tsx` | M |
| **A10** | **Rota `plans` sem entrada na navegação** (sidebar) mas funcional. | Adicionar item "Planos" no grupo Estratégico da Sidebar ou remover a rota. | `src/components/Sidebar.tsx`, `src/types.ts` (ActiveTab) | S |
| **A11** | **`saveUserData` sem transação** — upsert entidade por entidade sem rollback. | Envolver em RPC com `BEGIN/COMMIT` no Supabase, ou usar `Promise.allSettled` com compensação manual. | `src/data/repositories/core.repository.ts` | L |
| **A12** | **Prompts de IA inline duplicados:** `summarizeHandler` (ai.controller.ts L132-136) e `aiTouchBriefingHandler` (digest.controller.ts L84-97) constroem prompt inline. | Mover para `prompts.ts` e reutilizar. | `server/services/ai/prompts.ts`, `server/controllers/ai.controller.ts`, `server/controllers/digest.controller.ts` | M |
| **A13** | **Rate limit por IP, não por usuário.** `aiLimiter` 30/10min por IP. | Usar `keyGenerator: (req) => req.userId || req.ip` (exige auth em todos os endpoints — vide S1). | `server/config/rateLimits.ts` | M |
| **A14** | **`ai_conversations` com UNIQUE(user_id)** — limita 1 conversa por usuário. | Remover UNIQUE ou usar `ON CONFLICT DO UPDATE`. | `supabase_migrations/fase_3_1_ai_conversations.sql` | S |

---

## 6. Fase 3 — Diferenciação estratégica (3+ meses)

| ID | Oportunidade | Solução | Arquivos | Esforço | Critério de aceitação |
|---|---|---|---|---|---|
| **E1** | **Review Semanal guiada** (O1 na auditoria). Revisão é formulário; deveria ser workflow (celebrar→analisar→planejar) com histórico pesquisável e exportação. | Redesenhar ReviewView como wizard de 3 etapas; adicionar busca por texto nas lições; exportar .md. | `src/components/ReviewView.tsx` | XL | Usuário passa por "O que deu certo" → "O que aprender" → "Próximos focos" em tela cheia. |
| **E2** | **Google Calendar bidirecional** (O3). Endpoint `importEventsHandler` existe no backend mas não integrado ao frontend. | Importar eventos do Google como tarefas no dia; exibir no calendário com ícone distinto. | `src/components/CalendarView.tsx`, `src/hooks/useCalendarSync.ts` | L | Eventos do Google aparecem como cards no calendário; clicar importa como tarefa. |
| **E3** | **Onboarding guiado** (O5). Endpoint `/api/gemini/onboarding-plan` já existe; não integrado à primeira experiência. | Se o usuário não tem dados, oferecer onboarding de 3 passos (área de foco → meta + 3 tarefas → hábito). | `src/App.tsx`, `src/components/OnboardingFlow.tsx` (novo) | XL | Primeiro login sem dados → onboarding; após 3 passos, app populado. |
| **E4** | **Hábitos quantitativos completos** (continuação de D4). Checkins com valor por dia, meta semanal vs real, heatmap com meta. | UI de input de valor ao marcar hábito; gráfico de barras real vs. target; heatmap com linha de referência. | `src/components/HabitsView.tsx`, `src/data/streakUtils.ts` | L | Hábito "8 copos de água": marcar mostra input 0-8; heatmap mostra cor por intensidade. |
| **E5** | **Histórico pesquisável com deep link** (O1 complementar). Activity_log sem deep link e sem busca. | Adicionar input de busca; clicar na entrada navega para a entidade. | `src/components/HistoryView.tsx` | M | Buscar "tarefa X" → resultado; clicar → abre tarefa. |
| **E6** | **Due_date timestamptz → date + due_time** (causa raiz da cegueira temporal). | Migration: `ALTER TABLE tasks ADD COLUMN due_date_only date, ADD COLUMN due_time time;` Atualizar queries e tipos. | `supabase_migrations/`, `src/types.ts`, `src/data/repositories/`, todos os componentes que usam dueDate | XL | `due_date_only` é date puro; `due_time` é opcional. Frontend nunca mais compara string com timestamptz. |

---

## 7. Dependências entre itens

```
S1 → S2 (mesmo padrão)
S1 → A13 (rate limit por userId depende de auth em todos os endpoints)
S4 → S5 (offline remover + logout limpar — mesma área)
S5 → A7 (logout limpar depende de saber as chaves; A7 migra as chaves)
D4 → E4 (checkins fase 1 → fase 3 completa)
D6 → A8 (unificar recurrence + activity_log)
T0 → T1..T8 (helper antes dos pontos)
A1 → E1? (não; automação e review são independentes)
A2 → A3 (noteSearch shared + types shared — mesma estrutura)
A9 → A10? (command palette + plans na sidebar — ambos de navegação, independentes)
E6 → T1..T8 (E6 resolve a causa raiz; T1..T8 são correções de curto prazo até E6)
```

**Caminho crítico:** S1 (auth) → S7 (session delete) → A13 (rate limit por userId).  
**Nenhum item bloqueia outro em cascata longa** — a maioria é paralelizável.

---

## 8. Estratégia de testes

### Por fase

| Fase | Tipo de teste | Ferramenta | O que verificar |
|---|---|---|---|
| F0 | Unitário (existente) | Vitest | `streakUtils`, `noteSearch`, `search` — rodar todos |
| F0 | Lint + type-check | tsc + ESLint | `tsc --noEmit` exit 0 |
| F1 | Unitário (novo) | Vitest | T0 helpers, D3 (restDays), T6 (daysSince), D5 (deleteAIAgent) |
| F1 | Integração (curl) | Bash + curl | S1, S2, S3 (endpoints retornam 401 sem token) |
| F1 | Teste manual | Checklist | D1, D2, D7, D8, D9, D10, D11 |
| F2 | Unitário | Vitest | A1 (automação não roda), A2 (import), A3 (tipos) |
| F2 | E2E (manual) | Checklist | A4 (planning unificado), A5 (chat source), A9 (command palette) |
| F3 | E2E + UX | Checklist + feedback | E1 (wizard), E2 (import Google), E3 (onboarding), E6 (migração) |

### RLS mental test (para cada item de segurança)

Para cada endpoint com auth, testar mentalmente:
- Pedido **sem** token → 401
- Pedido **com** token de outro usuário → 403 (ou 404 — não revelar existência)
- Pedido **com** token do próprio usuário → 200

---

## 9. Riscos e mitigação

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| **A1 (desativar motor frontend)** quebra UX se scheduler não estiver deployado | Média | Alto | Manter motor frontend como fallback condicional a `import.meta.env.VITE_HAS_BACKEND_SCHEDULER` |
| **A7 (migração localStorage)** perde dados de usuários ativos | Baixa | Alto | Migração lazy: ler chave antiga na primeira leitura, migrar, remover antiga. Versionamento no `prefs`. |
| **E6 (due_date migração)** afeta frontend inteiro | Média | Alto | Feature flag. Migração em PR separado, testado com staging. Rollback via migration reversa. |
| **S1 (auth em legacy)** quebra fluxo se o frontend não envia token | Baixa | Alto | Verificar se o frontend atual envia Authorization header nos endpoints legacy. TasksView suggestTask? Sim, via `useAIChat.ts` que envia token. Confirmar. |
| **F0.1 (tsc --noEmit)** leva a semanas de correção de tipos | Média | Médio | Fazer em PR separado. Supressões `// @ts-expect-error` com justificativa são aceitáveis. |
| **A2 (shared noteSearch)** cria dependência de build compartilhado | Baixa | Médio | Usar symlink ou monorepo simples. |

---

## 10. Resumo de esforço por fase

| Fase | Itens P0 | Itens P1 | Itens P2 | Esforço total (estimado) |
|---|---|---|---|---|
| F0 — Baseline | 5 | — | — | 1–2 semanas |
| F1 — Segurança | 7 | — | — | 1–2 semanas |
| F1 — Bugs dados | 6 | 5 | — | 2–3 semanas |
| F1 — Cegueira temporal | 9 | 1 | — | 1–2 semanas |
| F1 — Limpeza | 5 | — | — | 1 semana |
| **F1 total** | **27** | **6** | **—** | **3–6 semanas** |
| F2 — Arquitetura | 4 | 10 | — | 4–8 semanas |
| F3 — Diferenciação | — | 2 | 4 | 8–16 semanas |

**Total estimado: 6–10 meses (paralelizando fases 1 e 2).**

---

## 11. Como executar

1. **PRs por item ou grupo:** cada item (S1, D1, T1, etc.) deve ser um PR separado ou agrupado por afinidade (ex.: T1..T7 juntos = "normalização temporal"). 
2. **Ordem sugerida dos PRs iniciais:**
   - PR 1: F0.1 + F0.2 (tsc + testes baseline)
   - PR 2: S1 + S2 + S3 (auth endpoints legacy + RLS user_data)
   - PR 3: S4 + S5 (offline DEV + logout cleanup)
   - PR 4: T0 + T1..T7 (cegueira temporal)
   - PR 5: D1 + D2 + D3 (bugs de dados críticos)
   - PR 6: D5 + D6 + D7 + D8 (recurrence + completedAt + activity_log)
3. **Verificação:** após cada PR, rodar `vitest run` + `tsc --noEmit` + smoke test manual.

---

*Plano gerado a partir da auditoria `AUDITORIA_RODADA2_COMPLETA.md`. Cada item refere-se a evidência no código arquivo:linha conforme documentado na auditoria.*