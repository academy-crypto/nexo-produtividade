# Auditoria de Banco de Dados e RLS — AUDITOR LOOP R5

Método: leitura direta de todas as 20 migrations em `supabase_migrations/` + código cliente (`src/data/repositories/*`) e backend (`server/services/*`). Sem acesso runtime ao banco nesta sessão (shell do ambiente indisponível — ver `test-evidence.md`); itens não confirmáveis estaticamente estão marcados `DESCONHECIDO`.

## Matriz por tabela

| Tabela | Origem | RLS | Política | Leitura cruzada | Escrita cruzada | Veredito |
|---|---|---|---|---|---|---|
| goals, tasks, habits, planning, reviews, plans, notes, task_templates | fase_0_core_schema.sql | ✅ | `USING (auth.uid() = user_id)` | Bloqueada | Bloqueada¹ | PASS |
| user_data (legado JSONB) | fase_0 | ✅ | own-row | Bloqueada | Bloqueada | PASS (deprecated, sem dados ativos) |
| subtasks | fase_0 + fase_4_1 | ✅ | own-row direta por `user_id` (fase_4_1 substituiu o JOIN por tasks) | Bloqueada | Bloqueada¹ | PASS |
| activity_log | fase_3_1 | ✅ | select/insert/delete own (com WITH CHECK no insert) | Bloqueada | Insert só próprio | PASS |
| ai_conversations | fase_3_1_ai_conversations | ✅ | FOR ALL own + WITH CHECK | Bloqueada | Bloqueada | PASS |
| automation_rules | fase_3_2 | ✅ | 4 operações own | Bloqueada | Bloqueada | PASS |
| habit_entries | fase_10_2 | ✅ | own + WITH CHECK | Bloqueada | Bloqueada | PASS |
| notification_preferences | fase_11_2 | ✅ | own + WITH CHECK | Bloqueada | Bloqueada | PASS |
| notification_log | fase_11_2 | ✅ deny-all (sem policies) | só service_role | Bloqueada | Bloqueada | PASS |
| google_tokens | fase_8_1 | ✅ deny-all (sem policies) | só service_role | **Bloqueada** (refresh token do Google nunca exposto ao cliente) | idem | PASS |
| task_calendar_links | fase_8_2 | ✅ deny-all | só service_role | Bloqueada | Bloqueada | PASS |
| automation_runs | fase_12_1 + fase_14 | ✅ | SELECT/INSERT via JOIN automation_rules.user_id (+ coluna user_id da R4) | Bloqueada | Bloqueada | PASS |
| attachments (metadados) | fase_5_2 | ✅ | 4 políticas explicitamente separadas, insert com WITH CHECK | Bloqueada | Bloqueada | PASS |
| storage.objects bucket `attachments` | fase_5_2 | bucket privado | `(storage.foldername(name))[1] = auth.uid()::text` p/ select/insert/delete | Bloqueada | Bloqueada | PASS |
| **ai_sessions** | **criada manualmente no SQL Editor** (confirmado em fase_15, L7-8) | **DESCONHECIDO** | **DESCONHECIDO** | potencialmente exposta | potencialmente exposta | **SUSPEITA→mitigada por migration fase_16 (ver abaixo)** |
| **ai_session_messages** | manual | **DESCONHECIDO** | — | idem (nota: mensagens de sessão hoje vivem só em localStorage — tabela possivelmente vazia/legado) | idem | idem |
| **ai_agents** | manual | **DESCONHECIDO** | — | expõe system_prompt/goal do usuário | idem | idem |

¹ Em PostgreSQL, quando a política tem apenas `USING`, a mesma expressão é aplicada como `WITH CHECK` implícito para INSERT/UPDATE — cobre escrita em nome de outro usuário. Onde os desenvolvedores adicionaram `WITH CHECK` explícito (attachments, habit_entries, notification_preferences, ai_conversations), confirmado idêntico.

## Achados

### [RLS-01] Tabelas `ai_sessions` / `ai_session_messages` / `ai_agents` criadas fora do processo de migrations — RLS não comprovável — Estado 2→3 (correção fornecida)
- Criticidade: **ALTA (potencial)** — se RLS estiver desligado, qualquer usuário autenticado lê/escreve sessões e agentes de outros usuários diretamente via PostgREST (Supabase concede privilégios a `anon`/`authenticated` por padrão em tabelas novas).
- Evidência: nenhuma migration cria essas 3 tabelas (inventário completo de `supabase_migrations/` conferido); `fase_15_ai_sessions_archived_at.sql` L7-8 declara que `ai_sessions` foi "criada manualmente (SQL Editor)". Caminhos normais do app passam pelo backend autenticado (`/api/ai/sessions`, `/api/ai/agents` com service_role + `.eq('user_id')`) — mas isso não protege contra acesso direto ao PostgREST.
- Dados afetados: títulos/resumos de conversas, definições de agentes (system_prompt pode conter informação pessoal), metadados.
- Correção implementada: `supabase_migrations/fase_16_ai_tables_rls.sql` (idempotente, não-destrutiva — mesmo padrão de aplicação manual das fases 13–15). **Requer aplicação humana no SQL Editor antes de considerar PASS.**
- Risco residual: enquanto a migration não for aplicada, o estado real permanece DESCONHECIDO.
- Teste pós-aplicação (para o verificador): `select relname, relrowsecurity from pg_class where relname in ('ai_sessions','ai_session_messages','ai_agents');` → todos `true`; e via anon key: `GET /rest/v1/ai_sessions` com JWT de usuário A não retorna linhas de B.

### [RLS-02] FKs de ligação sem validação de propriedade — informativo
- `tasks.goal_id → goals(id)`, `notes.linked_task_id/linked_goal_id`: FK valida existência global, não posse. Usuário A pode apontar sua tarefa para o id de uma meta de B (que ele precise conhecer previamente). Vazamento limitado à aceitação da FK; frontend só resolve nomes a partir dos próprios dados. Sem correção necessária neste porte (app pessoal single-tenant-lógico).

### [RLS-03] IDs de entidade gerados no cliente (texto) — informativo
- PKs textuais globais permitem teoricamente "squatting" de id entre usuários (colisão gera erro de unique, não vazamento). IDs reais são UUIDv4 (`crypto.randomUUID`) — risco prático desprezível.

### [RLS-04] Possível drift de tipos entre migrations e banco vivo — DESCONHECIDO
- `fase_5_2_attachments.sql` declara `linked_task_id uuid references tasks(id)` mas `tasks.id` é `text` (fase_0) — esse statement falharia se executado literalmente contra o schema atual; como o script é guia de colagem no SQL Editor (não-transacional), o estado real da tabela `attachments` pode divergir do arquivo.
- Impacto de segurança: nenhum direto (RLS por `user_id` independe disso). Impacto de integridade/governança: médio.
- Ação recomendada: rodar `\d attachments` no SQL Editor e registrar o schema real; normalizar numa migration futura.

## Confirmação dos itens do loop anterior (coordenação)
- `automation_runs.user_id` na coluna + índices: presente em fase_14 (aplicada pelo usuário — `implementation-loop-state.json` L55). Código `automation.service.ts` coerente (L61/L96/L104). **Re-confirmado em código.**

## Conclusão parcial
Banco relacional principal: **bem protegido** (padrão consistente own-row; tabelas sensíveis de backend em deny-all). Único risco relevante: as 3 tabelas de IA criadas fora do versionamento — mitigação fornecida (fase_16), pendente de aplicação e verificação.
