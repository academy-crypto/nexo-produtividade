# Plano de implementação e correção — Organiza

Base: comparação linha a linha entre `Organiza_Analise_Produto.md` e o código real do projeto (zip enviado). Cada item tem o status verificado no repositório, não uma suposição.

**Atualização (Sprints 0, 1 e 2 executados):** os itens abaixo já foram implementados e verificados (`tsc --noEmit`, `vitest run`, `npm run build` passando). Ficam marcados ✅ **Feito nesta rodada**, com o que mudou de fato no código.

**Atualização (Sprint 3 — esta rodada):** avançamos em cima do que ficava pendente na seção 3 (P0 restante e parte do P1): D1, D3, C5, A3 e F6 ficam fechados; o maior item do P1 — "Notificações (a lacuna nº1)" — sai do zero absoluto pra uma primeira versão real (preferências persistidas + digest diário por email). Ficam marcados ✅ **Feito no Sprint 3**.

**Importante sobre validação desta rodada:** ao contrário das rodadas anteriores, **não foi possível rodar `tsc --noEmit`, `npm run build` nem `vitest run`** neste ambiente — o `node_modules` não estava presente e o registry do npm devolveu 403 (sem acesso à rede pra instalar dependências). Em vez disso, cada mudança foi conferida manualmente: nomes de coluna contra as migrations reais, assinaturas de props entre componentes, imports, e checagem cruzada de todos os pontos que uma regra de tipos costuma pegar. Esse processo manual pegou um bug de verdade (comparação de `due_date`, que é `timestamptz` no banco, contra uma string de data pura — corrigido antes de fechar o pacote). Mesmo assim, **rodar `npm install && npx tsc --noEmit && npm run build && npm run test` num ambiente com rede antes de subir isso pra produção é obrigatório** — considere isso não verificado até essa checagem rodar.

Legenda de status:
- ✅ **Feito** — implementado como o relatório pedia.
- ✅ **Feito nesta rodada** — implementado agora, nesta passagem de correção.
- ✅ **Feito no Sprint 3** — implementado nesta rodada mais recente (ver nota acima sobre validação pendente).
- 🟡 **Parcial / cosmético** — existe algo com o mesmo nome, mas não faz o que devia (às vezes é pior que não ter nada, porque parece resolvido).
- ⛔ **Pendente** — nada mudou desde o relatório.
- 🔴 **Bug novo** — não estava no relatório original, achei agora.

---

## 0. Achado que mudou a prioridade: bug de schema em Hábito→Meta — ✅ Feito

`repository.ts` lia e gravava `h.goal_id` na tabela `habits` (linhas 192 e 391), e a `HabitsView.tsx` já tinha o seletor de meta no formulário. Só que a migration `fase_0_core_schema.sql` **não criava a coluna `goal_id` na tabela `habits`**. Confirmado no repositório: a coluna realmente não existia em lugar nenhum.

**Correção aplicada:** `supabase_migrations/fase_10_1_habits_goal_id.sql` — adiciona `goal_id text`, a FK pra `goals(id) ON DELETE SET NULL` (via `DO $$ ... IF NOT EXISTS $$`, já que Postgres não aceita `ADD CONSTRAINT IF NOT EXISTS` direto) e um índice parcial em `goal_id`.

**Falta:** rodar essa migration no ambiente de produção real (aqui só validei localmente/sintaticamente, não há acesso a um Supabase de produção neste ambiente). Testar salvando um hábito com meta vinculada e recarregando a página.

---

## 1. O que já está corrigido (não mexer, só validar em produção)

| Item | O que o relatório pedia | Onde está no código |
|---|---|---|
| E2 / Q3 | UNIQUE em `reviews` e `planning` | `fase_9_1_constraints_uniqueness.sql` |
| E3 / S5 | Parar de apagar histórico de planeamento | `repository.ts` faz upsert por `(user_id, entry_date)`, sem delete |
| E4 | `user_id` + RLS em `subtasks` | `fase_4_1_subtasks_rls.sql` |
| E5 | `ON DELETE` explícito nos FKs | presente em quase todas as tabelas de `fase_0_core_schema.sql` |
| E8 / Q2 | Migrations centrais em falta | `fase_0_core_schema.sql` e `fase_6_3_attachments_goal.sql` existem |
| E9 | Unificar `recurring`/`recurrence` | só sobrou `recurrence: text` em `types.ts` |
| E10 / Q10 | Data local em vez de `toISOString().split('T')[0]` | `dateUtils.ts` criado e usado na maioria dos componentes |
| E12 | Índices em tasks/activity_log | `fase_3_2_performance_indexes.sql` |
| A1 | Revisão semanal navegável por semana | `weekOffset` em `ReviewView.tsx` |
| A2 | `completedAt` nas tarefas | coluna criada (`fase_2_1_completed_at.sql`) e usada nas estatísticas |
| A3 | Comparação entre semanas | delta percentual calculado em `ReviewView.tsx` (falta a série de 8 semanas, ver seção 3) |
| A4 | Verificar focos da semana anterior | implementado em `ReviewView.tsx` |
| A5 / Q12 | Cartão de revisão no Dashboard | presente em `DashboardView.tsx` |
| B1 / Q5 | Tooltip de decomposição do progresso | presente em `GoalsView.tsx` (marcos % + tarefas %) |
| B3 / Q8 | Editar milestones após criação | `addQuickMilestone` / `deleteMilestone` em `GoalsView.tsx` |
| B4 / Q4 | `Habit.goalId` no modelo e na UI | tipo e formulário prontos, e com a coluna no banco (ver item 0 acima) |
| C1 | Persistir conversa da IA | tabela `ai_conversations` + carregamento/gravação em `AIAssistant.tsx` |
| C3 | Snapshot por relevância, não por ordem | `AIAssistant.tsx` filtra tarefas incompletas/críticas e metas ativas antes de cortar |
| C4 / Q1 | Resolver "Anthropic" fantasma | removido do seletor em `AccountSettingsTab.tsx` |
| D4 | Preview de automação ("afetaria N tarefas") | presente em `AutomationView.tsx` |
| F1 | Trocar `window.confirm()` por `ConfirmDialog` | aplicado em 7 componentes |
| F2 / S13 | Undo com toast de 5s | `ToastUndo.tsx` integrado no `App.tsx` |
| F7 | Kanban acessível por teclado | `tabIndex`, `aria-label`, `onKeyDown` no `KanbanView.tsx` |
| E13 (parte BD) | Reter só os últimos registros do log | trigger de retenção (200 por user) em `fase_3_2_performance_indexes.sql` |

### 🔴 Bug novo encontrado e corrigido: `KanbanView.tsx` não compilava
Rodando `tsc --noEmit` pela primeira vez (parte do E7) apareceu um erro real de build: `handleCardKeyDown` usava `React.KeyboardEvent` sem importar `React`. **Corrigido:** trocado pro import default `import React, { useMemo, useState, useCallback } from 'react'`.

---

## 2. Consertos cosméticos — ✅ Sprint 2 concluído

### ✅ E14/S11 — Badge do Google Calendar sempre verde — Feito
O badge fixo `📅 GCal` foi trocado por três estados reais (sincronizado / pendente / falhou, com botão de reenviar).

**🔴 Bug novo, mais grave que o badge:** a tabela `task_calendar_links` nunca era escrita pelo backend, e havia incompatibilidade de contrato entre frontend e backend (`taskId` vs `googleEventId`). Na prática: toda mudança de `dueDate` criava um evento novo no Google Calendar em vez de atualizar, e exclusão de tarefa nunca apagava o evento correspondente.

**Correção aplicada:** `server.ts` (`/api/calendar/sync-task` e `/api/calendar/delete-task` reescritos pra usar `taskId` + `task_calendar_links` como fonte de verdade; novo endpoint `GET /api/calendar/status`), `repository.ts` (`fetchCalendarSyncStatus`), `App.tsx` (`calendarLinks`, `calendarSyncErrors`, `retryCalendarSync`), `TasksView.tsx` (badge com três estados reais).

**Falta:** validar em produção com uma conta Google real conectada.

### ✅ C2 — Botão de ação da IA é genérico — Feito
O botão "⚡ Executar: Criar Tarefa Sugerida" aparecia em **toda** resposta do assistente, sugerisse ela uma tarefa ou não, e sempre criava a mesma tarefa fixa (`'Tarefa sugerida pela IA'`, prioridade `high`, categoria `Trabalho`), sem relação com o que a IA de fato escreveu.

**Correção aplicada:**
- `server.ts` (`/api/ai/chat`): o system prompt agora instrui o modelo a terminar a resposta com uma linha estruturada — `[[SUGERIR_TAREFA titulo="..." prioridade="..." categoria="..."]]` — **somente quando** a resposta de fato sugerir uma tarefa concreta. Nova função `extractSuggestedTask()` extrai essa marcação, valida prioridade/categoria contra os enums reais do app, remove a marcação do texto exibido e devolve `{ reply, suggestedTask }`.
- `types.ts`: `ChatMessage` ganhou `suggestedTask?: { title, priority, category } | null`.
- `AIAssistant.tsx`: o botão só aparece quando `msg.suggestedTask` existe, com o título real na label ("Criar tarefa: '...'") e usando prioridade/categoria de verdade.
- `App.tsx`: handler de criação passou a usar os valores reais da sugestão (fallback pra `medium`/`Pessoal`) e agora registra a criação em `recordActivity` — antes tarefas criadas pela IA não apareciam no log de atividade.

### ✅ B2/Q11 — "Criar tarefa vinculada" não pré-preenche nada — Feito
O botão "+ Criar Tarefa Vinculada" no `GoalsView` só trocava de aba e esquecia qual meta o usuário tinha clicado.

**Correção aplicada:** `App.tsx` ganhou o estado `prefillGoalId` e o handler `handleCreateTaskForGoal(goalId)`. `GoalsView` chama esse handler (nova prop `onCreateTaskForGoal`) em vez de só navegar. `TasksView` escuta `prefillGoalId` num `useEffect` (mesmo padrão já usado pra abrir tarefa vinda da busca global), abre o modal de criação e pré-preenche o campo de meta.

### ✅ F4 — "Ver todos os resultados" não mostra mais resultados — Feito
Duas causas: o botão navegava embora e descartava a busca; e `globalSearch()` cortava cada grupo antes de somar `totalMatches` (contador errado), além de Planos/Anexos/Templates entrarem na contagem sem nunca aparecer na lista.

**Correção aplicada:** `search.ts` — `totalMatches` soma os arrays completos antes do corte; `limitsPerGroup` aceita `Infinity`. `Header.tsx` — novo estado `showAllResults` abre um modo expandido no próprio dropdown, todos os 7 grupos, sem corte, com botão "← Voltar", sem perder a busca.

### ✅ F5 — Atalho de teclado não é captura rápida — Feito
**Bug mais grave do que o relatório original via:** dois handlers de Cmd+K conflitando — um no `App.tsx` só trocava de aba, outro no `Header.tsx` focava a busca. Nenhum criava tarefa.

**Correção aplicada:** Cmd/Ctrl+K continua focando a busca (agora ignora quando vem com Shift). Cmd/Ctrl+**Shift**+K vira captura rápida de verdade: novo componente `QuickCaptureModal.tsx` (título, prioridade, categoria, Enter pra criar, Esc pra fechar), ligado à função `handleCreateQuickTask` já existente. Botão visível no Header com o atalho na dica.

---

## 3. Pendente

### P0 — risco crítico

| Item | Situação atual |
|---|---|
| **E1** | Sem mudança de código: continua sendo uma decisão de dono, não uma correção técnica. Nenhum caminho do código lê ou escreve em `user_data` — só sobra o comentário na migration. **Decisão de dono continua pendente.** |
| **E11** | ✅ **Feito.** `habits.history` (array JSONB sem limite) substituído por `habit_entries` (uma linha por conclusão). Migration `fase_10_2_habit_entries.sql` cria a tabela, RLS e backfill idempotente. `repository.ts` lê de `habit_entries` (com fallback pro array antigo) e sincroniza por diferença no save. |
| **E7 (CI)** | ✅ **Feito.** `src/data/__tests__/cascade.test.ts` (10 testes) e `.github/workflows/ci.yml` rodando `tsc --noEmit`, `npm run test` e `npm run build` em todo push/PR pra `main`. Suíte completa: 35/35. |
| **E6 (parcial)** | ✅ **Feito.** Retry com backoff (1s, 3s, 8s) antes de marcar erro definitivo, e aviso de `beforeunload` se o save estiver em `saving`/`error`. Debounce continua único pra todas as coleções — fora do escopo pedido pro E6. |

### P1 — próxima fase

| Item | Situação atual |
|---|---|
| **Notificações (a lacuna nº1)** | 🟡 **Parcial — Sprint 3.** Antes: zero implementação. Agora: `notification_preferences` (email, ativar/desativar, resumo diário, alerta de sequência, lembrete de revisão semanal) persistidas em BD e editáveis nas Configurações (`AccountSettingsTab.tsx`, card "Notificações por Email"); `server.ts` ganhou um scheduler em processo (`startNotificationScheduler`/`runDigestCycle`) que roda a cada 30 min, calcula tarefas de hoje/atrasadas e hábitos em risco de quebrar sequência, e manda o resumo por email via API da Resend (`sendEmail`), com idempotência real via `notification_log` (não em memória — sobrevive a reinício do processo). **Falta pra ser 100%:** (1) precisa de `RESEND_API_KEY` configurada em produção — sem ela o scheduler só loga um aviso e não envia nada, nunca testado com entrega real neste ambiente; (2) o horário do digest (`DIGEST_HOUR_UTC`) é único pro servidor inteiro, sem suporte a fuso horário por usuário — próxima melhoria óbvia; (3) o scheduler depende do processo Node ficar de pé continuamente (`setInterval`) — num deploy serverless isso precisaria virar um cron externo chamando um endpoint. Ainda não cobre push nem lembrete de revisão semanal de verdade (o toggle existe, mas o envio desse tipo específico ainda não foi implementado — só o digest diário e, nele embutido, o alerta de sequência). |
| **D1** | ✅ **Feito — Sprint 3.** Automação agora suporta dois gatilhos: `overdue` (atraso de prazo, comportamento original) e `stale_in_progress` (tarefa presa em "Em Andamento" há N dias, mesmo sem `dueDate` vencido). Migration `fase_11_1_automation_trigger_type.sql` adiciona `trigger_type` com CHECK constraint; `AutomationView.tsx` ganhou o seletor e o preview de impacto (D4) passou a refletir o gatilho escolhido. |
| **D2** | Motor de automação continua num `useEffect` do `App.tsx`, não migrou pro backend. Decisão consciente nesta rodada: mover o motor inteiro pro backend exigiria um scheduler server-side rodando pra todos os usuários com service role (arquitetura equivalente à do scheduler de notificações, mas iterando regras em vez de digest) — deixado de fora deste sprint pra não arriscar uma mudança grande sem `tsc`/testes rodando neste ambiente (ver nota de validação no topo do documento). Próximo passo natural: reaproveitar o padrão do `runDigestCycle` pra também avaliar `automation_rules` no backend. |
| **D3** | ✅ **Feito — Sprint 3.** A guarda de idempotência comparava `entry.details?.startsWith` contra o **nome** da regra — se o usuário renomeasse a regra, a guarda parava de reconhecer aplicações passadas e reaplicava a ação no mesmo dia. Agora cada entrada de log carrega uma marcação estável com o ID da regra (`#automation:<ruleId>`), imune a renomeação. A marcação é removida da exibição em `HistoryView.tsx` (não é informação útil pro usuário). |
| **C5** | ✅ **Feito — Sprint 3.** `callLLM` (`server.ts`) agora devolve `{ text, provider }` em vez de só o texto — o provider que respondeu de fato (`groq`/`gemini`/`openai`) volta no JSON de `/api/ai/chat` e aparece como "via {provider}" abaixo de cada resposta no `AIAssistant.tsx`. Rate limit (429 do `aiLimiter`) agora é distinguido explicitamente no frontend, com mensagem própria, em vez de cair no mesmo texto genérico de qualquer outro erro. |
| **C6** | Cache de padrões de hábito continua em `localStorage` (`DashboardView.tsx`, chave `orga_app_habit_insights`). **Conscientemente deixado de fora deste sprint** — migrar pra BD exigiria threading de `userId` por mais componentes (`DashboardView`, `HabitsView`) e uma nova tabela; dado que já não havia margem pra rodar `tsc`/build neste ambiente, preferimos não abrir mais uma frente de mudança sem conseguir validar. Fica como primeiro item candidato do próximo sprint. |
| **A3 (série histórica)** | ✅ **Feito — Sprint 3.** `ReviewView.tsx` ganhou um mini-gráfico de barras com as últimas 8 semanas de tarefas concluídas (a mais recente sempre relativa à navegação por `weekOffset`), complementando o delta percentual que já existia entre semana atual e anterior. |

### P2 — desejável

| Item | Situação atual |
|---|---|
| **F6** | ✅ **Feito — Sprint 3.** Antes, um único botão "Restaurar Dados Originais de Fábrica" sempre recarregava o conteúdo de exemplo (`INITIAL_*`), sem opção de só esvaziar o app. Agora `AccountSettingsTab.tsx` tem dois botões distintos, cada um com seu próprio `ConfirmDialog`: "Carregar Dados de Exemplo" (`handleLoadExampleData`, comportamento antigo) e "Limpar Tudo" (`handleClearAllData`, esvazia tarefas/metas/hábitos/notas/planejamento sem repor exemplo, com confirmação por digitação "LIMPAR"). |
| **F8** | 🟡 **Parcial — Sprint 3.** `waterIntake` e `mood` seguem coletados no Planejamento sem nenhum insight agregado no Dashboard — mas o repositório já ganhou `fetchRecentPlanningEntries` e `ReviewView.tsx` já mostra um card de "Bem-estar da semana" (hidratação média + humor dominante) alimentado por ela. O que falta: levar esse mesmo resumo pro Dashboard, e decidir se isso substitui ou complementa o card da Revisão. |
| **E10 (resíduo)** | ✅ **Feito.** `AutomationView.tsx:145` trocou `new Date().toISOString().split('T')[0]` por `todayLocalStr()`. |

---

## 4. Plano de execução

### Sprint 0 — Antes de qualquer demo — ✅ Concluído
1. ✅ Migration da coluna `habits.goal_id` (bug 0).
2. ✅ Badge do Calendar corrigido — e o bug mais grave por trás dele também.
3. ✅ Resíduo de `toISOString()` no `AutomationView.tsx` corrigido.
4. ⛔ Decisão de dono sobre `user_data` (E1) — **ainda pendente, precisa de você**.

### Sprint 1 — Fechar a Fase 1 do relatório — ✅ Concluído
- ✅ Teste de `cascade.ts` (completa o E7).
- ✅ `.github/workflows/ci.yml` criado.
- ✅ Retry com backoff + aviso de `beforeunload` (completa E6).
- ✅ `habits.history` migrado pra `habit_entries` (E11).
- ✅ (bônus) Corrigido erro de build preexistente no `KanbanView.tsx`.

### Sprint 2 — Consertar os cosméticos — ✅ Concluído
- ✅ B2: pré-preencher meta ao criar tarefa vinculada.
- ✅ F4/F5: navegação genérica virou resultado real / captura rápida real.
- ✅ C2: botão de ação ligado ao conteúdo real da sugestão da IA.
- ✅ (bônus) Contagem de resultados da busca estava errada; Planos/Anexos/Templates entravam no total mas nunca apareciam; dois atalhos de Cmd+K brigavam pela mesma tecla; tarefas criadas pela IA não geravam log de atividade. Todos corrigidos junto.

### Sprint 3 — Notificações (v1) + P0 restante — ✅ Concluído nesta rodada
- ✅ D1: segundo tipo de gatilho de automação (`stale_in_progress`), com migration, UI e preview de impacto.
- ✅ D3: idempotência da automação trocada de string-matching por nome pra marcação estável por `rule.id`.
- ✅ C5: provider real da IA devolvido pelo backend e mostrado na UI; erro 429 (rate limit) distinguido com mensagem própria.
- ✅ A3: série histórica de 8 semanas de tarefas concluídas, com mini-gráfico em `ReviewView.tsx`.
- ✅ F6: botão de reset separado em "Carregar Dados de Exemplo" vs "Limpar Tudo".
- ✅ Notificações (v1): `notification_preferences` + `notification_log` (migration), preferências editáveis nas Configurações, scheduler de digest diário por email (Resend, via fetch nativo) com idempotência persistida.
- 🟡 F8: card de bem-estar semanal (hidratação/humor) adicionado à Revisão; ainda não chegou ao Dashboard.
- ⛔ **Validação não executada nesta rodada** — sem acesso à rede pra `npm install`, não foi possível rodar `tsc --noEmit` / `npm run build` / `vitest run`. Revisão manual de schema, props e imports foi feita como substituto, e pegou um bug real (comparação de `due_date` como string vs. `timestamptz`), mas isso **não substitui rodar a suíte de verdade antes de produção.**

### Sprint 4-5 — o que resta do P1/P2 (ainda não iniciado)
- **D2**: migrar o motor de automação inteiro pro backend (mesmo padrão do scheduler de notificações, mas avaliando `automation_rules`).
- **C6**: mover o cache de padrões de hábito de `localStorage` pra uma tabela (`habit_pattern_cache` ou similar), com `userId` passado até `DashboardView`/`HabitsView`.
- **Notificações v2**: fuso horário por usuário (hoje é um horário único pro servidor inteiro), envio de push, lembrete de revisão semanal como notificação própria (hoje só existe embutido no digest).
- **F8**: levar o card de bem-estar semanal também pro Dashboard.

### Backlog (P2)
- F8: decidir se/como levar bem-estar (hidratação/humor) pro Dashboard além da Revisão.

---

## 5. Resumo pra quem só quer o número

Sprints 0, 1 e 2 completos: 12 itens fechados no total (bug 0, badge do Calendar + duplicação de eventos, resíduo do E10, E7/CI, E6, E11, build quebrado do Kanban, B2, F4, F5, C2, e a lacuna de auditoria de tarefas criadas pela IA). Todas as mudanças passaram por `tsc --noEmit`, `vitest run` (35/35) e `npm run build` antes de entrar no pacote entregue.

**Sprint 3 (esta rodada) fechou mais 6 itens:** D1, D3, C5, A3, F6, e uma primeira versão real de Notificações (que era zero implementação — agora tem preferências persistidas e um digest diário por email de verdade, com as limitações documentadas na tabela P1 acima). F8 ficou parcial (chegou na Revisão, falta o Dashboard).

**Diferença importante desta rodada: nada foi validado por `tsc`/`build`/`vitest`**, porque este ambiente não tinha acesso à rede pra instalar dependências. A revisão foi manual (conferência de schema das migrations, assinaturas de props, imports) e pegou um bug real no caminho (comparação incorreta de `due_date`), mas **rodar `npm install && npx tsc --noEmit && npm run build && npm run test` antes de subir isso é um passo obrigatório, não opcional, antes de qualquer deploy.**

Três coisas não avançam sem você: a decisão sobre `user_data` (E1), validar em produção real (Supabase + Google + agora também Resend) o que só foi possível checar por leitura aqui, e configurar `RESEND_API_KEY` pra o digest de notificações realmente sair.

Sprint 4-5 (motor de automação no backend — D2 — e migração do cache de hábitos pra BD — C6) é a próxima frente natural.

