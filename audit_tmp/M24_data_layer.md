# M24 - Camada de dados / repositorios do cliente

**Auditoria** — Rodada 2 (itens de revalidação marcados [RESOLVIDO]/[PERSISTE]/[ALTERADO]).
**Escopo**: `src/data/repository.ts` (barrel), `src/data/repositories/*` (14 arquivos), `src/supabaseClient.ts`, tipos em `src/types.ts`, migrations em `supabase_migrations/*.sql`.
**Regra**: toda afirmação com evidência arquivo:linha. "Informação insuficiente" é usado literalmente quando não há como confirmar.

---

### 1. Funcao no produto/sistema

Camada única de acesso a dados do cliente: concentra leitura/escrita de toda a entidade de domínio (tasks, goals, habits, planning, reviews, plans, notes, templates, subtasks, habit_entries), do histórico de atividade, anexos (Storage + metadados), automações, preferências de notificação, conta (auth), integração Google Calendar, conversas/sessões/agentes/atividade de IA, e preferências de UI em localStorage. Substituiu o antigo blob JSONB (`user_data`) por tabelas relacionais com RLS. O `saveUserData`/`fetchUserData` é chamado por um debounce do App.tsx — o repositório é o "estado persistido" do app inteiro.

---

### 2. O que ja existe (evidencia direta, sem opiniao)

**Barrel `src/data/repository.ts` (147 linhas)** — re-exporta 39 funções e 7 tipos de todos os 10 repositórios (linhas 19-147). Todos os símbolos exportados existem nos módulos de origem (verificado função a função: fetchUserData, saveUserData, initUserData, fetchRecentPlanningEntries, lsGet, lsSet, prefs, fetchActivityLog, logActivity, fetchAttachments, uploadAttachment, deleteAttachmentFile, unlinkAttachment, getAttachmentSignedUrl, 9 de automations, changePassword, deleteAccount, 5 de calendar, fetchAIConversation, saveAIConversation, 6 de ai-sessions, fetchAIAgents, createAIAgent, deleteAIAgent, fetchAIActivityLog, logAIActivity, NATIVE_SKILLS, PRESET_AGENTS). Nenhum import quebrado.

**`core.repository.ts` (647 linhas)** — `fetchUserData` (L67-271): 9 queries em Promise.all filtradas por `user_id` (L96-104); subtasks buscados sequencialmente com `.in('task_id', userTaskIds)` (L120-123, comentário C-01 "nunca SELECT * sem escopo"). `saveUserData` (L291-616): upsert + delete por entidade com detecção de órfãos (goalId/taskId com warning L340-343, L409-412, L530-533, L561-568). `initUserData` é no-op (L280-282). `fetchRecentPlanningEntries` (L622-647).

**Migrations** — 17 arquivos em `supabase_migrations/`. Toda tabela com RLS: goals L55-58, tasks L82-85, subtasks L108-116 (policy EXISTS via tasks) e re-criada em fase_4_1 com `user_id` direto (L27-32), habits L136-139, planning L158-161, reviews L180-183, plans L199-202, notes L222-225, task_templates L245-248, user_data L29-32 (S3), habit_entries L30-34 (com WITH CHECK), automation_rules L24-27, automation_runs L36-56 (EXISTS via rules), notification_preferences L29-31, notification_log sem policy (deny-all, L46-47), activity_log L27-29, ai_conversations L20-23, attachments L25-28 (tabela) e L52-70 (Storage, path `{user_id}/...`), task_calendar_links sem policy (só service_role, L26-29).

**`preferences.repository.ts` (221 linhas)** — `lsGet`/`lsSet` com try/catch (L18-36), prefixo `orga_app_` (L13), objeto `prefs` com identidade, tema, layout, região, AI settings, notificações, recent searches (LRU 5, L172-186), cache de insights de hábito com TTL 24h (L189-219).

**`attachments.repository.ts` (159 linhas)** — upload com path `{userId}/{prefixo}-{nome}` (L64), sanitização de nome (L63), `upsert:false` (L68), cleanup de órfão se insert falhar (L90-94), signed URL 60 min (L152).

**`automations.repository.ts` (230 linhas)** — regras CRUD, `recordAutomationRun` com guard de unicidade `23505` (L124-137), idempotência por UNIQUE(rule_id, task_id, run_date) na migration fase_12_1.

**`ai-sessions.repository.ts` (172 linhas)** — híbrido API `/api/ai/sessions` + fallback localStorage; `ai-conversations` com limite de 30 msgs (L46); `ai-agents` com merge de preset agents; `ai-activity` localStorage-only (L12: "tabela ai_activity_log não existe no banco").

---

### 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **BUG CRÍTICO de fuso: due_date de tasks regride 1 dia a cada ciclo save/load em fusos negativos.** Save: `due_date: t.dueDate ? new Date(t.dueDate).toISOString() : null` (core.repository.ts L353) — `'YYYY-MM-DD'` é parseado como meia-noite UTC. Load: `dueDate: t.due_date ? isoToLocalDateStr(t.due_date) : ''` (L170) — `isoToLocalDateStr` usa `getDate()` local (dateUtils.ts L48-50). Em UTC-3 (Brasil), `2024-05-15T00:00:00Z` vira `2024-05-14` local. Como o save é disparado por debounce com o estado completo (comentário L285), cada save reescreve todas as tasks e a data anda 1 dia para trás a cada ciclo — corrupção acumulativa. É a única coluna core com timestamptz: planning/reviews/entry_date usam `date`/`text` e não sofrem.

2. **11 campos de tipos de domínio são "type-only": existem no TypeScript, não têm coluna no banco e não são mapeados em load nem em upsert** — ver tabela da seção 5. Fase 6.9 (goal status/progressMode), A2 (habits quantitativos: targetPerDay/unit/checkins/restDays), time blocking (dueTime/estimateMinutes), task→plan (planId), instâncias recorrentes (parentTaskId), P1/P2 de notas (tags/pinned/archived/soft-delete) e FASE 1.2/2.1 de planos (startDate/targetDate/milestones) são features que se perdem silenciosamente no primeiro save/load.

3. **`deleteAttachmentFile` ignora o resultado do `storage.remove`** (attachments.repository.ts L117): se a remoção do Storage falhar mas o DELETE da tabela for ok, a função retorna `true` e o arquivo fica órfão no bucket para sempre — sem retry, sem log do erro do remove (o erro de storage não é capturado em lugar nenhum). Mesmo padrão no cleanup de upload L93.

4. **Mensagens das sessões de IA são localStorage-only** (ai-sessions.repository.ts L165-172): `fetchAISessionMessages`/`saveAISessionMessage` só leem/escrevem `ai_messages_{sessionId}`; nenhuma chamada à API ou ao banco. O comentário em types.ts L218 afirma que mensagens do hub "vivem em `ai_session_messages`", mas este repositório nunca grava lá. Histórico de chat some ao limpar browser e não sincroniza entre dispositivos. Sessões em si têm persistência real com fallback local (L31-64).

5. **`deleteAISession` não apaga o cache de mensagens (prefixo inconsistente)** (ai-sessions.repository.ts L145): mensagens são gravadas via `lsSet` → chave real `orga_app_ai_messages_{sessionId}`, mas o delete usa `localStorage.removeItem('ai_messages_{sessionId}')` sem prefixo — a chave nunca é removida (órfão permanente). Mesma inconsistência: `habit_insights_cache_{userId}` sem prefixo (preferences L190/206) e `organiza_hub_ai_agents_v1` em ai-agents (L16).

6. **`fetchUserData` planning fallback sem ORDER BY** (core.repository.ts L208): `planningData[planningData.length - 1]` assume que o último elemento é o mais recente, mas a query (L100) não tem `.order()` — a ordem vinda do Postgres não é garantida; "último disponível" é indeterminado.

7. **Erros engolidos em massa com retorno vazio** — 14 pontos retornam `[]`/`null`/`false` com apenas `console.error`: fetchUserData (L107-112), activity (L40-43), automations (L32-35, L76-79, L169), attachments (L33-36), ai-conversations (L28-33), calendar (L151-154, L173-176). O usuário não recebe feedback de que os dados não foram carregados/salvos. Só `saveUserData` lança erro (L302-307). `logActivity` é fire-and-forget documentado (L56-62) — aceitável por design, mas significa perda de auditoria sem aviso.

8. **`prefs.getAiSettings` guarda `apiKey` em localStorage** (preferences.repository.ts L141-149): qualquer XSS lê chaves de LLM do usuário em claro. Risco de segurança, não de consistência.

9. **Campos sem migração silenciosa, sem erro** — como o upsert simplesmente não envia as colunas (ex.: habits sem `habit_status`), o Supabase não reclama (PGRST204 só ocorre se a coluna for enviada e não existir). O resultado é perda de dados em silêncio, invisível em runtime.

10. **Nota positiva (evidência de boas práticas adotadas)**: órfãos goalId/taskId desvinculados com warning (L340-343, 409-412, 530-533, 561-568); subtasks sempre escopadas (C-01); habit history migrado para habit_entries com backfill idempotente (fase_10_2 L38-44); idempotência de automação por UNIQUE (fase_12_1); guard persistido de sync do Calendar (fase_8_2); storage RLS por primeiro segmento do path (fase_5_2 L52-70).

---

### 4. Comparacao com o padrao do mercado (repository pattern, Supabase best practices)

**Acertos vs. mercado:**
- RLS em todas as 15 tabelas com `auth.uid() = user_id` (verificado nas migrations) — Supabase best practice básica, e a correção S3 (user_data sem RLS → RLS ligado) mostra maturidade de auditoria.
- `onConflict` explícito onde há unicidade composta: habit_entries (L455), ai_conversations (L48).
- Storage privado com convenção de path `{user_id}/...` e política de bucket por primeiro segmento — padrão documentado do Supabase.
- Backfill idempotente com `ON CONFLICT DO NOTHING` (fase_10_2) — padrão de migration correto.
- Scoping de subtasks para evitar leitura de dados de outros usuários (C-01).

**Desvios / atraso vs. mercado:**
- **Normalização de datas inconsistente**: há 4 representações (text `YYYY-MM-DD` em habit_entries e synced_due_date; `date` em planning/reviews/goals.due_date; `timestamptz` em tasks.due_date; ISO em created_at/completed_at). O bug do item 3.1 é consequência direta. Prática de mercado: coluna de data como `date` (sem hora) ou timestamptz + serialização consistente (ex.: enviar `YYYY-MM-DD` para coluna `date` em vez de `new Date(x).toISOString()`).
- **Estado inteiro salvo por debounce** (comentário L285): anti-pattern de granularidade — qualquer edição grava todas as tabelas e dispara delete/upsert de tudo (ex.: L329-334 deleta goals de cada save). Mercado: mutações por entidade/por comando (já adotado nos repositórios periféricos, não no core).
- **Delete-reinsert implícito**: o padrão "upsert ativos + delete removidos" por tabela (L313-335 etc.) sem transação — se um upsert falhar no meio, o estado fica parcial. Sem `supabase.transaction`/RPC.
- **Sem validação de entrada no cliente** (tipo/tamanho de arquivo, limites de string) — delegada 100% ao banco/RLS.
- **Campos type-only vs. schema real divergentes** — 11 campos em 5 entidades; prática de mercado: tipos gerados do schema (ex.: `supabase gen types`) para que o type nunca minta sobre o que persiste.
- **localStorage com 3 prefixos distintos** (`orga_app_`, `habit_insights_cache_`, `organiza_hub_ai_agents_v1`) — convenção única + helper de remoção (padrão: módulo de storage com namespacing por userId).
- **Mensagens de chat em localStorage** — atrás do mercado: espera-se persistência server-side (já existe `ai_conversations` para a thread global; falta `ai_session_messages`).

---

### 5. Funcionalidades ausentes ou fracas

**Mapa de campos dropados — TABELA POR TABELA** (tipo declara; migration não tem coluna; load/upsert não mapeiam):

| Entidade | Campo no tipo (types.ts) | Coluna no banco? | Load | Upsert | Gap | Classificacao | Porque importa |
|---|---|---|---|---|---|---|---|
| tasks | `dueTime`, `estimateMinutes` (L38-40) | não (migration L63-80) | não (L164-177) | não (L339-358) | **Campos dropados** | Errado | Time blocking/workload é calculado e nunca persiste |
| tasks | `planId` (L32) | não | não | não | **Campos dropados** | Errado | Cadeia task→plano (FASE 2.5) morre no reload |
| tasks | `parentTaskId` (L34) | não | não | não | **Campos dropados** | Errado | Vínculo de instâncias recorrentes (M-05) perdido |
| goals | `status` (L66) | **sim** (`status text`, L44) | **não** (L132-141) | **não** (L315-326) | **Campos dropados** | Errado | Fase 6.9: meta pausada/concluída/arquivada volta sempre "ativa" |
| goals | `progressMode`, `currentValue`, `targetValue`, `unit` (L70-74) | não | não | não | **Campos dropados** | Errado | Modo numérico de progresso (750/1000 livros) perdido |
| habits | `bestStreak` (L87) | não | não (L191-200) | não (L408-424) | **Campos dropados** | Errado | Recorde histórico de sequência perdido |
| habits | `habitStatus` (L95) | não | não | não | **Campos dropados** | Errado | Hábito pausado/arquivado volta "ativo" |
| habits | `targetPerDay`, `unit`, `checkins`, `restDays` (L98-105) | não | não | não | **Campos dropados** | Errado | A2: hábito quantitativo vira só binário |
| planning | — | todos em `content` jsonb ✓ | ✓ (L210-217) | ✓ (L486-498) | — | OK | — |
| reviews | — | todos em `content` jsonb ✓ | ✓ (L221-230) | ✓ (L503-516) | — | OK | — |
| plans | `startDate`, `targetDate`, `milestones` (L164-168) | não (só title/content, L188-197) | não (L233-242) | não (L528-550) | **Campos dropados** | Errado | FASE 1.2/2.1: datas e etapas do plano perdidas |
| notes | `category`, `tags`, `pinned`, `archived` (L261-267) | não (L206-220) | não (L245-253) | não (L559-582) | **Campos dropados** | Errado | P1: organização/tags/fixação perdidas |
| notes | `isDeleted`, `deletedAt` (L269-270) | não | não | não | **Campos dropados** | Errado | P2: lixeira/soft-delete não persiste (delete é hard no L585-588) |
| attachments | todos (L285-295) | ✓ (fase_5_2 + fase_6_3) | ✓ (L38-48) | — (insert direto) | — | OK | — |
| task_templates | `subtasks` (L305) | não | não (L256-264) | não (L591-605) | **Campos dropados** | Incompleto | Template com subtasks perde-as |

**Outros gaps:**

| Gap | Classificacao | Porque importa |
|---|---|---|
| Mensagens de sessão de IA só em localStorage (ai-sessions L165-172) | Errado | Histórico do Hub some com clear browser; não sincroniza entre dispositivos |
| `deleteAttachmentFile` ignora resultado do storage.remove (L117) | Errado | Arquivo órfão permanente no bucket em falha parcial |
| Sem validação de tipo/tamanho no upload de anexos (L56-112) | Incompleto | Anexo gigante/executável sobe e só o Storage limita |
| Planning fallback "último" sem ORDER BY (L208) | Errado | Pode restaurar planejamento de data antiga arbitrária |
| `repository.ts.backup` (1842 linhas) e `repository_old.txt` residuais em src/data | Incompleto | Código morto confunde; risco de editar o arquivo errado |
| Cache `habit_insights_cache` sem prefixo `orga_app_` (L190/206) | Incompleto | Convenção inconsistente; `clearHabitInsightsCache` remove chave legada `orga_app_habit_insights` que nunca é escrita |
| `ai_settings.apiKey` em localStorage em claro (L144) | Errado | XSS exfiltra chaves de LLM |
| upsert por debounce reescreve tudo (todas as tabelas) a cada save | Atras-do-mercado | Granularidade grosseira; delete/upsert desnecessários; sem transação |
| `logActivity` fire-and-forget (L56-62) | Incompleto | Auditoria pode ser perdida sem rastro (documentado, porém) |

---

### 6. Melhorias recomendadas (lista numerada concreta)

1. **Corrigir o round-trip de `tasks.due_date`**: mudar a coluna para `date` (migration `ALTER TABLE tasks ALTER COLUMN due_date TYPE date USING due_date::date`), ou, sem migration, salvar `t.dueDate` como string `YYYY-MM-DD` — PostgREST aceita `'YYYY-MM-DD'` em coluna `date` sem deslocamento. Nunca `new Date('YYYY-MM-DD').toISOString()` para coluna date. Adicionar teste de regressão com `TZ=America/Sao_Paulo` (ex.: `dueDateUtils.test.ts` existe — estender).

2. **Criar as colunas faltantes OU remover os campos dos tipos** (decisão de produto, mas sem migração não pode haver type-only): `tasks(due_time, estimate_minutes, plan_id, parent_task_id)`, `habits(best_streak, habit_status, target_per_day, unit, rest_days, checkins jsonb)`, `goals(progress_mode, current_value, target_value, unit)`, `notes(category, tags jsonb, pinned, archived, is_deleted, deleted_at)`, `plans(start_date, target_date, milestones jsonb)`, `task_templates(subtasks jsonb)`. Mapear em load/upsert do core.repository.ts. Alternativa imediata: remover os campos não persistidos dos tipos para o contrato não mentir.

3. **Mapear `goals.status` no load e upsert** (coluna já existe): `status: g.status || 'active'` no fetch e `status: g.status` no upsert — menor esforço, destrava Fase 6.9 no backend.

4. **`deleteAttachmentFile`: checar o resultado do `storage.remove`** — destruturar `{ error: removeError }`, logar, e só então deletar a linha; se o remove falhar, retornar false e expor mensagem. Mesmo no cleanup do upload (L93).

5. **Persistir mensagens de sessão de IA via API** (`/api/ai/sessions/:id/messages` ou tabela `ai_session_messages` com RLS) e tratar `deleteAISession` removendo a chave com o prefixo correto (`lsSet`/`lsGet` para remoção, ex. novo `lsRemove`, ou `localStorage.removeItem('orga_app_ai_messages_...')`).

6. **Unificar namespacing do localStorage**: criar `lsRemove` e prefixo único (`orga_app_`), migrar `habit_insights_cache_*` e `organiza_hub_ai_agents_v1`; cada chave sensível por usuário com sufixo userId (padrão já usado em `ai_sessions_{userId}`).

7. **Validação de anexos no cliente**: allowlist MIME + limite de tamanho (ex.: 10 MB) antes do upload; retornar erro amigável em vez de `null` mudo.

8. **Adicionar `.order('entry_date', { ascending: false })` na query de planning** (core L100) para o fallback "último disponível" ser determinístico.

9. **Feedback de erro ao usuário**: repositórios retornarem `{ data, error }` ou lançarem com mensagem amigável nos fluxos críticos de load; pelo menos um toast/snackbar quando `fetchUserData` retorna null.

10. **Remover `repository.ts.backup` e `repository_old.txt`** do source tree (git rm + .gitignore), ou movê-los para `docs/archive/` fora de src.

11. **Tipos gerados do schema** (`supabase gen types typescript`) para eliminar a classe inteira de divergência type-only vs. banco.

---

### 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Corrigir round-trip due_date (fuso) | Bug/Correção | Alto | Baixo | **P0** | Corrompe dados de tasks a cada save em fusos negativos (Brasil); acumulativo e silencioso |
| Campos type-only: criar colunas ou remover dos tipos | Bug/Correção | Alto | Médio | **P0** | 11 campos de 5 entidades (Fase 6.9, A2, P1/P2, time blocking) se perdem no primeiro save/load |
| Mapear goals.status (coluna já existe) | Bug/Correção | Médio | Baixo | **P1** | Status de meta nunca persiste; fix de 2 linhas |
| deleteAttachmentFile: tratar resultado do storage.remove | Bug/Correção | Médio | Baixo | **P1** | Órfãos permanentes no bucket; falha parcial reportada como sucesso |
| Persistir mensagens de sessão de IA no servidor | Funcionalidade | Médio | Médio | **P1** | Histórico do Hub é volátil hoje (localStorage) |
| Unificar namespacing localStorage (+ lsRemove) | Bug/Correção | Médio | Baixo | **P1** | Chaves órfãs (ai_messages) e 3 prefixos divergentes |
| Validação de tipo/tamanho de anexos | Funcionalidade | Médio | Baixo | **P2** | Proteção de custo/segurança do bucket |
| ORDER BY na query de planning | Bug/Correção | Baixo | Baixo | **P2** | Fallback "último" indeterminado |
| Feedback de erro ao usuário nos loads | Melhoria UX | Médio | Médio | **P2** | 14 pontos retornam vazio sem aviso |
| Remover backups residuais (repository.ts.backup, repository_old.txt) | Limpeza | Baixo | Baixo | **P3** | Código morto em src |
| Tipos gerados do schema | Melhoria de processo | Médio | Médio | **P3** | Elimina divergência contrato/banco na raiz |

---

### 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 5,5 / 10**

A camada está bem estruturada em repositórios especializados com RLS completo e correções documentadas (E1/E11/S3/C-01), mas carrega uma corrupção de dados ativa e silenciosa — o round-trip de `due_date` com deslocamento de fuso e 11 campos de domínio que o schema do banco não tem — fazendo do "persiste de verdade" a maior fragilidade do módulo: a arquitetura é de 8, a fidelidade dos dados é de 4.

---

### Conflitos documentais (subsecao final)

- **`initUserData`/comentários vs. banco**: core.repository.ts L278 diz "new users don't need a single row in user_data anymore" e a migration fase_0 L9-12 mantém `user_data` como "tabela legada... Não contém dados activos", com TODO de renomear para `_deprecated_user_data` (E1). Código 100% migrado; a tabela física permanece (com RLS ligado desde S3). Documentação parcialmente defasada: o TODO de rename segue pendente.
- **types.ts L218 vs. ai-sessions.repository.ts**: types.ts afirma que mensagens do hub "vivem em `ai_session_messages`" (Fase 2.2) — mas o repositório grava apenas localStorage e nenhuma migration cria `ai_session_messages`. Documentação descreve persistência que o código não implementa.
- **types.ts (Fase 6.9, A2, P1, P2, FASE 2.5, M-05) vs. migrations**: os comentários dos tipos descrevem features como implementadas; as migrations nunca criaram as colunas. Contrato de tipos "mentindo" sobre o que persiste.
- **fase_12_1 L34-35 ("O motor roda no backend com service_role, nunca no cliente") vs. automations.repository.ts**: o cliente expõe `recordAutomationRun`/`hasAutomationRunToday` (L124-155) que inserem/leem `automation_runs` com RLS do usuário. Não é contradição de segurança (RLS cobre), mas o comentário da migration descreve uma arquitetura (só backend) que o cliente também usa.

---

### Revalidacao Rodada 2 — resumo dos 8 itens

1. habits dropa opcionais → **[PERSISTE]** (dropa em load L191-200 e upsert L408-424; **e as colunas não existem** — nenhuma migration cria best_streak/habit_status/target_per_day/unit/rest_days/checkins)
2. tasks dropa dueTime/estimateMinutes/planId/parentTaskId → **[PERSISTE]** (load L164-177, upsert L339-358; colunas nunca migradas)
3. round-trip due_date desloca 1 dia em fuso negativo → **[PERSISTE]** (save L353 UTC-midnight, load L170 local; compounding)
4. user_data deprecada/C7 → **[ALTERADO]** código 100% relacional; tabela física permanece com RLS (fase_0 L29-32, S3); `initUserData` no-op; TODO de rename pendente
5. preferences lsGet/lsSet try/catch e prefixo → **[PERSISTE parcialmente]** try/catch ✓, prefixo `orga_app_` ✓ na maioria, mas `habit_insights_cache_*` sem prefixo e `deleteAISession` remove chave sem prefixo (órfão)
6. RLS em todas as queries → **[PERSISTE]** todas as 15 tabelas com RLS verificadas nas migrations; fetches filtram por user_id; mutações por id (automation rules, attachments, habit_entries, subtasks) dependem de RLS sem filtro explícito — aceitável com RLS correta, mas sem defesa em profundidade
7. attachments validação/delete/signed URLs → **[PERSISTE]** sem validação de tipo/tamanho; `storage.remove` ignorado (L117); signed URL 60 min ✓ (L152)
8. ai-sessions persistência → **[PERSISTE parcialmente]** sessões: API real + fallback localStorage ✓; **mensagens: localStorage-only** (L165-172) — persistência real ausente
