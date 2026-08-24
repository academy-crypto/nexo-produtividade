## M25 — Schema e migrations (Supabase + RLS)

### 1. Função no produto/sistema
Camada que define o contrato físico dos dados: tabelas relacionais com RLS por `user_id`, buckets de Storage privados, constraints de unicidade (idempotência de planejamento, revisão, automação) e backfills (habit_entries). É o ponto onde a promessa de isolamento por conta (LRD 1.1) é garantida — ou não.

### 2. O que já existe
Evidência direta (`supabase_migrations/`, 17 arquivos, 730+ linhas; lidos integralmente: fase_0, fase_2_1, fase_5_2, fase_6_3, fase_8_1, fase_10_2, fase_12_1; demais reportados pelo auditor M24 que leu as 12):
- **fase_0_core_schema.sql (248):** `user_data` JSONB legada (deprecada, E1 rename pendente) **com RLS habilitada (S3 fix)**; goals (id text, status text default 'active', due_date date, milestones jsonb); tasks (id text, due_date timestamptz, recurring jsonb deprecado + recurrence text); subtasks (user_id adicionado — E4); habits (history jsonb — E11); planning (UNIQUE(user_id, entry_date) — E2); reviews (UNIQUE(user_id, period_start, period_end) — E2); plans (title + content jsonb); notes (title/content/linked_task_id/linked_goal_id); task_templates. Todas com RLS `auth.uid() = user_id` e `DROP POLICY IF EXISTS` + `CREATE POLICY` (padrão idempotente).
- **fase_2_1:** `tasks.completed_at timestamptz` + índice (user_id, completed_at).
- **fase_5_2 (anexos):** tabela `attachments` com `linked_task_id uuid references tasks(id) ON DELETE CASCADE` e `linked_note_id uuid references notes(id)`; bucket privado `attachments`; policies RLS na tabela e no Storage (primeiro segmento do path = user_id).
- **fase_6_3 (anexos+meta):** `CREATE TABLE IF NOT EXISTS attachments` com `linked_task_id text references tasks(id) ON DELETE SET NULL`, `linked_note_id text`, `linked_goal_id text`; policy única `attachments_rls`; índice (user_id, created_at).
- **fase_8_1 (google_tokens):** refresh_token por user_id, **sem nenhuma policy RLS** (só service_role acessa — correto para segredo).
- **fase_10_2 (habit_entries):** PK (habit_id, entry_date) com `entry_date text 'YYYY-MM-DD'`; backfill idempotente a partir de habits.history; RLS com WITH CHECK.
- **fase_12_1 (automation_runs):** `UNIQUE (rule_id, task_id, run_date)`; RLS via EXISTS em automation_rules; o comentário do topo documenta o protocolo de idempotência (inserir → se ok, aplicar mutação).

### 3. Avaliação crítica
1. **[CRÍTICO] Migrations de `attachments` contraditórias e uma delas com FK inválida.** fase_5_2 referencia `linked_task_id uuid references tasks(id)` e `linked_note_id uuid references notes(id)` — mas `tasks.id` e `notes.id` são **text** (fase_0 L64/L208). Postgres rejeita FK com tipo divergente: num ambiente novo, a fase_5_2 falha em transação (tabela não é criada) e a fase_6_3 (IF NOT EXISTS, tipos corretos) é quem cria a tabela. Em produção onde a 5.2 rodou via SQL Editor (possivelmente ajustada à mão), a 6.3 **não corrige nada** (IF NOT EXISTS) e os comportamentos divergem: 5.2 `ON DELETE CASCADE` (apagar tarefa apaga anexo) vs 6.3 `ON DELETE SET NULL` (desvincula). O repositório trata anexos como desvinculáveis (unlinkAttachment), mas não há garantia de qual comportamento a tabela real tem.
2. **[CRÍTICO] Campos type-only do frontend sem coluna — perda silenciosa na primeira gravação.** Conferido contra fase_0 + fases específicas: tasks (due_time, estimate_minutes, plan_id, parent_task_id), habits (best_streak, habit_status, target_per_day, unit, rest_days, checkins — habit_entries não tem coluna de valor), goals (progress_mode, current_value, target_value, unit), notes (category, tags, pinned, archived, is_deleted, deleted_at), plans (start_date, target_date, milestones), task_templates (subtasks). Como o App grava o estado inteiro por debounce (core.repository upsert), esses campos **desaparecem no primeiro save** — é o mecanismo da perda de dados flagrada em M06/M08/M09/M17.
3. **`goals.status` existe como coluna (fase_0 L44) mas não é mapeado no load nem no upsert** (core.repository L132-141, L315-326) — pausar/concluir meta reverte no reload (pior que os type-only: a coluna está lá e é ignorada).
4. **RLS sem defesa em profundidade.** Todas as 15 tabelas têm policy `auth.uid() = user_id` (bom), mas as mutações por id nos repositórios (update/delete de automation_rules, unlinkAttachment, delete de habit_entries, subtasks) **não filtram user_id explicitamente** — dependem 100% da policy. Funciona hoje; uma policy ausente/errada numa tabela futura vira cross-tenant silencioso.
5. **Três representações de data na mesma base:** `due_date timestamptz` (tasks), `entry_date text 'YYYY-MM-DD'` (habit_entries), `period_start/period_end date` (reviews), `run_date date` (automation_runs). O backend usa `todayStr = new Date().toISOString().slice(0,10)` (**UTC**, notification.service L143) enquanto o frontend usa data local — `habit_entries.entry_date` e o digest podem divergir do dia civil do usuário em fusos extremos; e o bug de round-trip do `due_date` (M24) é consequência direta do timestamptz + normalização incompleta.
6. **`reviews.period_start/period_end` vs `weekStartDate/weekEndDate` do frontend** — mesmo conceito, nomes diferentes por camada; a Sidebar ainda lê `periodStart` (campo-fantasma, M01). Contract drift documental→código→banco.
7. **Nomeação das migrations não é cronológica:** fase_10, fase_11, fase_12 vêm ANTES de fase_2, fase_3, fase_4, fase_5 na ordem alfabética/do diretório. Qualquer orquestrador que rode em ordem de nome executaria fase_10_2 (habit_entries, depende de habits) antes de fase_2_1 — hoje não quebra, mas a convenção engana e impede ordenação confiável.
8. **`user_data` legada permanece** (deprecada, com RLS agora) — sem o rename E1 pendente, continua a ambiguidade de "qual tabela é a fonte de verdade".

### 4. Comparação com o padrão do mercado/engenharia
- **Padrão Supabase:** migrations incrementais com `IF NOT EXISTS`, FKs tipadas corretamente, RLS em TODA tabela nova + políticas por operação (SELECT/INSERT/UPDATE/DELETE), Storage com policy por path. O projeto segue isso em 90% dos casos — as exceções são exatamente as duas migrations de attachments e os campos type-only.
- **Contratos tipo↔schema:** o padrão é o tipo do frontend ser gerado/validado contra o schema (ou ter colunas equivalentes); aqui 11+ campos vivem só no TypeScript.
- **Forte:** idempotência real documentada (planning/reviews/automation_runs UNIQUE), google_tokens sem policy (segredo), backfill idempotente de habit_entries.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Colunas para campos type-only (11+ em 5 entidades) | Lacuna crítica | Perda silenciosa de dados no 1º save |
| Migration de attachments corrigida (tipos + comportamento único) | Lacuna crítica | Ambiente novo falha; prod indefinido |
| Mapeamento de goals.status no repository | Lacuna crítica | Status de meta nunca persiste |
| Defesa em profundidade (filtro user_id nas mutações por id) | Melhoria relevante | Cross-tenant se policy falhar |
| Fuso único para datas (backend UTC vs frontend local) | Melhoria relevante | Digest/habit_entries no dia errado |
| Ordenação cronológica das migrations | Otimização opcional | Convenção enganosa |

### 6. Melhorias recomendadas
1. Criar uma migration `fase_13` que: (a) `ALTER TABLE attachments` corrigindo tipos das FKs para `text` (drop+recreate das constraints) e definindo UM comportamento (recomendado: `ON DELETE SET NULL` para manter o anexo ao apagar a tarefa — coerente com unlinkAttachment); (b) adiciona as colunas faltantes com `ADD COLUMN IF NOT EXISTS` para tasks (due_time, estimate_minutes, plan_id, parent_task_id), habits (best_streak, habit_status, target_per_day, unit, rest_days), goals (progress_mode, current_value, target_value, unit), notes (category, tags, pinned, archived, is_deleted, deleted_at), plans (start_date, target_date, milestones); (c) mapeia `goals.status` no core.repository (load+upsert).
2. **Banco de dados relacional não é o lugar para dados transientes?** Não — aqui o fix é: alinhar o upsert para gravar SOMENTE colunas existentes OU criar as colunas (item 1); nunca confiar em "o Postgres aceita campo extra" (o PostgREST ignora colunas inexistentes silenciosamente — é isso que causa a perda).
3. Adicionar filtro `user_id` explícito nas mutações por id dos repositórios (automations, attachments, habit_entries, subtasks) — defesa em profundidade contra policy ausente.
4. Padronizar fuso: `entry_date`/`todayStr` sempre local (ISO-8601 com offset no backend ou conversão explícita), e normalizar `due_date` no load com o mesmo helper em todos os módulos (unificar dateUtils).
5. Renomear as migrations existentes ou adotar prefixo numérico sequencial (001_, 002_, …) para ordenação determinística.
6. Executar `user_data` rename (E1) e remover `recurring jsonb` (E9) numa migration de limpeza, após confirmar desuso.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Migration de correção (colunas + attachments + goals.status) | Bug de dados | Alto | Médio | **Crítica** | Perda silenciosa e contínua |
| Mapear goals.status no repository | Bug | Alto | Baixo | **Crítica** | Coluna existe, ignorada |
| Defesa em profundidade nas mutações | Segurança | Médio | Baixo | **Alta** | Cross-tenant latente |
| Fuso único (dateUtils) | Bug | Médio | Médio | **Alta** | Digest/streak no dia errado |
| Ordenação das migrations | Higiene | Baixo | Baixo | **Média** | Reproducibilidade |

### 8. Veredito do módulo
**Nota: 4,5/10.** RLS aplicada com disciplina e idempotência real em planning/reviews/automation_runs são pontos fortes, mas o schema está **à frente das colunas** (11+ campos type-only), as migrations de attachments são contraditórias com FK inválida, e goals.status existe e é ignorado — o banco é a fonte de verdade que o código não respeita, e quem paga é o usuário, com perda de dados silenciosa.

### Conflitos documentais
- Comentário da fase_10_2 diz "O código passa a ler/escrever daqui [habit_entries]" — o repositório NÃO mapeia checkins/valores (a tabela não tem coluna de valor); a afirmação vale só para datas de conclusão.
- fase_12_1 documenta o protocolo "inserir run → se ok, aplicar mutação" — automation.service.ts faz o oposto (insere antes e não trata conflito de unicidade) (M22).
- fase_0 diz user_data "Não contém dados activos" — mantida em produção com RLS; o E1 (rename) segue pendente.
