## M27 — Jobs e agendamento (scheduler.service.ts, notification.service.ts)

### 1. Função no produto/sistema
Camada que roda tarefas de fundo no servidor Express: ciclo de automação (regras: atrasadas → aumentar prioridade, marcar como adiado, reagendar) e resumo diário (digest por email com tarefas de hoje, atrasadas e hábitos em risco). Ambos rodam a cada 30 minutos via `setInterval`; o digest só dispara na hora UTC configurada (DIGEST_HOUR_UTC).

### 2. O que já existe
Evidência direta:
- **`scheduler.service.ts` (22 linhas):** `startNotificationScheduler()` — verifica `supabaseAdmin` (desliga se service role ausente), `setInterval(runAutomationCycle + runDigestCycle, 30min)`.
- **`notification.service.ts` (171 linhas):** `sendEmail(email, subject, html)` via Resend API (fetch POST, AbortSignal.timeout(10s), loga falha sem lançar); `alreadySentToday(userId, type, todayStr)` + `markSent` via `notification_log`; `buildDigestForUser(userId, todayStr)` — consulta tasks/habits/habit_entries com service_role, monta HTML, retorna null se vazio; `buildDailyBriefing(userId, todayStr)` — mesma lógica do digest, retorna JSON em vez de HTML; `runDigestCycle()` — lê `notification_preferences` com `daily_digest=true`, itera usuários, já enviado? → digest? → sendEmail → markSent.
- **`automation.service.ts` (125 linhas, M22):** `runAutomationCycle()` — para cada regra, calcula `daysOverdue` (quebrado: string compare vs timestamptz), aplica ação (raise_priority/set_status/reschedule) com `supabaseAdmin.from('tasks').update(...).eq('id', taskId)` **sem `.eq('user_id', userId)`**; insere `automation_runs` ANTES do update.
- Integração: `server.ts:136` chama `startNotificationScheduler()` no boot.

### 3. Avaliação crítica
1. **[CRÍTICO] Ciclo de automação roda sobre `setInterval` — não funciona em serverless.** O deploy Vercel (quebrado, M19) não sustentaria `setInterval`. Mesmo num deploy auto-hospedado, o ciclo morre com o processo — sem catch-up, sem persistência de agendamento. Se o servidor reiniciar, perde o ciclo da janela.
2. **[CRÍTICO] `runAutomationCycle` não tem `.eq('user_id', userId)` no update.** `automation.service.ts:99-102`: `supabaseAdmin.from('tasks').update({...}).eq('id', taskId)` — atualiza a tarefa de QUALQUER usuário que tenha o mesmo id (improvável colisão com ids text, mas possível se o cliente gerar ids curtos como "task_1"). Com service_role (ignora RLS), não há barreira.
3. **`runAutomationCycle` insere `automation_runs` ANTES do update** (automation.service.ts:86-97 vs 99-102) — se o update falhar, a run fica registrada sem efeito (a idempotência impede re-tentativa no mesmo dia). O protocolo documentado (fase_12_1 comentário) diz o contrário: inserir → se ok, aplicar.
4. **`daily_digest` e `buildDigestForUser`** duplicam lógica quase idêntica a `buildDailyBriefing` (duas implementações do mesmo resumo, uma HTML outra JSON, sem reuso).
5. **`DIGEST_HOUR_UTC` global e fixo** — sem fuso por usuário. Usuários em fusos distantes recebem o digest no meio da tarde ou da noite. A infraestrutura de notificação v2 (per-user timezone, push, weekly_review_reminder) segue pendente desde a Rodada 1.
6. **Sem lock distribuído** — se dois pods rodarem o scheduler, `runDigestCycle` é mitigado por `alreadySentToday` (notification_log), mas `runAutomationCycle` não tem proteção (corridas no insert de automation_runs podem duplicar execuções).
7. **`todayStr = new Date().toISOString().slice(0,10)`** (notification.service.ts:143) — data UTC contrasta com o frontend que usa `todayLocalStr()` (local). O `dueDateOf` compara `due_date.slice(0,10)` (UTC) com `todayStr` (UTC) — consistente dentro do backend, mas divergente do frontend. Usuário com tarefa "para hoje" no frontend pode não vê-la no digest porque o backend a vê como "amanhã" (ou vice-versa).
8. **`streak_risk_alert` e `weekly_review_reminder`** nas prefs de notificação (fase_11_2) mas **nunca lidos nem processados** por `runDigestCycle` — decorativos (M17 flagrou).
9. **Sem execução imediata no boot** — o primeiro ciclo de automação/digest só roda após 30 minutos. Se o servidor subir na hora do digest, perde a janela.

### 4. Comparação com o padrão do mercado/engenharia
- **Padrão:** agendamento externo (cron via Vercel Cron, pg_cron, Bull/BullMQ, cron job em serviço separado). `setInterval` num processo Node é frágil (não sobrevive a restart, não escala).
- **Padrão de notificação:** timezone por usuário, canais múltiplos (email + push), template de email separado da lógica de negócio. Aqui: HTML inline, fuso fixo, sem push.
- **Bom:** `AbortSignal.timeout(10s)` no envio de email, idempotência via `notification_log`, fallback silencioso quando `RESEND_API_KEY` ausente.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Agendamento externo (cron/Bull/pg_cron) | Lacuna crítica | setInterval não escala nem sobrevive |
| .eq('user_id', userId) no update da automação | Lacuna crítica | Service_role sem barreira |
| weekly_review_reminder e streak_risk_alert | Melhoria relevante | Prometidos, nunca entregues |
| Timezone por usuário | Melhoria relevante | Digest chega no horário errado |
| Lock distribuído | Melhoria relevante | Dupla execução com 2 pods |
| Catch-up após restart | Melhoria relevante | Janela perdida sem recuperação |

### 6. Melhorias recomendadas
1. Substituir `setInterval` por agendamento externo (Vercel Cron Jobs, cron-worker separado, ou pelo menos `node-cron` com verificação de `lastRun` no banco). Para o deploy auto-hospedado, manter `setInterval` como fallback mas com execução imediata no boot.
2. Adicionar `.eq('user_id', userId)` em TODAS as mutações do `automation.service.ts` (update e delete) — com service_role, não há RLS para proteger.
3. Inverter a ordem em `runAutomationCycle`: aplicar a mutação PRIMEIRO, depois inserir `automation_runs` com `ON CONFLICT DO NOTHING` (ou usar transação — mas Supabase/PostgREST não suporta transações multi-tabela via REST).
4. Remover duplicação `buildDigestForUser` / `buildDailyBriefing` — unificar num só helper com parâmetro de formato.
5. Implementar `weekly_review_reminder` e `streak_risk_alert` (notificação v2): usar o mesmo padrão de `notification_log` + `sendEmail` que o digest já tem.
6. Adicionar fuso por usuário (campo `timezone` nas `notification_preferences`) e calcular `DIGEST_HOUR_UTC` por usuário em vez de global.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| .eq('user_id') na automação | Segurança | Alto | Mínimo (1 linha) | **Crítica** | Service_role sem barreira |
| Ordem correta (mutação antes da run) | Bug | Alto | Baixo | **Crítica** | Idempotência quebrada |
| Agendamento externo (cron) | Operação | Alto | Médio | **Alta** | setInterval não escala |
| weekly_review_reminder + streak_risk_alert | Feature | Médio | Médio | **Média** | Decorativos hoje |
| Timezone por usuário | UX | Médio | Médio | **Média** | Notificação v2 |

### 8. Veredito do módulo
**Nota: 4,0/10.** O esqueleto existe (scheduler, digest, automação, idempotência via notification_log), mas as mutações da automação rodam com service_role SEM filtro de userId (risco cross-tenant), a ordem de operações inverte o protocolo documentado, duas implementações duplicam a mesma lógica, e as notificações prometidas (weekly_review_reminder, streak_risk_alert) são decorativas. O `setInterval` é frágil e não escala — o deploy serverless não o sustentaria. É o módulo com a nota mais baixa da auditoria.