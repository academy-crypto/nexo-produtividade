# M15 - Historico / Auditoria

**Auditor:** agente de auditoria senior (Rodada 2 de revalidacao)
**Modulo:** Historico / Auditoria (aba "history", `ActiveTab = 'history'`, `src/types.ts:172`)
**Data da auditoria:** sessao atual — revisao de codigo, sem execucao de app
**Arquivos auditados:** `src/components/HistoryView.tsx`; `src/data/repositories/activity.repository.ts`; `src/types.ts` (ActivityLogEntry L339-350, ActivityEntityType L339, ActivityAction L340); `src/App.tsx`; `src/hooks/useAppData.ts`; `src/hooks/useDataHandlers.ts`; `src/hooks/useAIHandlers.ts`; `src/hooks/useAutomationEngine.ts`; `src/components/AppRouter.tsx`; `src/components/TasksView.tsx`; `src/components/GoalsView.tsx`; `src/components/HabitsView.tsx`; `src/components/PlansViewComponent.tsx`; `src/components/planning/PlansSection.tsx`; `src/components/PlanningView.tsx`; `src/components/NotesView.tsx`; `src/components/DashboardView.tsx`; `supabase_migrations/fase_3_1_activity_log.sql`.

---

## 1. Funcao no produto/sistema

O modulo Historico/Auditoria exibe o registro cronologico (mais recentes primeiro) das acoes do usuario sobre as entidades do app — tarefas, metas, habitos, notas e planos — gravado na tabela `activity_log` do Supabase. A proposta documentada no codigo e de trilha de auditoria generica e append-only: "qualquer entidade (task, goal, habit, note, plan) grava uma linha aqui quando e criada, concluida, tem status alterado ou e apagada" (`src/types.ts:331-338`); `entityTitle` e snapshot no momento da acao para legibilidade pos-exclusao (`src/types.ts:335-337`; `src/data/repositories/activity.repository.ts:6-11`). O proprio codigo admite cobertura parcial: "Nem toda acao do app grava aqui — so as centralizadas no App.tsx" (`src/components/HistoryView.tsx:14-19`).

Fluxo de dados: `recordActivity` (cliente) → otimista no estado + `logActivity` fire-and-forget no Supabase (`src/hooks/useAppData.ts:77-92`; `src/data/repositories/activity.repository.ts:63-84`); leitura inicial `fetchActivityLog(userId, 50)` no load (`src/hooks/useAppData.ts:128-130`) e paginacao por cursor `handleLoadMoreHistory` (`useAppData.ts:95-112`); renderizacao em `HistoryView` com filtros por entidade e por acoes da IA (`HistoryView.tsx:80-84`).

---

## 2. O que ja existe (evidencia direta, sem opiniao)

**Schema e acesso (supabase_migrations/fase_3_1_activity_log.sql):**
- Tabela `activity_log`: `id uuid pk default gen_random_uuid()`, `user_id` FK `auth.users` com `on delete cascade`, `entity_type text not null`, `entity_id text not null`, `entity_title text not null` (snapshot), `action text not null`, `details text`, `created_at timestamptz not null default now()` (L11-20).
- Indices: `idx_activity_log_user_id (user_id)` e `idx_activity_log_created_at (user_id, created_at desc)` (L22-23) — o segundo suporta a paginacao por cursor.
- RLS: select/insert/delete por `auth.uid() = user_id` (L25-29). Comentario do schema lista 4 acoes: `'created' | 'completed' | 'status_changed' | 'deleted'` (L17).

**Tipos (src/types.ts:339-350):**
- `ActivityEntityType = 'task' | 'goal' | 'habit' | 'note' | 'plan'` (L339).
- `ActivityAction = 'created' | 'completed' | 'status_changed' | 'deleted' | 'rescheduled' | 'linked_to_goal'` (L340) — 6 acoes, 2 alem do comentario da migration.
- `ActivityLogEntry { id, entityType, entityId, entityTitle, action, details?, createdAt }` (L342-350).

**Repositorio (src/data/repositories/activity.repository.ts):**
- `fetchActivityLog(userId, limit=50, cursor?)`: select `*` filtrado por `user_id`, `order created_at desc`, `limit`, e `lt('created_at', cursor)` quando cursor presente (L22-43). Erro → `console.error` e retorna `[]` (L40-43).
- `logActivity`: insert fire-and-forget; erro so logado em console, nunca lancado — justificativa documentada: "uma linha de auditoria perdida por erro de rede nao pode travar a acao principal do usuario" (L56-62, 82-84).

**Estado e paginacao (src/hooks/useAppData.ts):**
- `activityLog`, `activityLogLoading`, `activityLogHasMore`, `loadingMoreHistory` (L67-70).
- `recordActivity`: cria entrada otimista com id local `'log_' + random` e `createdAt = new Date().toISOString()` (relogio do cliente), prepende no estado e chama `logActivity` (L77-92).
- `handleLoadMoreHistory`: cursor = `createdAt` da ultima entrada carregada; busca 50; se `older.length >= 50` mantem `activityLogHasMore`, senao `false`; `catch` silencioso; guarda anti-duplicidade `loadingMoreHistory` (L95-112).
- Load inicial: `fetchActivityLog(session.user.id)` (limite 50 default) no useEffect de `load` (L128-130).

**Wiring (src/App.tsx / src/components/AppRouter.tsx):**
- `App.tsx:66-69` desestrutura `activityLog`, `activityLogLoading`, `recordActivity`, `handleLoadMoreHistory` de `useAppData`.
- `AppRouter.tsx:357-365` renderiza `<HistoryView entries={activityLog} loading={activityLogLoading} onLoadMore={handleLoadMoreHistory} hasMore={activityLog.length >= 50} />` — nota: `hasMore` e calculado por heuristica de comprimento da lista, **nao** usa `activityLogHasMore`.
- `App.tsx:187` e `396` repassam `recordActivity` para `useDataHandlers` e `AppRouter`.

**UI (src/components/HistoryView.tsx):**
- Props `{ entries, loading, onLoadMore?, hasMore? }` (L26-31).
- `ENTITY_LABEL` para 5 tipos (L33-39); `ACTION_CONFIG` com icone/rotulo/cor para 6 acoes (L41-51).
- `formatWhen`: `diffMin < 1 → 'agora mesmo'`; `< 60 → 'ha N min'`; `< 24h → 'ha Nh'`; `< 7d → 'ha Nd'`; senao data `dd/mm/aaaa` pt-BR (L53-65). **Sem guarda para `diffMs < 0`** (datas futuras).
- `isAIAction`: `entry.details?.includes('assistente de IA')` (L73-75) — filtro por substring no `details`.
- Filtro `HistoryFilter = entityType | 'All' | 'ai'`; select com opcoes "Todas as entidades", "🤖 So acoes da IA" e as 5 entidades (L67-68, L98-109); `useMemo` filtra por entidade ou IA (L80-84).
- Lista: divs com icone circular, label da acao, `entityTitle` (span truncado) e `details` (mono, com strip de `#automation:<id>` via `details.replace(/\s*#automation:\S+/, '')`, L161), timestamp `formatWhen` (L141-170).
- Botao "Carregar mais"/"Fim do historico" renderizado **antes** dos itens da lista, so quando `entityFilter === 'All'` (L127-139).
- Estados vazios: "Ainda nao ha nada registado." vs "Nada por aqui com esse filtro." (L118-125); loading "Carregando historico..." (L114-116).

**Chamadas de `recordActivity` existentes (grep em src, 21 matches):**
- `useDataHandlers.ts`: `toggleTaskStatus` (completed/status_changed, com sufixo " (via assistente de IA)" quando `source==='assistant'`, L93-107); `updateTaskStatus` (status_changed, L147); `toggleHabitForDate` (completed — **so ao marcar hoje**, L151-155); `handleCreateQuickTask` (created, L172); `handleDeleteGoal` (deleted, L215); `handleDeleteTask` (deleted **diferido 5,5s** via undo toast, L218-228); `handleCreateTaskWithSource` (created, `Extraida da nota "${t.sourceNoteId}" por IA`, L230-234); `handleDeleteNote` (deleted, L241).
- `useAIHandlers.ts`: onboarding guiado (goal+task created, L73-74); quick create (created, com/ sem detalhe de goal, L130-134); reschedule (rescheduled, L146); link goal (linked_to_goal, L153); habit (created, L168); note (created, L181); batch reschedule (rescheduled, L188).
- `useAutomationEngine.ts:171`: execucoes de regras (status_changed/rescheduled com tag `#automation:<ruleId>`, L137-153).
- `AppRouter.tsx:353`: task criada de nota na NotesView (`'Extraida de nota por IA'`).
- `TasksView.tsx`: edicao → `status_changed` `${editingTask.status} -> ${status}` (L366, marcado "D8"); criacao → `created` com `status: ${status}` (L422, marcado "D8").

**Mutacoes SEM `recordActivity` (grep em src/components):** GoalsView (create L244; edit L224/259/278/300; status L522/531/540); HabitsView (create L115; pause/active L349/357; delete L603); PlansViewComponent (L71/91/348) e planning/PlansSection (L73/80/376); PlanningView (L133/141) e DailyPlanningSection (L137/154/158/420); DashboardView (L527); NotesView (nenhum match de `recordActivity`/`setNotes`; recebe `setNotes` e `onCreateTaskViaAI` apenas, L16/27).

---

## 3. Avaliacao critica (lista numerada)

1. **Trilha de auditoria incompleta — o defeito central do modulo.** O historico nao registra: criacao/edicao/status de metas (GoalsView L244, L224-300, L522-540), criacao/pausa/ativacao/exclusao de habitos (HabitsView L115, L349/357, L603), criacao/edicao/exclusao de planos (PlansViewComponent L71/91/348; PlansSection L73/80/376), criacao/edicao de notas (NotesView sem `recordActivity`), salvamentos de planejamento diario (PlanningView L133/141; DailyPlanningSection L137-158; DashboardView L527), upload/remocao de anexos (`handleUploadAttachment`/`handleDeleteAttachment` em `useDataHandlers.ts:187-198` sem log), CRUD de regras de automacao (`handleCreateRule`/`handleToggleRule` etc. em `useAutomationEngine.ts:176-188` sem log) e alteracoes de configuracao. Consequencia: a propria promessa "qualquer entidade grava" (`types.ts:331-338`) nao se cumpre; uma trilha de auditoria com lacunas nao serve para auditoria nem para diagnostico. **Evidencia:** HistoryView L14-19 assume a lacuna ("fica registado como pendencia pra uma proxima fase") + greps acima.

2. **Entidade `plan` nunca grava nada, mas existe filtro para ela.** `ActivityEntityType` inclui `'plan'` (types.ts:339), `ENTITY_LABEL` tem "Plano" (HistoryView L37) e o select oferece o filtro (L107), porem nenhuma chamada de `recordActivity` usa `'plan'` (grep: 0 matches) e nenhuma acao de planos (criar/editar/apagar em PlansViewComponent/PlansSection) registra. Resultado: o filtro "Plano" e permanentemente vazio — "Nada por aqui com esse filtro." (HistoryView L122). Errado ou incompleto: incompleto, com falsa promessa na UI.

3. **Paginaçao com estado final quebrado (hasMore errado).** `useAppData` calcula `activityLogHasMore` corretamente (useAppData.ts:69, 103-105) mas ele **nunca e consumido** (grep: so definicao e retorno; AppRouter passa `hasMore={activityLog.length >= 50}`, AppRouter.tsx:363). Consequencias: (a) com 50+ entradas e fim real do log, o botao fica "Carregar mais" para sempre — "Fim do historico" so aparece com < 50 entradas (HistoryView L132-137); (b) cliques extras disparam fetches vazios. Errado.

4. **Paginaçao com duplicatas otimistas.** `recordActivity` prepende entrada otimista com id local `log_*` e `createdAt` do relogio do cliente (useAppData.ts:85-91) que **nunca e reconciliada** com a linha do BD (id uuid do servidor). Ao clicar "Carregar mais", `fetchActivityLog` retorna as linhas do BD — incluindo versoes reais das acoes ja exibidas como otimistas — e `setActivityLog(prev => [...prev, ...older])` (useAppData.ts:102) as anexa: a mesma acao aparece 2x na lista (otimista no topo + linha do BD depois). Errado.

5. **Cursor de paginacao salta linhas com `created_at` igual.** `handleLoadMoreHistory` usa `cursor = last.createdAt` e o repositorio filtra `.lt('created_at', cursor)` (activity.repository.ts:34-36; useAppData.ts:97-100). Acoes em lote (reschedule_batch — useAIHandlers.ts:184-189 — e automacoes em tick unico — useAutomationEngine.ts:171) podem gravar multiplas linhas no mesmo milissegundo; todas as linhas com `created_at == cursor` sao puladas na proxima pagina. Keyset pagination exige chave composta `(created_at, id)`. Errado.

6. **Filtro de IA por substring fragil e com falso-negativos (revalidacao item 2 — PERSISTE).** `isAIAction` = `details.includes('assistente de IA')` (HistoryView.tsx:73-75). Falso-negativos concretos: `'Extraida de nota por IA'` (AppRouter.tsx:353; useDataHandlers.ts:233 — sem o marcador) e `'Ligada a meta ... via sugestao da IA'` (useAIHandlers.ts:131) ficam fora do filtro "So acoes da IA", embora sejam acoes originadas pela IA. Qualquer troca de palavra no rotulo quebra o filtro silenciosamente; nao existe campo estruturado (ex.: `source: 'user'|'ai'|'automation'`) no schema (fase_3_1_activity_log.sql L11-20). Errado (fragil) e incompleto (falso-negativos).

7. **`formatWhen` sem guarda para datas futuras (revalidacao item 6 — raiz PERSISTE, sintoma ALTERADO).** Nao ha tratamento de `diffMs < 0` (HistoryView.tsx:53-65). Na pratica, qualquer `diffMin < 1` — incluindo todos os negativos — cai no ramo `'agora mesmo'` (L58), entao uma entrada com `created_at` futura (relogio do cliente adiantado gera `createdAt` futuro nas entradas otimistas, useAppData.ts:88; skew cliente×servidor) exibe "agora mesmo" indefinidamente, **nao** "ha -5 min" como a revalidacao supunha. O bug existe, mas o sintoma real e "agora mesmo" para futuras. Errado.

8. **Edicao de tarefa loga `status_changed` mesmo sem mudanca de status.** TasksView.tsx:366 grava `${editingTask.status} -> ${status}` em **toda** edicao salva (ex.: so mudou o titulo) → entrada de auditoria enganosa "todo -> todo". Alem disso, o texto da mudanca de status e gravado com virgulas de espacos inconsistentes (`${task.status} -> ${newStatus}`), sem normalizacao. Errado (fidelidade de auditoria).

9. **Eventos de habitos assimetricos.** `toggleHabitForDate` so registra `completed` ao **marcar** hoje (`dateStr === todayStr && !habit.history.includes(dateStr)`, useDataHandlers.ts:151-155); desmarcar o check-in, completar em dias passados e pausar/reativar (HabitsView L349/357) nao geram nenhuma linha. O historico conta "conclui habitos" mas nao "desfez habitos". Incompleto.

10. **Acessibilidade e semantica da lista.** O select de filtro tem `id="history-entity-filter"` (HistoryView L99) mas **sem `<label htmlFor>`** (apenas icone decorativo ao lado, L97); a lista usa `div`s sem papel de lista/item (`role="list"/"listitem"` ou `<ul>/<li>`, L145-168); o estado de carregamento ("Carregando historico...", L115) nao e `aria-live`; o botao "Carregar mais" nao indica progresso (nao recebe `loadingMoreHistory`). Nada impede o uso (botoes e select sao nativos), mas e abaixo do padrao de a11y. Atras-do-mercado/fraca.

11. **Sem deep link para a entidade (revalidacao item 3 — PERSISTE).** `entityId` existe no modelo (types.ts:345) e chega ate a UI, mas o `entityTitle` e um `<span>` estatico (HistoryView.tsx:155); nenhum clique navega para a tarefa/meta/nota de origem (nao ha rota nem callback). Num log de auditoria, poder ir do evento ao objeto e funcao basica (Notion/Linear permitem). Atras-do-mercado.

12. **Sem busca por texto (revalidacao item 4 — PERSISTE).** So existe filtro por entidade/IA (HistoryView L98-109); nao ha campo de busca sobre titulo/detalhes. Com paginacao por cursor e filtros client-side, procurar uma acao antiga exige paginar tudo sob "Todas as entidades" primeiro (o botao de carregar mais some quando um filtro esta ativo, L127). Atras-do-mercado.

13. **Resiliencia da gravacao.** `logActivity` e fire-and-forget sem retry/backoff (diferente do save principal, que tem E6 backoff 1s→3s→8s, useAppData.ts:157-159): em falha de rede, a linha de auditoria e perdida em silencio (so `console.error`, activity.repository.ts:82-84). Aceitavel por design documentado, mas contradiz o proposito de auditoria — nao ha fila, retry nem reconciliacao posterior.

14. **Conflito documental schema×tipos.** A migration lista `action` com 4 valores (fase_3_1_activity_log.sql:17) mas `ActivityAction` tem 6 (types.ts:340: + `rescheduled`, `linked_to_goal`); sem CHECK constraint no BD (migration L11-20 nao define), a integridade depende so do frontend. Tambem nao ha retencao/TTL (append-only ilimitado) nem indice para filtros por `entity_type` (filtro e client-side, HistoryView L80-84, so sobre paginas ja carregadas).

---

## 4. Comparacao com o padrao do mercado (Notion, Linear, ClickUp activity logs)

- **Notion** (historico de pagina): trilha completa por objeto com diff de campos, autor, carimbo de tempo e **revert** de versoes. O Organiza nao tem diff de campos nem restauracao; a edicao de tarefa loga so `status_changed` (as vezes "todo -> todo", item 8), e edicoes de meta/habito/nota/plano nao logam nada (item 1).
- **Linear** (activity feed): cada mudanca de issue/project aparece com ator, mudanca de campo nomeada e **link clicavel para a issue**; feed paginado por cursor real com estado "fim" correto. O Organiza falha no link clicavel (item 11) e tem paginacao com estado final quebrado e duplicatas (itens 3-5).
- **ClickUp** (activity + audit log): filtros por tipo de acao, busca de texto livre e, em planos enterprise, log de auditoria de acesso. O Organiza tem filtro por entidade mas nao busca (item 12) nem filtro por acao individual.
- **Diferencial do Organiza:** `entityTitle` como snapshot (legivel pos-exclusao, types.ts:335-337) e a tag `#automation:<ruleId>` estriada na UI (HistoryView L159-161) — bons. Mas, no agregado, o modulo entrega um feed parcial enquanto o mercado entrega trilha de auditoria utilizavel para investigacao. Atras-do-mercado em: cobertura, deep link, busca, fidelidade de eventos, a11y.

---

## 5. Funcionalidades ausentes ou fracas

| Gap | Classificacao | Porque importa |
|---|---|---|
| Cobertura incompleta: metas, habitos, planos, notas, planejamento, anexos, regras de automacao e config sem registro | Errado (funcionalidade central prometida e nao entregue) | Auditoria com lacunas nao permite reconstruir o que aconteceu; comentario do proprio codigo assume a falha (HistoryView L14-19) |
| Entidade `plan` sem nenhum registro, mas com filtro na UI | Errado (inconsistencia produto-codigo) | Filtro "Plano" e sempre vazio — falsa promessa visivel ao usuario (HistoryView L37, L107) |
| Paginacao: `hasMore` desligado do estado real, fim inalcancavel com 50+ entradas | Errado (bug de estado) | Usuario fica preso em "Carregar mais" sem feedback de fim (AppRouter L363 vs useAppData L103-105) |
| Paginacao: duplicatas otimistas × BD ao carregar mais; cursor por `created_at` pula linhas de mesmo timestamp | Errado (bug de dados) | Lista mostra acao 2x e linhas somem em paginas seguintes (useAppData L85-91/102; activity.repository L34-36) |
| Filtro de IA por substring `details.includes('assistente de IA')` | Fraco (acoplado a texto livre) | Falso-negativos: "Extraida de nota por IA" e "via sugestao da IA" somem do filtro (HistoryView L73-75; AppRouter L353; useAIHandlers L131) |
| Sem deep link do evento para a entidade | Atras-do-mercado | Log de auditoria sem navegacao e vitrine, nao ferramenta (HistoryView L155) |
| Sem busca por texto (titulo/detalhes) | Atras-do-mercado | Notion/Linear/ClickUp buscam; aqui, achar acao antiga exige paginar tudo sob "Todas" (HistoryView L98-109, L127) |
| `formatWhen` sem guarda de datas futuras → "agora mesmo" | Errado (bug de exibicao) | Entradas futuras (relogio cliente adiantado) mostram "agora mesmo" indefinidamente (HistoryView L53-58) |
| Edicao de tarefa loga `status_changed` mesmo sem mudanca de status | Errado (fidelidade) | Auditoria registra "todo -> todo"; diff real de campos ausente (TasksView L366) |
| Habitos: desmarcar/pausar nao registram | Incompleto | Assimetria: so o lado "bom" do evento vira linha de auditoria (useDataHandlers L151-155; HabitsView L349/357) |
| Acessibilidade: select sem `<label>`, lista sem semantica, sem aria-live, sem indicador de carregamento no botao | Fraco | Leitura por leitor de tela degradada (HistoryView L97-109, L127-139, L145) |
| Fire-and-forget sem retry/reconciliacao | Fraco (risco de perda) | Falha de rede perde a linha de auditoria em silencio (activity.repository L56-62, L82-84) |

---

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Centralizar o log em um unico ponto obrigatorio**: converter `recordActivity` em etapa de um pipeline de mutacao (ou hook `useMutationWithAudit`) e fazer GoalsView, HabitsView, PlansView/PlansSection, NotesView, PlanningView, DashboardView e SettingsView passarem por ele — cobrindo create/edit/status/delete de todas as entidades e config. Remover o comentario de pendencia (HistoryView L14-19) so apos a cobertura completa.
2. **Adicionar coluna estruturada `source` (`'user' | 'ai' | 'automation'`)** no `activity_log` (migration nova) e gravar por parametro de `recordActivity`, substituindo a substring `includes('assistente de IA')` por filtro de campo (HistoryView L73-75). Corrigir os rotulos sem marcador ("Extraida de nota por IA", "via sugestao da IA") enquanto o campo novo nao existe.
3. **Ligar `hasMore` ao estado real**: passar `activityLogHasMore` (useAppData L103-105) ao HistoryView via AppRouter, em vez de `activityLog.length >= 50` (AppRouter L363); remover `activityLogHasMore` morto ou consumi-lo.
4. **Reconciliar entradas otimistas**: ao carregar paginas, deduplicar por `(entityType, entityId, action, createdAt)` ou reconciliar o id local com o uuid do BD (ex.: resposta de `logActivity` retornando a linha inserida); alternativamente, usar `upsert` com id cliente persistido.
5. **Cursor composto `(created_at, id)`**: alterar `fetchActivityLog` para `.or(\`created_at.lt.<cursor>\`,\`created_at.eq.<cursor>,id.lt.<cursorId>\`)` (ou `(created_at, id) < (c, i)`) e passar `lastId` no cursor — elimina o salto de linhas de mesmo timestamp (activity.repository L34-36; useAppData L97-100).
6. **Corrigir `formatWhen`**: guarda `if (diffMs < 0) return date.toLocaleDateString(...)` (ou "agora mesmo" so para `diffMs` dentro de ±30s) — cobre datas futuras por skew de relogio (HistoryView L53-65).
7. **Fidelidade de eventos**: (a) TasksView L366 — so logar `status_changed` se `status !== editingTask.status`, senao logar `updated`/detalhe de edicao; (b) `toggleHabitForDate` — logar tambem desmarcar e dias passados; (c) logar pause/active de habitos e status de metas (GoalsView L522-540).
8. **Deep link**: tornar `entityTitle` clicavel (botao/link) que navega para a aba da entidade e seleciona o id — `App.tsx` ja tem `setSelectedTaskId`/`setActiveTab` e `prefillGoalId` (App.tsx:74-80); falta um callback `onOpenEntity(type, id)` para HistoryView.
9. **Busca por texto**: input de busca filtrando `entityTitle`+`details` no client (sobre paginas carregadas) e, a medio prazo, filtro server-side no `fetchActivityLog` (parametros `q`, `entityType`, `action`).
10. **Acessibilidade**: `<label htmlFor="history-entity-filter">`, semantica de lista (`<ul>`/`<li>` ou `role="list"/"listitem"`), `aria-live="polite"` no carregamento, `disabled`+texto de progresso no botao "Carregar mais" (receber `loadingMoreHistory`).
11. **Resiliencia**: retry com backoff no `logActivity` (espelhar E6 do save principal, useAppData L157-159) ou fila local com flush; opcionalmente `logActivity` retornar a linha inserida para reconciliacao (item 4).
12. **Integridade do BD**: CHECK constraint em `action`/`entity_type` alinhada a `types.ts` (6 acoes, 5 entidades), atualizar o comentario da migration (fase_3_1_activity_log.sql L17), e definir politica de retencao/arquivamento para o append-only ilimitado.

---

## 7. Prioridade

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Cobertura completa (todos os handlers de mutacao logam) | Funcional/Correcao | Alto | Medio | **P0** | Sem isso o modulo nao e trilha de auditoria; e a promessa central (types L331-338) |
| Corrigir paginacao: `hasMore` real + dedupe otimista + cursor composto | Correcao de bug | Alto | Medio | **P0** | Duplicatas e perda de linhas corrompem o proprio registro (itens 3-5) |
| Campo estruturado `source` (IA/user/automation) | Funcional | Medio | Baixo | P1 | Elimina falso-negativos do filtro IA (item 6) |
| Deep link evento→entidade | Funcional | Medio | Baixo | P1 | Funcao basica de activity log no mercado (item 11) |
| `formatWhen` datas futuras + edicao loga so mudanca real | Correcao de bug | Baixo | Baixo | P1 | Correcoes baratas de fidelidade/exibicao (itens 7-8) |
| Busca por texto | Funcional | Medio | Medio | P2 | Esperado em Notion/Linear/ClickUp; exige decisao client vs server |
| Acessibilidade (label, semantica, aria-live) | Qualidade | Baixo | Baixo | P2 | Ajustes pontuais no HistoryView |
| CHECK constraints + retencao + comentario migration | Integridade/Manutencao | Baixo | Baixo | P2 | Evita divergencia schema×tipos e crescimento ilimitado |
| Retry/backoff no `logActivity` | Resilicencia | Medio | Medio | P2 | Perda silenciosa em falha de rede contradiz auditoria |

---

## 8. Veredito do modulo

**Nota: 5,5/10** — A base (schema generico append-only com snapshot de titulo, RLS por usuario, indice de paginacao, filtros por entidade/IA e iconografia) e solida, mas o modulo nao entrega a promessa de trilha de auditoria: cobertura parcial assumida no proprio codigo, paginacao com estado final quebrado e duplicatas, filtro de IA por substring com falso-negativos, sem deep link, sem busca e sem guarda de datas futuras — um "feed de atividades" parcial, ainda longe de um "historico/auditoria" utilizavel para investigacao.

### Conflitos documentais (subsecao final)

- **Schema vs codigo:** migration documenta `action` com 4 valores ('created' | 'completed' | 'status_changed' | 'deleted', fase_3_1_activity_log.sql:17), mas `ActivityAction` tem 6 (types.ts:340: + 'rescheduled', 'linked_to_goal'). Sem CHECK constraint, o BD aceita qualquer texto.
- **Comentario do codigo vs realidade:** HistoryView L14-19 afirma que "edicao de campos e criacao dentro das telas de detalhe ainda nao passam por um handler central" — confirmado por grep (GoalsView/HabitsView/PlansView/NotesView/PlanningView sem `recordActivity`); TasksView ja foi parcialmente corrigido ("D8", TasksView L365-366, L420-422), entao o comentario esta desatualizado para tarefas (edicao e criacao em detalhe AGORA logam, mas a frase cobre "TasksView, GoalsView etc.").
- **`activityLogHasMore` declarado e retornado mas nunca consumido** (useAppData L69/L240; AppRouter usa heuristica `length >= 50` L363) — estado morto indicando wiring incompleto entre hook e UI.
- **Nota de revalidacao Rodada 2:** itens (1) cobertura [PERSISTE]; (2) filtro IA substring [PERSISTE, com 2 falso-negativos identificados]; (3) sem deep link [PERSISTE]; (4) sem busca [PERSISTE]; (5) paginacao [ALTERADO — mecanismo existe, mas com defeitos novos identificados: hasMore errado, duplicatas otimistas, cursor mono-chave]; (6) formatWhen futuro [raiz PERSISTE, sintoma ALTERADO: exibe "agora mesmo", nao "ha -5 min", pois `diffMin < 1` captura negativos].
