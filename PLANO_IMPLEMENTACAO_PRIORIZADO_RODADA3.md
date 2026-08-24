# Plano de Implementação Priorizado — Organiza Hub

**Derivado de:** `AUDITORIA_ORGANIZA_HUB_RODADA3.md` (27 módulos auditados; seções 6.1 lacunas transversais, 6.3 roadmap, 6.4 conflitos documentais).
**Fonte de verdade:** código-fonte em `C:\Users\malj\App\produtividade`; cada item abaixo referencia o módulo e a melhoria que o originou.
**Data:** pós-auditoria Rodada 3.

---

## 0. Como ler este plano

- **Prioridade** — P0 (perda de dados ou falha de segurança ativa), P1 (funcionalidade prometida e quebrada), P2 (retenção/diferenciação).
- **Esforço** — S ≤ 1 dia, M ≤ 1 semana, L > 1 semana (estimativa para 1 dev full-stack).
- **Origem** — `Mn.k` = módulo n, melhoria k do relatório de auditoria.
- **Critério de aceite** — verificável no código ou em teste; não é "parece funcionar".
- **Ordem dentro de cada fase** — os itens mais dependentes vêm primeiro (schema antes de UI; contrato antes de feature).

---

## FASE 0 — Fundação de dados e segurança (P0) · ~2–3 semanas

Objetivo: parar a perda silenciosa de dados e fechar os furos de autorização antes de qualquer feature nova.

| ID | Item | Origem | Esforço | Critério de aceite |
|---|---|---|---|---|
| ORG-001 | **Migration de correção de schema**: adicionar colunas type-only (tasks: `due_time`, `estimate_minutes`, `plan_id`, `parent_task_id`; habits: `best_streak`, `habit_status`, `target_per_day`, `unit`, `rest_days`; goals: `progress_mode`, `current_value`, `target_value`, `unit`; notes: `category`, `tags`, `pinned`, `archived`, `is_deleted`, `deleted_at`; plans: `start_date`, `target_date`, `milestones`; task_templates: `subtasks`); corrigir FKs de `attachments` (tipos `text` + `ON DELETE SET NULL` único); mapear `goals.status` no load/upsert do `core.repository` | M25.1–2, M24, M06/M08/M09/M11/M17 | L | Migração `fase_13` roda limpa em ambiente novo; `grep` de cada campo type-only mostra coluna correspondente em migration; teste de round-trip: salvar hábito pausado → reload → continua pausado |
| ORG-002 | **Fuso unificado e round-trip de datas**: um único helper de normalização (salvar `YYYY-MM-DD` como data local consistente; carregar `timestamptz` → data local sem deslocar); substituir comparações cruas `dueDate === todayStr` por `getDateOnly`/`isSameDay`; backend passa a computar `todayStr` no fuso do usuário (ou UTC documentado e convertido) | M24.3, M27.7, M25.5, M06, M08, M10, M13, M22 | L | Teste unitário: em fuso UTC−3, salvar tarefa "2026-08-24" → load → `dueDate === '2026-08-24'`; kanban/sidebar/digest/automação todos usam o mesmo helper (grep por `new Date(.*).toISOString` em saves de data) |
| ORG-003 | **Autorização nas mutações com service_role**: `.eq('user_id', userId)` em todo update/delete do `automation.service.ts` (e auditoria de outras mutações service_role) | M27.1, M22.2, M24.6 | S | `grep -n "from('tasks').update"` → todos os updates filtram `user_id`; teste: task de outro usuário não é alterável |
| ORG-004 | **Contrato de feedback de IA corrigido**: frontend e backend no mesmo payload (`{messageId, rating}`), remover o tipo inline `{provider, rating}` do controller, remover ou implementar `AIFeedbackRequestBody` | M26.1, M21 | S | `POST /api/ai/feedback` com payload real do `rateMessage` retorna 200 e registra; `messageId`/`conversationId` validados |
| ORG-005 | **Deploy corrigido**: exportar `app` de `server.ts` (sem `listen` no topo em serverless); wrapper `api/server.js` usa o export; ou oficializar deploy auto-hospedado (`node dist/server.cjs`) e remover o caminho Vercel | M19.1, M19.2 | M | `curl` na URL de deploy retorna 200 no SPA e nas rotas `/api/*`; `npm run verify-deploy` passa |
| ORG-006 | **Bugs de UX de dados**: delete de nota (no-op → chama `confirmDelete`) e delete de anexo (stub → remove do Storage e da tabela, checando resultado do `storage.remove`) | M11.1, M12.1 | S | Excluir nota remove da lista e do banco; excluir anexo some do bucket (testar com arquivo real) |
| ORG-007 | **Automação com idempotência real**: aplicar a mutação primeiro, depois inserir `automation_runs` com `ON CONFLICT DO NOTHING`; tratar conflito como "já aplicado hoje"; consertar gatilho `overdue` (comparar `timestamptz` com a data atual, não string) | M27.3, M22.1, M14, M25 (fase_12_1) | M | Rodar regra 2x no mesmo dia → uma única execução; `automation_runs` ganha linha só quando a mutação teve efeito; tarefa atrasada 2 dias escala prioridade |
| ORG-008 | **Telemetria cross-tenant fechada**: `statsHandler` filtra por `userId` ou o endpoint sai do ar até existir feature de admin | M21.2, M26.4 | S | `GET /api/ai/stats` não devolve dados de outros usuários (teste com 2 contas) |

**Saída da Fase 0:** nenhuma gravação de dados é perdida silenciosamente; nenhuma mutação cross-tenant é possível; deploy responde; feedback de IA funciona.

---

## FASE 1 — Integridade funcional (P1) · ~3–4 semanas

Objetivo: transformar "UI promete, código não entrega" em funcionalidades de verdade, e eliminar o código morto que confunde.

| ID | Item | Origem | Esforço | Critério de aceite |
|---|---|---|---|---|
| ORG-009 | **Trilha de auditoria completa**: `recordActivity` em metas, hábitos (pausar/excluir), planos, notas (ciclo de vida), planejamento, anexos (upload/delete/unlink), automação (edição/aplicação), revisões; adicionar `'review'`, `'plan'`, `'note'` em `ActivityEntityType` | M15, M07/M08/M09/M10/M11/M12/M14 | L | Toda mutação relevante gera linha em `activity_log` (teste manual + grep: `recordActivity` presente nos módulos listados); Histórico mostra revisões e notas |
| ORG-010 | **Persistência dos campos de tarefa**: `dueTime`, `estimateMinutes`, `planId`, `parentTaskId` mapeados no upsert/load (depende de ORG-001); unificar as 3 implementações de recorrência em uma | M06.1–2, M24.2 | M | Criar tarefa com prazo/estimativa/subtarefa → reload → dados presentes; subtarefa órfã não reaparece |
| ORG-011 | **Command Palette decidida e entregue**: montar `CommandPalette` (código existe, 263 linhas — corrigir import `.jsx`) com navegação + criação de tarefa/nota; ou removê-la e o atalho ⌘K. Não deixar "instalada e inerte" | M03.2, M02, M04 | M | ⌘K abre paleta; digitar "criar tarefa X" cria; foco retorna ao campo; sem listener duplicado (4+ atualmente) |
| ORG-012 | **Automação editável e fonte única**: implementar `updateAutomationRule` (persistir edição de regra — hoje some no reload); unificar motor frontend (useEffect) e backend (setInterval) com idempotência compatível; expor histórico de execuções (`automation_runs` já existe) | M14.1–3, M22, M27.2 | L | Editar regra → reload → regra editada; regra não reaplica no mesmo dia; Histórico de automação mostra execuções |
| ORG-013 | **Export/import íntegro**: não corromper `planning` (objeto→array); incluir reviews/plans/templates/rules; validar versão e shape na importação; opção de anexos binários | M17.1–3, M09.3 | M | Export→import em conta limpa reproduz o estado (comparação de dados antes/depois); import rejeita arquivo de versão desconhecida com mensagem |
| ORG-014 | **Conta e sessão**: reset de senha (o código manda email mas a UI não expõe o fluxo); logout limpa TODAS as chaves (inclusive sem prefixo, ex.: `ai_messages_*`, `read_notification_ids`); onboarding pós-registro | M16.1–3, M24.4 | M | Fluxo "esqueci minha senha" completo; logout → login de outra conta não herda layout/templates/skills/busca |
| ORG-015 | **localStorage só na camada de repositório**: mover leituras diretas de `Header`, `useDashboardLayout`, `useCommandPalette`, `useCustomSkills`, `usePlanningTemplates`, `CalendarView` para os repositórios com prefixo + userId | M01.5, M02.3, M03.3, M05.2, M09.2, M13.2 | L | `grep -rn "localStorage" src --include="*.tsx" --include="*.ts"` → só em `src/data/repositories/*` e `src/utils` |
| ORG-016 | **Erros visíveis**: substituir `[]/null/true` engolidos por erros tipados com feedback de UI (toast/banner); distinção 401 (token) vs 503 (rede) no `getAuthenticatedUserId`; parar de vazar erro bruto do provider LLM (SSE/JSON) | M24.5, M22.4, M21.3, M23, M20.2 | L | Falha de load mostra aviso (não lista vazia silenciosa); blip de rede não desloga o usuário; erro de provider vira "assistente indisponível, tente de novo" |
| ORG-017 | **Custos e limites de LLM**: teto total de tokens no prompt (soma das seções ≤ limite do provider); caps por endpoint (`items`, mensagens, texto); timeout e `maxOutputTokens` no provider Gemini | M22.3, M22.5, M23.1–2, M21.4 | M | Payload ao provider nunca excede o teto (teste com contexto cheio); chamada Gemini não fica pendurada (timeout) |
| ORG-018 | **Notificações por fuso + tipos pendentes**: `timezone` por usuário nas prefs; `weekly_review_reminder` e `streak_risk_alert` processados de verdade (mesmo padrão do `daily_digest`); unificar `buildDigestForUser`/`buildDailyBriefing` | M27.5, M27.8, M27.4, M10 | M | Usuário em UTC−3 recebe digest às 8h locais (não UTC); revisão semanal dispara na 2ª feira; alerta de streak sai quando há hábito em risco |

**Saída da Fase 1:** cada tela promete exatamente o que entrega; o usuário vê erros quando há erros; contas não vazam entre si; custos de IA controlados.

---

## FASE 2 — Retenção e diferenciação (P2) · 1–2 meses

Objetivo: transformar os achados em vantagem competitiva (seções 6.2).

| ID | Item | Origem | Esforço | Critério de aceite |
|---|---|---|---|---|
| ORG-019 | **Deep links universais (`openEntity`) + ⌘K com ações**: clicar em qualquer resultado/card de qualquer tela abre a entidade (não só tarefas); paleta com criação e pergunta à IA | M02.4, M03.1, M07 | M | Link da semana → abre a revisão; link de meta → abre a meta; ⌘K cria tarefa/nota |
| ORG-020 | **Busca semântica integrada**: exibir `data.results` da busca semântica no modal (hoje descartados); modo "onde escrevi sobre X" | M03.5, M23.5 | M | Buscar "ideia de projeto" retorna nota/plano relevante com snippet; sem resultado mostra estado vazio honesto |
| ORG-021 | **Copiloto 7/7 ações**: `create_habit`/`create_note` alcançáveis (regex + execução); todas as 7 ações com confirmação no Hub e `recordActivity` com autoria de assistente | M04.2, M04.5, M22.6 | M | Pedir "crie um hábito de beber água" → hábito criado com confirmação na UI; trilha no Histórico |
| ORG-022 | **Agentes com limites reais**: `allowedActions` enforced no backend (hoje decorativo); skills isoladas por `userId`; atividade de IA real alimenta o Histórico | M05.1, M05.3 | L | Agente com `allowedActions: []` não executa nada; skill de outro usuário não aparece |
| ORG-023 | **Cron externo + lock**: migrar `setInterval` para Vercel Cron/pg_cron (ou worker dedicado) com execução imediata no boot e lock distribuído; assim automação e digest rodam sem app aberto | M27.1, M27.6, M27.9 | M | Matar o processo → cron externo continua rodando os ciclos; 2 instâncias não duplicam execução |
| ORG-024 | **Observabilidade**: request id + log estruturado (método/path/status/duração/userId) no `errorHandler` e em cada rota | M19.3, M20.4 | M | Incidente reproduzível em produção tem rastro único do request ao erro |
| ORG-025 | **Hardening básico**: Helmet, `x-powered-by` off, compression, rate limit por usuário (hash do token quando autenticado) | M19.5–7, M20.1, M21.1 | M | Headers de segurança presentes; usuário que excede cota não bloqueia vizinhos do mesmo NAT |
| ORG-026 | **Planejamento com fonte única**: `CalendarView` lê a mesma tabela `planning` que `PlanningView` (eliminar `orga_app_plannings_dict`); persistir `timeSlot`; time blocking no calendário | M13.3, M09.1 | M | Editar planejamento na visão do dia → reflete na tela de planejamento sem refresh manual |

**Saída da Fase 2:** os diferenciais de produto (paleta, deep links, busca semântica, copiloto, automação confiável, notificações) estão no ar e sustentáveis (custo, observabilidade, segurança).

---

## 1. O que muda para o USUÁRIO FINAL (antes → depois)

### Dados que sobrevivem (Fase 0)
- **Antes:** pauso um hábito e ele volta "ativo" no reload; meu plano perde metas e prazos; contador de sequência zera sem motivo; nota "fixada" deixa de ser fixada; subtarefa e estimativa somem.
- **Depois:** tudo o que eu salvo continua salvo — streak, estado do hábito, milestones do plano, notas fixadas/arquivadas, prazos e subtarefas de tarefa. Exportar e importar não corrompe meu planejamento semanal.
- **Por que importa:** confiança. Nenhuma feature de retenção funciona se o usuário percebe que o app "come" dados.

### Datas que fazem sentido (Fase 0)
- **Antes:** tarefa marcada "para hoje" aparece como atrasada ou para amanhã dependendo do fuso; o resumo diário pode chegar com o dia errado.
- **Depois:** "hoje" é hoje, no meu fuso, em todo lugar (kanban, sidebar, calendário, digest, automação).

### IA que responde (Fase 0/1/2)
- **Antes:** avaliar uma resposta dá erro silencioso; mensagens que escrevo no Hub de IA somem da tela; a citação de fonte aparece como chip vazio; "criar hábito" o assistente diz que fez e não cria.
- **Depois:** o 👍/👎 funciona e registra; o chat mostra minha conversa completa; fontes vêm com título legível; o assistente executa as 7 ações com confirmação visível (criar tarefa, hábito, nota, meta, reagendar…) e deixa rastro no Histórico.
- **Bônus:** a busca semântica responde "onde escrevi sobre X?" e abre a nota/plano certo.

### Automação que funciona (Fase 0/1/2)
- **Antes:** edito uma regra e ela volta ao padrão no reload; "tarefa atrasada → aumentar prioridade" nunca dispara; duas automações brigam entre si.
- **Depois:** regras editadas persistem; tarefas atrasadas escalam de verdade; vejo o histórico de execuções; a automação roda mesmo sem o app aberto (cron), com garantia de não repetir no mesmo dia.

### Navegação e atalhos (Fase 1/2)
- **Antes:** ⌘K não abre nada (prometido, instalado, inerte); link de uma meta não leva à meta.
- **Depois:** ⌘K navega, cria tarefa/nota e pergunta à IA; qualquer link/card abre a entidade certa.

### Conta e privacidade (Fase 1/2)
- **Antes:** sair de uma conta e entrar em outra herda layout, templates, skills e buscas; não há fluxo de "esqueci a senha" apesar do backend mandar email; botão de "entrar offline" visível em produção.
- **Depois:** logout limpa tudo; reset de senha funciona; só vejo meus dados (o app não mostra telemetria ou dados de outras pessoas).

### Notificações (Fase 1/2)
- **Antes:** só o resumo diário existe (e no fuso UTC); alerta de streak e lembrete de revisão semanal são promessas no código.
- **Depois:** resumo diário no meu horário local; lembrete de revisão semanal; alerta quando minha sequência de hábito está em risco.

### Erros honestos (Fase 1)
- **Antes:** tela vazia sem explicação quando algo falha; "Salvo" aparece mesmo quando a gravação falhou.
- **Depois:** erro visível e acionável; "não salvo" quando não salvou; um blip de internet não me desloga.

---

## 2. O que muda para o DESENVOLVEDOR (antes → depois)

### Contrato de dados (Fase 0/1)
- **Antes:** `types.ts` tem 11+ campos que o banco não tem — bugs silenciosos; descobrir exige comparar tipo ↔ migration na mão; `goals.status` tem coluna e o repositório a ignora.
- **Depois:** schema == types; qualquer campo novo exige migration + mapeamento (ou é rejeitado no CI); um único helper de data usado por front e back; testável (teste de round-trip de fuso).

### Segurança (Fase 0)
- **Antes:** mutações service_role sem filtro de `user_id` (um erro de policy vira cross-tenant); rate limit por IP; telemetria global vazando.
- **Depois:** defesa em profundidade (filtro explícito + RLS); rate limit por identidade; endpoints de telemetria escopados; `validateEnv` falha o boot se faltar credencial.

### Integração front↔back (Fase 0/1)
- **Antes:** payloads divergentes descobertos em runtime (feedback 400; `sources.noteTitle` vs `s.title`; `periodStart` vs `weekStartDate`); tipos duplicados em dois lugares que evoluem separados.
- **Depois:** contratos compartilhados (pacote `shared/types`) e validação de entrada por schema (zod) nas rotas de escrita — erro de contrato vira erro de compilação, não 500 em produção.

### Deploy e operação (Fase 0/2)
- **Antes:** wrapper Vercel chama `handler` inexistente (build sem export); sem request id, sem log estruturado; `setInterval` que morre com o processo; sem headers de segurança.
- **Depois:** deploy verificável (export de `app`, `verify-deploy`); logs com request id correlacionáveis; jobs em cron externo com lock; Helmet/compression ativos.

### Código-base (Fase 1/2)
- **Antes:** `asyncRoute` duplicado, `apiGuard` morto, `AIReviewFlow` sem import, `CommandPalette` nunca montada, `src/h` órfão, 2 motores de automação, `buildDigestForUser` vs `buildDailyBriefing` — 5 fontes de confusão que todo dev novo tem que desvendar.
- **Depois:** uma implementação por conceito; código morto removido; navegação e repositórios como única porta de entrada (localStorage só na camada de dados); padrões nomeados e documentados onde o LRD mentia (seção 6.4 aplicada).

### Qualidade (transversal)
- **Antes:** "funciona na minha máquina" (bugs de fuso, de fuso de novo); sem distinção 401/503; erros engolidos que somem.
- **Depois:** testes de regressão nos pontos que já quebraram (datas, automação, feedback, export/import); erros tipados; métricas de custo de IA (telemetria com tokens); CI com lint+test+verificação de schema.

---

## 3. Métricas de sucesso (como saber que o plano funcionou)

| Métrica | Meta | Como medir |
|---|---|---|
| Campos type-only | 0 | Script comparando campos de `types.ts` com colunas das migrations |
| Round-trip de data | 100% | Teste unitário em fuso UTC−3 (salvar → carregar → mesma data) |
| `POST /api/ai/feedback` | 200 com payload real | Teste de integração com o payload do `rateMessage` |
| Mutações service_role | 100% com `user_id` | grep + teste com 2 contas |
| Feedback de erro visível | 100% dos caminhos de falha | Auditoria de `catch`/`return []` nas telas principais |
| `localStorage` fora do repositório | 0 | grep em `src` (exceto `src/data` e `src/utils`) |
| Deploy | SPA + `/api/*` 200 | `npm run verify-deploy` em CI |
| Automação | 1 execução/dia/regra/tarefa | Contagem em `automation_runs` em teste repetido |

---

## 4. Sequência sugerida de sprints (1 dev full-stack)

| Sprint | Escopo | Entrega percebida |
|---|---|---|
| S1 | ORG-001, ORG-002, ORG-003 | Dados param de sumir; datas corretas |
| S2 | ORG-004, ORG-006, ORG-008, ORG-005 | Feedback, deletes, telemetria, deploy |
| S3 | ORG-007, ORG-010, ORG-012 | Automação confiável + persistência de tarefa |
| S4 | ORG-009, ORG-015, ORG-016 | Trilha completa + erros visíveis + localStorage na camada certa |
| S5 | ORG-011, ORG-013, ORG-014 | ⌘K, export/import, conta/sessão |
| S6 | ORG-017, ORG-018 | Custos de IA + notificações por fuso |
| S7+ | Fase 2 (ORG-019…026) | Diferenciais: deep links, busca semântica, copiloto, cron, observabilidade |
