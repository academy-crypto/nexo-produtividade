## M17 - Configuracoes

**Auditor:** senior auditor (leitura integral de código; nenhuma edição feita)
**Escopo:** `SettingsView.tsx`, `AccountSettingsTab.tsx`, 7 painéis de `src/components/settings/`, `App.tsx` (wiring), `account.repository.ts`, hooks `useAppData.ts`/`useDataHandlers.ts`/`useAppAuth.ts`, `preferences.repository.ts`, `automations.repository.ts`, `core.repository.ts`, `server.ts`, `account.controller.ts`, `account.service.ts`, `ai.controller.ts`, `notification.service.ts`, `scheduler.service.ts`, `rateLimits.ts`, `ConfirmDialog.tsx`, `supabase_migrations/*.sql`.

---

### 1. Funcao no produto/sistema

O módulo Configurações é o hub de gestão de conta do Organiza Hub. Ele agrega: (a) visão geral do perfil com estatísticas de progresso; (b) edição de perfil (nome, email, fuso horário, início da semana); (c) preferências locais de produtividade; (d) troca de senha; (e) backup/portabilidade (export JSON + CSV, import JSON); (f) configuração de provedores LLM com chaves de API; (g) preferências de notificação por email; (h) zona de risco (carregar dados de exemplo, limpar tudo, logout, exclusão permanente da conta). É acessado pela aba "settings" do `AppRouter` e pelo avatar no `Header`.

---

### 2. O que ja existe (evidencia direta, sem opiniao)

**Estrutura e UX:**
- `SettingsView.tsx:28-41` — 2 abas (`overview`/`settings`) com tablist ARIA completo, `aria-selected`, `aria-controls`, navegação por teclado (Arrow/Home/End, `SettingsView.tsx:143-170`), persistência da última aba em localStorage (`organiza:account:section`, `SettingsView.tsx:18,129-135`) e montagem lazy com preservação de formulários não salvos (`SettingsView.tsx:119-126`).
- `AccountSettingsTab.tsx:51-85` — grade 2 colunas: [Perfil, Preferências, Senha] | [Backup, IA, Notificações, Zona de Risco].
- `ConfirmDialog.tsx:69-75` — diálogo com focus trap, `role="alertdialog"`, Escape e `typeToConfirm` validado (`isConfirmLocked` desabilita o botão até digitar o texto exato).

**Perfil (`ProfileSettingsPanel.tsx`):**
- Nome/email salvos apenas no estado React (`setUserName`/`setUserEmail`, linhas 30-33), que persistem em localStorage via `useAppAuth.ts:56-57` (`prefs.setUserName/setUserEmail`). **Não** há chamada a `supabase.auth.updateUser` em lugar nenhum do fluxo.
- Fuso horário (7 opções, linha 83-89) e início da semana (0|1) gravados em localStorage (`prefs.setTimezone/setWeekStartsOn`, linhas 77-80, 96-101).

**Senha (`PasswordSettingsPanel.tsx`):**
- `changePassword` → `supabase.auth.updateUser({ password })` (`account.repository.ts:18-24`). Validações: mínimo 6 chars, confirmação igual, feedback de erro/sucesso, loading (`PasswordSettingsPanel.tsx:21-41`).

**IA (`AISettingsPanel.tsx`):**
- 5 provedores (integrated/groq/openai/gemini/opencode, linhas 56-61), campo de chave mascarado com toggle mostrar/ocultar (linhas 99-114), `ModelSelector` (linhas 121-128).
- `handleSaveAISettings` (linhas 25-39) **salva diretamente, sem testar a chave**; espelha a chave em `providerKeys[provider]` com `.trim()` (linha 34), mas grava `apiKey: localAiKey` **sem trim** (linha 30).
- Persistência: `prefs.getAiSettings/setAiSettings` → localStorage `orga_app_ai_settings` em JSON plano (`preferences.repository.ts:13,141-149`); aplicado em `useAppData.ts:58,115` (carrega no boot e persiste a cada mudança).
- Aviso ao usuário: "Sua chave fica salva localmente e é enviada apenas para o provedor escolhido" (`AISettingsPanel.tsx:116`).
- Endpoint `/api/ai/test-key` existe (`server.ts:66`; `ai.controller.ts:154-174`) e o serviço cliente `testAIProviderKey` (`aiProviderService.ts:17-33`) é usado **apenas** em `AssistantConnectionsView.tsx:59-70` (tela "Conexões & Provedores de IA" do AI Hub), não no painel de Configurações.

**Backup (`BackupDataPanel.tsx` + `useDataHandlers.ts`):**
- Export JSON (`useDataHandlers.ts:249-258`): `schemaVersion: '2.0'`, `exportedAt`, userName, userEmail, tasks, goals, habits, **`planning: tasks` (o objeto planning é substituído pelo array de tarefas)**, `reviews: []`, `plans: []`, `taskTemplates: []`, `automationRules: []`, `notificationPrefs` **hard-coded com defaults** (email vazio, emailEnabled false), `activityLog: []`, `attachments` **só metadados** (sem binários), `preferences` (timezone/weekStartsOn/darkMode).
- Export CSV (`useDataHandlers.ts:260-269`): tarefas, metas, hábitos, notas apenas.
- Import JSON (`useDataHandlers.ts:271-294`): valida **apenas** `backup?.tasks && backup?.goals && backup?.habits`; aplica todas as coleções presentes (incl. planning, reviews, plans, notes, taskTemplates, automationRules, notificationPrefs, activityLog, attachments, preferences). Não valida `schemaVersion`. Sobrescreve (replace), com confirmação `typeToConfirm="IMPORTAR"` (`BackupDataPanel.tsx:152-168`) e texto "Isto vai substituir todas as tuas tarefas... Esta ação não pode ser desfeita" (linha 156).

**Notificações (`EmailNotificationsPanel.tsx` + infra):**
- Toggles: emailEnabled, dailyDigest, streakRiskAlert, weeklyReviewReminder + campo email (linhas 26-36).
- Persistência no BD: `saveNotificationPreferences` → upsert em `notification_preferences` (`automations.repository.ts:214-230`); carga no boot em `useAppData.ts:133`.
- Consumidor: `runDigestCycle()` (`notification.service.ts:137-171`) roda a cada 30 min (`scheduler.service.ts:16-19`), só na janela `DIGEST_HOUR_UTC`; filtra `email_enabled=true AND daily_digest=true`; envia via Resend com idempotência via `notification_log`. **`streak_risk_alert` é selecionado (linha 147) mas nunca usado; `weekly_review_reminder` nem é selecionado — nenhum dos dois tem envio implementado.**

**Zona de Risco (`DangerZonePanel.tsx`):**
- Carregar exemplo / Limpar tudo: resetam estado sem `recordActivity` (`useDataHandlers.ts:175-185`).
- `deleteAccount` (`account.repository.ts:31-56`): session token → `POST /api/account/delete` com `Authorization: Bearer`. Servidor: `accountDeleteLimiter` 5 req/h (`rateLimits.ts:31-37`; `server.ts:51`); controller valida token (`account.controller.ts:9-30`); `deleteAccountService` (`account.service.ts:8-42`): `supabaseAdmin.auth.getUser(token)` → lista e **remove arquivos do bucket `attachments` (paths `userId/*`)** → `supabaseAdmin.auth.admin.deleteUser(userId)` com **service role**. Cascata garantida: todas as tabelas têm `user_id ... ON DELETE CASCADE` (`fase_0_core_schema.sql:52,78`, `fase_3_1_activity_log.sql:13`, `fase_5_2_attachments.sql:17`, `fase_11_2_notifications.sql:18,35`). Após sucesso: `await onLogout()` (`DangerZonePanel.tsx:58`).
- Confirmações: dialog + `typeToConfirm` ("EXCLUIR", "LIMPAR", "IMPORTAR") validado por digitação (`DangerZonePanel.tsx:130-160`).

**Billing:**
- `Header.tsx:751-754` — comentário C1 (Rodada 2): "Pro Account" hard-coded substituído por placeholder genérico "Produtividade". Nenhum módulo de billing/plano/assinatura existe no código (grep por billing/premium/assinatura: só hits em componentes não relacionados).

---

### 2.1 Revalidacao Rodada 2 (status por item)

1. **aiSettings.userApiKey em localStorage** → **[PERSISTE]** — chave em texto plano em `orga_app_ai_settings` (`preferences.repository.ts:141-149`), exposta a XSS; o aviso da UI (linha 116) é impreciso (ver Conflitos documentais).
2. **Test-key antes de salvar** → **[ALTERADO]** — endpoint `/api/ai/test-key` e teste via `testAIProviderKey` existem e funcionam, mas só na tela "Conexões & Provedores" (`AssistantConnectionsView.tsx:59-70`); o `AISettingsPanel` de Configurações ainda salva direto sem testar/validar.
3. **Export/import de dados** → **[PERSISTE]** — ganhou `schemaVersion: '2.0'` e confirmação por digitação, mas o export **corrompe** o campo `planning` (`planning: tasks`), omite coleções reais (reviews/plans/taskTemplates/automationRules/activityLog), grava `notificationPrefs` default (que o import reaplica por cima das prefs reais do usuário) e não inclui binários de anexos. O import valida apenas existência de tasks/goals/habits e ignora `schemaVersion`.
4. **DangerZone deleteAccount** → **[RESOLVIDO]** — fluxo completo com confirmação dupla (dialog + digitar EXCLUIR), endpoint com auth Bearer, service role no servidor, limpeza do bucket de anexos e rate limit 5/h.
5. **PasswordSettingsPanel** → **[RESOLVIDO]** — `changePassword` chama `supabase.auth.updateUser({ password })` de fato (`account.repository.ts:18-24`).
6. **Notificações de email** → **[ALTERADO/PERSISTE]** — prefs agora persistem no BD (`notification_preferences`) e o **daily_digest é realmente enviado** (Resend + idempotência); porém `streak_risk_alert` e `weekly_review_reminder` continuam **sem consumidor** (decorativos).
7. **"Pro Account"/"Plano Foco PRO" hard-coded** → **[RESOLVIDO]** — substituído por placeholder "Produtividade" (`Header.tsx:751-754`); não existe billing real (e não há cobrança em lugar nenhum).

---

### 3. Avaliacao critica (lista numerada)

1. **Chave de API em localStorage em texto plano + aviso impreciso (segurança).** `preferences.repository.ts:141-149` grava `apiKey` em JSON legível em `orga_app_ai_settings`; qualquer XSS ou extensão lê a chave. O texto do painel (AISettingsPanel.tsx:116) diz "enviada apenas para o provedor escolhido", mas `useAIChat.ts:374` envia `userApiKey` no corpo do POST para **o servidor do próprio app** (`/api/ai/chat`), que repassa ao provedor (`ai.controller.ts:47-49,74-84`). Por que importa: exposição de credencial de terceiros (OpenAI/Groq/Gemini) com custo financeiro para o usuário, e promessa de privacidade que o código não cumpre.
2. **Export JSON corrompe o planning (bug).** `useDataHandlers.ts:252` — `planning: tasks` (objeto `DailyPlanning` substituído pelo array de tarefas). No import, `if (backup.planning) setPlanning(backup.planning)` (linha 276) aplica esse array inválido ao estado de planejamento. Por que importa: um backup "oficial" do app restaura um estado corrompido do planejamento diário.
3. **Export omite coleções reais e prefs (backup incompleto).** `useDataHandlers.ts:252-254` — `reviews: []`, `plans: []`, `taskTemplates: []`, `automationRules: []`, `activityLog: []`, `notificationPrefs` com defaults fixos. Por que importa: o painel promete "restauração completa" (`BackupDataPanel.tsx:65`), mas revisões, planos, regras de automação e preferências de notificação se perdem; e o import reaplica prefs default por cima das reais (perda silenciosa de configuração).
4. **Import com validação mínima e sem versão.** `useDataHandlers.ts:271-294` — só checa existência de `tasks/goals/habits`; ignora `schemaVersion`. Por que importa: JSONs de versões futuras (ou manipulados) passam e corrompem estado; sem merge (só replace), qualquer erro de shape destrói dados existentes.
5. **Anexos: backup sem binários.** `useDataHandlers.ts:254` exporta metadados (id, filePath...) mas os bytes ficam no Storage Supabase. Por que importa: restaurar em outra conta cria referências a arquivos inexistentes; a promessa "restauração completa" é falsa para anexos.
6. **2 de 3 notificações são decorativas.** `notification.service.ts:137-171` só implementa `daily_digest`; `streak_risk_alert` é selecionado e descartado (linha 147); `weekly_review_reminder` não aparece no scheduler. Por que importa: o usuário ativa toggles que nunca geram email — quebra de confiança e retrabalho futuro.
7. **Perfil não atualiza a conta Supabase.** `ProfileSettingsPanel.tsx:30-33` + `useAppAuth.ts:56-57` — nome/email ficam em localStorage; em login via Google, `useAppAuth.ts:34-35` re-deriva do provedor OAuth, sobrescrevendo a edição local. Por que importa: usuário acredita ter mudado o email de contato; na prática a auth continua com o email antigo, e o email de notificação é outro campo separado (`EmailNotificationsPanel`) — dois "emails" conflitantes na mesma tela de configurações.
8. **Salvar chave de IA sem teste no painel.** `AISettingsPanel.tsx:25-39` — chave inválida só falha no primeiro uso da IA; o endpoint de teste existe mas está fora do módulo. Por que importa: feedback tardio e retrabalho; inconsistência de UX com o AI Hub (que testa).
9. **Inconsistência trim: `apiKey` sem trim vs `providerKeys` com trim.** `AISettingsPanel.tsx:30,34` — chave colada com espaço/nova linha é enviada suja no `apiKey` (consumido em `useAIChat.ts:374`) e limpa no `providerKeys`. Por que importa: falhas intermitentes de auth 401 por whitespace.
10. **Ações destrutivas sem `recordActivity`.** `useDataHandlers.ts:175-185` — `handleClearAllData`/`handleLoadExampleData` não registram no histórico (o `deleteAccount` não pode, a sessão morre). Por que importa: o histórico de atividade não é auditável para as ações mais graves do app.

---

### 4. Comparacao com o padrao do mercado (Todoist, Notion, ClickUp settings)

| Aspecto | Todoist | Notion | ClickUp | Organiza (M17) |
|---|---|---|---|---|
| Export de dados | JSON versionado completo (incl. arquivos via workspace export) | Export completo (Markdown/HTML/CSV/JSON) por workspace | CSV/JSON por espaço, agendado | JSON "2.0" **com bug de planning e coleções vazias** + CSV parcial |
| Import | Merge/upsert controlado, validação de schema | N/A (restaura por workspace) | Import por app | **Replace total**, validação mínima, sem merge, sem versão |
| Segurança de chaves 3P (IA) | N/A (sem chaves de usuário) | Integrations server-side | Integrations server-side | Chave em **localStorage plaintext**, trafega pelo servidor do app |
| Troca de senha | Com reautenticação (senha atual) | Com reautenticação | Com reautenticação | `updateUser` sem senha atual nem reauth |
| Exclusão de conta | Confirmação por digitação + período de graça | Confirmação + e-mail | Confirmação | Confirmação por digitação (EXCLUIR), sem período de graça (documentado), **com limpeza de Storage e service role** |
| Notificações | Granulares por canal (email/push/in-app), todas funcionais | Por canal | Centro de notificações granular | 3 toggles, **1 funcional** (daily digest) |
| Billing/plano | Real (Stripe) | Real | Real | **Inexistente** (placeholder correto) |
| Sessões ativas / 2FA | Sim / Sim | Sim / Sim | Sim / Sim | **Não** |
| Acessibilidade | Boa | Boa | Boa | Boa: tablist ARIA, focus trap, alertdialog, teclado |

**Leitura:** o módulo está à frente do mercado em fricção de segurança para exclusão de conta (type-to-confirm + service role + limpeza de storage) e em acessibilidade do tablist; está **atrás** em portabilidade de dados (bugs de export), segurança de conta (sem reauth/2FA/sessões) e em notificações (toggles decorativos).

---

### 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Export JSON grava `planning: tasks` (corrompe backup) | Errado | Restaurar um backup oficial quebra o planejamento diário |
| Export omite reviews/plans/taskTemplates/automationRules/activityLog reais | Errado | "Restauração completa" prometida na UI não acontece |
| Export grava notificationPrefs default; import sobrescreve prefs reais | Errado | Perda silenciosa de configuração de notificações |
| Import sem validação de schema/versão, só replace, sem merge | Atras-do-mercado | JSON de outra versão corrompe estado; sem merge não há portabilidade real |
| Anexos: backup sem binários | Incompleto | Restaurar em outra conta gera referências a arquivos inexistentes |
| Chave de API em localStorage plaintext, sem aviso de risco real | Atras-do-mercado (segurança) | Exposição a XSS de credencial paga de terceiros |
| `streak_risk_alert` e `weekly_review_reminder` sem envio (decorativos) | Incompleto | Usuário ativa recurso que nunca dispara |
| Perfil: nome/email só localStorage, não atualiza `auth.users` | Atras-do-mercado | Email de conta fica divergente; login Google re-sobrescreve a edição |
| Painel de IA salva chave sem teste | Incompleto | Erro só aparece no 1º uso; UX inconsistente com o AI Hub |
| Sem reautenticação para senha/exclusão; sem sessões ativas; sem 2FA | Atras-do-mercado | Sessão sequestrada = troca de senha ou exclusão sem verificação extra |
| `apiKey` sem trim vs `providerKeys` com trim | Errado (menor) | Auth 401 intermitente por whitespace na chave |
| Ações destrutivas (limpar tudo/exemplo) sem `recordActivity` | Incompleto | Histórico de atividade não cobre as ações mais graves |
| Sem billing/plano | Atras-do-mercado | Sem monetização; placeholder "Produtividade" é honesto mas não gera receita |

---

### 6. Melhorias recomendadas (lista numerada concreta)

1. **Corrigir `handleExportData`** (`useDataHandlers.ts:249-258`): exportar o `planning` real (objeto `DailyPlanning`), `reviews`, `plans`, `taskTemplates`, `automationRules`, `activityLog` e `notificationPrefs` reais (adicionar ao array de deps); remover os arrays fixos vazios e o objeto default de prefs.
2. **Endurecer `handleImportData`** (`useDataHandlers.ts:271-294`): validar `schemaVersion` (rejeitar/avisar se != 2.0), validar shape por coleção (arrays, `planning` como objeto com `date/mainFocus/priorities`), oferecer **merge por id** (preservando registros locais) além do replace, e nunca aplicar `planning` inválido.
3. **Anexos no backup**: incluir os binários (ex.: download de um `.zip` com os arquivos + manifest JSON) ou, no mínimo, remover a promessa "restauração completa" e avisar que anexos continuam no Storage; no import, validar se `filePath` existe no bucket da conta destino.
4. **Testar a chave antes de salvar no `AISettingsPanel`**: adicionar botão "Testar chave" usando o serviço já existente `testAIProviderKey` (`aiProviderService.ts:17-33`) e `apiKey: localAiKey.trim()` em todos os campos (corrigir linha 30).
5. **Aviso de segurança honesto** no painel de IA: substituir o texto da linha 116 por algo como "a chave fica neste navegador (localStorage) e é enviada ao servidor do Organiza apenas para encaminhar sua chamada ao provedor; evite usar em computadores compartilhados". Opcional: migrar para armazenar a chave no servidor por usuário.
6. **Implementar envio de `streak_risk_alert` e `weekly_review_reminder`** no `notification.service.ts` (já existem colunas e toggles; falta o ciclo de envio — ex.: alerta de sequência no fim do dia, lembrete semanal com `DIGEST`-style janela), ou remover os toggles até existir implementação.
7. **Perfil sincronizado com a auth**: em `handleSaveProfile`, quando `session` existe, chamar `supabase.auth.updateUser({ email, data: { full_name: name } })` e re-aplicar o nome do Google no login apenas se o usuário não editou manualmente.
8. **Reautenticação para ações sensíveis**: usar `supabase.auth.reauthenticate` (ou exigir senha atual) antes de `changePassword` e `deleteAccount`; listar sessões ativas (nice-to-have de segurança).
9. **`recordActivity` nas ações destrutivas**: registrar `clear_all`/`load_example` no histórico (entityType `settings`/`account`) antes do reset.
10. **Acessibilidade**: adicionar `aria-label`/associação `<label>` aos checkboxes de `EmailNotificationsPanel.tsx` (hoje sem nome acessível, linhas 66-111) e `autoComplete="off"` no campo `typeToConfirm` do `ConfirmDialog.tsx:116-122`.

---

### 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Corrigir export: planning real + coleções reais + prefs reais | Bug | Alto | Baixo | P0 | Corrompe/omite dados no único mecanismo de backup do app |
| Validar schema/versão + merge no import | Bug/Segurança | Alto | Médio | P0 | Replace cego + shape inválido destrói dados existentes |
| Aviso honesto + (opcional) servidor-side da chave de IA | Segurança | Alto | Baixo | P0 | Credencial paga exposta a XSS; texto atual é enganoso |
| Testar chave antes de salvar (AISettingsPanel) | UX/Correção | Médio | Baixo | P1 | Feedback imediato; alinha com AI Hub |
| Implementar streak_risk + weekly_review ou remover toggles | Correção | Médio | Médio | P1 | Toggles decorativos quebram confiança |
| Perfil → `auth.updateUser` (email/nome reais) | Correção | Médio | Médio | P1 | Email de conta divergente do exibido |
| Reautenticação em senha/exclusão | Segurança | Médio | Baixo | P2 | Mitiga sessão sequestrada |
| Anexos binários no backup (zip) | Funcionalidade | Médio | Alto | P2 | "Restauração completa" só com binários |
| `recordActivity` em limpar tudo/exemplo | Auditoria | Baixo | Baixo | P2 | Histórico incompleto nas ações graves |
| trim consistente da apiKey | Bug (menor) | Baixo | Trivial | P2 | Evita 401 por whitespace |
| a11y: nomes acessíveis nos checkboxes | Acessibilidade | Baixo | Baixo | P3 | Leitores de tela anunciam checkbox sem nome |

---

### 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 6.5/10**

O módulo Configurações tem base sólida de UX e acessibilidade, e os fluxos críticos de segurança (exclusão de conta com service role + limpeza de Storage, troca de senha real via `auth.updateUser`, confirmações por digitação) foram corretamente resolvidos na Rodada 2 — mas a portabilidade de dados permanece com bugs concretos que corrompem ou omitem dados (planning, coleções vazias, prefs default), a chave de IA continua exposta em localStorage com aviso enganoso, e 2 dos 3 toggles de notificação não têm nenhum consumidor, o que impede nota maior.

---

### Conflitos documentais (subsecao final)

1. **Aviso da chave de IA vs implementação.** `AISettingsPanel.tsx:116` ("Sua chave fica salva localmente e é enviada apenas para o provedor escolhido") vs `useAIChat.ts:374` + `ai.controller.ts:47-49,74-84` — a chave trafega para **o servidor do app** (`/api/ai/chat` com `userApiKey`) antes de chegar ao provedor; "apenas para o provedor" é falso no sentido estrito.
2. **"Restauração completa" vs export real.** `BackupDataPanel.tsx:65` ("o JSON permite restauração completa") vs `useDataHandlers.ts:249-258` — o export omite reviews/plans/taskTemplates/automationRules/activityLog reais, grava `notificationPrefs` default e não inclui binários de anexos.
3. **Campo `planning` no export vs tipo.** `useDataHandlers.ts:252` (`planning: tasks`) vs o tipo `DailyPlanning` (`useAppData.ts:15-22`) — um objeto é serializado como array; conflito de schema que o import (linha 276) aplica cegamente.
4. **Toggles de notificação vs scheduler.** `EmailNotificationsPanel.tsx:87-111` apresenta `streakRiskAlert` e `weeklyReviewReminder` como ativáveis vs `notification.service.ts:137-171` — nenhum dos dois tem ciclo de envio; a migration `fase_11_2_notifications.sql:1-15` promete "digest diário real" e só o `daily_digest` foi entregue.
5. **Dois pontos de edição da mesma chave de IA.** `AISettingsPanel.tsx` (Configurações) e `AssistantConnectionsView.tsx` (AI Hub) escrevem o mesmo `orga_app_ai_settings` (`preferences.repository.ts:147-149`) com regras de trim diferentes (`apiKey` sem trim vs `providerKeys` com trim) — divergência potencial de estado.
6. **Perfil: email editável vs auth.** `ProfileSettingsPanel.tsx:60-69` (campo "Email de Contato" editável) vs `useAppAuth.ts:34-35,56-57` — a edição não altera `auth.users` e é sobrescrita pelo login OAuth; a UI não informa essa limitação.

**Informação insuficiente (não auditável no escopo):**
- **Persistência de `setUserName`/`setUserEmail` no backend**: confirmado que fica em localStorage; não há evidência de update no Supabase — mas o `useAppAuth` não foi lido integralmente (apenas grep); a conclusão sobre a ausência de `updateUser` baseia-se no grep completo por `updateUser` no arquivo (0 hits).
- **Schema do Supabase em produção**: os migrates lidos cobrem as tabelas; a criação de índices/perfis do bucket `attachments` é presumida pela migration `fase_5_2_attachments.sql` — não validada contra o projeto real.
- **Dados de exemplo**: `INITIAL_TASKS/GOALS/HABITS` estão vazios (`useDataHandlers.ts:20-24`) — "Carregar Dados de Exemplo" não carrega exemplo algum no código atual (apenas zera o estado); impacto não validado em runtime.
- **Envio real de emails**: dependente de `RESEND_API_KEY` configurada no servidor (`notification.service.ts:14-18`) — não verificável sem o ambiente.
