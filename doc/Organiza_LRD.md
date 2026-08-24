# LRD — Organiza (Hub de Produtividade Pessoal)

> Levantamento de Requisitos Detalhado + Blueprint de Reconstrução.
> Gerado a partir da análise direta do código-fonte em `Hub_Pro-/`, com apoio
> dos documentos internos do projeto (`doc/TASK_Produtividade.md`,
> `doc/implementation_plan.md`, `doc/plano_implementacao_fase5.md`,
> `doc/walkthrough.md`). Documento irmão: `Organiza_PRD.md`.

---

## PARTE 1 — Levantamento de Requisitos Detalhado (LRD)

### 1.1 Visão geral

Organiza (nome interno "Organizador de Produtividade Pessoal", exibido na UI
como "Organiza Hub") é uma aplicação web de produtividade pessoal para um
único utilizador por conta. Cobre tarefas, metas estratégicas, hábitos,
planejamento diário, revisão semanal, notas, planos de longo prazo, anexos,
kanban, motor de automação simples, histórico/auditoria e um assistente de
IA que responde com base no estado real do workspace do utilizador. Não é
multi-utilizador: cada conta autenticada vê e edita apenas os seus próprios
dados, isolados por Row Level Security no Supabase.

### 1.2 Arquitetura observada

**Stack real** (`package.json`):
- Frontend: React 19.0.1 + TypeScript ~5.8.2, bundlado com Vite 6.2.3
- Estilos: Tailwind CSS 4.1.14 via plugin `@tailwindcss/vite` (sem `tailwind.config` clássico — configuração inline via plugin)
- Ícones: `lucide-react` 0.546.0
- Backend: Express 4.21.2, executado em modo dev via `tsx server.ts` (usa o middleware do Vite em modo `middlewareMode` para servir o SPA) e, em produção, bundlado com `esbuild` para `dist/server.cjs` e servindo os estáticos de `dist/`
- Base de dados / Auth / Storage: Supabase (`@supabase/supabase-js` 2.110.7) — Postgres relacional, Auth (email/senha + Google OAuth), Storage (bucket privado)
- IA: `@google/genai` 2.4.0 (Gemini) + chamadas REST diretas à API da Groq (sem SDK dedicado)
- Rate limiting: `express-rate-limit` 8.6.0
- `ws` importado e atribuído a `globalThis.WebSocket` no arranque do servidor — necessário porque o SDK `@google/genai` espera um WebSocket global que o Node 20 não fornece nativamente

**Camadas**:
- Camada de apresentação: componentes React em `src/components/*.tsx`, um por ecrã/funcionalidade, orquestrados por `src/App.tsx`
- Camada de dados: `src/data/repository.ts` centraliza todo o acesso a Supabase e `localStorage` — nenhum componente ou o `App.tsx` chama `supabase` ou `localStorage` diretamente (regra documentada no topo do próprio ficheiro)
- Camada de regras de negócio puras: `src/data/goalSync.ts` (progresso de meta), `src/data/cascade.ts` (desvinculação em cascata), `src/data/priorityUtils.ts` (normalização de prioridades), `src/data/search.ts` (busca global)
- Backend/API: `server.ts` — rotas Express para IA (LLM router), exclusão de conta, integração Google Calendar
- Persistência: tabelas relacionais Postgres (ver 1.8), todas com RLS por `user_id`

**Camadas que o projeto sugere precisar mas não tem** (riscos, ver 1.10):
- Nenhuma suite de testes automatizados (unitários, integração ou E2E) está presente no repositório
- Nenhuma configuração de CI/CD (GitHub Actions, etc.) está presente
- O tipo `LLMProvider` inclui `'anthropic'`, mas `callLLM` em `server.ts` só implementa `groq`, `openai` e `gemini` — selecionar "Anthropic" nas Configurações de IA não tem efeito real no backend

### 1.3 Perfis de utilizador

Aplicação de perfil único (não há papéis nem permissões diferenciadas):

- **Visitante não autenticado**: acede apenas à `LandingView` (rota `/landing` ou `/` antes de "entrar" na app) e à `AuthView` (login/registo por email+senha ou Google OAuth). Não vê dados.
- **Utilizador autenticado**: acede a todas as views da aplicação (`ActiveTab`), com dados isolados por `user_id` via RLS. Não existe conceito de admin, convidado ou utilizador com permissões reduzidas.

### 1.4 Módulos do sistema

| Módulo | Descrição | Ficheiros/funções principais |
|---|---|---|
| Autenticação | Login/registo email+senha, login Google OAuth com escopo Calendar, logout com limpeza de cache local | `src/components/AuthView.tsx`, `src/supabaseClient.ts`, `App.tsx` (`handleLogout`, listener `onAuthStateChange`) |
| Landing pública | Página de apresentação pré-login, com scroll reveal | `src/components/LandingView.tsx` |
| Dashboard | Visão consolidada: tarefas de hoje, hábitos de hoje, tarefas críticas, metas em destaque, captura rápida de tarefa com sugestão de IA, análise de padrões de hábitos por IA, itens recentes de notas/planos/anexos | `src/components/DashboardView.tsx` |
| Tarefas | CRUD de tarefas, subtarefas, recorrência, templates, notas/anexos ligados, sugestão de categoria/prioridade por IA, filtros e busca local | `src/components/TasksView.tsx` |
| Kanban | Board com 4 colunas por status, drag-and-drop entre colunas, abrir tarefa para edição, apagar tarefa | `src/components/KanbanView.tsx` |
| Metas | CRUD de metas estratégicas, milestones, progresso derivado (manual/milestones/tarefas ligadas), notas e anexos ligados | `src/components/GoalsView.tsx`, `src/data/goalSync.ts` |
| Hábitos | CRUD de hábitos, marcação diária, cálculo de streak (diário e semanal), heatmap de consistência | `src/components/HabitsView.tsx`, `src/components/HabitHeatmap.tsx`, `App.tsx` (`calculateStreak`) |
| Planejamento (Diário + Planos) | Aba "Diário": foco do dia, até 3 prioridades (ligáveis a tarefas reais), hidratação, humor, notas rápidas. Aba "Planos": CRUD de planos de longo prazo ligáveis a metas | `src/components/PlanningView.tsx`, `src/components/PlansViewComponent.tsx` |
| Calendário | Vista mensal com tarefas por dia, workload por dia, marcação de hábitos, edição rápida de planejamento diário embutida | `src/components/CalendarView.tsx` |
| Revisão Semanal | Estatísticas automáticas da semana (Seg–Dom), rascunho gerado por IA, até 3 focos da próxima semana (ligáveis a tarefas), histórico de revisões, prevenção de duplicados por semana | `src/components/ReviewView.tsx` |
| Notas | CRUD de notas, ligação opcional a tarefa/meta, anexos, busca local | `src/components/NotesView.tsx` |
| Histórico/Auditoria | Lista cronológica de ações (criada/concluída/status alterado/apagada) sobre task/goal/habit/note/plan | `src/components/HistoryView.tsx`, `logActivity`/`fetchActivityLog` em `repository.ts` |
| Automação | CRUD de regras gatilho→ação sobre tarefas atrasadas (elevar prioridade ou definir status) | `src/components/AutomationView.tsx`, motor em `App.tsx` (`useEffect` de automação) |
| Configurações/Conta | Perfil (nome/e-mail), preferências de IA (provider/chave própria), exportar/importar backup (JSON) e exportar CSV, reset de dados de demonstração, trocar senha, excluir conta, logout | `src/components/SettingsView.tsx`, `AccountOverview.tsx`, `AccountSettingsTab.tsx` |
| Assistente de IA | Widget flutuante de chat com contexto real do workspace (snapshot), prompts rápidos predefinidos | `src/components/AIAssistant.tsx`, `buildWorkspaceSnapshot` em `server.ts` |
| Busca Global | Busca unificada por título/conteúdo em tarefas, metas, hábitos, notas, planos, anexos e templates, agrupada por tipo, acessível a partir do cabeçalho | `src/components/Header.tsx`, `src/data/search.ts` |
| Anexos | Upload/download/remoção de ficheiros ligados a tarefa, nota ou meta, via bucket privado do Supabase Storage com URLs assinadas temporárias | `repository.ts` (`uploadAttachment`, `getAttachmentSignedUrl`, `deleteAttachmentFile`, `unlinkAttachment`) |
| Integração Google Calendar | Sincronização automática de tarefas com `dueDate` como eventos de dia inteiro no Google Calendar primário do utilizador; renovação de token via refresh_token guardado no backend | `server.ts` (`/api/auth/google-token`, `/api/calendar/sync-task`, `/api/calendar/delete-task`), `App.tsx` (`useEffect` de sync) |
| Backend/API (LLM Router) | Cascata de provedores de IA (Groq → Gemini → erro, ou provedor/chave definidos pelo utilizador), 4 endpoints de IA especializados | `server.ts` |

### 1.5 Requisitos funcionais

**Autenticação e conta**
- **RF01** — O sistema permite registo por email e senha, com mensagem de confirmação se a verificação de email estiver ativa. (`AuthView.tsx`, `supabase.auth.signUp`)
- **RF02** — O sistema permite login por email e senha. (`AuthView.tsx`, `supabase.auth.signInWithPassword`)
- **RF03** — O sistema permite login via Google OAuth solicitando `access_type=offline` e `prompt=consent`, com escopo `https://www.googleapis.com/auth/calendar.events`, para garantir a emissão de um `refresh_token`. (`AuthView.tsx`, `handleGoogleLogin`)
- **RF04** — Ao primeiro login real (`SIGNED_IN`, não restauração de sessão), o sistema repõe nome (do metadata do Google ou parte local do email) e email a partir da sessão, e guarda o `provider_refresh_token` no backend, se presente. (`App.tsx`, listener `onAuthStateChange`)
- **RF05** — O logout limpa o cache local de nome/email/último utilizador antes de terminar a sessão Supabase, para não "herdar" perfil de uma conta anterior no mesmo navegador. (`App.tsx`, `handleLogout`)
- **RF06** — O utilizador pode trocar a própria senha a partir das Configurações. (`repository.ts`, `changePassword`)
- **RF07** — O utilizador pode excluir a própria conta permanentemente; a operação exige confirmação por digitação de texto exato (via `ConfirmDialog` com `typeToConfirm`), remove os ficheiros do utilizador no bucket de anexos e apaga o utilizador via `service_role` no backend. (`server.ts`, `/api/account/delete`; `repository.ts`, `deleteAccount`)

**Tarefas**
- **RF08** — CRUD completo de tarefas com título, descrição opcional, categoria, prioridade, status, data-limite, recorrência, subtarefas e ligação opcional a uma meta (`goalId`). (`TasksView.tsx`)
- **RF09** — Concluir uma tarefa recorrente gera automaticamente a próxima ocorrência com nova `dueDate` calculada pela regra de recorrência, subtarefas reiniciadas como não concluídas, e `parentTaskId` apontando para a tarefa original. (`App.tsx`, `toggleTaskStatus`)
- **RF10** — O sistema oferece sugestão de categoria e prioridade por IA a partir do título digitado, usando até 10 tarefas recentes do utilizador como exemplo de padrão de categorização. (`TasksView.tsx`, `handleAISuggestAttributes`; `server.ts`, `/api/gemini/suggest-task`)
- **RF11** — O utilizador pode salvar os campos de uma tarefa como template reutilizável, e criar novas tarefas a partir de um template salvo. (`TasksView.tsx`, `taskTemplates`)
- **RF12** — O utilizador pode adicionar/remover subtarefas e marcar cada uma como concluída, independentemente do status da tarefa-mãe. (`TasksView.tsx`)
- **RF13** — O utilizador pode ligar notas rápidas e anexos diretamente a partir do formulário de edição de tarefa (apenas ao editar tarefa já existente). (`TasksView.tsx`)
- **RF14** — Apagar uma tarefa pergunta antes se deve apagar também os anexos ligados; se recusado, os anexos ficam apenas desvinculados. (`App.tsx`, `handleDeleteTask`, `confirmAndResolveAttachments`)

**Kanban**
- **RF15** — O board Kanban expõe 4 colunas fixas (A Fazer, Em Andamento, Adiado, Concluído); mover um cartão para "Concluído" delega em `toggleTaskStatus` (para preservar geração de recorrência); mover para qualquer outra coluna é uma troca direta de status. (`KanbanView.tsx`, `App.tsx`, `updateTaskStatus`)

**Metas**
- **RF16** — CRUD de metas com título, descrição, categoria, período (curto/médio/longo prazo), data-alvo e lista de milestones (criados apenas na criação da meta, a partir de texto multilinha, um milestone por linha não vazia). (`GoalsView.tsx`)
- **RF17** — O progresso de uma meta é recalculado automaticamente sempre que `tasks` muda, para qualquer meta com pelo menos uma tarefa ligada (`goalId`). (`App.tsx`, `useEffect([tasks])`, `computeGoalProgress`)
- **RF18** — O utilizador pode marcar/desmarcar milestones individualmente, o que recalcula o progresso imediatamente. (`GoalsView.tsx`, `toggleMilestone`)
- **RF19** — Apagar uma meta desliga o `goalId` de todas as tarefas ligadas, o `linkedGoalId` de todas as notas ligadas e o `goalId` de todos os planos ligados (nunca apaga essas entidades em cascata). (`App.tsx`, `handleDeleteGoal`; `cascade.ts`)

**Hábitos**
- **RF20** — CRUD de hábitos com título, categoria, frequência (`daily`/`weekly`) e meta semanal (dias por semana, usada só quando `frequency === 'weekly'`). (`HabitsView.tsx`)
- **RF21** — Marcar/desmarcar um hábito para uma data recalcula o `streak` do hábito de acordo com a regra de cálculo específica da frequência (ver RN, 1.7). (`App.tsx`, `toggleHabitForDate`, `calculateStreak`)
- **RF22** — Cada hábito exibe um heatmap de consistência das últimas 18 semanas (126 dias), organizado em colunas semanais Segunda–Domingo. (`HabitHeatmap.tsx`)
- **RF23** — O Dashboard oferece análise de padrões de hábito por IA, com resultado cacheado em `localStorage` por 24 horas (TTL). (`DashboardView.tsx`; `server.ts`, `/api/gemini/detect-patterns`)

**Planejamento**
- **RF24** — O planejamento diário tem um único registo "ativo" por utilizador por dia (`entry_date`); ao gravar, o backend apaga qualquer planejamento de datas diferentes da atual antes de gravar o dia corrente, mantendo a tabela com no máximo uma linha por utilizador. (`repository.ts`, `saveUserData`, comentário "A-04 fix")
- **RF25** — O planejamento diário aceita até 3 prioridades, cada uma como texto livre ou ligada a uma tarefa real (`taskId`); ao ligar a uma tarefa, o texto espelha o título da tarefa no momento da escolha. (`PlanningView.tsx`, `types.ts`, `PriorityItem`)
- **RF26** — Planos de longo prazo (`Plan`) têm categoria própria (`PlanCategory`, 6 valores), duração (Curto/Médio/Longo Prazo), status (ativo/concluído/arquivado) e ligação opcional a uma meta (`goalId`). (`PlansViewComponent.tsx`, `types.ts`)

**Calendário**
- **RF27** — A vista de calendário mensal mostra até 2 tarefas por dia diretamente na célula, com indicação de carga de trabalho (workload) por dia. (`CalendarView.tsx`)
- **RF28** — Selecionar um dia no calendário permite editar o planejamento diário e marcar hábitos diretamente, sem sair da view. (`CalendarView.tsx`)

**Revisão semanal**
- **RF29** — As estatísticas automáticas da revisão (tarefas concluídas/pendentes da semana) filtram estritamente por `dueDate` dentro dos limites Segunda–Domingo da semana corrente (`getWeekBounds`), calculada em relação a `new Date()` no momento do render, não editável pelo utilizador. (`ReviewView.tsx`)
- **RF30** — Ao gravar uma revisão para uma semana que já tem revisão salva (mesmo `weekStartDate`+`weekEndDate`), o registo existente é atualizado, não duplicado. (`ReviewView.tsx`, `handleSaveReview`)
- **RF31** — A revisão salva até 15 itens em `completedHighlights` e 15 em `pendingItems` (antes da Fase de correção, o limite era 4 e 3 respetivamente — ver `doc/walkthrough.md`). (`ReviewView.tsx`)
- **RF32** — O sistema oferece rascunho de revisão gerado por IA (aprendizados + 3 prioridades) a partir do snapshot de tarefas/metas/hábitos. (`ReviewView.tsx`, `handleGenerateAIDraft`; `server.ts`, `/api/gemini/generate-review`)
- **RF33** — O foco da próxima semana (`focusNextWeek`) segue o mesmo modelo de `PriorityItem` (texto livre ou ligado a tarefa) usado no planejamento diário. (`types.ts`)

**Notas**
- **RF34** — CRUD de notas com título, conteúdo, ligação opcional a uma tarefa (`linkedTaskId`) e/ou a uma meta (`linkedGoalId`), e anexos. (`NotesView.tsx`)
- **RF35** — Apagar uma nota pergunta antes se deve apagar anexos ligados, seguindo o mesmo fluxo de confirmação usado para tarefas e metas. (`App.tsx`, `handleDeleteNote`)

**Anexos**
- **RF36** — Upload de ficheiro grava no bucket privado `attachments` do Supabase Storage sob o caminho `{userId}/{prefixoAleatório}-{nomeSanitizado}`, e insere metadados na tabela `attachments`; se a inserção de metadados falhar, o ficheiro já enviado é removido do Storage para evitar órfãos. (`repository.ts`, `uploadAttachment`)
- **RF37** — A pré-visualização/download de um anexo usa uma URL assinada temporária, válida por 60 minutos. (`repository.ts`, `getAttachmentSignedUrl`)
- **RF38** — Um anexo pode ser desvinculado (sem apagar o ficheiro) de tarefa/nota/meta. (`repository.ts`, `unlinkAttachment`)

**Histórico e automação**
- **RF39** — Toda criação, conclusão, mudança de status ou exclusão de task/goal/habit/note/plan é registada no histórico, com snapshot do título no momento da ação (para permanecer legível mesmo depois de a entidade ser apagada). O registo é otimista no cliente e "fire-and-forget" no Supabase (falha de gravação não bloqueia a ação principal). (`App.tsx`, `recordActivity`; `repository.ts`, `logActivity`)
- **RF40** — Regras de automação disparam sobre tarefas não concluídas cuja `dueDate` já passou há pelo menos `triggerDays` dias, aplicando `raise_priority` (sobe um nível na escala `low→medium→high→critical`, sem efeito se já estiver em `critical`) ou `set_status` (define um status alvo). (`App.tsx`, `useEffect` de automação)
- **RF41** — Cada regra só se aplica uma vez por tarefa por dia: a guarda é derivada do próprio histórico de atividade persistido (procura uma entrada `status_changed` com `details` começando por `automação "{nome}"` datada de hoje), não de estado em memória — sobrevive a reload de página. (`App.tsx`)

**Backup e exportação**
- **RF42** — Exportação de backup completo em JSON (tarefas, metas, hábitos, planejamento, revisões, planos, notas, templates, nome/email). (`App.tsx`, `handleExportData`)
- **RF43** — Exportação em CSV com 4 secções (Tarefas, Metas, Habitos, Notas), cada uma com cabeçalho `# Título` seguido de linha de colunas e linhas de dados, campos escapados conforme RFC CSV básico (aspas duplicadas quando o campo contém vírgula, aspas ou quebra de linha). (`App.tsx`, `handleExportCSV`)
- **RF44** — Importação de backup JSON substitui tasks/goals/habits (campos obrigatórios) e, se presentes, planning/reviews/plans/notes/taskTemplates; nome e email do utilizador autenticado nunca são sobrescritos pela importação. (`App.tsx`, `handleImportData`)
- **RF45** — Reset de dados repõe os mocks iniciais (`INITIAL_TASKS`, etc.) para tasks/goals/habits/planning/reviews/plans, e esvazia notes/taskTemplates/attachments/activityLog/automationRules; nome e email não são afetados. (`App.tsx`, `handleResetData`)

**Assistente de IA e busca**
- **RF46** — O assistente de IA flutuante mantém histórico de mensagens da sessão (não persistido), envia o snapshot real do workspace a cada pergunta, e oferece 4 prompts rápidos predefinidos (Priorizar, Planejar, Hábitos, Metas). (`AIAssistant.tsx`)
- **RF47** — A busca global filtra em memória (sem round-trip ao Supabase) por título/descrição/conteúdo nas 7 coleções carregadas (tasks, goals, habits, notes, plans, attachments, templates), limitada a 4 resultados por grupo por omissão. (`search.ts`, `globalSearch`)

**Integração Google Calendar**
- **RF48** — Toda tarefa com `dueDate` sincroniza automaticamente como evento de dia inteiro (`start.date`/`end.date`, sem horário) no calendário primário do Google do utilizador; mudança de `dueDate` atualiza o evento existente (`PATCH`); remoção da tarefa apaga o evento (`DELETE`). (`server.ts`, `/api/calendar/sync-task`, `/api/calendar/delete-task`; `App.tsx`, `useEffect` de sync)
- **RF49** — O vínculo tarefa↔evento (`googleEventId`, última `dueDate` sincronizada) é persistido no backend (`task_calendar_links`), não em estado local/`localStorage`, para sobreviver a reload de página sem duplicar eventos. (`supabase_migrations/fase_8_2_task_calendar_links.sql`)
- **RF50** — Falhas de sincronização com o Calendar são silenciosas do ponto de vista do utilizador: a tarefa continua a existir normalmente na aplicação independentemente do resultado da sincronização. (`server.ts`, comentários em `/api/calendar/sync-task`)

### 1.6 Requisitos não funcionais

- **RNF01 — Segurança de dados**: todas as tabelas de dados de utilizador têm Row Level Security ativa no Postgres, com políticas restringindo `select`/`insert`/`update`/`delete` a `auth.uid() = user_id`. (todas as migrations em `supabase_migrations/`)
- **RNF02 — Segurança de segredos**: a `SUPABASE_SERVICE_ROLE_KEY` nunca é exposta ao cliente — só existe em `server.ts`; o `.env.example` documenta explicitamente para nunca a prefixar com `VITE_`. Tabelas `google_tokens` e `task_calendar_links` não têm nenhuma policy RLS de propósito, ficando acessíveis só ao `service_role`. (`.env.example`, migrations 8.1 e 8.2)
- **RNF03 — Rate limiting**: endpoints de IA (`/api/gemini/*`, `/api/ai/*`) limitados a 30 pedidos/10 min por IP; exclusão de conta a 5/hora; sincronização de calendário a 120/hora. (`server.ts`, `aiLimiter`, `accountDeleteLimiter`, `calendarLimiter`)
- **RNF04 — Resiliência de IA**: o LLM router tenta Groq primeiro, cai para Gemini automaticamente em caso de falha, e só lança erro se ambos falharem ou nenhuma chave estiver configurada; timeout de 12 segundos em cada chamada Groq/OpenAI. (`server.ts`, `callLLM`)
- **RNF05 — Performance de sincronização**: alterações de estado (tasks/goals/habits/planning/reviews/plans/notes/taskTemplates) são persistidas no Supabase com debounce de 1.5 segundos, para evitar um round-trip por cada tecla digitada. (`App.tsx`)
- **RNF06 — Disponibilidade sob falha de rede**: gravação de histórico de atividade (`logActivity`) e sincronização de Google Calendar são "fire-and-forget" — uma falha de rede nunca bloqueia a ação principal do utilizador (concluir tarefa, apagar item, etc.). (`App.tsx`, `repository.ts`)
- **RNF07 — Usabilidade em mobile**: existe pelo menos uma correção documentada especificamente para touch (botões Editar/Excluir de plano tornados sempre visíveis em mobile, em vez de depender de `:hover`). (`doc/implementation_plan.md`)
- **RNF08 — Compatibilidade de fuso horário**: existe correção documentada para usar data local (`toLocaleDateString('sv-SE')`) em vez de `toISOString()` em certos pontos, para evitar gravar a data errada em fusos UTC negativos. (`doc/implementation_plan.md` — nota: o `repository.ts` e vários componentes ainda usam `toISOString().split('T')[0]` em múltiplos pontos; ver riscos, 1.10)
- **RNF09 — Portabilidade de dados**: exportação/importação de backup completo (JSON) garante que o utilizador não fica preso à plataforma. (RF42–RF44)
- **RNF10 — Build de produção**: `npm run build` gera bundle do cliente via Vite e bundle do servidor via `esbuild` (`--platform=node --format=cjs --packages=external`), com sourcemaps; `npm start` corre o bundle de produção diretamente com Node, sem depender do Vite dev server. (`package.json`)

### 1.7 Regras de negócio

- **RN01 — Progresso de meta**: quando a meta tem milestones **e** tarefas ligadas, o progresso é a **média aritmética simples** entre `%milestones concluídos` e `%tarefas concluídas`, ambos arredondados só no resultado final. Quando só uma das duas fontes existe, usa-se só essa. Quando nenhuma existe e a meta já tinha `milestones` (agora vazios) e não tem tarefas ligadas, o progresso reseta para 0. Caso contrário, mantém o valor manual anterior. (`goalSync.ts`, `computeGoalProgress` — decisão registada como definitiva em `doc/TASK_Produtividade.md`, seção 4)
- **RN02 — Exclusão em cascata**: apagar uma **Goal** desliga (nunca apaga) `goalId` em Tasks e Plans, e `linkedGoalId` em Notes. Apagar uma **Task** desliga `linkedTaskId` em Notes. Anexos ligados a qualquer entidade apagada exigem confirmação explícita do utilizador antes de decidir entre apagar ou apenas desvincular — nunca é uma decisão silenciosa. (`cascade.ts`, `App.tsx`, `confirmAndResolveAttachments`)
- **RN03 — Recorrência de tarefas**: ao concluir uma tarefa com `recurrence !== 'none'`, a próxima ocorrência é criada com `dueDate` incrementada (+1 dia / +7 dias / +1 mês, conforme `daily`/`weekly`/`monthly`), subtarefas todas resetadas para `completed: false`, e só é criada se não existir já uma ocorrência com o mesmo `dueDate` calculado, `recurrence` e (`parentTaskId` apontando para a original OU `id` apontando para o pai da original OU mesmo `title`). (`App.tsx`, `toggleTaskStatus`)
- **RN04 — Streak diário**: um hábito diário mantém o streak contando dias consecutivos completados terminando hoje; se hoje ainda não foi marcado mas ontem foi, a contagem começa a partir de ontem; se nem hoje nem ontem foram marcados, o streak é 0. (`App.tsx`, `calculateStreak`)
- **RN05 — Streak semanal**: para um hábito `weekly`, uma "semana válida" é aquela em que o número de dias marcados na semana (Segunda–Domingo) atinge `weeklyTarget`. Se a semana corrente ainda não atingiu a meta, verifica-se a semana anterior; se também não atingiu, o streak é 0. Caso contrário, conta-se retroativamente quantas semanas consecutivas atingiram a meta. (`App.tsx`, `calculateStreak`)
- **RN06 — Automação, elegibilidade**: uma regra só considera tarefas com `status !== 'completed'` e `dueDate` estritamente anterior a hoje, com atraso em dias `>= triggerDays` da regra. `raise_priority` não tem efeito se a tarefa já estiver em `critical`. `set_status` não gera mutação se o `actionValue` for igual ao status atual. Múltiplas regras sobre a mesma tarefa no mesmo ciclo são todas calculadas antes de um único `setTasks`, para não se sobreporem por closures desatualizadas. (`App.tsx`)
- **RN07 — Automação, idempotência diária**: uma regra não se reaplica à mesma tarefa no mesmo dia; a verificação usa o histórico de atividade persistido (busca por entrada com `details` iniciando em `automação "{nome da regra}"` datada de hoje), não estado em memória. (`App.tsx`)
- **RN08 — Semana de referência para revisão**: a semana de uma revisão é sempre Segunda a Domingo, calculada a partir da data corrente no momento em que o formulário é aberto — nunca editável manualmente. Existe no máximo uma revisão por par (`weekStartDate`, `weekEndDate`): gravar uma segunda vez para a mesma semana atualiza o registo existente. (`ReviewView.tsx`, `getWeekBounds`)
- **RN09 — Limite de prioridades**: tanto o planejamento diário quanto a revisão semanal aceitam no máximo 3 itens de prioridade/foco (`p1`, `p2`, `p3`); itens com texto vazio após `trim()` são descartados ao salvar. (`PlanningView.tsx`, `ReviewView.tsx`)
- **RN10 — Confirmação reforçada para ações irreversíveis**: exclusão de conta usa `ConfirmDialog` com `typeToConfirm`, exigindo que o utilizador digite um texto exato antes de o botão de confirmação ativar — diferente do `window.confirm()` simples usado para apagar tarefa/meta/nota/plano/hábito. (`ConfirmDialog.tsx`, `AccountSettingsTab.tsx`)
- **RN11 — Um único planejamento diário ativo**: ao carregar dados, se existir um registo de planejamento para a data de hoje, ele é usado; caso contrário, usa-se o último registo disponível. Ao gravar, registos de outras datas são apagados, mantendo no máximo uma linha de planejamento por utilizador na tabela. (`repository.ts`, `fetchUserData`, `saveUserData`)
- **RN12 — Senha mínima**: nova senha definida pelo utilizador deve ter no mínimo 6 caracteres. (`AccountSettingsTab.tsx`)
- **RN13 — Sincronização com Google Calendar**: o vínculo tarefa↔evento é sempre resolvido pelo backend consultando a própria tabela `task_calendar_links` — o cliente nunca decide sozinho se deve `POST` (criar) ou `PATCH` (atualizar); um `404` num `PATCH` sinaliza ao frontend que o evento foi apagado manualmente no Google, para recriação. (`server.ts`)

### 1.8 Modelo de dados

**Entidades TypeScript** (`src/types.ts`) — ver contrato completo replicável em 3.3.

Tipos-base:
- `Category`: `'Trabalho' | 'Pessoal' | 'Saúde' | 'Finanças' | 'Estudos'` (5 valores, usado em Task, Goal, Habit, TaskTemplate)
- `Priority`: `'low' | 'medium' | 'high' | 'critical'`
- `TaskStatus`: `'todo' | 'in_progress' | 'completed' | 'postponed'`
- `PlanCategory`: `'Pessoal' | 'Familiar' | 'Profissional' | 'Financeiro' | 'Saúde' | 'Estudos'` (6 valores — **deliberadamente separado** de `Category`, decisão registada como definitiva; unificar distorceria dados já gravados)
- `PlanDuration`: `'Curto Prazo' | 'Médio Prazo' | 'Longo Prazo'`
- `PlanStatus`: `'active' | 'completed' | 'archived'`
- `TimeFrame`: `'short' | 'medium' | 'long'`
- `LLMProvider`: `'integrated' | 'openai' | 'anthropic' | 'groq' | 'gemini'`

Entidades principais e relações:

| Entidade | Chave | Relações |
|---|---|---|
| Task | `id` | `goalId?` → Goal; `parentTaskId?` → Task (auto-referência, recorrência); `subtasks[]` embutidos |
| Goal | `id` | `milestones[]` embutidos; referenciada por Task.goalId, Note.linkedGoalId, Plan.goalId, Attachment.linkedGoalId |
| Habit | `id` | independente; `history: string[]` de datas |
| DailyPlanning | `date` (chave natural, 1 por utilizador por dia) | `priorities: PriorityItem[]` (até 3, cada uma opcionalmente → Task) |
| WeeklyReview | `id`, único por (`weekStartDate`,`weekEndDate`) | `focusNextWeek: PriorityItem[]` (até 3, cada uma opcionalmente → Task) |
| Plan | `id` | `goalId?` → Goal |
| Note | `id` | `linkedTaskId?` → Task; `linkedGoalId?` → Goal |
| Attachment | `id` | `linkedTaskId?` → Task; `linkedNoteId?` → Note; `linkedGoalId?` → Goal (exatamente 0 ou 1 vínculo esperado na prática, embora o esquema permita mais) |
| TaskTemplate | `id` | espelha subconjunto dos campos de Task |
| ActivityLogEntry | `id` | `entityType`+`entityId` referenciam qualquer entidade (sem FK real — `entityId` pode apontar para algo já apagado, propositalmente) |
| AutomationRule | `id` | independente |

**Esquema Supabase (Postgres)** — inferido de `repository.ts` (mapeamento `snake_case` ↔ `camelCase`) e das migrations SQL disponíveis:

Tabelas confirmadas por migration SQL própria (ver 3.3 para DDL completo):
- `activity_log` (Fase 3.1)
- `automation_rules` (Fase 3.2)
- `attachments` + bucket Storage `attachments` (Fase 5.2)
- `google_tokens` (Fase 8.1, sem RLS policy — só `service_role`)
- `task_calendar_links` (Fase 8.2, sem RLS policy — só `service_role`)

Tabelas **inferidas apenas do código do repositório** (sem migration SQL correspondente no pacote analisado — marcadas "a confirmar"):
- `goals` (`id`, `user_id`, `title`, `description`, `progress`, `due_date`, `category`, `time_frame`, `milestones` jsonb, `updated_at`)
- `tasks` (`id`, `user_id`, `goal_id`, `title`, `description`, `category`, `priority`, `status`, `due_date`, `recurrence`, `created_at`, `updated_at`)
- `subtasks` (`id`, `task_id`, `user_id`, `title`, `is_done`, `position`)
- `habits` (`id`, `user_id`, `name`, `category`, `streak`, `history` jsonb, `frequency`, `weekly_target`, `updated_at`)
- `planning` (`id`, `user_id`, `entry_date`, `content` jsonb, `updated_at`) — `content` guarda `{mainFocus, priorities, quickNotes, waterIntake, mood}`
- `reviews` (`id`, `user_id`, `period_start`, `period_end`, `content` jsonb, `updated_at`) — `content` guarda `{completedHighlights, pendingItems, lessonsLearned, focusNextWeek, wellbeingScore}`
- `plans` (`id`, `user_id`, `title`, `content` jsonb, `updated_at`) — `content` guarda `{description, category, duration, status, goalId}`
- `notes` (`id`, `user_id`, `title`, `content`, `linked_task_id`, `linked_goal_id`, `created_at`, `updated_at`)
- `task_templates` (`id`, `user_id`, `title`, `task_title`, `task_description`, `task_category`, `task_priority`, `task_recurrence`, `updated_at`)

> **Nota de lacuna**: `attachments.linked_goal_id` é usado pelo código (`uploadAttachment`, `fetchAttachments`) mas a migration `fase_5_2_attachments.sql` incluída no pacote só define `linked_task_id` e `linked_note_id`. O `TASK.md` interno já assinala isto explicitamente: existe uma migration adicional (`fase_6_3_attachments_goal.sql`) referenciada mas **não incluída** no zip analisado, com status "a confirmar se rodou" no próprio handoff do projeto.

### 1.9 Integrações externas

| Integração | Endpoint/SDK | Autenticação | Uso |
|---|---|---|---|
| Groq | `POST https://api.groq.com/openai/v1/chat/completions` (REST direto, schema OpenAI-compatible) | `Authorization: Bearer {GROQ_API_KEY}` | Provedor primário do LLM router; modelo `llama-3.1-8b-instant`, `temperature: 0.7`, `max_tokens: 1024`, timeout 12s |
| Google Gemini | SDK `@google/genai`, `ai.models.generateContent` | `apiKey` no construtor `GoogleGenAI` | Fallback do LLM router; modelo `gemini-1.5-flash` |
| OpenAI | `POST https://api.openai.com/v1/chat/completions` | `Authorization: Bearer {chave do utilizador}` | Só disponível quando o utilizador define a própria chave/provider nas Configurações; modelo `gpt-4o-mini` |
| Google Calendar API v3 | `POST/PATCH/DELETE https://www.googleapis.com/calendar/v3/calendars/primary/events[...]` | `Authorization: Bearer {access_token}` obtido por troca de `refresh_token` em `https://oauth2.googleapis.com/token` | Sincronização de tarefas → eventos de dia inteiro |
| Supabase (Postgres/Auth/Storage) | `@supabase/supabase-js` (cliente `anon` no frontend; cliente `service_role` só no backend) | `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` (cliente); `SUPABASE_SERVICE_ROLE_KEY` (backend) | Toda a persistência de dados, autenticação e armazenamento de ficheiros |

### 1.10 Riscos e lacunas técnicas

- **Migration em falta**: `fase_6_3_attachments_goal.sql` (coluna `linked_goal_id` em `attachments`) é referenciada no código e no handoff interno, mas não está incluída no pacote — sem ela, vincular anexo a uma meta falha silenciosamente ou é ignorado, dependendo da configuração do Postgres.
- **Schema de `goals`/`tasks`/`habits`/`planning`/`reviews`/`plans`/`notes`/`task_templates`** não tem migration SQL própria no pacote — só é inferível pelo mapeamento em `repository.ts`. Uma reconstrução fiel exige recriar este DDL do zero (ver 3.3) e validar contra uma instância Supabase real antes de confiar nele.
- **`LLMProvider` inclui `'anthropic'` sem implementação**: selecionar esse provider nas Configurações de IA não tem nenhum efeito no `callLLM` do backend, que só reconhece `groq`, `openai` e `gemini` — comportamento silenciosamente incorreto (a chave é ignorada e cai no cascade automático).
- **Inconsistência de fuso horário parcialmente corrigida**: existe uma correção documentada (`doc/implementation_plan.md`) para trocar `toISOString().split('T')[0]` por `toLocaleDateString('sv-SE')` em `PlanningView.tsx:63`, mas o padrão `toISOString().split('T')[0]` continua presente em múltiplos outros pontos do código (`App.tsx`, `repository.ts`, `CalendarView.tsx`, `HabitsView.tsx`), o que pode gerar divergência de "hoje" perto da meia-noite em fusos UTC negativos (caso de Angola/Portugal não é afetado por ser UTC+0/+1, mas o código não assume um fuso fixo).
- **Sem testes automatizados**: nenhuma verificação além de `tsc --noEmit` (`npm run lint`) e `vite build` está documentada como critério de aceitação nas fases já implementadas — regressões dependem de verificação manual.
- **Debounce de 1.5s partilhado por tudo**: uma única gravação `saveUserData` cobre tasks+goals+habits+planning+reviews+plans+notes+taskTemplates; uma escrita rápida sucessiva em módulos diferentes reinicia o mesmo temporizador, o que é eficiente mas significa que uma falha de rede no meio perde todas as mudanças pendentes de todos os módulos, não só do que estava a ser editado.
- **Fase 3 (Kanban/Automação/Histórico) foi concluída** segundo os documentos internos mais recentes (`TASK_Produtividade.md` a marca como pendente, mas o código de `KanbanView.tsx`, `AutomationView.tsx`, `HistoryView.tsx` e as respetivas migrations já existem no pacote analisado) — os documentos internos estão desatualizados em relação ao código; **o código é a fonte de verdade** para este LRD.
- **Fase 4 (multi-utilizador, integrações externas além do Calendar)** confirmada como fora de escopo por decisão de negócio, registada em dois documentos internos distintos.
- **Sem paginação no histórico**: `fetchActivityLog` tem um `limit` (padrão 100) mas não há UI de paginação em `HistoryView.tsx` para aceder a entradas mais antigas.

---

## PARTE 3 — Blueprint de Reconstrução

### 3.1 Estrutura de ficheiros alvo

```
organiza/
├── .env.example
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
├── server.ts                       # Backend Express + LLM router + Calendar API
├── scripts/
│   └── generate-landing-assets.ts  # Gera as imagens estáticas da landing (slide-1/2/3.png)
├── public/
│   └── landing/{slide-1,2,3}.png
├── supabase_migrations/
│   ├── fase_3_1_activity_log.sql
│   ├── fase_3_2_automation_rules.sql
│   ├── fase_5_2_attachments.sql
│   ├── fase_6_3_attachments_goal.sql   # A CRIAR — ver nota de lacuna 1.10
│   ├── fase_8_1_google_tokens.sql
│   ├── fase_8_2_task_calendar_links.sql
│   └── fase_0_core_schema.sql          # A CRIAR — goals/tasks/subtasks/habits/planning/reviews/plans/notes/task_templates (ver 3.3)
└── src/
    ├── main.tsx
    ├── App.tsx                     # Orquestrador central: estado, efeitos, roteamento de views
    ├── index.css                   # Tailwind entrypoint
    ├── types.ts                    # Todas as interfaces/tipos de domínio
    ├── supabaseClient.ts           # Cliente Supabase (anon key)
    ├── vite-env.d.ts
    ├── data/
    │   ├── repository.ts           # Único ponto de acesso a Supabase/localStorage
    │   ├── mockData.ts             # INITIAL_TASKS/GOALS/HABITS/... para reset e novo utilizador
    │   ├── goalSync.ts             # computeGoalProgress (regra pura)
    │   ├── cascade.ts              # unlinkTasksFromGoal / unlinkNotesFromGoal / etc. (regras puras)
    │   ├── priorityUtils.ts        # normalizePriorities (regra pura)
    │   └── search.ts               # globalSearch (regra pura)
    └── components/
        ├── AuthView.tsx
        ├── LandingView.tsx
        ├── Sidebar.tsx
        ├── Header.tsx               # inclui busca global e dropdown de resultados
        ├── Card.tsx                 # wrapper visual reutilizável
        ├── ConfirmDialog.tsx        # substitui window.confirm() com typeToConfirm opcional
        ├── DashboardView.tsx
        ├── TasksView.tsx
        ├── KanbanView.tsx
        ├── GoalsView.tsx
        ├── HabitsView.tsx
        ├── HabitHeatmap.tsx
        ├── PlanningView.tsx         # abas internas "daily" | "plans"
        ├── PlansViewComponent.tsx   # renderizado dentro de PlanningView
        ├── CalendarView.tsx
        ├── ReviewView.tsx
        ├── NotesView.tsx
        ├── HistoryView.tsx
        ├── AutomationView.tsx
        ├── SettingsView.tsx         # abas "overview" | "settings"
        ├── AccountOverview.tsx
        ├── AccountSettingsTab.tsx
        └── AIAssistant.tsx          # widget flutuante
```

### 3.2 Contrato de cada módulo

**`src/data/repository.ts`** (camada de dados — nenhum outro ficheiro toca Supabase/localStorage diretamente):
```ts
lsGet<T>(key: string, fallback: T): T
lsSet<T>(key: string, value: T): void
fetchUserData(userId: string): Promise<UserAppData | null>       // lê goals/tasks(+subtasks)/habits/planning/reviews/plans/notes/task_templates em paralelo
initUserData(userId: string): Promise<void>                      // no-op (tabelas relacionais não precisam de linha inicial)
saveUserData(userId: string, data: UserAppData): Promise<void>   // upsert+delete por diff de IDs, tabela a tabela
fetchAttachments(userId: string): Promise<Attachment[]>
uploadAttachment(userId, file: File, linked): Promise<Attachment | null>
deleteAttachmentFile(attachment: Attachment): Promise<boolean>
unlinkAttachment(attachmentId: string): Promise<boolean>
getAttachmentSignedUrl(filePath: string): Promise<string | null>  // 60 min TTL
fetchActivityLog(userId: string, limit = 100): Promise<ActivityLogEntry[]>
logActivity(userId, entry): Promise<void>                         // fire-and-forget
fetchAutomationRules(userId: string): Promise<AutomationRule[]>
createAutomationRule(userId, rule): Promise<AutomationRule | null>
updateAutomationRuleEnabled(ruleId, enabled): Promise<boolean>
deleteAutomationRule(ruleId): Promise<boolean>
changePassword(newPassword: string): Promise<{success, error?}>
deleteAccount(): Promise<{success, error?}>                       // POST /api/account/delete com Bearer token da sessão
saveGoogleRefreshToken(accessToken, refreshToken): Promise<boolean>
syncTaskToGoogleCalendar(task): Promise<CalendarSyncResult>
deleteTaskFromGoogleCalendar(taskId): Promise<boolean>
prefs: { getDarkMode/setDarkMode, getSidebarCollapsed/setSidebarCollapsed,
         getUserName/setUserName, getUserEmail/setUserEmail,
         getLastUserId/setLastUserId, getAiSettings/setAiSettings,
         getAlertaTarefasCriticas/setAlertaTarefasCriticas,
         getSequenciaHabitos/setSequenciaHabitos,
         getLembreteHidratacao/setLembreteHidratacao,
         getHasEnteredApp/setHasEnteredApp }
```

**`src/data/goalSync.ts`**:
```ts
computeGoalProgress(goal: Goal, linkedTasks: Task[]): number   // ver RN01
```

**`src/data/cascade.ts`** (todas puras, sem efeitos colaterais):
```ts
unlinkTasksFromGoal(tasks: Task[], goalId: string): Task[]
unlinkNotesFromGoal(notes: Note[], goalId: string): Note[]
unlinkPlansFromGoal(plans: Plan[], goalId: string): Plan[]
unlinkNotesFromTask(notes: Note[], taskId: string): Note[]
```

**`src/data/priorityUtils.ts`**:
```ts
normalizePriorities(raw: unknown): PriorityItem[]   // migra formato antigo (string[]) para {text, taskId?}[]
```

**`src/data/search.ts`**:
```ts
globalSearch(query: string, sources: GlobalSearchSources, limitsPerGroup = 4): GlobalSearchResults
// ilike case-insensitive em memória sobre title/description/content, 1 slice(0, limitsPerGroup) por coleção
```

**`server.ts`** (efeitos: chama APIs externas Groq/Gemini/OpenAI/Google Calendar; lê/escreve Supabase via `service_role`; nunca toca `localStorage`):
```ts
callLLM(prompt, systemPrompt, userApiKey?, userProvider?): Promise<string>   // cascata Groq→Gemini, ou provider explícito do utilizador
callGroq / callOpenAI(prompt, systemPrompt, apiKey): Promise<string>         // schema OpenAI-compatible
callGemini(prompt, systemPrompt, apiKey): Promise<string>
buildWorkspaceSnapshot(context: ChatContext): string                         // gera bloco de texto com até 15 tasks, 10 goals, 10 habits, 8 notes/plans/attachments/templates

POST /api/account/delete          (accountDeleteLimiter, requer Bearer)
POST /api/auth/google-token       (calendarLimiter, requer Bearer)
POST /api/calendar/sync-task      (calendarLimiter, requer Bearer)
POST /api/calendar/delete-task    (calendarLimiter, requer Bearer)
POST /api/ai/chat                 (aiLimiter)
POST /api/gemini/generate-review  (aiLimiter)
POST /api/gemini/suggest-task     (aiLimiter)
POST /api/gemini/detect-patterns  (aiLimiter)
```

### 3.3 Esquemas de dados completos

**TypeScript** (`src/types.ts`, replicar integralmente):
```ts
export type Category = 'Trabalho' | 'Pessoal' | 'Saúde' | 'Finanças' | 'Estudos';
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'postponed';

export interface SubTask { id: string; title: string; completed: boolean; }

export interface Task {
  id: string; title: string; description?: string; priority: Priority;
  status: TaskStatus; dueDate: string; category: Category; createdAt: string;
  subtasks?: SubTask[]; recurrence?: 'none' | 'daily' | 'weekly' | 'monthly';
  goalId?: string; parentTaskId?: string;
}

export interface Milestone { id: string; title: string; completed: boolean; }
export type TimeFrame = 'short' | 'medium' | 'long';

export interface Goal {
  id: string; title: string; timeFrame: TimeFrame; category: Category;
  progress: number; targetDate: string; milestones: Milestone[]; description?: string;
}

export interface Habit {
  id: string; title: string; category: Category; streak: number;
  history: string[]; frequency: 'daily' | 'weekly'; weeklyTarget: number;
}

export interface PriorityItem { text: string; taskId?: string; }

export interface DailyPlanning {
  date: string; mainFocus: string; priorities: PriorityItem[];
  quickNotes: string; waterIntake: number;
  mood: 'productive' | 'focused' | 'balanced' | 'tired' | 'stressed' | 'happy';
}

export interface WeeklyReview {
  id: string; weekStartDate: string; weekEndDate: string;
  completedHighlights: string[]; pendingItems: string[]; lessonsLearned: string;
  focusNextWeek: PriorityItem[]; wellbeingScore: number;
}

export interface SearchFilter {
  query: string; category: Category | 'All'; priority: Priority | 'All'; status: TaskStatus | 'All';
}

export type PlanCategory = 'Pessoal' | 'Familiar' | 'Profissional' | 'Financeiro' | 'Saúde' | 'Estudos';
export type PlanDuration = 'Curto Prazo' | 'Médio Prazo' | 'Longo Prazo';
export type PlanStatus = 'active' | 'completed' | 'archived';

export interface Plan {
  id: string; title: string; description: string; category: PlanCategory;
  duration: PlanDuration; status: PlanStatus; goalId?: string; createdAt: string;
}

export type ActiveTab = 'dashboard' | 'tasks' | 'goals' | 'habits' | 'planning' | 'review'
  | 'calendar' | 'plans' | 'settings' | 'notes' | 'kanban' | 'history' | 'automation';

export type LLMProvider = 'integrated' | 'openai' | 'anthropic' | 'groq' | 'gemini';
export interface AISettings { provider: LLMProvider; apiKey: string; }
export interface ChatMessage { id: string; role: 'user' | 'assistant'; content: string; timestamp: string; }

export interface Note {
  id: string; title: string; content: string; linkedTaskId?: string; linkedGoalId?: string;
  createdAt: string; updatedAt: string;
}

export interface Attachment {
  id: string; fileName: string; filePath: string; fileSize?: number; mimeType?: string;
  linkedTaskId?: string; linkedNoteId?: string; linkedGoalId?: string; createdAt: string;
}

export type TaskTemplate = {
  id: string; title: string; taskTitle: string; taskDescription?: string;
  taskCategory?: Category; taskPriority?: Priority; taskRecurrence?: 'none' | 'daily' | 'weekly' | 'monthly';
  subtasks?: { id: string; title: string; completed: boolean }[];
};

export type ActivityEntityType = 'task' | 'goal' | 'habit' | 'note' | 'plan';
export type ActivityAction = 'created' | 'completed' | 'status_changed' | 'deleted';
export interface ActivityLogEntry {
  id: string; entityType: ActivityEntityType; entityId: string; entityTitle: string;
  action: ActivityAction; details?: string; createdAt: string;
}

export type AutomationActionType = 'raise_priority' | 'set_status';
export interface AutomationRule {
  id: string; name: string; enabled: boolean; triggerDays: number;
  actionType: AutomationActionType; actionValue?: TaskStatus; createdAt: string;
}
```

**SQL — DDL confirmado** (migrations incluídas no pacote, replicar tal como estão):
Ver ficheiro por ficheiro em `supabase_migrations/` — reproduzidos integralmente, sem alterações:
`fase_3_1_activity_log.sql`, `fase_3_2_automation_rules.sql`, `fase_5_2_attachments.sql`,
`fase_8_1_google_tokens.sql`, `fase_8_2_task_calendar_links.sql`.

**SQL — DDL inferido do repository.ts** (a confirmar / recriar, ver risco 1.10):
```sql
create table goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  progress numeric not null default 0,
  due_date date,
  category text not null default 'Trabalho',
  time_frame text not null default 'short',
  milestones jsonb not null default '[]',
  updated_at timestamptz not null default now()
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid references goals(id) on delete set null,
  title text not null,
  description text,
  category text not null default 'Trabalho',
  priority text not null default 'medium',
  status text not null default 'todo',
  due_date timestamptz,
  recurrence text not null default 'none',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references tasks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  is_done boolean not null default false,
  position integer default 0
);

create table habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null default 'Saúde',
  streak integer not null default 0,
  history jsonb not null default '[]',
  frequency text not null default 'daily',
  weekly_target integer not null default 5,
  updated_at timestamptz not null default now()
);

create table planning (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  content jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period_start date,
  period_end date,
  content jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null default '',
  linked_task_id uuid references tasks(id) on delete set null,
  linked_goal_id uuid references goals(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table task_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  task_title text not null,
  task_description text,
  task_category text,
  task_priority text default 'medium',
  task_recurrence text default 'none',
  updated_at timestamptz not null default now()
);

-- Coluna em falta na migration fase_5_2_attachments.sql — ver risco 1.10
alter table attachments add column if not exists linked_goal_id uuid references goals(id) on delete cascade;
create index if not exists idx_attachments_goal_id on attachments(linked_goal_id);

-- RLS idêntico ao padrão usado nas migrations confirmadas: policies "select/insert/update/delete_own"
-- comparando auth.uid() = user_id em todas as tabelas acima.
```

### 3.4 Lógica de negócio em pseudocódigo

**RN01 — `computeGoalProgress(goal, linkedTasks)`**:
```
milestonePercent = goal.milestones vazio ? null : (concluídos / total) * 100
taskPercent = linkedTasks vazio ? null : (linkedTasks concluídas / total) * 100
se milestonePercent e taskPercent existem: retorna round((milestonePercent + taskPercent) / 2)
senão se só milestonePercent existe: retorna round(milestonePercent)
senão se só taskPercent existe: retorna round(taskPercent)
senão se milestones estava vazio E não há tarefas ligadas E progress atual > 0: retorna 0
senão: retorna goal.progress inalterado
```

**RN03 — recorrência ao concluir tarefa**:
```
se nextStatus == 'completed' e task.recurrence != 'none':
    nextDate = task.dueDate + (1 dia | 7 dias | 1 mês, conforme recurrence)
    já_existe = alguma tarefa em `prev` com
        (parentTaskId == task.id OU id == task.parentTaskId OU title == task.title)
        E dueDate == nextDate E recurrence == task.recurrence
    se não já_existe:
        criar nova Task: status='todo', dueDate=nextDate, subtasks com completed=false,
                          parentTaskId=task.id, demais campos copiados
```

**RN04/RN05 — `calculateStreak(history, checkDateStr, frequency, weeklyTarget)`**:
```
se frequency == 'weekly':
    monday = segunda-feira da semana de checkDateStr
    contarSemana(monday) = número de datas em `history` dentro de [monday, monday+6]
    se contarSemana(monday) < weeklyTarget:
        prevMonday = monday - 7 dias
        se contarSemana(prevMonday) < weeklyTarget: retorna 0
        cursor = prevMonday
    senão: cursor = monday
    streak = 0
    enquanto contarSemana(cursor) >= weeklyTarget:
        streak += 1; cursor -= 7 dias
    retorna streak

senão (daily):
    hoje = checkDateStr
    se hoje não está em history:
        se ontem não está em history: retorna 0
        início = ontem
    senão: início = hoje
    streak = 0; cursor = início
    enquanto cursor está em history:
        streak += 1; cursor -= 1 dia
    retorna streak
```

**RN06/RN07 — motor de automação** (roda a cada mudança de `tasks`/`automationRules`/`activityLog`):
```
para cada task não completed com dueDate < hoje:
    diasAtraso = hoje - task.dueDate (em dias)
    para cada rule ativa:
        se diasAtraso < rule.triggerDays: pula
        jáAplicadaHoje = existe entrada em activityLog com
            entityId == task.id E action == 'status_changed' E
            details começa com `automação "{rule.name}"` E createdAt é hoje
        se jáAplicadaHoje: pula
        se rule.actionType == 'raise_priority':
            se task.priority == 'critical': pula (topo da escala)
            mutação: priority = próximo nível em [low, medium, high, critical]
        se rule.actionType == 'set_status' e rule.actionValue != task.status:
            mutação: status = rule.actionValue
        registar mutação + entrada de log com details = `automação "{rule.name}": ...`
aplicar todas as mutações num único setState
registar todas as entradas de log (fire-and-forget)
```

**RN02 — exclusão em cascata + anexos**:
```
ao apagar Goal(id):
    anexosLigados = attachments.filter(linkedGoalId == id)
    confirmarEResolverAnexos(anexosLigados)   # ver abaixo
    remover Goal da lista
    tasks: goalId == id → goalId = undefined
    notes: linkedGoalId == id → linkedGoalId = undefined
    plans: goalId == id → goalId = undefined
    registar atividade 'deleted'

confirmarEResolverAnexos(lista):
    se lista vazia: retorna
    perguntar ao utilizador: apagar anexos junto, ou só desvincular?
    se apagar: para cada anexo, apagar ficheiro do Storage + registo
    senão: para cada anexo, limpar linkedTaskId/linkedNoteId/linkedGoalId (mantém ficheiro)
```

### 3.5 Prompts de IA (texto integral, tal como usados em `server.ts`)

**System prompt — `/api/ai/chat`**:
```
Você é o "Organiza AI", um assistente pessoal de produtividade inteligente, direto e motivador. Responda sempre em português brasileiro. Seja conciso e prático. Use o contexto do workspace abaixo para dar respostas específicas e acionáveis — cite tarefas, metas e hábitos pelo nome quando fizer sentido, em vez de falar em termos genéricos.{contextStr}
```
`{contextStr}` é gerado por `buildWorkspaceSnapshot` — bloco de texto com secções `TAREFAS PENDENTES`, `METAS ATIVAS`, `HÁBITOS E SEQUÊNCIAS ATIVAS (STREAKS)`, `NOTAS RECENTES`, `PLANOS ATIVOS`, `ANEXOS RECENTES`, `MODELOS DE TAREFA DISPONÍVEIS`, cada uma limitada (15/10/10/8/8/8/8 itens respetivamente) e formatada como lista `- "título" [atributos]`.

**Prompt — `/api/gemini/generate-review`**:
```
System: Você é um consultor de produtividade especialista. Responda sempre em português. Retorne APENAS JSON válido, sem markdown.

User: Analise os dados de produtividade do usuário e retorne um JSON com: lessonsLearned (parágrafo de aprendizados), p1, p2, p3 (3 prioridades para próxima semana).

TAREFAS:
{lista "Task: "{title}" | Status: {status} | Priority: {priority} | Category: {category}" por linha, ou "Nenhuma tarefa."}

METAS:
{lista "Goal: "{title}" | Category: {category} | Progress: {progress}% | Target: {targetDate}" por linha, ou "Nenhuma meta."}

HÁBITOS:
{lista "Habit: "{title}" | Streak: {streak} days | Category: {category}" por linha, ou "Nenhum hábito."}

Responda APENAS com JSON válido no formato: {"lessonsLearned":"...","p1":"...","p2":"...","p3":"..."}
```

**Prompt — `/api/gemini/suggest-task`**:
```
System: Você é um assistente de triagem de tarefas. Retorne APENAS JSON válido, sem markdown.

User: Analise o título de tarefa "{title}" e retorne JSON com category (uma de: Trabalho, Pessoal, Saúde, Finanças, Estudos) e priority (uma de: low, medium, high, critical). Use os exemplos de tarefas recentes como guia de estilo/categorização do usuário.

EXEMPLOS DE TAREFAS RECENTES DO USUÁRIO (para aprender o padrão):
{lista "- "{title}" -> Categoria: {category}, Prioridade: {priority}" por linha, se houver}

Responda APENAS com JSON válido: {"category":"...","priority":"..."}
```

**Prompt — `/api/gemini/detect-patterns`**:
```
System: Você é um analista comportamental especialista em formação de hábitos. Responda em português. Retorne APENAS JSON válido, sem markdown.

User: Analise os hábitos abaixo e retorne JSON com insights (array de objetos com habitId, habitTitle, text) e generalRecommendations (string).
Identifique padrões temporais reais usando o histórico de datas fornecido.

{lista "Hábito: "{title}" | Streak: {streak} dias | Categoria: {category} | Histórico: {últimas 30 datas}" por linha, ou "Nenhum hábito monitorado."}

Responda APENAS com JSON válido: {"insights":[{"habitId":"...","habitTitle":"...","text":"..."}],"generalRecommendations":"..."}
```

Todos os 4 endpoints extraem o JSON da resposta com `resultText.match(/\{[\s\S]*\}/)` antes de `JSON.parse`, tolerando texto extra ao redor do bloco JSON.

### 3.6 Especificação de UI

**AuthView**: formulário único com toggle Login/Registo (`isLogin` boolean), campos email+senha, botão "Entrar com Google" (com estado de loading próprio `googleLoading`), mensagens de erro/sucesso inline. Logo "Organiza Hub" com ícone `Target` sobre fundo indigo.

**Sidebar**: item de topo "Dashboard" isolado, depois 3 grupos (labels inferidos da estrutura, ver `Sidebar.tsx:62-86`): grupo operacional (Tarefas, Kanban, Gestão de Planejamento, Calendário Integrado, Documentação/Notas), grupo estratégico (Metas e Objetivos, Rastreador de Hábitos, Revisão Semanal), grupo de sistema (Histórico, Automação, Configurações). Suporta colapsar (ícones only) e modo mobile (drawer com `isOpen`/`setIsOpen`).

**Header**: campo de busca global com dropdown de resultados agrupados por tipo (7 grupos), toggle de dark mode, botão de menu mobile.

**DashboardView**: grade de cards — progresso de tarefas de hoje (%), progresso de hábitos diários de hoje (%), lista de tarefas críticas não concluídas, captura rápida de tarefa (input + seletor de categoria + sugestão de prioridade por IA), até 3 metas em destaque, análise de padrões de hábito por IA (cacheada 24h), listas recentes de notas/planos/anexos (4 itens cada).

**TasksView**: barra de filtros (busca texto + categoria + prioridade + status), lista de tarefas com checkbox de conclusão, badges de prioridade/categoria, indicador de subtarefas, botão expandir. Modal de criar/editar com: título, descrição, categoria, prioridade, status, data-limite, recorrência, meta ligada, subtarefas (lista + input de adição), botão "Sugerir com IA" (preenche categoria/prioridade), seleção de template ao criar, opção de salvar como template, e (só ao editar) secções de Notas Ligadas e Anexos.

**KanbanView**: 4 colunas fixas com cor identificadora (cinza/indigo/âmbar/esmeralda), cartões arrastáveis mostrando título, badge de prioridade, categoria.

**GoalsView**: cards de meta com barra de progresso, milestones expansíveis (checkbox por item), notas e anexos ligados inline. Modal de criação com textarea multilinha para milestones (um por linha).

**HabitsView**: grade semanal (Seg–Dom) com toggle diário por hábito, streak em destaque, heatmap expansível de 18 semanas por hábito.

**PlanningView**: seletor de abas "Diário"/"Planos" no topo (título e descrição do cabeçalho mudam conforme a aba ativa). Aba Diário: foco principal, até 3 prioridades (texto ou ligação a tarefa), contador de copos de água (0–10), seletor de humor (6 opções), notas rápidas. Aba Planos: lista de planos com filtro, modal de criação/edição com categoria/duração/status/meta ligada.

**CalendarView**: grade mensal com navegação de mês, célula de dia mostrando até 2 tarefas + indicador de workload, painel lateral do dia selecionado com detalhe de tarefas/hábitos/planejamento daquele dia.

**ReviewView**: se não há revisão em edição, mostra lista histórica + botão "Nova Revisão"; formulário de nova revisão mostra estatísticas automáticas (concluídas/pendentes da semana calculadas ao vivo), botão "Gerar rascunho com IA", campos de aprendizados, score de bem-estar (1–5), até 3 focos da próxima semana (texto ou ligados a tarefa).

**NotesView**: lista com busca, painel de edição com título/conteúdo/ligação a tarefa/ligação a meta/anexos.

**HistoryView**: lista cronológica com ícone e cor por tipo de ação (criada=azul, concluída=esmeralda, mudou de status=indigo, apagada=vermelho), texto relativo de tempo ("agora mesmo", "há Xmin", "há Xh", "há Xd").

**AutomationView**: lista de regras com toggle enabled/disabled, formulário de criação (nome, dias de atraso, tipo de ação, valor de status quando aplicável).

**SettingsView**: abas pill "Visão Geral"/"Configurações". Visão Geral (`AccountOverview`): iniciais do nome, estatísticas (tarefas concluídas, melhor streak, notas criadas), atalho para Histórico. Configurações (`AccountSettingsTab`): edição de nome/email, seleção de provider de IA + campo de chave própria, exportar JSON/CSV, importar JSON, reset de dados, trocar senha (mín. 6 caracteres), excluir conta (com `ConfirmDialog` de digitação obrigatória), logout.

**AIAssistant**: botão flutuante que abre painel de chat; 4 prompts rápidos (Priorizar/Planejar/Hábitos/Metas) com ícone próprio; área de mensagens com scroll automático para o fim; textarea de input.

**LandingView**: hero + secções reveladas por scroll (Intersection Observer, threshold 0.1) — demo, features, detalhes, CTA final — usando imagens estáticas em `public/landing/slide-{1,2,3}.png` (geradas por `scripts/generate-landing-assets.ts`).

**Textos exatos de confirmação** (para replicar literalmente):
- Apagar meta: `"Tem certeza de que deseja excluir esta meta estratégica?"`
- Apagar hábito: `"Deseja realmente remover este hábito do seu rastreador?"`
- Apagar nota: `"Tem certeza de que deseja excluir esta anotação?"`
- Apagar plano: `"Tem certeza que deseja excluir este plano?"`
- Apagar tarefa: `"Tem certeza de que deseja excluir esta tarefa?"`
- Anexos ligados ao apagar algo: `"Isto tem {N} anexo(s) vinculado(s). Deseja apagar o(s) anexo(s) também?\n\nOK = apaga os anexos junto.\nCancelar = mantém os anexos, só desvincula."`

### 3.7 Ordem de implementação recomendada

1. **Fundação**: `types.ts` completo → `supabaseClient.ts` → migrations SQL (core schema inferido + as 5 confirmadas, nessa ordem: core → activity_log → automation_rules → attachments (+ coluna `linked_goal_id`) → google_tokens → task_calendar_links)
2. **Camada de dados**: `repository.ts` (fetchUserData/saveUserData primeiro, sem anexos/histórico/automação ainda) → `mockData.ts`
3. **Autenticação**: `AuthView.tsx` → `App.tsx` esqueleto (sessão, roteamento landing/auth/app)
4. **CRUD nucleares**: Tasks → Goals → Habits, com `goalSync.ts` e `cascade.ts` ligados desde o início (evita retrabalho de progresso/desvinculação depois)
5. **Planejamento e Revisão**: `PlanningView` (aba diária) → `ReviewView`, com `priorityUtils.ts`
6. **Visões derivadas de Tasks**: Kanban → Calendar → Dashboard
7. **Notas e Anexos**: `NotesView` → upload/download/desvincular no `repository.ts` → ligar anexos em Tasks/Goals/Notes
8. **Planos de longo prazo**: `PlansViewComponent` dentro de `PlanningView` (aba "plans")
9. **Busca global**: `search.ts` → integração no `Header.tsx`
10. **Histórico e Automação**: `activity_log` (ligar `recordActivity` em todas as ações já existentes) → `automation_rules` (motor depende do histórico já estar a gravar)
11. **Backend de IA**: `server.ts` (LLM router + 4 endpoints) → `AIAssistant.tsx`, sugestão de IA em Tasks/Dashboard, rascunho de IA em Review
12. **Backup/exportação**: export JSON/CSV, import JSON, reset de dados
13. **Conta**: trocar senha, excluir conta (endpoint `service_role`)
14. **Google Calendar**: OAuth scope + `google_tokens` + `task_calendar_links` + rotas de sync — depende de Auth (passo 3) e Tasks (passo 4) já estáveis
15. **Landing pública**: por último, por ser independente do resto do sistema — só depende de `enterApp()`/roteamento do passo 3
