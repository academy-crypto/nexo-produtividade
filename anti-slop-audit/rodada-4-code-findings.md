# Rodada 4 — Achados confirmados por leitura de código (antes da captura de screenshots)

> Estado: PENDENTE DE SCREENSHOTS. Este arquivo registra apenas o que foi confirmado
> lendo o código-fonte. Nenhum critério visual foi pontuado ainda — a pontuação exige
> screenshots reais (claro + escuro, 375px / 768px / desktop), conforme requisito da auditoria.
> Data da investigação: sessão anterior ao reinício do harness (o host falhava ao spawnar
> processos com 0xC0000142 — pwsh/glob/grep inoperantes; apenas `read` funcionava).

## 1. Reclassificação dos achados conhecidos (estado atual no código)

### 1.1 Badge "Pro Account"/"Plano Foco PRO" — Critério 7 (autenticidade)
- **Header**: CORRIGIDO. `src/components/Header.tsx` L750-754: comentário
  `C1 (auditoria Rodada 2): "Pro Account" hard-coded sem sistema de billing enganava o
  usuário. Substituído por placeholder genérico.` — hoje exibe "Produtividade".
- **"Plano Foco PRO"**: NÃO LOCALIZADO nos arquivos lidos (Header, Sidebar, SettingsView,
  AccountOverview, AccountSettingsTab, LandingView, AIHubView, AssistantWorkspacePage,
  AssistantHome, AIChatComposer, AIAssistant, PlanningView, prompts do servidor,
  catálogo de skills, useDataHandlers, repository/preferences, PlansSection, AuthView,
  App.tsx, KanbanView, TasksView, HabitsView, GoalsView, ReviewView, CalendarView,
  NotesView/NotesShell, ExecutionChainCard, EmptyState, HabitHeatmap, DangerZonePanel).
  Conclusão provável: **removido em rodada anterior** (o comentário C1 cobre o Header).
  **REVERIFICAR com grep quando o ambiente voltar**
  (`Plano Foco|Foco PRO|PRO Account|Pro Account|plano PRO`) para fechar a questão.

### 1.2 Botão de busca semântica (spinner sem resultado) — Critério 9 (estados)
- **CONFIRMADO AINDA PRESENTE.** `src/components/Header.tsx` L129-156 (`handleSemanticSearch`):
  chama `POST /api/ai/semantic-search`, e quando `res.ok && data.results.length > 0` apenas
  adiciona a query em "pesquisas recentes" — **os resultados são descartados, nenhum estado
  de UI os exibe**. O comentário no código diz "mostra-los" mas não há renderização.
  `semanticMode` fica true e o chip "IA" permanece "ativo" mesmo sem exibir nada.
- Server: `server/controllers/ai.controller.ts` L331-347 retorna `{ results }` corretamente;
  `server/services/ai/semanticSearch.service.ts` implementa a busca (LLM). O problema é 100% no cliente.
- A busca literal (`globalSearch` em `src/data/search.ts`) FUNCIONA e renderiza resultados no dropdown.

### 1.3 Densidade tipográfica (textos 7–11px) — Critérios 2 e 10
- **CONFIRMADO AINDA PRESENTE**, generalizado:
  - `text-[7px]` — DashboardView L717/L722 (estado vazio e rótulo "Foco" do anel de progresso)
  - `text-[8px]` — DashboardView L888 ("Análise Comportamental • Gemini"); LandingView L348 (dias do mapa)
  - `text-[9px]` — Header L727 (hora da notificação), L750 (sub-label do perfil); DashboardView L916, L948, L986; AccountOverview (não, 11px); LandingView L282, L305
  - `text-[10px]` — Sidebar L218 (tagline "Personal Productivity"), L241 (labels de grupo); Header L416, L427, L464, L481, L507, L531, L542, L552, L573, L584, L594, L605, L638; DashboardView L942, L980, L1016...
  - `text-[11px]` — AccountOverview L67, L87; DashboardView L912, L1010...
- Fonte mínima funcional do app hoje: **7px** (Dashboard). Muito abaixo do legível.

### 1.4 Classes Tailwind inválidas de cor — Critério 3
- `text-emerald-650`: **CORRIGIDO** (comentário em DashboardView L670; hoje usa `text-emerald-600`).
- `dark:text-zinc-505`, `border-red-150`, `dark:text-red-350`: **não foram reencontrados** nos
  arquivos lidos (Header, Sidebar, DashboardView, SettingsView, AccountOverview, LandingView).
  REVERIFICAR com grep após o ambiente voltar (`-650|zinc-50[5-9]|red-1[5-9]0|emerald-6[1-9]0` e
  variantes fora da escala Tailwind: 50..950/indigo/zinc/emerald/red/amber/cyan/sky/violet/orange).

### 1.5 Anel de progresso SVG do Dashboard — Critérios 9 e 10
- **CONFIRMADO AINDA PRESENTE.** DashboardView L688-726: `<svg viewBox="0 0 36 36">` sem
  `role="img"`, sem `aria-label`, sem texto alternativo. O valor percentual é visível em texto
  dentro do anel (L721), mas o anel em si não é anunciado como imagem/indicador.

### 1.6 CommandPalette — observação cruzada
- `src/components/CommandPalette.tsx` existe (198 linhas), importa `useCommandPalette` de
  `../hooks/useCommandPalette.jsx` (extensão .jsx — verificar se o hook existe de fato).
  **NÃO é montada**: App.tsx não a importa (imports: Sidebar, Header, LandingView, AuthView,
  AIChatProvider, AIAssistant, AppRouter, ConfirmDialog, ToastUndo, QuickCaptureModal,
  PrivacyPolicyPage, TermsOfServicePage). UI pronta sem uso — mesmo padrão "promete e não entrega".

### 1.7 Widget "Cadeia de Execução" — observação cruzada
- **CORRIGIDO.** `src/hooks/useDashboardLayout.ts` L36-45: `executionChain` está em
  `ALL_WIDGETS` (comentário C3 Rodada 2) e nos PRESETS 'completo'. DashboardView L429-431
  renderiza `<ExecutionChainCard>` condicionado a `show('executionChain')`.

## 2. Achados adicionais (novos, por leitura de código)

- **A-01** (Observação): `semanticMode` fica permanentemente ativo após o clique no chip "IA"
  (Header L125, L131, L464-466) — sem como desativar visivelmente, agravando a falsa impressão.
- **A-02** (Pendente de screenshot): `src/index.css` define `.notes-shell` com tokens fixos
  escuros (`--bg-base: #09090b` etc., L205-232) — o módulo Notas pode ignorar o tema claro
  (identidade inconsistente claro/escuro). CONFIRMAR com screenshot.
- **A-03** (Pendente de screenshot): `.ai-glass` (index.css L56-66) usa glassmorphism com
  backdrop blur; usado no assistente NEXO (AssistantHome usa `gradient-border-nexo`,
  radial-gradient L99-104). Avaliar necessidade vs. decoração no screenshot.
- **A-04** (Pendente de screenshot): AuthView (`src/components/AuthView.tsx` L80) é
  **dark-only** (`bg-[#07070d]`) — verificar se é decisão de marca ou bug de tema.
- **A-05**: LandingView declara "É Grátis" nos CTAs (L196, L720) e "Sem Custos Ocultos"
  (L732) — coerente com a ausência de billing, mas validar contra qualquer resquício de plano pago.
- **A-06**: `handleLoadExampleData` (useDataHandlers L175-179) zera os dados (arrays vazios) —
  "Carregar dados de exemplo" não carrega nada de exemplo. CONFIRMADO: botão existe no
  DangerZonePanel (L72-73 descreve "conteúdo de demonstração padrão") e a implementação carrega vazio.

### 2.2 Achados adicionais (2ª parte do sweep — rodada de goal 1/15)

- **A-07** (CONFIRMADO): `hooks/useCommandPalette.jsx` NÃO EXISTE (nem .jsx nem .ts).
  CommandPalette.tsx (L18) importa hook inexistente → componente não compilável se importado.
  Código morto confirmado: App.tsx não monta CommandPalette em lugar nenhum (L268-448).
- **A-08** (CONFIRMADO no código): `NotesShell.tsx` L142 usa classe `.notes-shell`, que em
  index.css L205-232 define tokens escuros FIXOS — módulo Notas renderiza escuro em tema claro.
- **A-09** (CONFIRMADO no código): AuthView L80 `bg-[#07070d]` fixo (dark-only) — decisão de
  marca provável, registrar.
- **A-10** (CONFIRMADO): `prefers-reduced-motion` não tratado; animações (pulse-dot, reveal,
  transitions 180ms forçadas em index.css L103-111) não respeitam a preferência.
- **A-11** (Código limpo): não foram encontradas classes de cor fora da escala Tailwind nos
  arquivos lidos (~25 arquivos): `text-emerald-650`, `dark:text-zinc-505`, `border-red-150`,
  `dark:text-red-350` AUSENTES. Grep final pendente para fechar.
- **A-12**: HabitHeatmap (L128-175) — rótulos de dia/mês em `text-[9px]`; células 10px com
  `title` nativo, sem `role="img"` (informativo, aceitável, registrar).
- **A-13**: botões de ícone no Kanban (delete, L202-208) são `opacity-0 group-hover:opacity-100`
  — só visíveis no hover; em touch (mobile) ficam invisíveis (risco de responsividade). CONFIRMAR.

### 2.3 Achados adicionais (3ª parte do sweep — goal round 2/15)

- **CORREÇÃO DE INVENTÁRIO**: o favicon **EXISTE** — `public/favicon.svg` (gradiente
  índigo→violeta, "O" branco em Arial), referenciado em `index.html` L8. missing-assets.md,
  report.md e inventory.md foram corrigidos nesta rodada.
- **A-14**: DailyTimelineCard L66 — rótulos de hora da timeline em `text-[7px]` (mais um caso
  do piso de 7px). L75 `text-[10px]`, L80/88/90 `text-[9px]`.
- **B-07** (Positivo): QuickCaptureModal tem foco-trap, role=dialog, aria-modal, Escape — boa
  acessibilidade. KanbanView tem teclado + aria-grabbed. HistoryView tem filtros por tipo e
  ações de IA. AutomationView tem templates de regra no empty state (padrão bom, não-slop).
- **B-08**: `vite.config.ts` — Tailwind 4 via plugin; testes só em `src/**/__tests__/`.

### 2.4 Achados da 4ª parte do sweep (goal round 2/15)

- **RUNBOOK DE SCREENSHOTS pronto**: `scripts/audit-screenshots.mjs` — Playwright, login offline
  ("Modo Offline (Admin23)" em /entrar), temas × viewports, telas + interações especiais.
  Dev server: `npm run dev` → Express+Vite na PORTA 8080 (env.ts default 3000, mas `.env`
  define PORT=8080). **A URL base do runbook é http://localhost:8080.**
- **Login offline**: funciona SEM reload — `useAppAuth.handleOfflineLogin` seta sessão mock,
  App.tsx L244-247 usa `history.replaceState('/dashboard')` (patcheado para atualizar
  currentPath) e `location.pathname='/dashboard'` é no-op (mesma URL) → app renderiza sem
  recarregar. Qualquer RELOAD real perderia a sessão mock (getSession() volta null) →
  redireciona a /entrar. O runbook NÃO navega com goto após o login.
- **⚠️ SEGURANÇA (fora do escopo visual, registrar)**: `.env` contém credenciais REAIS
  (VITE_SUPABASE_URL/ANON, GROQ_API_KEY, SUPABASE_SERVICE_ROLE_KEY, GOOGLE_CLIENT_SECRET,
  RESEND_API_KEY). Não reproduzir valores em relatórios. Recomendar rotação + .env no
  .gitignore se ainda não estiver. (Verificar git status na rodada com git funcional.)
- **B-09** (Positivo): provedores de IA em Settings são honestos ("IA Integrada (Gratuita)",
  "Requer sua chave Groq", etc.) — sem plano pago falso. AuthView tem botão Google +
  offline dev; campos com labels; erro/mensagem com feedback visual.
- **A-15**: conflito de atalho Ctrl+K — Header (busca mobile) e AIAssistant (toggle do
  assistente) registram o mesmo atalho em document; ambos disparam (verificar em screenshot).

### 2.5 Bloqueio adicional descoberto na rodada 3/15

- **MODELO SEM SUPORTE A IMAGEM**: `read_image` falha com "model 'deepseek-v4-flash' does
  not declare image input". O modelo atual da sessão NÃO consegue visualizar screenshots.
  Implicação: mesmo capturando os PNGs (evidência em arquivo), o auditor não consegue pontuar
  os critérios visuais (1/2/3/4/6/8/11) a partir deles. Necessário: modelo com entrada de
  imagem (vision) OU delegação da verificação visual a agente com modelo image-capable.
- Condição de bloqueio do host confirmada nas rodadas 1, 2 e 3 (0xC0000142 em pwsh/glob/grep,
  inclusive background e danger-full-access). Soma-se à impossibilidade de pontuação visual
  pelo modelo atual → BLOQUEADO (report.md §9.1).

## 3. Inventário de telas e arquivos (para a fase de screenshots)

Rotas/abas (AppRouter.tsx): dashboard, tasks, kanban, goals, habits, planning (daily/plans/trends),
calendar, review, plans, notes, history, automation, settings (overview/settings), attachments, ai_hub.
Extras: /landing (LandingView), /entrar (AuthView), Assistente IA flutuante (AIAssistant),
QuickCaptureModal, PrivacyPolicy, TermsOfService.

Componentes inspecionados na 2ª parte do sweep (goal round 1/15): KanbanView, TasksView
(início), GoalsView (início), HabitsView (início), ReviewView (início), CalendarView (início),
NotesView/NotesShell, ExecutionChainCard, EmptyState, HabitHeatmap, DangerZonePanel,
PlansSection, AssistantHome, App.tsx (completo), repository.ts/preferences.
Ainda pendentes de leitura: HistoryView, AutomationView, AttachmentsView, DailyTimelineCard,
QuickCaptureModal, planning/DailyPlanningSection, settings/* restantes, Tooltip,
supabaseClient.ts, server/services restantes.

## 4. Ambiente (bloqueio da sessão anterior)

- pwsh/glob/grep falhavam com exit code 3221225794 (0xC0000142 = STATUS_DLL_INIT_FAILED),
  mesmo com sandbox_permissions=danger-full-access. Apenas read/write/edit funcionavam.
- Plano acordado com o usuário: reiniciar o harness/host. Após o reinício, VERIFICAR
  pwsh/glob/grep antes de qualquer trabalho de screenshots.
- Relatórios das Rodadas 1–3: o usuário confirmou que não sabe onde estão / não existem
  neste workspace — registar no relatório final como "não encontrados".

## 5. Próximos passos (pós-reinício)

1. Verificar spawn de processos (pwsh + glob).
2. `npm run dev` (ou build+preview) em background; confirmar porta.
3. Playwright: capturar telas (claro+escuro) × 375/768/desktop. Lista de telas na seção 3.
4. Grep para: "Plano Foco|PRO Account|Foco PRO" e classes de cor fora da escala.
5. Produzir anti-slop-audit/inventory.md, report.md, missing-assets.md.
6. Loop de correção (máx. 5 rodadas) + verificação independente.
