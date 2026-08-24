# Organiza Hub — Auditoria Completa (Rodada 3: Frontend + Backend)

**Escopo:** Todos os módulos de frontend (revalidando Sidebar, Dashboard, Busca e Assistente de IA das Rodadas 1–2 e auditando os demais) + backend inteiro (bootstrap, middleware, controllers, services, integrações, camada de dados, schema/migrations, tipos, jobs).
**Fonte de verdade principal:** código-fonte real em `C:\Users\malj\App\produtividade` (o código vence a documentação; conflitos registrados na seção 6.4).
**Documentos de referência:** `doc/Organiza_PRD.md`, `doc/Organiza_LRD.md`, `doc/Organiza_Auditoria_Produto_UX_Rodada1 (1).md` (referência de rigor e itens a revalidar), `doc/AUDITORIA_RODADA2_COMPLETA.md` (execução anterior do mesmo prompt — itens revalidados contra o código atual).
**Data da auditoria:** sessão atual (Rodada 3).
**Método:** módulo a módulo, leitura integral do código de cada módulo; onde não há evidência lida, escreve-se literalmente "informação insuficiente". Lacunas transversais acumuladas entre módulos (seção 6.1). Cada item marcado nas Rodadas 1–2 é revalidado no código atual e classificado como **[RESOLVIDO]** / **[PERSISTE]** / **[ALTERADO]**.

---

## Lista de módulos confirmada e ordem de execução

Confirmada contra o sistema de arquivos real em 23/08/2026 (nenhum arquivo citado no prompt foi renomeado ou movido desde a auditoria anterior; `src/h` é um resíduo corrompido — ver M03).

### Fase 1 — Revalidação dos módulos das Rodadas 1–2 (código atual)
1. **Sidebar / Navegação / Layout global** — `Sidebar.tsx`, `Header.tsx`, `AppRouter.tsx`, `Tooltip.tsx`, `useFocusTrap.ts`
2. **Dashboard** — `DashboardView.tsx`, `DashboardEditorToolbar.tsx`, `useDashboardLayout.ts`, `DailyTimelineCard.tsx`, `DailyBriefingCard.tsx`, `WeeklyFocusBanner.tsx`
3. **Busca global + Command Palette** — `data/search.ts`, `noteSearch.ts`, `CommandPalette.tsx`, `useCommandPalette.tsx`, integração no `Header.tsx`
4. **Assistente de IA / chat** — `AIAssistant*.tsx`, `AIChat*.tsx`, `AIHubView.tsx`, `AIHomeComposer.tsx`, `AIPatternsFlow.tsx`, `AIReviewFlow.tsx`, `AIChatProvider.tsx`, `hooks/useAIChat.ts`, `hooks/useAISessionManager.ts`, `hooks/useAIHandlers.ts`, `services/aiProviderService.ts`, `chat/*`, `data/chatExport.ts`

### Fase 2 — Frontend restante
5. **Agentes e skills de IA** — `Assistant*.tsx`, `CreateAgentForm.tsx`, `CreateSkillModal.tsx`, `SkillAttachControl.tsx`, `skills/*`, `useCustomSkills.ts`, `useSkillExecutor.ts`, `ai-agents.repository.ts`, `ai-skills-constants.ts`
6. **Tarefas / Kanban** — `TasksView.tsx`, `KanbanView.tsx`, partes de `useDataHandlers.ts`, `priorityUtils.ts`, `cascade.ts`, `workloadUtils.ts`
7. **Metas** — `GoalsView.tsx`, `goalSync.ts`, `ActionReviewDrawer.tsx`
8. **Hábitos** — `HabitsView.tsx`, `HabitHeatmap.tsx`, `streakUtils.ts`
9. **Planejamento diário e Planos** — `planning/*`, `PlanningView.tsx`, `PlansViewComponent.tsx`, `PlanReviewReminder.tsx`, `PlanningHeatmap.tsx`, `usePlanningTemplates.ts`
10. **Revisão semanal** — `ReviewView.tsx`, `WellbeingTrends.tsx`, `WellbeingProductivityInsight.tsx`
11. **Notas** — `notes/*` (20 arquivos), `NotesView.tsx`
12. **Anexos** — `AttachmentsView.tsx`, `attachments.repository.ts`
13. **Calendário** — `CalendarView.tsx`, `DailyTimeBlockView.tsx`, `useCalendarSync.ts`, `calendar.repository.ts`
14. **Automação** — `AutomationView.tsx`, `useAutomationEngine.ts`, `automations.repository.ts`
15. **Histórico / auditoria** — `HistoryView.tsx`, `activity.repository.ts`
16. **Autenticação e conta** — `AuthView.tsx`, `AccountOverview.tsx`, `AccountSettingsTab.tsx`, `useAppAuth.ts`, `account.repository.ts`, `ModelSelector.tsx`, `ProviderApiKeyModal.tsx`
17. **Configurações** — `SettingsView.tsx`, `settings/*`
18. **Landing, termos e privacidade** — `LandingView.tsx`, `TermsOfServicePage.tsx`, `PrivacyPolicyPage.tsx`

### Fase 3 — Backend
19. **Bootstrap e config** — `server.ts`, `server/config/*`, `api/server.js`, `vercel.json`, scripts do `package.json`
20. **Middleware** — `server/middleware/*` (auth, apiGuard, errorHandler, async)
21. **Controllers** — `server/controllers/*`
22. **Services** — `server/services/*` (incl. `services/ai/*`)
23. **Integrações externas** — `server/integrations/llm/*`, `server/integrations/google/*`
24. **Camada de dados / repositórios do cliente** — `src/data/repositories/*`, `src/data/repository.ts`, `core.repository.ts`, `preferences.repository.ts`
25. **Schema e migrations (Supabase + RLS)** — `supabase_migrations/*` — cruzado com RLS e com o que os repositórios assumem
26. **Tipos e contratos** — `server/types/*` vs `src/types.ts` — contrato backend ↔ frontend
27. **Jobs e agendamento** — `scheduler.service.ts`, `notification.service.ts`

### Fase 4 — Consolidação final
- 6.1 Lacunas transversais · 6.2 Oportunidades estratégicas · 6.3 Roadmap recomendado · 6.4 Notas de conflito documental

---

<!-- SESSÕES DOS MÓDULOS (M01–M27) — montadas em ordem à medida que cada lote conclui -->


---

## M01 — Sidebar / Navegacao / Layout global

### 1. Funcao no produto/sistema
A Sidebar é a navegação primária do Organiza Hub: expõe 14 entradas (dashboard, assistente IA, tarefas, kanban, planejamento, calendário, notas, metas, hábitos, revisão semanal, histórico, automação, configurações), agrupadas em Operacional/Estratégico/Sistema, com modo colapsado (tooltip customizado), drawer mobile com backdrop + Esc + focus trap, badges de contexto (tarefas pendentes hoje/atrasadas; ponto de revisão semanal) e footer de conta (avatar/iniciais, nome, logout). O Header complementa com busca global (filtros por tipo, buscas recentes, modo IA), captura rápida (⌘⇧K), toggle de tema, sino de notificações e avatar → Configurações. O AppRouter roteia por `activeTab` (switch com 15 cases). O App.tsx cabeia tudo: estado `activeTab` persistido em `prefs` (localStorage), colapso persistido, e renderização condicional (landing/auth/app).

### 2. O que ja existe (evidencia direta, sem opiniao)
- **Sidebar.tsx**: menu em grupos `menuGroups` (L134-160) + dashboard e ai_hub no topo (L131-132, 235-236); badge de tarefas com `isBeforeDay(t.dueDate, todayStr) || isSameDay(t.dueDate, todayStr)` (L114-117); badge "dot" de revisão `reviewPending` (L119-127); `aria-current={isActive ? 'page' : undefined}` (L68); Esc fecha drawer (L102-107); `useFocusTrap(isOpen)` (L109); backdrop mobile (L196); toggle de colapso no header da sidebar (L223); footer avatar/iniciais/nome/logout (L262-285); Tooltip customizado no modo colapsado (L176-182, L265-277); botão DEV "Landing Page" com `history.pushState('/landing')` (L249-259).
- **Tooltip.tsx**: portal para `document.body`, delay default 300ms, long-press 500ms em touch, posições top/right/bottom com seta, `role="tooltip"` (L57-150).
- **useFocusTrap.ts**: prende Tab dentro do container e devolve foco ao elemento que abriu (L22-68).
- **Header.tsx**: busca global com filtros por tipo (L477-488), buscas recentes LRU via `prefs.getRecentSearches/addRecentSearch` (L122, 158-181), toggle de busca semântica (L129-156, 461-476), atalho Ctrl/Cmd+K foca busca (L255-275), Escape fecha dropdowns (L266-271), notificações derivadas de tasks/habits/goals (L299-346), `read_notification_ids` lido/gravado direto em localStorage (L106-117), tema com estado local espelho `currentDarkMode` (L88-104), indicador de saveStatus (L649-670), ordem direita: save → tema → sino → avatar (L645-756).
- **AppRouter.tsx**: switch com 15 cases: ai_hub, dashboard, tasks, kanban, goals, habits, planning, calendar, review, plans, notes, history, automation, settings, attachments (L178-409); `default: return null` (L408-409). Case 'plans' → PlanningView `initialTab="plans"` (L317-328); case 'attachments' → AttachmentsView (L400-407).
- **App.tsx**: `activeTab` inicial de `prefs.getActiveTab<ActiveTab>()` (L73), persistido a cada mudança (L86-88); colapso persistido (L99); `<Sidebar>` recebe activeTab/setActiveTab/userName/isOpen/setIsOpen/tasks/isCollapsed/setIsCollapsed/onLogout — **sem `reviews`** (L297-307); ⌘⇧K abre QuickCapture (L110-119); AIAssistant montado sempre que `activeTab !== 'ai_hub'` (L404-410).
- **types.ts**: `ActiveTab` com 15 valores (L172); `WeeklyReview` tem `weekStartDate`/`weekEndDate` (L131-140) — **sem `periodStart`**.
- **preferences.repository.ts**: `prefs` com prefixo `orga_app_` (L13), `getActiveTab/setActiveTab` (L76-81), `getSidebarCollapsed/setSidebarCollapsed` (L119-124), `getDarkMode/setDarkMode` (L106-116, grava chaves `dark_mode` e `theme`), recent searches LRU máx. 5 (L172-186).
- **core.repository.ts**: load normaliza `due_date` → `isoToLocalDateStr` (L170); save grava `new Date(t.dueDate).toISOString()` (timestamptz) (L353); reviews: DB `period_start` → app `weekStartDate` (L223) e app `weekStartDate` → DB `period_start` (L506).

### 3. Avaliacao critica (lista numerada; cada item: o que e / onde esta / por que importa)
1. **BUG funcional — conflito de atalho Ctrl+K.** Header.tsx:255-275 registra Ctrl/Cmd+K (sem Shift) para focar a busca; AIAssistant.tsx:116-126 registra o MESMO Ctrl/Cmd+K (sem Shift, sem checagem de alvo) para alternar o painel do assistente. Ambos escutam `document`/`window` e o AIAssistant está montado sempre exceto em ai_hub (App.tsx:404-410). Pressionar Ctrl+K dispara os dois: abre a busca E abre/fecha o painel NEXO AI simultaneamente. Errado (bug de atalho diário, item 12 de revalidação).
2. **BUG — badge "Revisao Semanal" sempre aceso sex/dom.** Dupla causa: (a) App.tsx:297-307 não passa `reviews` ao Sidebar, que usa default `[]` (Sidebar.tsx:96) → `hasReviewThisWeek` é sempre false; (b) Sidebar.tsx:122-126 lê `periodStart`, campo que não existe em `WeeklyReview` (types.ts:131-140) nem no mapeamento de dados (core.repository.ts:223 mapeia para `weekStartDate`; a coluna DB é `period_start`). O cast `as WeeklyReview & { periodStart?: string }` é campo-fantasma. Resultado: o ponto laranja aparece todo sex/dom independentemente de a revisão ter sido feita. Errado.
3. **Violacao de camada de dados — localStorage direto no Header.** Header.tsx:106-117 lê/grava `localStorage.getItem/setItem('read_notification_ids')` fora de `preferences.repository.ts`, com chave sem o prefixo `orga_app_` usado pela camada de repositório (preferences.repository.ts:13). Item 11 de revalidação: PERSISTE. Errado (viola a regra documentada da camada).
4. **Cegueira temporal residual — comparacao crua de data no Header.** Header.tsx:304 usa `task.dueDate === todayStr` (string crua) para a notificação de tarefa crítica; o mesmo dado é tratado com normalização no Sidebar (L114-117, via `isBeforeDay/isSameDay` → `normalizeDueDate`). Se `dueDate` chegar em memória como timestamptz (ex.: criada pela IA, ou useSkillExecutor.ts:67 com `toISOString().split('T')[0]` — data UTC, padrão E10), a notificação falha. Item 10: RESOLVIDO no Sidebar, PERSISTE no Header. Incompleto/errado em Header.
5. **Codigo morto — prop `onClick` em NavButtonContent.** O componente declara `onClick` (Sidebar.tsx:61) mas o botão usa onClick inline `setActiveTab(item.id); setIsOpen(false)` (L69); `renderNavButton` passa `onClick={() => { }}` (L168, L180, L186) — no-op. Prop morta e callback morto. Errado (código morto).
6. **Acessibilidade — botoes colapsados sem nome acessivel; tooltip sem vinculo ARIA.** No modo colapsado os botões de navegação ficam só com ícone (Sidebar.tsx:76-84), sem `aria-label`; o wrapper do Tooltip (Tooltip.tsx:112-121) não propaga nome nem `aria-describedby` para o `role="tooltip"` (L124-147). Leitor de tela anuncia apenas "button". Item 3/4 de revalidação: tooltip e aria-current RESOLVIDOS, mas o nome acessível não. Incompleto (a11y).
7. **Inconsistencia de navegacao — 'plans' e 'attachments' fora da sidebar mas vivos.** 'plans' não tem item na sidebar (menuGroups L134-160) mas é alcançável via DashboardView.tsx:1215 e 1229, GoalsView.tsx:763, ReferencedEntitiesChips.tsx:28 (chips de IA) e resultados de busca (Header.tsx:243). 'attachments' idem via DashboardView.tsx:1258. Como `activeTab` é persistido (App.tsx:73, 86-88), recarregar com aba 'plans'/'attachments' restaura a tela SEM item ativo na sidebar (nenhum aria-current, nada destacado). Não é beco sem saída (item 7 ALTERADO), mas é inconsistência entre camadas (tipo/rotas/persistência vs. sidebar). Item 9 (Anexos): PERSISTE.
8. **Estado com mais de uma fonte de verdade — tema.** `darkMode` vive em App.tsx:82 (inicializado de prefs), é espelhado em `currentDarkMode` no Header.tsx:88-92 e persistido em prefs; no clique, `prefs.setDarkMode` é chamado duas vezes (Header.tsx:97 e efeito App.tsx:96). Além disso `getDarkMode` lê a chave `theme` (com fallback system) enquanto `setDarkMode` grava `dark_mode` E `theme` (preferences.repository.ts:106-116) — duas chaves para o mesmo conceito. Duplicação (refactor).
9. **Navegacao DEV sem efeito — botao "Landing Page [DEV]".** Sidebar.tsx:249-259 faz `pushState('/landing')`, mas App.tsx não trata a rota '/landing' — cai no branch "todas as outras rotas requerem autenticação" (L256-266) e re-renderiza o app sem mudança visível. Informação insuficiente sobre o tratamento de `currentPath`/popstate dentro de `useAppAuth` (arquivo não auditado); no App.tsx a rota é ignorada. Incompleto.
10. **Bom, mas atras do mercado — drawer completo com ressalva de modal.** Backdrop (L196), Esc (L102-107), trap de foco (L109), botão fechar (L226) e `role="dialog"` + `aria-modal` quando aberto (L204) existem. Ressalva: `aria-modal=true` sem tornar o restante da página inerte — o backdrop não impede leitores de tela de navegar para fora do diálogo. Incompleto (a11y), não errado.
11. **Sem atalhos de teclado para navegacao.** Não há atalhos numéricos/alfabéticos para trocar de aba (item 8 de revalidação: PERSISTE); só Ctrl+K (busca) e ⌘⇧K (captura rápida). Atraso frente ao mercado (Linear/Notion/Todoist). Incompleto.

### 4. Comparacao com o padrao do mercado (Notion, Linear, Todoist, ClickUp, Reflect)
- **Notion**: sidebar com busca Cmd+K própria, atalhos de navegação e paleta de comandos "/" — aqui o Cmd+K abre a busca, mas não há paleta de comandos nem atalhos de aba.
- **Linear**: Cmd+K abre command palette (busca + ações + navegação); atalhos numéricos para a sidebar; badges de contagem — aqui o Cmd+K conflita com o assistente (pior que o padrão) e não há atalhos numéricos.
- **Todoist**: navegação por teclado (1-9), busca global, "hoje/atrasadas" como views — aqui as tarefas pendentes/atrasadas existem como badge, mas não como filtro rápido navegável.
- **ClickUp**: sidebar customizável, favoritos, avatar — aqui a sidebar é fixa (só colapso), sem favoritos/ordenação.
- **Reflect**: Cmd+K universal com ações — ausente.
Pontos em que o módulo está à frente: badge normalizado (dateUtils), tooltip custom com long-press touch, focus trap com restauração de foco, persistência de aba/colapso via repositório com fallback. Atrasos: sem command palette, sem atalhos de navegação, sem sidebar configurável, sem nome acessível em modo colapsado.

### 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)
| Gap | Classificacao | Porque importa |
|---|---|---|
| Badge de revisão semanal funcional (atualmente sempre aceso sex/dom) | Lacuna critica | Engana o usuário sobre estado real da revisão; baseado em campo-fantasma |
| Nome acessível em botões colapsados (aria-label/aria-describedby) | Lacuna critica | Navegação invisível para leitores de tela no modo colapsado |
| Atalhos de teclado para navegação entre abas | Melhoria relevante | Padrão de mercado; usuários de teclado não trocam de aba sem mouse |
| Command palette (busca + ações + navegação) | Melhoria relevante | Padrão Linear/Notion/Reflect; hoje Ctrl+K só foca busca (e conflita) |
| Item "Anexos" na sidebar | Melhoria relevante | Aba existe e só é alcançável pelo card do Dashboard |
| Item/aba "Planos" na sidebar (distinto de Planejamento) | Melhoria relevante | "Planejamento" abre daily; "Planos" só via Dashboard/goals/chips — navegação ambígua |
| Notificações do sino ligadas a `notificationPrefs` (digest/streakRiskAlert) | Melhoria relevante | Preferências persistidas (Supabase) sem efeito no sino do Header |
| Sidebar configurável (favoritos, reordenar, ocultar grupos) | Otimização opcional | ClickUp/Notion permitem; aqui é fixa |
| Validação de `activeTab` persistido contra a union ActiveTab | Otimização opcional | Valor inválido no localStorage → AppRouter retorna null (tela branca) |

### 6. Melhorias recomendadas (lista numerada concreta)
1. Centralizar o keymap num único hook (ex.: `useKeyboardShortcuts`): Ctrl+K → busca global apenas; mover o toggle do assistente para Ctrl+Space ou botão; excluir mutuamente os listeners do Header e do AIAssistant.
2. Corrigir o badge de revisão: passar `reviews` ao Sidebar no App.tsx:297-307 e substituir `periodStart` por `weekStartDate` (campo real) com `normalizeDueDate`; validar a janela correta (revisão do fim de semana cobre a semana anterior).
3. Mover `read_notification_ids` para `preferences.repository.ts` (via `lsGet/lsSet` com prefixo `orga_app_`), removendo o acesso direto do Header.tsx:106-117.
4. Adicionar `aria-label={item.label}` nos botões de navegação colapsados e ligar `aria-describedby` entre trigger e tooltip no Tooltip.tsx.
5. Remover a prop `onClick` morta de NavButtonContent (Sidebar.tsx:61, 168) — o clique já está inline.
6. Normalizar datas no Header (L304: usar `isSameDay`/`normalizeDueDate`) e corrigir `useSkillExecutor.ts:67` (evitar `toISOString().split('T')[0]` → `toLocalDateStr`).
7. Adicionar atalhos de navegação (ex.: 1-9 mapeando as abas na ordem do menu) e uma command palette (Ctrl+Shift+P ou "/") reaproveitando `globalSearch`.
8. Adicionar itens "Anexos" e "Planos" na sidebar (ou, se a intenção é escondê-los, remover os cases/rotas e os `setActiveTab('plans'/'attachments')` do DashboardView/GoalsView — fonte única de verdade).
9. Unificar o tema: App.tsx detém `darkMode`; Header só chama `setDarkMode` (remover `currentDarkMode` espelho); decidir entre chaves `theme`/`dark_mode` no repositório.
10. Validar `activeTab` persistido no boot (App.tsx:73) com fallback `'dashboard'` se não pertencer à union ActiveTab.

### 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)
| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| 1. Corrigir conflito Ctrl+K | Bug | Alto | Baixo | P0 | Quebra funcional diária (busca + assistente abrem juntos) |
| 2. Badge de revisão semanal | Bug | Medio | Baixo | P1 | Estado falso exibido todo fim de semana |
| 3. localStorage fora do repositório (Header) | Violacao de camada | Medio | Baixo | P1 | Regra documentada quebrada; chave sem prefixo |
| 4. Nome acessível em modo colapsado | A11y | Medio | Baixo | P1 | Navegação inutilizável por leitor de tela |
| 5. Datas cruas (Header:304, useSkillExecutor:67) | Bug potencial | Medio | Baixo | P1 | Falha silenciosa perto da meia-noite / com timestamptz |
| 6. Atalhos de navegação + command palette | Feature | Medio | Medio | P2 | Alinhamento com mercado; melhora fluxo de teclado |
| 7. Itens Anexos/Planos na sidebar | UX/Nav | Medio | Baixo | P2 | Consistência entre tipo/rotas/persistência e sidebar |
| 8. Tema com fonte única | Refactor | Baixo | Baixo | P3 | Duplicação de estado e de escrita em prefs |
| 9. Validação do activeTab persistido | Robustez | Baixo | Baixo | P3 | Evita tela branca por localStorage corrompido |
| 10. aria-modal com resto da página inerte | A11y | Baixo | Medio | P3 | Refinamento; trap de foco já mitiga teclado |

### 8. Veredito do modulo (nota 0-10 + frase justificando)
**Nota: 6.5/10.** O módulo tem base sólida — badge normalizado via dateUtils, tooltip custom com touch, focus trap com restauração, aria-current, drawer mobile completo, persistência via repositório e footer de conta — mas é penalizado por um bug de atalho diário (Ctrl+K em conflito), um badge de revisão que mente (campo-fantasma `periodStart` + `reviews` nunca passado), acesso direto a localStorage fora da camada de repositório, ausência de nome acessível no modo colapsado e navegação inconsistente ('plans'/'attachments' sem item na sidebar), além de estar atrás do mercado em atalhos de teclado e command palette.

### Itens de revalidacao (Rodadas 1 e 2)
1. Badges de contagem (tarefas pendentes hoje/atrasadas + revisão pendente) — **[PARCIAL]** tarefas: [RESOLVIDO] (Sidebar.tsx:114-117 normaliza via isBeforeDay/isSameDay); revisão: [PERSISTE] (dot sempre aceso — ver item 2 da seção 3).
2. Footer de conta com avatar/nome/logout — **[RESOLVIDO]** (Sidebar.tsx:262-285; logout com aria-label e Tooltip no modo colapsado).
3. Tooltip customizado (Tooltip.tsx) no modo colapsado — **[RESOLVIDO]** (usado em L176-182 e L265-277); ressalva: sem `aria-describedby` e sem nome acessível no trigger (item 6 da seção 3).
4. aria-current="page" — **[RESOLVIDO]** (Sidebar.tsx:68).
5. Drawer mobile com backdrop/Esc/trap de foco — **[RESOLVIDO]** (backdrop L196, Esc L102-107, useFocusTrap L109, fechar L226); ressalva: `aria-modal` sem inert do restante da página.
6. Toggle no topo direito do header — **[RESOLVIDO]** se refere ao toggle de tema (Header.tsx:673-685, na ordem direita documentada L645); se refere ao colapso da sidebar no header: **[ALTERADO]** — o colapso está no header da própria sidebar (Sidebar.tsx:223), não no header do app.
7. 'plans' removido da sidebar MAS ActiveTab 'plans' continua no tipo e no AppRouter — **[ALTERADO]**: NÃO é beco sem saída — há entradas em DashboardView.tsx:1215/1229, GoalsView.tsx:763, ReferencedEntitiesChips.tsx:28 e busca (Header.tsx:243); porém permanece a inconsistência: aba persistida em prefs pode restaurar uma tela sem item ativo na sidebar.
8. Atalhos de teclado para navegação — **[PERSISTE]**: só Ctrl+K (busca) e ⌘⇧K (captura rápida); nenhum atalho de troca de aba.
9. Item Anexos na sidebar — **[PERSISTE]**: sem item; só alcançável via DashboardView.tsx:1258.
10. Badge de tarefas com `t.dueDate <= todayStr` sem normalização — **[RESOLVIDO]** no Sidebar (L114-117 usa isBeforeDay/isSameDay); **[PERSISTE]** no Header.tsx:304 (`task.dueDate === todayStr`) e em useSkillExecutor.ts:67 (`toISOString().split('T')[0]`, data UTC).
11. localStorage direto fora da camada de repositório (Header read_notification_ids) — **[PERSISTE]** (Header.tsx:106-117; chave sem prefixo `orga_app_`).
12. Conflito de atalhos Ctrl+K (Header foca busca? AIAssistant abre/fecha? CommandPalette?) — **[PERSISTE]**: Header.tsx:255-275 e AIAssistant.tsx:116-126 escutam o mesmo Ctrl/Cmd+K e disparam juntos; CommandPalette não existe no código.

### Conflitos documentais (subsecao final)
- **Campo-fantasma `periodStart` vs. contrato real**: Sidebar.tsx:122-126 lê `periodStart` (cast local), mas `WeeklyReview` (types.ts:131-140) define `weekStartDate`/`weekEndDate` e core.repository.ts:223/506 mapeia `period_start` (DB) ↔ `weekStartDate` (app). Comentário do código contradiz tipo e persistência.
- **Comentário "Secção 7 DESIGN.md" (Header.tsx:645)** declara ordem fixa à direita (0 save, 1 tema, 2 sino, 3 avatar) — a ordem implementada confere (L649-756), sem conflito observável; DESIGN.md não foi lido (informacao insuficiente para validar demais exigências da seção).
- **Comentário T1 (Sidebar.tsx:111-113)** afirma que a contagem de tarefas "agora normaliza" — confere no Sidebar; porém o mesmo padrão de bug persiste em Header.tsx:304, o que o comentário não registra (correção pontual, não sistêmica).
- **Comentário C1 (Header.tsx:751-754)** afirma substituição do "Pro Account" hard-coded por placeholder — o código confere ("Produtividade").
- **Comentário do Tooltip (Tooltip.tsx:6-12)** promete substituir o `title` nativo — parcial: no modo colapsado sim; no footer expandido o logout ainda usa `title` nativo (Sidebar.tsx:279) e o toggle de colapso também (L223) — padrão misto, consistente com o escopo declarado mas documentado de forma incompleta.
- **prefs.getDarkMode vs. setDarkMode (preferences.repository.ts:106-116)**: getter lê apenas `theme` (com fallback system); setter grava `dark_mode` E `theme` — duas chaves concorrentes para o mesmo conceito; `dark_mode` nunca é lido por getter.
- **Semântica da janela de revisão**: o comentário de intenção do badge não existe; a lógica `periodStart >= monday` (Sidebar.tsx:121-126) sugere "revisão da semana corrente", mas revisões de fim de semana normalmente cobrem a semana anterior — intenção real não verificável no código (informacao insuficiente).

---

# M02 — Dashboard

**Auditor:** agente auditor senior (leitura de código, sem edição)
**Fonte:** `src/components/DashboardView.tsx` (1293 linhas), `DashboardEditorToolbar.tsx`, `useDashboardLayout.ts`, `DailyTimelineCard.tsx`, `DailyBriefingCard.tsx`, `WeeklyFocusBanner.tsx`, `dateUtils.ts`, `streakUtils.ts`, `workloadUtils.ts`, `App.tsx`, `AppRouter.tsx`, `types.ts`, `data/repository.ts`, `data/repositories/{core,preferences}.repository.ts`, `useAppAuth.ts`, `AIAssistant.tsx`, `Header.tsx`.

---

## 1. Funcao no produto/sistema

O Dashboard é a aba inicial do app (`prefs.getActiveTab() || 'dashboard'`, App.tsx:73) e o agregador diário de todo o sistema: foco do dia + 3 prioridades (DailyPlanning), tarefas de hoje com progresso circular, hábitos diários (streak) e semanais, atrasadas com reagendamento, críticas/próximos passos, metas em progresso, análise de hábitos por IA, "Sua Semana em Números" (reviews), timeline com carga de trabalho, lembretes de revisão de planos, cadeia de execução e listas recentes de notas/planos/anexos. É montado pelo AppRouter (case `'dashboard'`, AppRouter.tsx:188-210) recebendo `tasks, goals, habits, notes, plans, attachments, planning, setPlanning, reviews, setActiveTab, toggleTaskStatus, toggleHabitForDate, onCreateQuickTask, userId, aiSettings` e `onRescheduleTask` (handler inline que faz `setTasks` mapeando `dueDate`).

---

## 2. O que ja existe (evidencia direta, sem opiniao)

- **Data reativa (item 6):** timer para meia-noite + `visibilitychange` com `setNow(new Date())` (DashboardView.tsx:137-151); `todayStr = toLocalDateStr(now)` (:153). Hero usa `new Date()` inline (:329) mas re-renderiza via `now`.
- **Bloco Atrasadas (item 1):** `isOverdue`/`getDateOnly`/`daysLate`/`MAX_OVERDUE_VISIBLE = 5` (:75-116, :171-173, :441-489); slice com overflow "+N atrasadas" (:482-486); botão "Adiar para hoje" via `onRescheduleTask` ou fallback `setActiveTab('tasks')` (:301-307, :474-479); contador no hero com link para `tasks` (:351-359).
- **Comparacao de datas (item 2):** DashboardView usa `getDateOnly(t.dueDate) === todayStr` (:161); DailyTimelineCard usa `isSameDay` normalizado (DailyTimelineCard.tsx:35); DailyBriefingCard usa `dueDateOnly` slice (:79). Nenhum `dueDate === todayStr` cru permanece no Dashboard (resta em Header.tsx:304, fora do módulo).
- **Titulo dinamico (item 3):** `isPlanningStale = planning.date !== todayStr` (:216); título vira "3 Prioridades" + badge "plano antigo" (:503-508); rodapé "Planeamento de {data}" (:556).
- **Habitos semanais (item 4):** sub-bloco "Semanais" com `weeklyHabits` e `currentWeekDates` (segunda a domingo, local) (:95-106, :203, :631-648).
- **Cache de insights por userId (item 5):** `prefs.getHabitInsightsCache(effectiveUserId)` (:228) / `setHabitInsightsCache` (:289); implementação em preferences.repository.ts:188-219 com chave `habit_insights_cache_${userId}` e TTL de 24h; limpeza de chaves legado no logout (useAppAuth.ts:63-77).
- **Widgets (item 9):** `useDashboardLayout` persiste em localStorage `orga_app_dashboard_layout_v1` (useDashboardLayout.ts:47-58); `ALL_WIDGETS` com 15 ids incluindo `executionChain` (:36-45, fix Rodada 2); presets `foco`/`bemestar`/`completo` (:24-34); toolbar com labels, presets, mostrar/esconder (DashboardEditorToolbar.tsx). **Gating por `show()` apenas em 6 widgets:** dailyBriefing (:375), timeline (:389), wellbeing (:394), executionChain (:429), overdue (:441), priorities (:495).
- **Sua Semana em Numeros (item 10):** painel com `reviews.slice(0,4)`, `avgWellbeing`, `avgCompleted` (= `completedHighlights.length`), `wellbeingTrend` e spark-bar (:1066-1158), renderizado quando `reviews.length > 0`.
- **Timeline workload (item 8):** DailyTimelineCard soma `estimateMinutes` das tarefas do dia, classifica Leve/Moderado/Pesado, barra de carga e dots por hora (:35-39, :62-91). Props `collapsed`/`onToggle` definidas mas nunca passadas pelo pai (:390).
- **Extras:** quick capture com sugestão de IA (:750-801); painel de análise de hábitos com estados vazio/erro (:806-900); "Notas/Planos/Anexos Recentes" (:1160-1289); PlanReviewReminder com `staleDays=90` (:434-438); Ctrl+Shift+K para captura rápida (App.tsx:110-119).
- **Utils:** `streakUtils.calculateStreak` (com restDays, D3) usado em useDataHandlers.ts:160 para persistir `habit.streak`; `workloadUtils.detectWeeklyOverload` testado (workloadUtils.test.ts) mas consumido apenas em AIAssistant.tsx:74; `WeeklyFocusBanner` usado apenas em PlanningView.tsx:115 — não no Dashboard.

---

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **9 dos 15 widgets nao sao gated por `show()` — a edicao de layout e parcialmente decorativa.** Blocos `habits` (:562), `tasksToday` (:666), `aiHabits` (:807), `criticalNext` (:906), `goalsInProgress` (:1004), `weekNumbers` (:1066), `recentNotes` (:1164), `activePlans` (:1204) e `recentAttachments` (:1247) renderizam incondicionalmente. O editor (toolbar) e os presets alteram flags `visible` que o render ignora; o contador "X / 15 widgets" (DashboardEditorToolbar.tsx:95) é enganoso. Importa: a feature "widgets personalizáveis" (item 9 da Rodada 1) só funciona de fato para 6 dos 15.
2. **`useDashboardLayout` grava localStorage direto SEM userId (Rodada 2, item 11 — PERSISTE).** Chave fixa `orga_app_dashboard_layout_v1` (useDashboardLayout.ts:47, 53-58). Compartilhada entre contas no mesmo navegador; apagada no logout pelo prefixo `orga_app_` (useAppAuth.ts:64) — logo, nem por conta nem persistente entre sessões, e sem sync Supabase.
3. **Conflito real de atalhos Ctrl+K (Rodada 2, item 13 — PERSISTE, agravado).** AIAssistant.tsx:117-126 escuta `(ctrlKey||metaKey) && key==='k'` **sem checar shiftKey** e registrado sempre (mesmo fechado); Header.tsx:257-275 escuta Ctrl+K sem Shift (foca a busca); App.tsx:110-119 escuta Ctrl+Shift+K (captura rápida). Resultado: **Ctrl+K abre a busca do Header E dá toggle no assistente NEXO ao mesmo tempo; Ctrl+Shift+K abre a captura rápida E dá toggle no assistente**. Todos os listeners disparam (sem stopPropagation/preventDefault coordenado).
4. **Round-trip de `due_date` desloca 1 dia em fusos negativos (novo, contradiz fix E10).** Save: `due_date: t.dueDate ? new Date(t.dueDate).toISOString() : null` (core.repository.ts:353) — `new Date('YYYY-MM-DD')` é UTC-meia-noite. Load: `dueDate: t.due_date ? isoToLocalDateStr(t.due_date) : ''` (core.repository.ts:170) — converte para LOCAL. Em UTC-3, '2025-01-10' salvo vira '2025-01-09' ao recarregar: tarefa "de hoje" aparece como atrasada no Dashboard. A normalização do load anula o problema apenas para timestamps já corretos; para data pura o ciclo salva-corrompe.
5. **Normalizacao de datas fragmentada e inconsistente.** `getDateOnly` (DashboardView.tsx:75-78), `dueDateOnly` (DailyBriefingCard.tsx:79) e `dateOnly` (workloadUtils.ts:38-41) fazem `split('T')[0]`/`slice(0,10)` — recortam o timestamp sem conversão de fuso. Funcionam hoje porque o load já normaliza, mas `normalizeDueDate`/`isoToLocalDateStr` (dateUtils.ts:48-67) e `isTaskOverdue`/`getOverdueTasks` (:72-103) existem e **não são usados** — o Dashboard reimplementa `isOverdue` localmente (DashboardView.tsx:80-83) em vez de reutilizar a utilidade central (duplicação de conceito "atrasada" em 3 lugares: DashboardView, DailyBriefingCard, dateUtils).
6. **Fontes de verdade temporais divergentes.** DashboardView é reativo (timer `now`); DailyBriefingCard usa `todayLocalStr()` a cada render (DailyBriefingCard.tsx:69); ExecutionChainCard usa `new Date().toLocaleDateString('sv-SE')` (ExecutionChainCard.tsx:18). Funcionam por re-render do pai, mas são clocks independentes não reativos — vulneráveis a ficar "ontem" se um re-render não ocorrer.
7. **Acessibilidade (item 7 — PARCIAL).** O fallback "—" em vez de "0%" existe (:714-718), mas o SVG circular não tem `role="img"`/`aria-label`/`aria-valuenow` (:689-712); barras de progresso (hidratação :407-410, hábitos :656-661, metas :1039-1044) sem `role="progressbar"`; botões ícone-only (Plus :783-789, Sparkles :760-768) só com `title`, sem `aria-label`; densidade tipográfica extrema `text-[7px]` (:717, :722, :1147), `text-[8px]` (:888, :286), `text-[9px]` em vários pontos.
8. **`reorder` é código morto.** Definido em useDashboardLayout.ts:81-86, nunca exposto na toolbar/UI — sem drag-and-drop, sem setas; "ordem" do layout não é editável pelo usuário.
9. **Reagendamento sem trilha e sem preservar hora.** `onRescheduleTask` no AppRouter (AppRouter.tsx:206-208) faz `setTasks(prev => prev.map(... dueDate: newDate))` inline: sem `recordActivity`, sem preservar `dueTime`, sem atualizar `completedAt` (não aplicável) — nenhum registro em histórico/activityLog.
10. **Métricas aproximadas em "Sua Semana em Números".** `avgCompleted` usa `completedHighlights.length` (:1069) — conta itens de destaque da revisão, não tarefas concluídas; `wellbeingTrend` compara semana mais recente contra a 4ª mais antiga (:1070), não semana a semana; rótulo "vs. antes" impreciso.
11. **Carga da timeline subestimada.** DailyTimelineCard soma apenas as primeiras `MAX_VISIBLE = 6` tarefas do dia (DailyTimelineCard.tsx:35) — com mais de 6 tarefas, a carga Leve/Moderado/Pesado fica errada.
12. **Hábitos semanais sem meta.** Sub-bloco "Semanais" mostra "x esta semana" sem `weeklyTarget` (:631-648) — sem barra de progresso x/y, ao contrário do bloco diário.
13. **Hero e badges de urgência são o único sinal passivo de atrasadas** além do widget (DashboardView.tsx:351-359) — positivo, mas o bloco de Atrasadas soma-se ao Briefing (DailyBriefingCard) que recalcula a mesma lista, duplicando esforço e com limites diferentes (5 vs 4).

---

## 4. Comparacao com o padrao do mercado (Sunsama, Motion, Todoist, TickTick, Notion)

- **Sunsama/Motion (time-blocking):** timeline do dia é o coração do produto (arrastar tarefas para horários, balancear carga, "shutdown"). O Dashboard tem `DailyTimelineCard` **estático**: dots por hora, sem drag, sem edição de horário, sem detecção de conflito/sobrecarga na tela. `detectWeeklyOverload` (workloadUtils) — o equivalente determinístico do Motion — existe e está testado, mas só é usado no AIAssistant.tsx:74, **nunca no Dashboard**.
- **Motion (auto-scheduling):** reagenda por capacidade; aqui o único reagendamento é manual "Adiar para hoje", sem batch, sem proposta de movimento (o contrato `[[REAGENDAR_LOTE]]` citado em workloadUtils.ts:12 existe no AI, não na UI do Dashboard).
- **Todoist/TickTick ("Today"):** agregação de hoje+atrasadas é o padrão e está bem coberta (hero, brief, overdue, tasksToday), mas a lógica de atrasadas é duplicada em 3 implementações com limites e ordenações distintas, em vez de um conceito de primeira classe (dateUtils.getOverdueTasks existe e não é usado).
- **Notion (dashboards configuráveis):** customização por bloco é padrão; aqui é parcial (6/15 widgets gated), sem reordenação real, sem presets por perfil de usuário, sem persistência por conta.
- **TickTick (hábitos/streak):** streak com folga de 1 dia e restDays (D3) é sólido e testado (streakUtils.test.ts); o Dashboard exibe `habit.streak` (persistido via useDataHandlers:160) com marcos — alinhado ao mercado. Ponto forte.
- **Sunsama (revisão semanal):** "Sua Semana em Números" cobre bem-estar/tarefas/hábitos, mas com proxy (completedHighlights) e tendência de 4 semanas; mercado usa métricas reais semana a semana.

---

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Widgets sem gating real (9/15 ids em ALL_WIDGETS renderizam incondicionalmente) | **Errado** (feature prometida pela UI quebra) | Editor mostra/esconde e presets sem efeito visual; usuário perde confiança; contador "X/15" engana |
| Layout de dashboard sem escopo por usuário (localStorage fixo, sem userId) | **Errado** | Layout vaza entre contas no mesmo navegador; perdido no logout; sem sync entre dispositivos |
| Reordenação de widgets (reorder definido, sem UI) | **Ausente** | "Layout" sem ordem editável; hook expõe API morta |
| Time-blocking real (drag na timeline, edição de horário, conflitos) | **Atras do mercado** | Sunsama/Motion têm isso como core; timeline atual é informativa, não operacional |
| Sobrecarga semanal / replanejamento no Dashboard | **Ausente** (lógica pronta e testada, não exposta) | detectWeeklyOverload só no AIAssistant; a "semana sobrecarregada" não aparece no painel principal |
| Meta semanal dos hábitos (x/y) | **Fraca** | Sub-bloco "Semanais" mostra contagem sem weeklyTarget nem barra de progresso |
| Média de tarefas/semana real | **Fraca** (proxy) | avgCompleted usa completedHighlights.length, não tarefas concluídas |
| Acessibilidade (role/aria no SVG e barras, labels em ícones) | **Fraca** | Leitor de tela não percebe progresso; text-[7px]/[8px] inviável em muitos contextos |
| Deep-link para a tarefa específica nos cards | **Fraca** | Cards levam à aba (tasks/planning/...) mas não selecionam a entidade (`selectedTaskId` não é usado a partir do Dashboard) — exceção: anexos mapeiam a aba por vínculo (:1270) |

---

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Gatear todos os 15 widgets**: envolver `habits`, `tasksToday`, `aiHabits`, `criticalNext`, `goalsInProgress`, `weekNumbers`, `recentNotes`, `activePlans`, `recentAttachments` em `show('<id>')`, e tornar `PlanReviewReminder` um widget (hoje renderiza sempre, fora do sistema).
2. **Escopar o layout por usuário**: chave `orga_app_dashboard_layout_v1_<userId>` (ou mover para `prefs`/Supabase `user_prefs`), evitando vazamento entre contas e perda no logout; manter limpeza por prefixo no logout.
3. **Corrigir round-trip de datas**: salvar `due_date` como `YYYY-MM-DD` puro (coluna date) ou usar `new Date(t.dueDate + 'T12:00:00').toISOString()` no save (core.repository.ts:353) para ancorar em meio-dia e preservar o dia local no reload.
4. **Unificar normalização**: substituir `getDateOnly`/`dueDateOnly`/slices por `normalizeDueDate`/`isoToLocalDateStr` (dateUtils) em DashboardView, DailyBriefingCard, ExecutionChainCard, PlanReviewReminder; usar `getOverdueTasks`/`isTaskOverdue` e remover o `isOverdue` local.
5. **Centralizar atalhos**: um único listener (ou combos exclusivos) — Ctrl+K = busca (Header), Ctrl+Shift+K = captura rápida (App), e remover o Ctrl+K incondicional do AIAssistant (ou exigir Ctrl+Alt+K), com `preventDefault` consistente para evitar duplo disparo.
6. **Ligar `reorder` à UI**: drag-and-drop entre widgets (ou setas no modo edição) e persistir ordem por conta.
7. **Expor overload no Dashboard**: card "Semana sobrecarregada" com `detectWeeklyOverload` + ação de replanejar (contrato `[[REAGENDAR_LOTE]]`), usando capacidade semanal real.
8. **Tornar os clocks reativos consistentes**: passar `todayStr` (do `now` reativo do DashboardView) como prop para DailyBriefingCard e ExecutionChainCard, eliminando `todayLocalStr()`/`new Date()` internos.
9. **Acessibilidade**: `role="img"`+`aria-label` no SVG circular, `role="progressbar"`+`aria-valuenow` nas barras, `aria-label` nos botões ícone-only, subir `text-[7px]/[8px]` para no mínimo 10px.
10. **Trilha no reagendamento**: no handler do AppRouter, chamar `recordActivity('task', id, title, 'rescheduled', ...)` e preservar `dueTime` ao adiar para hoje.
11. **Mostrar meta semanal**: `x/y dias` (history ∩ currentWeekDates vs weeklyTarget) no sub-bloco "Semanais".
12. **Deep-link de tarefa**: passar `onOpenTask` que seta `selectedTaskId` + aba `tasks` nos cards de hoje/atrasadas/críticas.

---

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Round-trip due_date (core.repository.ts:353/170) | Bug | Alto (dados deslocam 1 dia em UTC-x; atrasadas/hoje ficam errados) | Baixo | **P0** | Integridade de dados; afeta todo o Dashboard e demais telas |
| Gating dos 9 widgets não-gated | Bug de feature | Médio-Alto (personalização prometida não funciona) | Baixo | **P0** | Editor/presets enganam; requisito da Rodada 1 incompleto |
| Conflito Ctrl+K (3 listeners) | Bug | Médio (duplo disparo em atalho global) | Baixo | **P1** | UX e acessibilidade de teclado |
| Layout por userId | Bug de privacidade | Médio (vazamento entre contas) | Baixo | **P1** | Isolamento de conta |
| Unificação de normalização de datas | Bug latente | Médio (previne regressões de fuso) | Baixo | **P1** | Reaproveita utilidades já testadas; remove duplicação |
| Clock reativo consistente (props todayStr) | Manutenção | Médio (fonte única de verdade) | Baixo | **P2** | Elimina relógios independentes |
| Card de sobrecarga semanal no Dashboard | Feature | Médio (diferencial Motion) | Médio | **P2** | Lógica pronta e testada, só não exposta |
| Trilha de atividade no reagendamento | Melhoria | Baixo (histórico completo) | Baixo | **P2** | Auditabilidade |
| Acessibilidade (aria/role/labels/tamanhos) | Melhoria | Médio | Médio | **P2** | Conformidade e inclusão |
| Reordenação de widgets (drag) | Feature | Médio | Alto | **P3** | Mercado exige; depende do gating |
| Time-blocking real (drag na timeline) | Feature | Alto | Alto | **P3** | Diferencial Sunsama/Motion; grande esforço |

---

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 6,5/10**

Dashboard denso e informativo, com a maioria das correções da Rodada 1 aplicadas (atrasadas, datas normalizadas, hábitos semanais, cache por userId, data reativa, executionChain em ALL_WIDGETS) — mas a personalização de widgets é apenas 40% funcional (6 de 15 gated), o layout não é escopado por conta, há um bug de round-trip de datas que desloca tarefas em um dia em fusos negativos e o atalho Ctrl+K dispara múltiplas ações simultâneas.

---

## Conflitos documentais (subsecao final)

- **dateUtils.ts:6-13 "PROBLEMA RESOLVIDO (E10)"** vs **core.repository.ts:353** (`new Date(t.dueDate).toISOString()`, UTC meia-noite) + **:170** (`isoToLocalDateStr` local): o ciclo salvar→recarregar ainda pode deslocar datas em 1 dia em fusos negativos; o problema documentado como resolvido persiste na camada de escrita.
- **DashboardView.tsx:156-158 "Item 12 — Widgets personalizaveis"** vs render incondicional de 9 widgets (linhas 562, 666, 807, 906, 1004, 1066, 1164, 1204, 1247): o comentário afirma personalização que a implementação não entrega para a maioria dos widgets.
- **useDashboardLayout.ts:41-44** (executionChain "agora é um widget de verdade") — verdade para `ALL_WIDGETS`, mas os presets `foco`/`bemestar` (linhas 24-34) não o incluem e os demais 9 widgets seguem sem gating; fix parcial.
- **useAppAuth.ts:64** (`'orga_app_'` apaga o layout no logout): lado bom (evita vazamento entre contas), lado contraditório (layout é preferência do usuário e some a cada logout); sem escopo por userId a persistência é instável.
- **DailyBriefingCard.tsx:6-13** ("mesmo cálculo determinístico do digest do servidor (buildDailyBriefing)"): não verificável neste escopo (buildDailyBriefing não inspecionado) — informação insuficiente — mas o card reimplementa "atrasadas" com slice(0,10) em vez de usar `dateUtils`, divergindo do conceito central.
- **DashboardView.tsx:84-90 `formatLocalDate`** vs **dateUtils.toLocalDateStr**: função local duplicada da utilidade central (mesma implementação), risco de divergência futura.

---

## ITENS DE REVALIDACAO (Rodada 1 + Rodada 2)

| # | Item | Status | Evidência |
|---|---|---|---|
| 1 | Bloco "Atrasadas" (isOverdue/daysLate/MAX_OVERDUE_VISIBLE) | **RESOLVIDO** | DashboardView.tsx:75-116, 441-489 (slice + overflow + adiar) |
| 2 | dueDate === todayStr vs getDateOnly (risco timestamptz) | **RESOLVIDO (parcial)** | Comparações cruas removidas no Dashboard (getDateOnly/isSameDay/slice); porém slices não convertem fuso (ver §3.5) e round-trip no repository (§3.4) |
| 3 | Título dinâmico "Prioridades de {data}" quando planning.date !== todayStr | **ALTERADO** | Não mostra a data no título; usa "3 Prioridades" + badge "plano antigo" + rodapé com data (:503-508, :556) — comunicação equivalente, formato diferente |
| 4 | Hábitos semanais (frequency weekly) visíveis | **RESOLVIDO** | Sub-bloco "Semanais" (:631-648) com currentWeekDates |
| 5 | Cache de insights por userId via prefs | **RESOLVIDO** | preferences.repository.ts:188-219, chave com userId + TTL 24h; chamado em :228/:289 |
| 6 | Data reativa (timer meia-noite + focus) | **RESOLVIDO** | Timer + visibilitychange (:137-151); `new Date()` em render residual (:329) coberto pelo re-render |
| 7 | SVG a11y (role img, texto alt, "—" em vez de "0%") | **PARCIAL** | "—" implementado (:714-718); role/aria ausentes no SVG e barras (§3.7) |
| 8 | Timeline workload (DailyTimelineCard) | **RESOLVIDO (com ressalva)** | Implementado com carga por estimateMinutes; subestima com >6 tarefas (:35); collapsed/onToggle mortos (:390) |
| 9 | Widgets personalizáveis (useDashboardLayout/DashboardEditorToolbar) | **PARCIAL/PERSISTE** | Sistema existe (6 widgets gated); 9 widgets sem gating; reorder sem UI; layout sem userId |
| 10 | Faixa "Sua Semana em Números" | **RESOLVIDO** | Painel :1066-1158; métricas com proxies (completedHighlights) |
| 11 | useDashboardLayout grava localStorage direto SEM userId | **PERSISTE** | useDashboardLayout.ts:47-58, chave fixa; mitigado no logout por prefixo (useAppAuth.ts:64) |
| 12 | executionChain definido mas fora de ALL_WIDGETS | **RESOLVIDO** | useDashboardLayout.ts:41-44 + PRESETS.completo (:27-33); gated em :429 |
| 13 | Ctrl+K conflita com outros listeners | **PERSISTE (agravado)** | 3 listeners: AIAssistant.tsx:117-126 (sem shiftKey), Header.tsx:257-275, App.tsx:110-119; Ctrl+K e Ctrl+Shift+K disparam múltiplas ações |

---

## Checklist do auditor

- **Camada de dados:** `useDashboardLayout` acessa localStorage direto (load/save, useDashboardLayout.ts:53-58) sem userId → **falha**. `prefs` (insights) é localStorage via repository com escopo por userId → **ok**.
- **Props não usadas:** nenhuma prop de DashboardView ficou sem uso (verificadas todas: tasks, goals, habits, notes, plans, attachments, planning, reviews, setPlanning, setActiveTab, toggleTaskStatus, toggleHabitForDate, onCreateQuickTask, userId, aiSettings, onRescheduleTask). Props `collapsed`/`onToggle` de DailyTimelineCard nunca passadas (mortas, opcionais).
- **Múltiplas fontes de verdade:** layout (localStorage `orga_app_...`) vs prefs vs props — layout é fonte única para visibilidade, mas sem userId; clock temporal: `now` (DashboardView) vs `todayLocalStr()` (DailyBriefingCard) vs `new Date()` (ExecutionChainCard/hero) → 3 fontes.
- **Cegueira temporal:** `todayLocalStr`/`toLocalDateStr` corretos e usados no Dashboard; `automations.repository.ts:125/141/166` ainda usa `toISOString().slice(0,10)` (UTC) — fora do módulo, mas padrão transversal; round-trip due_date (§3.4) é o risco principal.
- **Navegação:** deep links dos cards levam à aba certa (tasks/planning/habits/goals/review/notes/plans/attachments); anexos mapeiam por vínculo (:1270); NENHUM card leva a tarefa específica via selectedTaskId a partir do Dashboard.
- **Acessibilidade:** aria-pressed em toggles de hábito/prioridade ✓; aria-label em checkboxes de tarefa ✓; SVG/barras sem role ✓❌; botões ícone-only sem label ❌; text-[7px]/[8px] ❌; Esc: não há modo edição de layout com Esc.
- **Widgets:** executionChain agora em ALL_WIDGETS ✓; EditorToolbar mostra/esconde de verdade apenas para 6/15 ❌; reorder sem UI ❌.

---

## Informacao insuficiente

- **`buildDailyBriefing` do servidor** (contrato citado em DailyBriefingCard.tsx:6-13): não inspecionado — impossível confirmar "mesmo cálculo determinístico" do digest.
- **Ordem de `reviews` em useAppData** (assume-se mais-recente-primeiro para `slice(0,4)` e `recent[0] - recent[último]` em :1066-1070): o sort não foi verificado no fluxo de load.
- **Backfill de `habit_entries` vs array `history`** (core.repository.ts:180-199): comportamento real em produção não verificável em código isolado.
- **Impacto real do round-trip de datas** depende do tipo da coluna `due_date` no schema Supabase (timestamptz assumido) — schema SQL não inspecionado neste escopo.
- **Contraste real das cores** (ex.: red-200 sobre indigo-900 no hero) não é mensurável sem renderização/ferramenta.

---

# M03 — Busca Global + Command Palette

## 1. Função no produto/sistema

A busca global é a camada de localização universal do Organiza Hub: com 13 módulos (sidebar), encontrar uma entidade exige lembrar onde ela foi guardada — a busca é o "antídoto" contra esse custo (doc/AUDITORIA_RODADA2_COMPLETA.md L245). No produto ela tem três vetores:

1. **Dropdown de busca no Header** — busca literal agrupada (tarefas, metas, hábitos, notas, planos, anexos, modelos), buscas recentes (LRU), chips de filtro por tipo, toggle "busca IA" e modo "ver todos os resultados".
2. **Command Palette (⌘K)** — paleta de comandos completa (navegação + recentes + ações + busca) que deveria ser a interface primária de teclado, no padrão Notion/Linear/ClickUp.
3. **Busca semântica (IA)** — endpoint `/api/ai/semantic-search` + serviço LLM para ranquear itens por relevância semântica, prometido como diferencial.

Estado real: o vetor 1 funciona para busca literal; o vetor 2 é **código morto (nunca montado)**; o vetor 3 tem backend funcional e rota registrada, mas o frontend **descarta os resultados** — o usuário nunca vê nada da busca semântica.

## 2. O que já existe (evidência direta, sem opinião)

| Arquivo | Evidência |
|---|---|
| `src/data/search.ts` | `globalSearch()` — `normalize()` NFD + strip diacríticos + lowercase (L29-31); `scoreItem()` 100 (exato)/80 (prefixo)/50 (contém)/20 (corpo, só se score<80) (L46-60); desempate `b.score - a.score \|\| b.recency - a.recency` (L97); `limitsPerGroup` default 4; suporta 9 coleções via `GlobalSearchSources` (tasks, goals, habits, notes, plans, attachments, templates, planning?, reviews?) (L4-14, L145-160); `getRecency()` normaliza YYYY-MM-DD via `normalizeDueDate` e avalia ao meio-dia local (L33-44, comentário T3). |
| `src/data/__tests__/search.test.ts` | Testes: acentuação/caixa (L50-64), ranking exato>prefixo>contém>corpo (L66-91), corte vs totalMatches e `Infinity` (L93-106), cobertura das 9 coleções incl. planning/reviews (L108-155). |
| `src/data/noteSearch.ts` | `retrieveRelevantNotes()` (retrieval lexical p/ Q&A de notas, título=4/conteúdo=1) e `extractSources()` — usado apenas por `server/services/ai/context.ts` (L15, L170) e pelo próprio teste; **não** é usado pela busca global da UI. |
| `src/components/Header.tsx` | Dropdown de busca (L376-626): `searchSources` com **7** coleções (tasks, goals, habits, notes, plans, attachments, templates — L207); recentes via `prefs.getRecentSearches` (L122, L159-181); chips de filtro `searchFilter` (L123, L477-488); toggle semântico `handleSemanticSearch` (L129-156); "ver todos" com `globalSearch(query, sources, Infinity)` (L220) e `expandedGroups` (L224-253); ⌘K foca busca (L257-275); deep link de tarefa via `setSelectedTaskId` (L277-286); `localStorage` direto `read_notification_ids` (L106-117). |
| `src/components/CommandPalette.tsx` | Shell de UI: dialog/backdrop/input/listbox/footer; importa `../hooks/useCommandPalette.jsx` (L18). **Nenhum outro arquivo importa `CommandPalette`.** |
| `src/hooks/useCommandPalette.tsx` | Hook completo: `buildItems()` (nav 13 módulos + recentes + ações + busca), `useFocusTrap(true)` (L183), navegação ↑↓/Enter/Esc (L236-245), recentes em **localStorage direto** `orga_app_command_palette_recent` (L68, L185-197). Importado apenas por `CommandPalette.tsx`. |
| `src/h` | 13.002 bytes, UTF-8 válido (0 U+FFFD, sem BOM), sem extensão, na raiz de `src/`: cópia antiga do hook (API `selectedIndex`/`safeIndex`, sem `buildItems`), **nunca importada**. |
| `src/hooks/useFocusTrap.ts` | Trap de Tab + retorno de foco ao fechar (L26-65). Usado por palette, AIAssistant, Sidebar. |
| `src/data/repositories/preferences.repository.ts` | `getRecentSearches`/`addRecentSearch` (LRU, máx 5, dedupe case-insensitive)/`clearRecentSearches` (L172-186). |
| `src/App.tsx` | **Não importa nem renderiza `CommandPalette`** (L6-19 imports; L268-450 JSX). ⌘⇧K → QuickCapture via `window` (L110-119). `selectedTaskId`/`prefillGoalId` existem (L74-75); `prefillGoalId` só é setado por `handleCreateTaskForGoal` (L77-80), nunca pela busca. |
| `server.ts` | Rota registrada: `app.post('/api/ai/semantic-search', aiLimiter, asyncRoute(AIController.semanticSearchHandler))` (L70). |
| `server/controllers/ai.controller.ts` | `semanticSearchHandler` valida `{query, items[]}` e chama o serviço (L303-319). |
| `server/services/ai/semanticSearch.service.ts` | `semanticSearch()`: prompt LLM, `MAX_ITEMS=30`, `MAX_RESULTS=5`, score≥40, `type` restrito a task|goal|habit|note|plan (L13-18, L34-61). |

## 3. Avaliação crítica

**Revalidação das Rodadas 1–2 (verificação no código atual):**

| # | Item | Status | Evidência |
|---|---|---|---|
| 1 | Cobertura das 9 coleções | **[ALTERADO]** engine 9/9, UI 7/9 | `search.ts` + teste cobrem planning/reviews (L108-155); `Header.tsx` L207 passa só 7 — planning/reviews **nunca chegam ao dropdown**. |
| 2 | Normalização NFD | **[RESOLVIDO]** | `search.ts` L29-31; teste L50-64. |
| 3 | Scoring 100/80/50/20 + recência | **[RESOLVIDO]** | `search.ts` L46-60/L97; nuance: goals/habits/templates têm recency `() => 0` (L113-114, L119-120, L143-144) → desempate inerte nesses grupos (ordem original do array). |
| 4 | Deep link da entidade | **[ALTERADO]** | Tarefa: sim — Header L283-285 → `TasksView` L162-171 abre modal de edição. Metas/notas/hábitos/planos: só navegação de aba (Header L559, L581, L601; hook L219-224). `prefillGoalId` (App L75) nunca é setado pela busca. |
| 5 | "Ver todos" com Infinity | **[RESOLVIDO]** | `Header.tsx` L220 + `expandedGroups` 7 grupos (L224-253); teste L101-105. |
| 6 | Buscas recentes via prefs | **[RESOLVIDO]** | `preferences.repository.ts` L172-186 + Header L122/L159-181. Nuances: grava só no Enter/submit (L163-189), não por digitação; `handleSearchSubmit` é código morto (não há `<form>`, L392). |
| 7 | Filtros por tipo no dropdown | **[PERSISTE]** | `searchFilter` é setado (L123, L480) mas **nunca lido** na renderização dos resultados — chips são decorativos. |
| 8 | Busca semântica | **[PERSISTE]** | Backend ok (server.ts L70; service L37-61), mas `handleSemanticSearch` (Header L129-156) **descarta `data.results`** — nada é renderizado. |
| 9 | CommandPalette montada no App.tsx | **[PERSISTE]** | `grep CommandPalette` em `src/` → apenas `CommandPalette.tsx` e `useCommandPalette.tsx`. App.tsx não importa; nenhum `lazy()`/`import()` dinâmico. **Nunca é montada.** |
| 10 | Conflito de atalhos Ctrl+K | **[PERSISTE]** | 3 listeners (ver mapa abaixo); CommandPalette **não tem atalho de abertura**. |

**Mapa de listeners de teclado (tecla exata):**

| Tecla | Arquivo/Linha | Ação |
|---|---|---|
| Ctrl/Cmd+Shift+K | `App.tsx` L110-119 (`window`) | Abre QuickCapture |
| Ctrl/Cmd+K (sem Shift) | `Header.tsx` L257-275 (`document`) | `preventDefault` + foca busca + abre dropdown |
| Ctrl/Cmd+K (sem guarda de Shift) | `AIAssistant.tsx` L116-126 (`document`) | `preventDefault` + abre/fecha painel NEXO AI |
| Esc | `Header.tsx` L266-271 | Fecha dropdown/busca |
| Esc | `AIAssistant.tsx` L109-114, `QuickCaptureModal` L51-61, `ConfirmDialog` L53-64, `Sidebar` L102-107 | Fecham seus modais |
| ↑↓/Enter/Esc | `useCommandPalette.tsx` L236-245 | Navegação da paleta (componente nunca montado) |
| Tab (trap) | `useFocusTrap.ts` L43-58 | Trava foco (paleta, AIAssistant, Sidebar) |

**Avaliação crítica numerada (o quê / onde / por que importa):**

1. **CommandPalette nunca montada — código morto em duas camadas.** `CommandPalette.tsx` e `useCommandPalette.tsx` (≈460 linhas) não são importados por ninguém; App.tsx não os renderiza. O import `'../hooks/useCommandPalette.jsx'` (CommandPalette.tsx L18) aponta para um arquivo que não existe (o real é `.tsx`) — só não quebra o build (`vite build`, package.json L8) e o lint (`tsc --noEmit`) porque o módulo nunca entra no grafo. **Bug latente + dead code**: montar a paleta hoje quebraria o build. Contradiz o roadmap que tratou "paleta ⌘K" como resolvida (ver Conflitos documentais).
2. **Filtros por tipo são decorativos — bug visível.** `searchFilter` (Header L123) é setado pelos chips (L480) e usado apenas no estilo do chip (L481); a renderização de resultados (L528-622) mostra todos os grupos sem filtrar. Usuário clica "Tarefas" e vê metas/hábitos/notas na mesma lista. Estado morto = controle que promete e não entrega.
3. **Busca semântica não exibe resultados — feature fantasma.** `handleSemanticSearch` (Header L129-156) faz fetch, e no sucesso apenas `prefs.addRecentSearch(searchQuery)` (L150) — `data.results` nunca é armazenado em estado nem renderizado. O toggle `semanticMode` fica ligado para sempre (sem off; guarda L130 bloqueia novo clique). Snippet de hábito é `Sequencia: ${h.streak}d` (L138) — não é conteúdo pesquisável. Server trunca em `MAX_ITEMS=30` (service L40) e o frontend envia **todas** as entidades de 5 coleções (sem attachments/templates/planning/reviews) — corte silencioso. Backend funciona; entrega ao usuário é zero.
4. **Conflito real de atalhos — Ctrl+K dispara duas ações.** Na mesma tecla: Header (foca busca) + AIAssistant (abre painel) — ambos em `document`, sem `stopImmediatePropagation`, os dois executam. Ctrl+Shift+K: App (QuickCapture) + AIAssistant (sem guarda de Shift, AIAssistant L119) → abre modal E painel juntos. CommandPalette não disputa porque não tem atalho (item 9). Três handlers não coordenados para a mesma tecla (L4 na doc Rodada 2, não corrigido).
5. **`handleSearchSubmit` é código morto.** O input de busca está num `<div>` (Header L392), não num `<form>`; o `onSubmit` (L163-169) nunca dispara. A gravação de recentes no Enter vive em `handleSearchKeyDown` (L184-189) — lógica duplicada que funciona, mas o handler de form é resíduo.
6. **localStorage direto fora do repositório — violação de LRD 1.2 (documentada).** `useCommandPalette.tsx` L185-197 usa `localStorage` cru com chave `orga_app_command_palette_recent` **sem userId** (vazamento entre contas no mesmo navegador); `Header.tsx` L106-117 usa `localStorage` direto para `read_notification_ids` — getter com try/catch, mas o `setItem` (L116) **sem** try/catch (pode lançar em modo privado/quota). A própria doc (AUDITORIA_RODADA2_COMPLETA L418) lista esses 3 pontos como violações pendentes.
7. **Escopo da busca nunca é declarado.** Busca opera apenas sobre dados já carregados em memória (`searchSources` de props) — sem aviso ao usuário de que resultados se limitam ao workspace carregado; nem informa quais campos são indexados (metas/hábitos só título; categoria de tarefa **não** é indexada — confirmado pelo teste L55). Placeholder "Buscar tarefas, metas ou documentos..." não esclarece o escopo. Cegueira de produto: usuário pode concluir que "não existe" o que só não foi carregado/indexado.
8. **Acessibilidade incompleta.** Dropdown do Header: sem `role=combobox/listbox`, sem `aria-expanded`, sem `aria-live`, e **sem navegação por setas** — mouse-only. CommandPalette: `role=dialog/option`, `aria-selected` e Esc corretos, mas `role="option"` em `<button>` (L43) sem `aria-activedescendant`/`aria-controls` no input; sem `aria-live` para "Nenhum resultado encontrado" (L169); `scrollIntoView` mira o filho da lista (`listRef.children[safe]`, hook L248) que é a **seção** (`CommandSection`), não o item; input sem `aria-label` explícito (só placeholder). Foco: trap correto, mas `useFocusTrap(true)` fixo (hook L183) — se a paleta fosse montada persistente, o trap ficaria ativo com ela fechada (fragilidade já apontada na Rodada 2, L273).
9. **Deep link parcial — só tarefas.** `selectedTaskId` navega e abre o modal de edição (TasksView L162-171). Metas/notas/hábitos/planos caem na aba sem selecionar a entidade; `prefillGoalId` (infra de deep link para meta, App L77-80 + TasksView L175-181) **nunca é usado pela busca** — a busca de metas não poderia nem criar tarefa vinculada à meta encontrada.
10. **UI cobre 7 das 9 coleções.** A engine suporta planning/reviews (e há testes), mas `Header.tsx` L207 não os recebe (App.tsx não passa `planning`/`reviews` para Header) → conteúdo de `mainFocus`/`lessonsLearned` é pesquisável em tese, invisível na prática.
11. **Resíduo `src/h` confirmado (com correção de caracterização).** Byte-level: 13.002 bytes, UTF-8 válido (0 replacement chars, sem BOM) — **não é mojibake literal**; é uma **cópia órfã e desatualizada** do hook (API antiga `selectedIndex`/`safeIndex`, sem extração `buildItems`), sem extensão, na raiz de `src/`, nunca importada. A própria doc (PLANO_IMPLEMENTACAO_RODADA2.md F0.4, L43) já a classifica como "13KB dump" tracked a remover.
12. **Correções confirmadas no motor.** Cegueira temporal resolvida: `getRecency` (search.ts L33-44) normaliza YYYY-MM-DD e avalia ao meio-dia local (comentário T3), sem `new Date('YYYY-MM-DD')` cru. NFD, scoring e Infinity estão corretos e testados — o motor de busca literal é a parte mais madura do módulo.

## 4. Comparação com o padrão do mercado (Notion Cmd+K, Linear, ClickUp Command Center, Reflect)

- **Paleta como camada primária de navegação.** Notion/Linear/Reflect assumem ⌘K como interface principal de teclado (navegar, buscar, agir). O Organiza tem a implementação pronta (CommandPalette) mas **inacessível**; o que o usuário usa é o dropdown do Header, mouse-first, com navegação por setas inexistente.
- **Ranking e fuzzy matching.** Linear e Notion usam fuzzy/subsequência com tolerância a erro de digitação. O Organiza faz substring exata pós-NFD (100/80/50/20) — correto e previsível, mas sem aproximação ("vpnc" não acha "Vendas") — abaixo do mercado em busca tolerante a erros.
- **Ações a partir da consulta.** Notion/ClickUp/Linear executam ações com o texto digitado ("criar tarefa X", "perguntar à IA sobre Y"). O Organiza tem isso em `buildItems` (hook L155-168) — dentro da paleta morta.
- **Recentes e histórico.** Linear/Notion mantêm recentes de navegação e buscas. O Organiza tem os dois mecanismos (prefs LRU 5 p/ buscas; localStorage p/ recentes da paleta) — mas o de busca só grava no Enter, e o da paleta é inacessível.
- **Busca semântica (IA).** Notion AI/Linear Ask posicionam busca semântica como produto. O Organiza tem backend LLM funcional e roteado, mas o frontend descarta os resultados — o diferencial estratégico está construído pela metade.
- **Positivos acima da média.** NFD, desempate por recência, modo "ver todos" sem corte (Infinity) e agrupamento por coleção com contagem real (`totalMatches` ≠ exibidos) são decisões melhores que muitos concorrentes de nicho.

## 5. Funcionalidades ausentes ou fracas

| Gap | Classificação | Porque importa |
|---|---|---|
| CommandPalette (⌘K) implementada mas **nunca montada** — sem entrada (atalho/botão/rota) | Lacuna crítica | ~460 linhas de paleta (navegação+recentes+ações+busca) inacessíveis; a principal promessa do roadmap vira custo morto |
| Filtros por tipo no dropdown não filtram (`searchFilter` nunca aplicado) | Lacuna crítica | Controle visível que não funciona quebra confiança; usuário não consegue restringir busca por coleção |
| Busca semântica (IA) sem exibição de resultados | Lacuna crítica | Diferencial estratégico (backend pronto) com entrega zero ao usuário; botão "IA" engana |
| Conflito Ctrl+K (foca busca + abre IA; ⌘⇧K abre captura + IA) | Lacuna crítica | Tecla universal de paleta vira fonte de ações inesperadas; sem registro central de atalhos |
| Dropdown real sem navegação por teclado (setas) e sem semântica ARIA de combobox | Melhoria relevante | Usuários de teclado/leitores de tela ficam presos ao mouse; contraste com a paleta morta que tinha isso |
| Fuzzy matching / tolerância a erros de digitação | Melhoria relevante | Busca por substring exata perde itens com digitação aproximada; padrão Notion/Linear |
| Deep link para metas/notas/hábitos/planos (hoje só tarefa) e `prefillGoalId` não usado pela busca | Melhoria relevante | Resultado de meta deveria abrir a meta (ou criar tarefa vinculada); hoje cai numa lista |
| Planning/Revisões fora do escopo da busca na UI (engine suporta) | Melhoria relevante | Conteúdo de planejamento/revisão pesquisável em tese, invisível na prática |
| Escopo da busca não declarado (só dados carregados; campos indexados desconhecidos) | Otimização opcional | Falsos negativos ("não achei") sem explicação ao usuário |
| Buscas recentes gravadas só no Enter (não por digitação); `handleSearchSubmit` morto | Otimização opcional | Histórico de buscas incompleto; código duplicado |
| aria-live/aria-activedescendant ausentes na paleta; `role="option"` em `<button>` | Otimização opcional | Anúncio de resultados/seleção inexistente para leitores de tela |
| Busca semântica limitada a 5 coleções e `MAX_ITEMS=30` server-side sem aviso | Diferencial estratégico | Anexos/modelos/planning/reviews excluídos; corte silencioso de itens enviados ao LLM |

## 6. Melhorias recomendadas

1. **Montar `<CommandPalette>` no App.tsx** (dentro de `AIChatProvider`), passando `searchSources` com as 9 coleções, `setSelectedTaskId`, `onOpenQuickCapture` e `onOpenAIAssistant`; corrigir o import `'../hooks/useCommandPalette.jsx'` → `'../hooks/useCommandPalette'` (ou `.tsx`) — condição para a paleta não quebrar o build.
2. **Centralizar atalhos** num único registry (ex.: `src/hooks/useShortcuts.ts`): ⌘K abre a paleta; ⌘⇧K captura rápida; ⌘K no Header vira delegado para abrir a paleta (não foco do input); AIAssistant perde o bind ⌘K (ou ganha guarda de Shift e prioridade única quando aberto).
3. **Aplicar o filtro de tipo de verdade** em Header: filtrar `matchedTasks/Goals/...` por `searchFilter` na renderização (ou remover os chips até implementar).
4. **Renderizar os resultados semânticos** (reusar o `semanticSearchHandler` já roteado): exibir lista ranqueada com score/explicação e fallback para busca literal quando a resposta vier vazia/erro; remover o efeito colateral de gravar recente; adicionar off no toggle.
5. **Migrar recentes da paleta e `read_notification_ids` para `prefs`** (chaves por userId, padrão `preferences.repository.ts`); try/catch no `setItem` do Header; apagar `src/h` e `handleSearchSubmit`.
6. **Keyboard-first no dropdown**: navegação ↑↓ com `aria-activedescendant`, `role=combobox/listbox`, `aria-expanded`, `aria-live` para contagem/vazio; ou substituir o dropdown pela paleta montada (item 1).
7. **Deep link por entidade**: aceitar `selectedGoalId`/`selectedNoteId` (padrão TasksView L162-171) nas telas de destino; fazer a busca de metas usar `prefillGoalId` (ex.: "criar tarefa vinculada" a partir do resultado).
8. **Passar `planning` e `reviews` para `searchSources` do Header** (e adicionar grupos no modo expandido), completando as 9 coleções na UI.
9. **Aviso de escopo**: rodapé do dropdown/paleta com "Busca em dados carregados (X itens)" e indicação dos campos indexados.
10. **Fuzzy opcional** no `scoreItem` (subsequência/Levenshtein leve) como 4º nível antes do corpo; e `aria-live`/`aria-activedescendant` na paleta.

## 7. Prioridade

| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Montar CommandPalette + corrigir import `.jsx` | Correção de bug / ativação de asset morto | Alto | Baixo | **Alta** | ~460 linhas prontas viram produto; remove dead code que quebraria o build se tocado |
| Centralizar atalhos ⌘K/⌘⇧K (conflito Header×AIAssistant×App) | Correção de bug de UX | Alto | Baixo | **Alta** | Tecla universal com dupla ação; corrige L4 sem novo código de UI |
| Aplicar (ou remover) filtros por tipo | Correção de bug | Médio | Baixo | **Alta** | Controle visível quebrado; ou funciona ou sai |
| Exibir resultados da busca semântica | Correção de bug / diferencial | Alto | Médio | **Alta** | Backend pronto; entrega visível do diferencial |
| Migrar localStorage direto → prefs com userId | Refatoração (LRD 1.2) | Médio | Baixo | **Média** | Violação documentada; vazamento entre contas |
| Keyboard-first + ARIA no dropdown (ou paleta como substituta) | Acessibilidade | Médio | Médio | **Média** | Acessibilidade obrigatória; dropdown hoje é mouse-only |
| Deep link por entidade (metas/notas/hábitos) + prefillGoalId na busca | Feature | Médio | Médio | **Média** | Completa o item 4 da revalidação |
| Planning/Reviews na UI de busca (9/9) | Feature | Baixo | Baixo | **Média** | Engine já suporta; só falta passar props |
| Aviso de escopo da busca | UX/transparência | Baixo | Baixo | **Baixa** | Evita falsos negativos; custo mínimo |
| Fuzzy matching | Diferencial | Médio | Médio | **Baixa** | Padrão de mercado; depois de estabilizar o básico |

## 8. Veredito do módulo

**Nota: 5,0/10.** O motor de busca literal é sólido (NFD, scoring 100/80/50/20 com desempate por recência, modo Infinity, 9 coleções na engine com testes), mas o produto entrega uma fração disso: a Command Palette — o principal investimento do módulo — nunca é montada, os filtros por tipo e o botão de busca semântica não produzem nenhum efeito visível, o atalho ⌘K dispara ações concorrentes, e o dropdown real não tem navegação por teclado. Muito código e backend construídos, pouco valor acessível ao usuário.

### Conflitos documentais

- **AUDITORIA_RODADA2_COMPLETA.md se contradiz internamente:** L79/L85 marcam "Paleta ⌘K integrada à sidebar" e "⌘K (Header + CommandPalette)" como **RESOLVIDO**, enquanto L251/L264/L273 afirmam — corretamente, confirmado nesta auditoria — que a paleta "NUNCA É MONTADA" e que "⌘K no Header foca o input, não abre a paleta". O roadmap tratou como resolvido o que nunca entrou no app.
- **Nota 9,5/10 (04/08) vs 5,5/10 (Rodada 2):** a própria doc (L323) declara que a nota 9,5 "não se sustenta". Esta rodada confirma que os problemas centrais (paleta morta, semântica sem exibição, conflito ⌘K) **persistem** — nenhum deles foi corrigido desde então; a nota cai para 5,0 também por novos defeitos (filtros decorativos, botão IA sem entrega).
- **`src/h`:** a instrução de auditoria o descreve como "cópia corrompida (mojibake)"; a inspeção byte-level mostra UTF-8 válido (0 U+FFFD) — é uma **duplicata órfã e desatualizada** do hook (13.002 bytes, sem extensão), coerente com o PLANO_IMPLEMENTACAO_RODADA2.md F0.4 que o trata como "13KB dump" tracked a remover.
- **Comentário vs código (Header L255-256):** o comentário documenta ⌘K como atalho "para focar o input de busca" sem mencionar que `AIAssistant.tsx` L116-126 registra a mesma combinação para abrir/fechar o painel — a documentação inline silencia o conflito que o próprio código provoca.
- **LRD 1.2 vs implementação:** a camada de repositório (preferences.repository.ts, "LRD 1.2 compliant" L171) convive com localStorage cru em `useCommandPalette` e no `read_notification_ids` do Header — a regra documentada não cobre o código novo.
- **PLANO_IMPLEMENTACAO_PENDENCIAS_AUDITORIA.md (L63-65):** planeja a CommandPalette como pendência de 12–16h; o código já existe (e está morto), o plano descreve trabalho já feito porém não integrado — o "pendente" real é a montagem, não a implementação.
- **Busca semântica:** a doc da Rodada 2 afirma "backend funcional, frontend não exibe resultados" — confirmado, com detalhe adicional: a rota `/api/ai/semantic-search` **existe e está registrada** (server.ts L70), ao contrário da impressão de que o endpoint faltava.

### Informação insuficiente

- Se o pipeline executa `npm run lint` (tsc) em CI — o build (`vite build`) não; logo, o impacto real do import `.jsx` inexistente (TS2307 provável) não pôde ser verificado em execução.
- Se `GoalsView` (e telas de notas/hábitos) suportam seleção de entidade por prop — apenas `TasksView` foi inspecionado; a viabilidade do deep link de metas depende dessa API.
- Custo/latência de uma chamada `semantic-search` por query (LLM) — não medido; relevante para decidir UX (debounce/off).
- `dist/server.cjs` (build servido) não foi comparado byte a byte com `server.ts` — não confirmado se a rota semântica está no artefato em produção.

---

# M04 — Assistente de IA / Chat

> Auditoria sênior — módulo Assistente de IA / Chat (Organiza Hub)
> Data: sessão atual · Método: leitura integral do código (frontend React + backend Express), revalidação dos itens das Rodadas 1 e 2, cruzamento do contrato cliente↔servidor.
> Arquivos auditados: AIAssistant, AIAssistantEmptyState, AIChatProvider, AIChatComposer, AIChatMessages, AIHubView, AIHomeComposer, AIPatternsFlow, AIReviewFlow, useAIChat, useAISessionManager, useAIHandlers, aiProviderService, chat/* (BatchActionCard, ChatActionCardWrapper, ContextSnapshotChip, ProposedAutomationCard, ReferencedEntitiesChips, SuggestedTaskEditorCard), chatExport, types.ts, ai.controller.ts, server/services/ai/{chat,context,extractors,prompts,telemetry}.ts, server.ts, rateLimits.ts, requests.ts, repositories de IA, App.tsx, Header.tsx, AssistantWorkspacePage/AssistantChatView/AssistantHome/AssistantConnectionsView, useFocusTrap, aiProviders.ts, preferences.repository.ts, Organiza_LRD.md.

---

## 1. Funcao no produto/sistema

O módulo entrega um copiloto conversacional ("NEXO AI") com **duas superfícies**:

1. **Balão flutuante** (`AIAssistant.tsx`), montado no `App.tsx:404-410` (oculto quando `activeTab === 'ai_hub'`): chat de conversa contínua por usuário, com histórico persistido, streaming SSE, ações confirmáveis e sugestões dinâmicas.
2. **Hub de IA** (`AIHubView.tsx` → `AssistantWorkspacePage.tsx`): workspace com sessões nomeadas (ask/skill/agent), skills, agentes customizados, conexões de provedores, análise de padrões de hábitos (`AIPatternsFlow`), revisão semanal (`AIReviewFlow`) e chat por sessão.

Ambas compartilham o **mesmo motor**: `AIChatProvider` → `useAIChat` (parse de SSE, contexto do workspace, janela deslizante, ações, undo, feedback) e `useAIHandlers` (mutações reais no estado global: tasks/goals/habits/notes/reviews). O backend (`ai.controller.ts` + `services/ai/*`) recebe o snapshot do workspace do cliente, monta o prompt (`prompts.ts`), faz streaming via `callLLMStream` e extrai ações estruturadas via regex (`extractors.ts`).

---

## 2. O que ja existe (evidencia direta, sem opiniao)

**Contrato e contexto (Rodada 1)**
- **todayStr** é calculado no cliente (`useAIChat.ts:304` — `todayLocalStr()`) e enviado em `context.todayStr` (`useAIChat.ts:361`); o servidor usa fallback próprio (`context.ts:90-91`). **[RESOLVIDO]**
- **planning + reviews** chegam ao contexto: `App.tsx:277-278` (`planning={planning ? [planning] : []}`, `reviews`); cliente corta `planning.slice(0,3)` / `reviews.slice(0,2)` (`useAIChat.ts:370-371`); `context.ts:211-233` injeta "PLANEJAMENTO DIÁRIO" e "ÚLTIMA REVISÃO SEMANAL". **[RESOLVIDO]**
- **Tarefas do contexto**: exclui `completed`, ordena por `dueDate` (`useAIChat.ts:308-315`; `context.ts:121-124`), dedupe por id, corta 15. Metas cortam em `progress < 100` (10); notas 30. **[RESOLVIDO]**
- **Payload limitado no cliente** (`useAIChat.ts:357-380`): 10 msgs, 15 tarefas, 10 metas, 10 hábitos, 30 notas, 5 planos, 5 anexos, 5 templates, 3 planning, 2 reviews, 20 activity. Servidor: `express.json({limit:'2mb'})` (`server.ts:43`) e rate limit `aiLimiter` 30 req/10min por IP em `/api/ai/*` (`server.ts:46`, `rateLimits.ts:18-24`). **[PARCIAL — ver §3.5]**
- **Janela deslizante**: cliente envia últimas 10 msgs (`useAIChat.ts:333`); servidor mantém 6 ativas e comprime as antigas (`chat.ts:120-148`); persistência limitada a 30 msgs (`ai-conversations.repository.ts:46`). **[RESOLVIDO]**
- **Debounce de gravação**: **não existe** para a conversa — o efeito persiste a cada mudança de `messages` (`useAIChat.ts:137-144`), ou seja, a cada chunk do streaming. **[PERSISTE]**
- **Markdown**: `ReactMarkdown` + `remarkGfm` (`AIChatMessages.tsx:113`), após `stripActionMarkers`.
- **Streaming SSE**: eventos `chunk`/`done`/`error` (contrato `ChatStreamChunkPayload`/`DonePayload`/`ErrorPayload`, `useAIChat.ts:74-84`); fallback JSON para não-SSE com mapeamento de 429/401/403 (`useAIChat.ts:383-402`); abort via AbortController (`useAIChat.ts:344,513-516`); tratamento de stream interrompido (`useAIChat.ts:484-489`). Servidor: `res.writeHead(200, 'text/event-stream')` + `sendEvent` (`ai.controller.ts:59-68`). **[RESOLVIDO]**
- **Ações**: `suggestedTask` (card editável `SuggestedTaskEditorCard`), `compositeAction` (save_weekly_review), 7 tipos de `ConfirmableAIAction` na union (`types.ts:201-209`) com handler real em `useAIHandlers` (todos os 7) e UI de confirmação em `AIChatMessages.tsx:231-283` (batch via `BatchActionCard`). **[PARCIAL — §3.4]**
- **Citações**: `sources` (chips âmbar, `AIChatMessages.tsx:145-157`) e `referencedEntities` (`ReferencedEntitiesChips`). **[PERSISTE — §3.3]**
- **Consciência do ecrã**: `activeTab` prop do `App.tsx:284` → payload (`useAIChat.ts:362`) → header do snapshot (`context.ts:99-101`). **[RESOLVIDO]**
- **'anthropic'**: zero ocorrências no código; `LLMProvider = 'integrated'|'openai'|'groq'|'gemini'|'opencode'` (`types.ts:174`); `PROVIDERS` idem (`aiProviders.ts:20-73`). **[RESOLVIDO]**
- **Chave própria**: `ai_settings` (com `apiKey` em texto plano) gravado em **localStorage** (`preferences.repository.ts:141-149`, `useAppData.ts:58,115`); aviso de privacidade no balão (`AIAssistant.tsx:235-238`) e no `AISettingsPanel.tsx:116`. **[PARCIAL — §3.6]**
- **A11y**: focus trap (`useFocusTrap.ts`), Esc fecha o balão (`AIAssistant.tsx:109-114`), `aria-live="polite"` no streaming (`AIChatMessages.tsx:124,346`), `role="dialog"`+`aria-modal`. **[PARCIAL — §3.7]**

**Rodada 2**
- **Duas fontes de verdade**: `chatContext.messages` (global, `useAIChat`) vs `localSessionMessages` (por sessão, `useAISessionManager`), mesclados por memo com heurística `m.id === streamingMessageId || m.role === 'assistant'` (`useAISessionManager.ts:34-45`). **[PERSISTE/AGRAVADO — §3.1]**
- **Atalhos**: App.tsx:112 → `Ctrl+Shift+K` (QuickCapture); Header.tsx:260 → `Ctrl+K` (foco na busca); AIAssistant.tsx:119 → `Ctrl+K` (toggle do painel). **[PERSISTE CONFLITO — §3.2]**

**Extras presentes**: undo de ações (`undoSnapshots`, `useAIChat.ts:227-260`), regenerar/editar última msg (balão), feedback 👍/👎 (`/api/ai/feedback`), exportar conversa `.md` (`chatExport.ts`), sumarização automática após 20 msgs (`useAIChat.ts:146-173`), @menção com autocomplete (`AIChatComposer.tsx:27-145`), sugestões dinâmicas (`AIAssistant.tsx:68-80`), sessões/skills/agentes (server.ts:77-84, `session.service.ts`, `agent.service.ts`), marcação de fonte `[[FONTE nota="..."]]` (`extractors.ts:75-92`, `prompts.ts:97-98`), telemetria em memória (`telemetry.ts`).

---

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **Hub: mensagens do usuário (2ª+ por sessão) nunca aparecem na UI** — `useAISessionManager` só adiciona a mensagem do assistente a `localSessionMessages` (persistência pós-streaming, `useAISessionManager.ts:82-105`). O memo de merge devolve `[...localSessionMessages, streamingMsg]` durante o streaming e `localSessionMessages` fora dele (`:34-45`) — a mensagem de usuário enviada via `sendMessage(..., {persistToThread:false})` fica só em `chatContext.messages` (origin 'hub') e é **descartada da vista**. Resultado: no chat do Hub cada turno exibe apenas a resposta da IA; o prompt do usuário some. Isso é a materialização do item 15 (duas fontes de verdade sem sincronização real).

2. **Persistência pós-streaming usa heurística frágil sobre o contexto global** — `chatContext.messages.filter(m => m.role === 'assistant').pop()` (`useAISessionManager.ts:84`) pega a ÚLTIMA mensagem assistente do contexto GLOBAL (que mistura balão + todas as sessões do Hub). Se o usuário usou o balão ou trocou de sessão entre turnos, a resposta gravada na sessão pode ser de outra conversa. O memo de streaming usa `m.id === streamingMessageId || m.role === 'assistant'` (`:37-38`) — o fallback `m.role === 'assistant'` pode anexar qualquer mensagem assistente antiga se o id não bater.

3. **Citações de fonte quebradas no contrato + feature de chips sem produtor** — (a) o servidor devolve `sources: [{noteTitle}]` (`chat.ts:79-92`, `ai.controller.ts:97`) e o frontend lê `s.title` (`AIChatMessages.tsx:153`) → **chip renderiza vazio** (undefined). (b) `referencedEntities` não é produzido em NENHUM lugar (grep: só `types.ts:235` e `AIChatMessages.tsx:135-137`); mesmo que existisse, `ReferencedEntitiesChips` exige `setActiveTab`, que **não é passado** nem no balão (`AIAssistant` descarta `onNavigateTab` como `_onNavigateTab`, `AIAssistant.tsx:26`; `AIChatMessages` chamado sem `setActiveTab`, `:201-217`) nem no Hub (`AssistantChatView.tsx:195-210`). Feature de ponta a ponta morta.

4. **2 dos 7 `ConfirmableAIAction` são inalcançáveis** — `create_habit` e `create_note` existem na union (`types.ts:205-206`), têm handler (`useAIHandlers.ts:157-182`) e botão na UI (`AIChatMessages.tsx:272-277`), mas o servidor **não os produz**: sem marcador no system prompt (`prompts.ts:69-99` — só SUGERIR_TAREFA, CRIAR_REVISÃO, CONCLUIR_TAREFA, REAGENDAR_TAREFA, LIGAR_META, REAGENDAR_LOTE, CONCLUIR_LOTE, PROPOR_AUTOMACAO, FONTE) e sem regex no `extractors.ts` (o tipo `ConfirmableAction` do servidor só tem 5 variantes, `chat.ts:54-59`). Código morto no frontend (UI promete o que o backend nunca emite).

5. **Payload envia campos que o servidor ignora** — o cliente manda `attachments`, `templates` e `recentActivity` (`useAIChat.ts:368-372`), mas `buildWorkspaceSnapshot` (`context.ts`) não usa nenhum deles (só userName/todayStr/activeTab/tasks/goals/habits/notes/plans/planning/reviews). Bandwidth/tokens desperdiçados a cada request; o "payload limitado" existe mas parte dele é inútil.

6. **Gravação sem debounce → escreve no Supabase a cada chunk** — o efeito `useAIChat.ts:137-144` roda em toda mudança de `messages`; durante streaming cada chunk atualiza `messages`, disparando `saveAIConversation` (upsert da thread inteira) — dezenas de upserts por resposta. Contradiz o padrão RNF05 do LRD (debounce 1.5s) e gera custo/escrita desnecessários. Há ainda redundância: cliente faz `slice(-50)` (`:141`) e o repositório corta de novo `slice(-30)` (`ai-conversations.repository.ts:46`).

7. **Mensagens de sessão do Hub só em localStorage** — `fetchAISessionMessages`/`saveAISessionMessage` leem/escrevem apenas `ai_messages_${sessionId}` (`ai-sessions.repository.ts:165-172`); a metadata da sessão vai ao servidor (`/api/ai/sessions`), mas **as mensagens nunca sincronizam** (contradiz o cabeçalho do próprio arquivo "syncing with Supabase API"). Trocar de dispositivo/limpar dados do navegador apaga todo o histórico do Hub.

8. **Hub perde funcionalidades que o balão tem** — `AssistantWorkspacePage.tsx:158-179` não passa `onUndo`/`undoableIds`, `onRegenerate`, `onRateMessage`, `onConfirmAutomation`, `lastContextSnapshot`, `setActiveTab` ao `AssistantChatView`. Consequências: (a) automação proposta no Hub mostra "Criar regra de automação" (`ProposedAutomationCard`) mas o clique é **no-op** (`onConfirmAutomation?.` undefined em `AIChatMessages.tsx:296`); (b) sem undo após confirmar ação (drawer `ActionReviewDrawer` executa, mas `undoSnapshots` não é exposto); (c) sem feedback/regenerar; (d) sem chip de contexto.

9. **Conflito de atalho Ctrl+K** — `AIAssistant.tsx:117-126` e `Header.tsx:257-275` registram ambos o listener global para `Ctrl/Cmd+K` (sem Shift). Pressionar Ctrl+K **dispara as duas ações simultaneamente**: foca a busca do Header E abre/fecha o painel NEXO AI. `Ctrl+Shift+K` (QuickCapture, `App.tsx:112`) não conflita com estes, mas o par Ctrl+K sim.

10. **Chave de API em texto plano no localStorage, aviso de privacidade ausente no Hub** — a chave vive em `ai_settings` (`preferences.repository.ts:141-149`) sem ofuscação; o balão avisa (`AIAssistant.tsx:235-238`) e o `AISettingsPanel` avisa, mas as superfícies do Hub (`AssistantHome`, `AssistantChatView`, `AssistantConnectionsView`) **não têm nenhum aviso** de que tarefas/metas/notas são enviadas ao provedor — e o Hub é onde o usuário configura provedores de terceiros.

11. **A11y parcial** — no balão: foco preso, Esc, aria-live OK. Porém: botões somente-ícone sem `aria-label` (copiar, regenerar, limpar, X, stop, enviar do composer — `AIChatComposer.tsx:210-226`, `AIChatMessages.tsx:305-323`); textos de 9-10px com contraste fraco (aviso de privacidade `text-[9px]`, `AIAssistant.tsx:235`); no Hub, o textarea do chat não tem `aria-label` (`AssistantChatView.tsx:230-238`) e não há anúncio acessível do estado de streaming além do compartilhado. O chip de "Pensando..." tem `role="status"`+`aria-live` (ok).

12. **Acoplamento server→src** — `context.ts:15` importa `retrieveRelevantNotes` de `../../../src/data/noteSearch` (código do frontend rodando no backend). Funciona no bundle atual, mas é frágil em deploy separado e mistura camadas.

13. **Feedback 👍/👎 sem rastreio por mensagem** — o cliente envia `{provider, rating}` (`useAIChat.ts:531-537`) e o servidor guarda em memória por provider (`telemetry.ts:58-61`); `messageId`/`conversationId` do contrato `AIFeedbackRequestBody` (`requests.ts:108-112`) nunca são usados, e tudo zera no restart (assumido, mas irrelevante para produto).

14. **RAG é apenas palavras-chave + semântica local** — `retrieveRelevantNotes` (busca local) + `searchRelevantTasks/Goals` (termos > 2 chars, `context.ts:62-80`); o endpoint `/api/ai/semantic-search` existe mas não participa do fluxo de chat. Comparado ao mercado, o "RAG pessoal" é raso (sem embeddings).

---

## 4. Comparacao com o padrao do mercado (Notion AI, ClickUp Brain, Motion, Todoist, Sunsama)

| Dimensão | Organiza Hub (NEXO AI) | Mercado (referência) |
|---|---|---|
| Streaming | SSE próprio, chunk/done/error, abort — sólido e manual | Streaming padrão (SSE/WS) em todos |
| Ações executáveis no chat | 5 ações reais confirmáveis + lote + undo | ClickUp Brain executa tarefas/status com confirmação; Notion AI é mais consultivo |
| Contexto do workspace | Snapshot completo por request (tasks/goals/habits/notes/plans/planning/reviews) | Notion AI/ClickUp Brain usam embeddings + retrieval semântico real; Motion re-planeja agenda por IA |
| Sessões/memória | Sessões nomeadas + skills + agentes; porém mensagens só em localStorage e merge frágil | Memória de longo prazo server-side e contínua (Notion/ClickUp) |
| RAG | Palavras-chave/títulos (raso) | Embeddings vetoriais (Notion AI, ClickUp Brain) |
| Proatividade | Detecção de overload/atrasadas/streaks no prompt | ClickUp Brain e Motion têm proatividade calendarizada (digest diário existe aqui via `/api/digest/today`) |
| Citações/fontes | Marcador `[[FONTE]]` com chip — **quebrado** (vazio) | Citações clicáveis com trecho (Notion AI) |
| Automação | Proposta de regra no chat (rota no-op no Hub) | ClickUp Brain cria automações confirmadas |
| Plano/revisão semanal | Geração + edição + save (bom, acima de Todoist/Sunsama) | Sunsama/Reclaim integram agenda; revisão semanal assistida é diferencial aqui |
| Privacidade/portabilidade | Chave própria em localStorage, sem servidor; sem aviso no Hub | BYOK é padrão (ChatGPT/Notion); avisos de envio explícitos |

Veredito comparativo: o motor conversacional é **acima da média de Todoist/Sunsama** (que nem têm copiloto real) e empata em amplitude com ClickUp Brain no front, mas **atrás do mercado em retrieval semântico, memória persistida server-side, citações funcionais e consistência das superfícies**.

---

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Mensagens do usuário invisíveis no Hub (2ª+ por sessão) | Errado (bug de exibição) | Quebra a conversa; usuário perde o fio e a confiança no histórico |
| Citações vazias / chips de entidades sem produtor | Errado (contrato quebrado + feature morta) | "Fontes citadas" é promessa de transparência; renderiza vazio |
| `create_habit`/`create_note` sem backend | Incompleto (UI sem execução real) | Interface promete ação que nunca acontece |
| Sessões do Hub com mensagens só em localStorage | Incompleto (persistência) | Perde histórico ao trocar de dispositivo/limpar navegador |
| Merge `chatContext` × `localSessionMessages` frágil | Errado (arquitetura) | Risco de gravar resposta errada na sessão e duplicações |
| Gravação da conversa sem debounce | Atras-do-mercado (custo/perf) | Upsert por chunk; contradiz RNF05; custo Supabase |
| RAG por palavras-chave (sem embeddings) | Atras-do-mercado | Qualidade das respostas cai vs Notion/ClickUp |
| Hub sem undo/regenerate/rate/context-chip/confirmação de automação | Incompleto (paridade de superfícies) | Duas experiências divergentes do mesmo produto |
| Aviso de privacidade ausente no Hub | Incompleto (confiança/regulatório) | Usuário configura provedor externo sem saber o que é enviado |
| Feedback 👍/👎 sem vínculo a mensagem e em memória | Incompleto (observabilidade) | Impossível melhorar por resposta; zera no restart |
| A11y: botões-ícone sem aria-label, texto 9-10px | Atras-do-mercado (acessibilidade) | Leitor de tela e contraste; LGPD/boa prática |

---

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Unificar a fonte de verdade do Hub**: adicionar a mensagem de usuário (origin 'hub') a `localSessionMessages` no mesmo ponto em que a resposta é salva, e substituir a heurística `m.role === 'assistant'` pela combinação `id === streamingMessageId && origin === 'hub'` (ou filtrar `chatContext.messages` por `origin`). Atualizar o memo de merge para incluir user messages.
2. **Corrigir o contrato de `sources`**: alinhar o backend para `{title}` (ou o frontend para `noteTitle`) e, idealmente, anexar `referencedEntities` no payload `done` (o backend já tem ids no snapshot — emitir chips clicáveis de verdade); passar `setActiveTab`/`setSelectedTaskId` ao `AIChatMessages` nas duas superfícies.
3. **Adicionar marcadores `[[CRIAR_HABITO]]`/`[[CRIAR_NOTA]]`** ao prompt e extractors (ou remover os tipos/UI mortos) — decidir o contrato completo das 7 ações.
4. **Debounce a persistência** da conversa (ex.: 800ms-1.5s, como RNF05) e persistir apenas no fim do streaming; remover o `slice(-50)` redundante (manter `slice(-30)` num único lugar).
5. **Sincronizar mensagens de sessão ao servidor** (`/api/ai/sessions/:id/messages` ou tabela `ai_session_messages`), mantendo localStorage como cache offline.
6. **Resolver o conflito Ctrl+K**: mudar o balão para `Ctrl+Alt+K` (ou remover o handler quando o Header estiver focado); documentar no README de atalhos.
7. **Aviso de privacidade no Hub**: repetir o aviso do balão no `AssistantHome`/`AssistantChatView` quando `provider !== 'integrated'`; considerar ofuscar/mascarar a chave na UI de conexões.
8. **A11y**: `aria-label` em todos os botões-ícone do chat; subir textos auxiliares para ≥ 11px com contraste AA; `aria-label` no textarea do Hub.
9. **Evoluir o RAG**: usar o endpoint `semantic-search` existente (ou embeddings) para notas/tarefas em vez de só palavras-chave; remover `attachments`/`templates`/`recentActivity` do payload até serem usados.
10. **Paridade Hub↔balão**: expor undo/regenerate/rate/context chip no `AssistantChatView` e ligar `onConfirmAutomation` no `AssistantWorkspacePage`.
11. **Quebrar o acoplamento server→src** (`context.ts` → `src/data/noteSearch`): mover `retrieveRelevantNotes` para `server/services` (ou passar notas relevantes do cliente).

---

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| 1. Unificar fonte de verdade + user msg visível no Hub | Bugfix | Alto (usabilidade/confiança) | Médio | P0 | Quebra o fluxo conversacional principal do Hub |
| 2. Corrigir contrato `sources` + chips de entidades | Bugfix | Alto (transparência) | Baixo-Médio | P0 | Citações renderizam vazias hoje; feature declarada morta |
| 6. Conflito Ctrl+K | Bugfix | Médio (UX) | Baixo | P1 | Duas ações simultâneas num atalho global |
| 4. Debounce de gravação | Perf/custo | Médio (custo Supabase) | Baixo | P1 | Dezenas de upserts por resposta; contraria RNF05 |
| 5. Sincronizar mensagens de sessão | Persistência | Alto (durabilidade) | Médio | P1 | Histórico do Hub perdido ao trocar de dispositivo |
| 3. Ações create_habit/create_note | Funcional | Médio (paridade prometida) | Médio | P2 | UI promete ação inexistente |
| 7. Aviso de privacidade no Hub | Confiança/legal | Médio | Baixo | P1 | Provedores de terceiros configurados sem aviso |
| 8. A11y (aria-labels, contraste) | Acessibilidade | Médio | Baixo | P2 | Leitor de tela e contraste AA |
| 10. Paridade Hub↔balão (undo/rate/automation) | Funcional | Médio | Médio | P2 | Experiência divergente entre superfícies |
| 9. RAG semântico real | Estratégico | Alto (qualidade) | Alto | P3 | Diferencial vs mercado; depende de infra |
| 11. Desacoplar server de src | Arquitetura | Médio | Baixo | P2 | Risco em deploy separado |

---

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 6.5 / 10**

Motor conversacional ambicioso e funcional (streaming SSE robusto, janela deslizante, contexto do workspace, ações confirmáveis com undo, revisão semanal, sessões/skills/agentes) — mas a entrega é minada por bugs de integração de alto impacto no Hub (mensagens de usuário invisíveis, citações vazias, merge frágil de duas fontes de verdade, automação no-op), por 2 ações mortas no contrato e por persistência sem debounce e local-only no Hub. É um módulo "bonito por fora, frágil por dentro": precisa de uma rodada de consolidação (P0/P1 da tabela) antes de ser considerado estável.

---

## Conflitos documentais (subsecao final)

- **RF46 (LRD, `doc/Organiza_LRD.md:151`)**: "histórico de mensagens da sessão (**não persistido**) … 4 prompts rápidos predefinidos (Priorizar, Planejar, Hábitos, Metas)". O **código persiste** a conversa do balão no Supabase (`ai_conversations`, `ai-conversations.repository.ts:40-58`, efeito em `useAIChat.ts:137-144`), e hoje são **5 prompts** (`QUICK_PROMPTS`, `aiQuickPrompts.ts:3-9`). → LRD defasado em relação ao código.
- **Contrato `ChatMessage` — LRD 3.3 (`Organiza_LRD.md:466`)**: `{ id; role; content; timestamp }`. O `ChatMessage` real (`types.ts:211-236`) tem 10+ campos (`origin`, `suggestedTask`, `provider`, `compositeAction`, `confirmableAction`, `proposedAutomation`, `sources`, `feedback`, `referencedEntities`). → Contrato documental desatualizado.
- **RNF05 (`Organiza_LRD.md:165`)**: persistência com "debounce de 1.5 segundos" — vale para o workspace (`useAppData`), mas **não** para a conversa de IA, que grava sem debounce (ver §3.6). → Lacuna documental: RNF05 não cobre o chat.
- **Cabeçalho do repositório (`ai-sessions.repository.ts:10-12`)**: declara "syncing with Supabase API … with local fallback", mas mensagens de sessão são **só localStorage** (`:165-172`). → Comentário diverge do comportamento.
- **`requests.ts` (`AIFeedbackRequestBody`, `:108-112`)**: declara `messageId`/`conversationId`; o controller usa apenas `provider`+`rating` (`ai.controller.ts:209-231`) e o frontend nem envia `messageId` (`useAIChat.ts:537`). → Contrato de tipo órfão.

---

## Checklist de auditoria (resumo executivo)

- **Camada de dados**: acesso direto a `localStorage` (`ai_settings` com apiKey em claro; `ai_sessions_*`; `ai_messages_*`) e Supabase direto no frontend (`ai_conversations` via `supabaseClient` em `ai-conversations.repository.ts:13-34`).
- **Mais de uma fonte de verdade**: SIM — `chatContext.messages` vs `localSessionMessages` (item 15), com merge heurístico frágil e perda de user messages no Hub.
- **Cegueira temporal**: `todayStr` calculado no cliente a cada envio (`useAIChat.ts:304`); o período circadiano do servidor usa hora do servidor (`context.ts:93`) — possível divergência de fuso.
- **Custo/limites**: 10 msgs/request; 15 tarefas; ~90 itens de contexto; rate limit 30 req/10min/IP em `/api/ai/*`; body 2MB; janela 6 ativas no servidor; persistência 30 msgs; sem debounce de gravação.
- **Ações de IA**: 7 tipos na union, 7 handlers em `useAIHandlers` (todos ligados em `App.tsx:285-293`), UI de confirmação para todos; **mas** backend só emite 5 (`create_habit`/`create_note` sem marcador/extractor); automação prop. é no-op no Hub; undo só no balão.
- **Streaming**: SSE consumido manualmente (eventos chunk/done/error + JSON fallback + abort + aviso de interrupção) — robusto.
- **Acessibilidade**: focus trap/Esc/aria-live OK; falta aria-label em botões-ícone, contraste de textos 9-10px, aria-label no textarea do Hub.
- **Atalhos**: Ctrl+Shift+K (QuickCapture, App.tsx) OK; **Ctrl+K conflita** entre Header (busca) e AIAssistant (painel).

**Informação insuficiente**: não foi possível confirmar (a) se o `ActionReviewDrawer` é acessível por teclado (não lido); (b) comportamento de `semanticSearch.service` e filtros do router de LLM em produção (fora do escopo desta auditoria); (c) a política real do "Provedor Integrado" (o que o endpoint `integrated` usa por trás — não verificado em `llm/router.ts`). O restante foi verificado diretamente no código.

---

---

# Auditoria M05 — Agentes e skills de IA (Organiza Hub)

Auditor: agente de auditoria senior (rodada 2 — revalidacao de itens listados)
Data: sessao atual. Metodo: leitura direta do codigo-fonte (sem edicao).
Escopo: Hub de IA (`AssistantWorkspacePage` e arvore de componentes/hooks/repositorios de agentes, skills, sessoes e atividade).

---

## M05 - Agentes e skills de IA

### 1. Funcao no produto/sistema

O modulo e o "Hub de IA" do Organiza Hub (aba `ai_hub`), que agrega:
1. **Chat com IA (NEXO AI)** — conversa por SSE com provedores configurados (integrado ou chave propria), com streaming, historico por sessao persistido em API Supabase com fallback localStorage, acoes confirmaveis (criar tarefa, completar, reagendar, meta, habito, nota, lote, automacao) com drawer de confirmacao e undo.
2. **Skills** — catalogo nativo (6 skills constantes) + skills customizadas criadas pelo usuario (localStorage), anexaveis a uma mensagem (system prompt) e executaveis via "Galeria de Skills" com workflows dedicados.
3. **Superagentes** — catalogo de agentes preset (3) + criacao de agentes customizados; "Iniciar" abre uma sessao de chat com contexto do agente.
4. **Conexoes & Provedores** — gestao de chaves API por provedor, teste de chave, provedor ativo.
5. **Atividade da IA** — timeline de atividades (respostas, acoes, skills, agentes).

Montagem: `App.tsx` → `AIChatProvider` (userId = `session?.user?.id`) → `AppRouter` (caso `ai_hub`) → `AIHubView` → `AssistantWorkspacePage` (userId vindo do contexto).

---

### 2. O que ja existe (evidencia direta, sem opiniao)

**Cadeia de montagem e userId**
- `App.tsx:282` passa `userId={session?.user?.id}` ao `AIChatProvider`; `App.tsx:365` passa ao `AppRouter`; `AppRouter.tsx:179-187` renderiza `AIHubView` no caso `ai_hub`.
- `AIHubView.tsx:39` obtem `userId` de `useAIChatContext()` e repassa em `AIHubView.tsx:44` a `AssistantWorkspacePage`.
- `AssistantWorkspacePage.tsx:33` tem default `userId = 'offline-dev-admin'` (fallback defensivo).
- `useAppAuth.ts:133-136` cria sessao offline explicita com `user.id = 'offline-dev-admin'`.

**Chat / sessoes**
- `useAIChat.ts:275-511`: `sendMessage` monta contexto (tarefas pendentes, metas <100%, notas, historico recente de 10, resumo automatico >20 msgs) e chama `POST /api/ai/chat` consumindo SSE (`chunk`, `done`, `error`), com `skillSystemPrompt` (`useAIChat.ts:378`) e `agent` (`useAIChat.ts:379`) no corpo.
- Sessoes: `ai-sessions.repository.ts` — `fetchAISessions` (API com cache local por userId `ai_sessions_<userId>`, linhas 31-64), `createAISession` (API + fallback local, 66-115), `deleteAISession` (API DELETE + local, 142-159), mensagens em `ai_messages_<sessionId>` (165-171).
- `useAISessionManager.ts`: carrega sessoes/agentes (48-51), sincroniza historico da sessao (54-78), persiste resposta da IA ao fim do streaming (82-105), cria sessao com primeira mensagem (138-185).
- Acoes confirmaveis executam mutacoes reais: `AssistantWorkspacePage.tsx:116-142` (drawer) → `chatContext.handleConfirmAction` (`useAIChat.ts:184-231`) → handlers de App (`handleCompleteTaskFromAI`, etc. em `App.tsx:195-219`).

**Skills**
- `ai-skills-constants.ts:19-75`: `NATIVE_SKILLS` com slugs `revisao-semanal`, `meta-guiada`, `detectar-padroes`, `planejar-dia`, `resumo-contexto`, `criar-automacao`.
- `useCustomSkills.ts:10`: chave `custom_ai_skills` (localStorage direto); `addCustomSkill` (42-67) cria id `custom_<Date.now()>`, salva e emite evento.
- Anexo de skill na mensagem: `SkillAttachControl.tsx` (popover, chip, hook unico); em `AssistantHome.tsx:84` e `AssistantChatView.tsx:87` a skill viaja como `systemPrompt` (comentario IA-08 em `AssistantChatView.tsx:85-86`).
- `AssistantSkillLauncher.tsx:51-62` delega execucao a `useSkillExecutor`; `useSkillExecutor.ts` implementa `executeWeeklyReview` (34-48), `executeGuidedGoal` (51-74), `executePatternDetection` (77-85), `executeGenericSkill` (88-92), `executeDailyPlanner` (95-100).

**Agentes**
- `ai-agents.repository.ts`: `fetchAIAgents` (23-57) busca `GET /api/ai/agents`, combina `[...dbAgents, ...PRESET_AGENTS]` (linha 46) e sobrescreve cache local; `createAIAgent` (73-120) faz POST na API e, se falhar, mantem id local `agent_custom_<Date.now()>`; `deleteAIAgent` (124-147) chama `DELETE /api/ai/agents/:id` quando ha sessao e depois atualiza cache.
- `PRESET_AGENTS` em `ai-skills-constants.ts:81-117` (3 agentes com `allowedActions`).

**Conexoes / Atividade**
- `AssistantConnectionsView.tsx`: salva chave por provedor (38-52), ativa provedor (54-57), testa chave via `testAIProviderKey` (59-70); secao "Integracoes" com Google Calendar e Notion estatica ("Sem conexao", 164-190).
- `AssistantActivityView.tsx:27-88`: `mockActivities` hardcoded (8 entradas) com comentario "Mock data — estruturalmente pronto para dados reais via logAIActivity".
- `ai-activity.repository.ts:18-35`: `fetchAIActivityLog`/`logAIActivity` em localStorage `ai_activity_<userId>` via `lsGet`/`lsSet` (que tem try/catch interno, `preferences.repository.ts:18-36`), limite de 50 itens.

**Navegacao/UI**
- `AssistantSidebar.tsx`: secao "IA", Skills (badge Beta), Conexoes, Superagentes (Criar agente / Todos / Meus / Atividade), chats recentes (max 12), rodape com `usageCount`/`creditsLeft` com defaults `24`/`1500` (linhas 46-47) — `AssistantWorkspacePage.tsx:238-253` nao passa esses valores.
- `CreateSkillModal.tsx`: formulario (nome, gatilho "Usar quando...", system prompt, escopo) em overlay `fixed inset-0 z-50` (51).

---

### 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **Workflows dedicados de skill sao inalcancaveis por divergencia de slug.** O launcher compara slugs ingleses (`AssistantSkillLauncher.tsx:119` `'weekly-review'`, `:130` `'guided-goal'`, `:137` `'pattern-detection'`), mas as skills nativas usam slugs em portugues (`ai-skills-constants.ts:22` `'revisao-semanal'`, `:32` `'meta-guiada'`, `:41` `'detectar-padroes'`). Resultado: as 3 skills nativas caem no fallback generico (`AssistantSkillLauncher.tsx:147-163`) e `WeeklyReviewWorkflow`, `GuidedGoalWorkflow` e `PatternDetectionWorkflow` nunca renderizam a partir do catalogo — todo o investimento em workflows dedicados e codigo morto em producao.

2. **Fluxo "Meta Guiada" promete criar no banco e nao entrega (cadeia quebrada em 2 pontos + slug).** `AppRouter.tsx:182` passa `onCreateGoalWithTasks` ao `AIHubView`, mas `AIHubView.tsx:43-51` NAO repassa ao `AssistantWorkspacePage`; a interface de `AssistantWorkspacePage` (`:20-28`) nem tem a prop; `AssistantWorkspacePage.tsx:186-193` (caso `skills`) nao passa `onCreateGoalWithTasks` ao `AssistantSkillLauncher` (que declara a prop em `:32`). Assim `onCreateGoalWithTasks` e sempre `undefined` e `executeGuidedGoal` cai no fallback `onLaunchSkillPrompt` (`useSkillExecutor.ts:71-73`): o botao "Criar Meta e Tarefas Associadas no Banco de Dados" (`GuidedGoalWorkflow.tsx:73`) apenas abre um chat com um prompt.

3. **Execucao de skill tem duas semânticas divergentes.** Pelo anexo (home/chat), o system prompt vai como `skillSystemPrompt` de verdade (`AssistantHome.tsx:84`, `AssistantChatView.tsx:87`). Pelo launcher, `executeGenericSkill` (`useSkillExecutor.ts:88-92`) envia o `systemPrompt` da skill como TEXTO DE USUARIO via `onLaunchSkillPrompt` → `startSessionFromPrompt` (`useAISessionManager.ts:187-196`) sem `attachedSkill` → `skillSystemPrompt` undefined. A mesma skill se comporta diferente conforme a entrada, e o "Executar Skill com o Assistente" polui o historico com as instrucoes cruas como mensagem do usuario.

4. **Saidas dos workflows sao cacadas, nao derivadas dos dados exibidos.** `executeWeeklyReview` (`useSkillExecutor.ts:34-48`) salva rascunho com `lessonsLearned` fixo ("Semana focada em organizacao de tarefas...") apesar de o `WeeklyReviewWorkflow.tsx:25-47` exibir contadores reais (concluidas/pendentes/metas) — o diagnostico mostrado nao alimenta o rascunho salvo. `executePatternDetection` (`useSkillExecutor.ts:77-85`) cria UMA tarefa generica ("Reorganizar tarefas atrasadas identificadas no diagnostico") em vez de resolver/reagendar os itens identificados — o botao se chama "Executar Resolucao Automatica de Gargalos" (`PatternDetectionWorkflow.tsx:48`).

5. **Agente = apenas "iniciar chat"; contexto do agente so vale na 1a mensagem e `allowedActions` nao e usado no cliente.** `startSessionFromAgent` (`useAISessionManager.ts:214-233`) so cria sessao e chama `sendMessage` com `options.agent` (via `initSessionWithMessage:177-182`). Nas mensagens seguintes, `AssistantWorkspacePage.tsx:165-169` chama `sendMessage` sem `agent` — a persona/instrucoes do agente somem apos o primeiro turno. `allowedActions` e enviado ao backend (`useAIChat.ts:379`) mas o cliente nunca filtra: `handleConfirmAction` (`useAIChat.ts:184-231`) executa qualquer tipo de acao independentemente do `allowedActions` do agente (`ai-skills-constants.ts:88,100,112`). Enforcement no backend: **informacao insuficiente** (codigo do servidor fora do escopo; nenhuma evidencia no cliente de gating).

6. **Duas fontes de verdade para mensagens com heuristica fragil.** `useAISessionManager.ts:34-45` mescla `localSessionMessages` com `chatContext.messages` usando `streamingMessageId` e, pior, `m.role === 'assistant'` (linha 38) — qualquer mensagem assistant no contexto global do provider durante streaming pode ser injetada na sessao errada. `chatContext.messages` e global por provider (`useAIChat.ts:111`, persistido por userId em `useAIChat.ts:127-144`), enquanto o hub usa `persistToThread:false`/`origin:'hub'` (`useAIChat.ts:280`) para excluir do thread — mecanismo duplo e facil de divergir.

7. **Exclusao de agente: botao morto na UI.** `AssistantAgentView.tsx:22` define `isOwned = agent.userId && agent.userId !== 'system'`; o botao de excluir so renderiza se `isOwned` (`:40-48`). Porem nenhum agente recebe `userId`: `createAIAgent` nao seta `userId` (`ai-agents.repository.ts:73-85`), o map do fetch nao mapeia `user_id` (`:34-45`) e `PRESET_AGENTS` nao tem o campo. Logo `isOwned` e sempre `false`: a aba "Meus agentes" sempre vazia (`:94-96`), badge sempre "Agente nativo" e `deleteAIAgent` e inalcancavel pela UI — mesmo tendo sido corrigido no repositorio.

8. **`deleteAIAgent` corrigido no repositorio, mas com ressalvas.** `ai-agents.repository.ts:130-142` agora chama `DELETE /api/ai/agents/:id` com Bearer token. Porem: (a) se a API retornar `!res.ok`, o cache local e atualizado mesmo assim (`:136-137`) e o agente "reaparece" no proximo `fetchAIAgents` autenticado (que sobrescreve o cache com `[...dbAgents, ...PRESET_AGENTS]`, `:46-48`); (b) `PRESET_AGENTS` sao re-adicionados a cada fetch — agentes nativos sao indeletaveis por construcao; (c) id local `agent_custom_<ts>` nao existe no banco → DELETE 404 (warn silencioso).

9. **Agente orfao do fallback local.** Sem token ou com falha de rede, `createAIAgent` retorna agente com id `agent_custom_<Date.now()>` so no localStorage (`ai-agents.repository.ts:87-118`). No proximo fetch autenticado, `saveAgents(combined)` (`:47`) sobrescreve o cache com dbAgents+PRESET e o orfao some do UI sem aviso — dado criado pelo usuario e perdido silenciosamente.

10. **Skills custom sem isolamento por userId e com gravacao nao guardada.** `useCustomSkills.ts:10` usa chave global `custom_ai_skills` (sem userId, sem prefixo `orga_app_` usado em todo o resto) → skills de um usuario vazam para outro no mesmo browser. `localStorage.setItem` em `useCustomSkills.ts:63` nao tem try/catch (diferente do padrao `lsSet`). Sem exclusao de skill (so existe `addCustomSkill`).

11. **Atividade da IA e shell com dados falsos.** `AssistantActivityView.tsx:27-88` renderiza `mockActivities` fixas; o componente nunca chama `fetchAIActivityLog` (`ai-activity.repository.ts:18-20`), embora `logAIActivity` seja chamado em `useAISessionManager.ts:205,226` e `AssistantWorkspacePage.tsx:132-137`. A linha 27 admite: "Mock data — estruturalmente pronto para dados reais". Rodape diz "atividades sao mantidas por 30 dias" (`:188`) sem respaldo em codigo (limite real e 50 itens em `ai-activity.repository.ts:34`).

12. **`logAIActivity` sem try/catch: risco mitigado, nao eliminado.** A funcao (`ai-activity.repository.ts:22-35`) usa `lsGet`/`lsSet`, que engolem erros internamente (`preferences.repository.ts:18-36`) → na pratica nao lanca. Ainda assim, em `AssistantWorkspacePage.tsx:132-137` a chamada esta ANTES do reset de estado (`:139-141`); se um dia lancar, o drawer nunca fecha. Em `useAISessionManager.ts:205,226` e `await`-ed dentro de `startSessionFromSkill/Agent` — uma rejeicao quebraria o fluxo de launch (baixa probabilidade hoje).

13. **Metricas falsas na sidebar.** `AssistantSidebar.tsx:46-47` usa defaults `usageCount = 24`, `creditsLeft = 1500`; `AssistantWorkspacePage.tsx:238-253` nao passa valores → "Usos da IA" e "Creditos restantes" sao numeros estaticos sem fonte de dados.

14. **Acessibilidade do `CreateSkillModal` insuficiente.** `CreateSkillModal.tsx:51-54`: overlay sem `role="dialog"`, sem `aria-modal`, sem focus trap, sem fechamento por Escape; botao fechar com apenas icone X sem `aria-label` (`:67-73`); labels sem `htmlFor`/`id`. `SkillAttachPopover` (`SkillAttachControl.tsx:110-158`) tambem sem `role`/`aria` de popover.

15. **Conexoes: funcional para chaves, placeholder para integracoes.** `AssistantConnectionsView.tsx:38-70` funciona (salvar/testar/ativar provedor). A secao "Integracoes" (`:164-190`) e estatica (Google Calendar e Notion "Sem conexao") com aviso textual de indisponibilidade — honesto, mas o item de menu "Conexoes" sugere mais do que entrega.

16. **Codigo morto/duplicado.** `executeDailyPlanner` (`useSkillExecutor.ts:95-100`) nunca e desestruturado no launcher (`AssistantSkillLauncher.tsx:51-62`). `fetchStoredAgents`/`createCustomAgent` sao alias (`ai-agents.repository.ts:59,122`). `AssistantWorkspacePage` usa `useCustomSkills` e o launcher usa outra instancia do mesmo hook (`useCustomSkills.ts:21-74`) — estados separados sincronizados por evento `storage`/custom event (`:31-40`), solucao fragil para multiplas instancias.

---

### 4. Comparacao com o padrao do mercado (Claude Skills, OpenAI GPTs, Assistants API)

| Aspecto | Organiza Hub (M05) | Claude Skills / OpenAI GPTs / Assistants API | Diferencial |
|---|---|---|---|
| Definição de skill | Nome + gatilho descritivo + system prompt + escopo (`CreateSkillModal.tsx`) | Arquivos de instrucao versionados (Claude), GPT com instrucoes+acoes+conhecimento, Assistants com tools/instructions | Modelo conceitual parecido (instrucao + gatilho), mas sem versionamento, sem files/tools |
| Execucao de skill | Workflow determinístico cacado ou injecao do prompt como texto de usuario (`useSkillExecutor.ts:88-92`) | Skill interage com tools (web/file/code) e modelo vê instruções como system-level; GPTs executam acoes declaradas | Atrasado: "execucao" aqui e prompt-echo ou regras fixas; nao ha tools nem agentic loop |
| Agente | "Iniciar" abre chat com systemPrompt na 1a mensagem; `allowedActions` declarado mas nao aplicado | Assistants/GPTs tem tool-use real, file search, RAG, stateful threads com instructions persistentes por thread | Muito atrasado: agente e um chat com prompt; sem loop, sem tools, sem persistencia de identidade |
| Permissoes | `allowedActions` viaja no payload (`useAIChat.ts:379`) sem gating client-side; backend **informacao insuficiente** | OpenAI Assistants: tools e `permissions` no API; Claude: hooks/permissions por tool | Atrasado e sem verificacao possivel no cliente |
| Persistencia | Sessao por userId (`ai_sessions_<userId>`), mensagens por sessao | Threads stateful no servidor | Adequado em modelo, fragil na implementacao (2 fontes de verdade) |
| Atividade/telemetria | Mock estatico (`AssistantActivityView.tsx:27-88`) | Dashboards de usage/evals | Atrasado: nao ha feed real |

Classificacao geral: o desenho conceitual (skill = instrucao + gatilho; agente = persona + acoes) e alinhado ao mercado, mas a execucao real esta **atrasada do mercado** (sem agentic loop/tools), com **erros** de integracao (slug mismatch, cadeia quebrada) e **incompleto** (atividade mock, metricas falsas, sem delete de skill).

---

### 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Workflows dedicados inalcancaveis (slug mismatch EN vs PT) | Errado | 3 skills nativas mostram so o fallback generico; funcionalidade construida e nunca entregue |
| "Criar Meta e Tarefas no Banco" nao cria nada (prop nunca conectada) | Errado | Botao promete persistencia e so abre chat; quebra confianca no produto |
| `allowedActions` nao enforced (cliente) / verificacao backend ausente | Atras-do-mercado | Agente declara acoes que o chat pode executar livremente; risco de acao fora do escopo |
| Execucao de skill generica envia system prompt como texto de usuario | Errado | Instrucoes cruas entram no historico; semantica difere do anexo por popover |
| Workflows com saidas cacadas (revisao semanal, deteccao de padroes) | Incompleto | Diagnostico exibido nao alimenta a saida; "resolucao automatica" cria 1 tarefa generica |
| Exclusao de agente inalcancavel (sem `userId` em nenhum agente) | Errado | `deleteAIAgent` corrigido no repositorio, mas botao nunca renderiza |
| Agente orfao do fallback local (id `agent_custom_<ts>`, sem userId) | Errado | Dado do usuario some no proximo fetch autenticado; sem rastreio |
| Skills custom sem isolamento por userId e sem delete | Errado | Vazamento entre usuarios no mesmo browser; dados imutaveis |
| Atividade da IA mock (nao le `fetchAIActivityLog`) | Incompleto | Historico falso em producao; log real gravado mas invisivel |
| Metricas da sidebar estaticas (24 usos / 1500 creditos) | Incompleto | Numeros falsos no rodape do hub |
| Contexto do agente so na 1a mensagem da sessao | Errado | Persona se perde no meio da conversa |
| Modal sem acessibilidade (role/aria/focus/Escape) | Incompleto | Violacao de acessibilidade basica; teclado/tela-leitor quebrados |
| Sem versionamento/export/import de skills e agentes | Atras-do-mercado | Mercado (Claude/OpenAI) versiona e compartilha; aqui tudo e efemero/local |

---

### 6. Melhorias recomendadas (lista numerada concreta)

1. **Unificar slugs** das skills nativas para os valores esperados no launcher (ou o inverso) e adicionar um teste unitario que garanta que toda skill nativa com workflow dedicado o encontre (`AssistantSkillLauncher.tsx:119-143` vs `ai-skills-constants.ts:21-75`).
2. **Completar a cadeia `onCreateGoalWithTasks`**: adicionar a prop em `AssistantWorkspacePageProps`, repassa-la do `AIHubView.tsx:43-51` ao workspace e ao `AssistantSkillLauncher`, e validar com um fluxo de teste ponta-a-ponta.
3. **Enforcar `allowedActions` no cliente**: filtrar `confirmableAction`/`suggestedTask`/`compositeAction` contra `agent.allowedActions` antes de exibir o drawer (`AssistantWorkspacePage.tsx:116-122` / `useAIChat.ts:184-231`), e verificar/documentar o enforcement no backend.
4. **Persistir o agente na sessao**: salvar `agentId`/`systemPrompt` na sessao (`ai-sessions.repository.ts:66-115` ja tem `agentId`) e re-anexar `options.agent` em todo `sendMessage` daquela sessao (`AssistantWorkspacePage.tsx:165-169`).
5. **Resolver as duas fontes de verdade**: derivar as mensagens do hub exclusivamente do repositorio da sessao (`ai_messages_<sessionId>`) e usar `chatContext.messages` apenas como origem do streaming; remover a heuristica `m.role === 'assistant'` (`useAISessionManager.ts:34-45`).
6. **Eliminar o agente orfao**: em `createAIAgent` (`ai-agents.repository.ts:73-120`), se nao houver token/API, marcar `userId` e `localOnly:true`, preservar no cache apos fetch autenticado (nao sobrescrever com `saveAgents(combined)` cego em `:46-48`) e mostrar badge/aviso; ou bloquear criacao sem autenticacao.
7. **Corrigir o CRUD de agentes na UI**: propagar `userId` (do contexto) no map do fetch e no `createAIAgent` para reativar "Meus agentes" e o botao excluir (`AssistantAgentView.tsx:22,40-48,94-96`); tratar `!res.ok` no DELETE como falha visivel (toast) em vez de warn silencioso (`ai-agents.repository.ts:136-137`).
8. **Isolar skills custom por userId** (`custom_ai_skills_<userId>`, prefixo `orga_app_`), envolver `localStorage.setItem` em try/catch (`useCustomSkills.ts:63`) e adicionar exclusao/edicao de skill na galeria.
9. **Tornar a atividade real**: `AssistantActivityView` deve consumir `fetchAIActivityLog(userId)` (com efeito de carregamento), remover `mockActivities`; ajustar o rodape de "30 dias" para o limite real (50 itens).
10. **Derivar saidas dos dados**: `executeWeeklyReview` deve compor `lessonsLearned`/`focusNextWeek` a partir dos contadores reais de tarefas/metas/habitos; `executePatternDetection` deve listar/reagendar as tarefas atrasadas de fato (usar `onRescheduleBatchFromAI`), nao criar 1 tarefa generica.
11. **Remover metricas falsas**: ou ligar `usageCount`/`creditsLeft` a fonte real (contagem de sessoes/atividade; API de creditos) ou ocultar o rodape da sidebar.
12. **Acessibilidade do modal**: `role="dialog"`, `aria-modal`, `aria-labelledby`, focus trap, fechamento por Escape e `aria-label` no botao X (`CreateSkillModal.tsx:51-74`); mesmos cuidados no `SkillAttachPopover`.
13. **Eliminar codigo morto e padronizar**: remover `executeDailyPlanner` nao usado (`useSkillExecutor.ts:95-100`) ou conecta-lo a uma skill; consolidar instancias de `useCustomSkills` em um unico estado (ex.: contexto) em vez de eventos `storage`/custom (`useCustomSkills.ts:31-40`); remover alias `fetchStoredAgents`/`createCustomAgent`.

---

### 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Unificar slugs e testar roteamento de workflows | Correcao de bug | Alto | Baixo | 1 | Funcionalidade ja construida (workflows) fica invisivel; correcao de 1 linha + teste |
| Enforcar `allowedActions` no cliente | Correcao/seguranca | Alto | Medio | 2 | Acoes fora do escopo do agente podem executar mutacoes reais no banco |
| Re-anexar agente em toda mensagem da sessao | Correcao | Alto | Baixo | 3 | Sem isso, "agente" e so um prompt de abertura; quebra a promessa do produto |
| Corrigir cadeia `onCreateGoalWithTasks` | Correcao | Alto | Baixo | 4 | Botao que promete criar meta no banco e nao cria |
| Propagar `userId` em agentes (CRUD UI) | Correcao | Medio | Baixo | 5 | Reativa "Meus agentes" e exclusao; sem isso `deleteAIAgent` corrigido fica inutil |
| Eliminar agente orfao do fallback local | Correcao | Medio | Medio | 6 | Perda silenciosa de dados do usuario |
| Unificar fonte de mensagens da sessao | Refatoracao | Alto | Medio | 7 | Heuristica `role==='assistant'` pode injetar mensagem de outra sessao |
| Atividade real (remover mock) | Funcionalidade | Medio | Baixo | 8 | Historico falso em producao; log real ja existe |
| Isolar skills por userId + try/catch + delete | Correcao | Medio | Medio | 9 | Vazamento entre usuarios no mesmo browser |
| Derivar saidas dos workflows dos dados reais | Funcionalidade | Medio | Medio | 10 | Workflows cacados geram saidas que contradizem o diagnostico mostrado |
| Acessibilidade dos modais | Qualidade | Medio | Baixo | 11 | Requisito basico de acessibilidade |
| Metricas da sidebar reais ou ocultas | Qualidade | Baixo | Baixo | 12 | Numeros falsos minam confianca |
| Versionamento/export de skills e agentes | Atras-do-mercado | Medio | Alto | 13 | Diferencial de mercado, pos-gabarito dos bugs acima |

---

### 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 4.5 / 10**

O chat com IA, sessoes e acoes confirmaveis funcionam de ponta a ponta (streaming SSE, persistencia com fallback, undo), mas o modulo de **agentes e skills** — o coracao do Hub — entrega muito menos do que promete: workflows dedicados inalcancaveis (slug mismatch), "Meta Guiada" que nao persiste, agente que e so um chat de 1 turno com `allowedActions` nao enforced, exclusao de agente morta na UI, skills sem isolamento por usuario, atividade mock e metricas falsas. Base solida de chat; camada de agencia/skill em estado de prototipo com bugs de integracao.

---

### Conflitos documentais (subsecao final)

- **Slug de skills**: `ai-skills-constants.ts` (PT: `revisao-semanal`, `meta-guiada`, `detectar-padroes`) x `AssistantSkillLauncher.tsx:119-143` (EN: `weekly-review`, `guided-goal`, `pattern-detection`). Nenhum comentario no codigo documenta qual padrao e o correto; o efeito e que os workflows dedicados nunca disparam.
- **"Atividades mantidas por 30 dias"** (`AssistantActivityView.tsx:188`) x implementacao `ai-activity.repository.ts:34` (limite de 50 itens, sem TTL de 30 dias).
- **"Confirmação explícita ativa"** (`CreateAgentForm.tsx:148-149` e `AssistantAgentView.tsx:65`) x `allowedActions` declarados nos presets (`ai-skills-constants.ts:88,100,112`) que nao sao aplicados em nenhuma camada verificavel no cliente (`useAIChat.ts:184-231`).
- **Rodape "Usos da IA" / "Creditos restantes"** (`AssistantSidebar.tsx:46-47`) apresenta valores de default como se fossem dados de uso; `AssistantWorkspacePage.tsx:238-253` nao fornece fonte.
- **`AIHubView` recebe `onCreateGoalWithTasks`** (`AppRouter.tsx:182`) mas nao o repassa (`AIHubView.tsx:43-51`) — interface declara contrato que o fluxo nunca cumpre.
- **`fetchAIAgents` sobrescreve cache com db+preset** (`ai-agents.repository.ts:46-48`) enquanto `deleteAIAgent` atualiza o mesmo cache (`:144-146`) — os dois caminhos divergem sobre o que e "fonte de verdade" para agentes locais.
- **Comentario de auditoria anterior (D5)** em `ai-agents.repository.ts:125-127` afirma que o delete agora chama a API — verdadeiro no repositorio, porem contradito na pratica pela UI (`AssistantAgentView.tsx:22,40-48`) que nunca permite chegar ao repositorio.

---

### Anexo — Revalidacao dos 8 itens da Rodada 2

1. **(1) `deleteAIAgent` sem DELETE na API** → **[ALTERADO] (parcialmente resolvido)**. Agora chama `DELETE /api/ai/agents/:id` quando ha sessao (`ai-agents.repository.ts:130-142`). Ressalvas: botao de excluir nunca renderiza (nenhum agente tem `userId`, `AssistantAgentView.tsx:22,40-48`); `!res.ok` ainda atualiza cache (`:136-137`); PRESET_AGENTS sao re-adicionados a cada fetch (`:46`).
2. **(2) userId default `offline-dev-admin`** → **[ALTERADO]** (risco residual). `App.tsx:282` passa `session?.user?.id` real; offline usa id explicito `offline-dev-admin` (`useAppAuth.ts:133-136`); `AIHubView.tsx:44` repassa do contexto. O default em `AssistantWorkspacePage.tsx:33` so vale se o componente for usado fora do `AIHubView` (nao ha outro uso hoje).
3. **(3) agent run = so inicia chat; `allowedActions` nao enforced** → **[PERSISTE]** com agravante. `startSessionFromAgent` (`useAISessionManager.ts:214-233`) so cria sessao; o contexto do agente vale apenas na 1a mensagem (`AssistantWorkspacePage.tsx:165-169` nao re-anexa `agent`); `handleConfirmAction` (`useAIChat.ts:184-231`) nao filtra por `allowedActions`. Enforcement no backend: **informacao insuficiente** (sem acesso ao codigo do servidor).
4. **(4) skills custom em chave global `custom_ai_skills`** → **[PERSISTE]**. `useCustomSkills.ts:10` sem userId, sem prefixo `orga_app_`; `setItem` sem try/catch (`:63`); sem delete de skill.
5. **(5) `createAIAgent` fallback cria agente orfao `agent_custom_<ts>`** → **[PERSISTE]**. `ai-agents.repository.ts:75,87-118`; sem `userId`; orfao some quando fetch autenticado sobrescreve o cache (`:46-48`).
6. **(6) duas fontes de verdade para mensagens** → **[PERSISTE]**. `useAISessionManager.ts:34-45`: mescla `localSessionMessages` + `chatContext.messages` com heuristica `m.id === streamingMessageId || m.role === 'assistant'` (`:37-39`); contexto global por provider (`useAIChat.ts:111,127-144`) x persistencia por sessao (`ai-sessions.repository.ts:165-171`).
7. **(7) ConnectionsView/ActivityView shells?** → **[ALTERADO]**. ConnectionsView e funcional para chaves API/teste/ativacao (`AssistantConnectionsView.tsx:38-70`); secao "Integracoes" e placeholder (`:164-190`). ActivityView continua **[PERSISTE]** shell: `mockActivities` fixas (`AssistantActivityView.tsx:27-88`), nunca le `fetchAIActivityLog`.
8. **(8) `logAIActivity` sem try/catch bloqueia fluxo?** → **[ALTERADO] (risco baixo)**. `lsGet`/`lsSet` engolem erros (`preferences.repository.ts:18-36`) → nao lanca hoje. Risco residual: chamada em `AssistantWorkspacePage.tsx:132-137` fica antes do reset de estado (`:139-141`) e `useAISessionManager.ts:205,226` a aguarda no fluxo de launch sem try/catch proprio.

---

*Fim do relatorio M05. Todas as afirmacoes referenciam arquivos/linhas lidos nesta sessao. Itens sem evidencia no codigo-fonte (ex.: enforcement de `allowedActions` no backend, TTL real de atividades) foram marcados como **informacao insuficiente**.*

---

# M06 - Tarefas / Kanban

## 1. Funcao no produto/sistema

O módulo **Tarefas / Kanban** é o núcleo operacional do Organiza Hub: gere o ciclo de vida completo de tarefas (criação, edição, conclusão, exclusão, filtragem, vinculação a metas/planos, recorrência, subtarefas, notas ligadas, anexos, sugestão IA de categoria/prioridade, sincronização com Google Calendar). O Kanban fornece uma visão alternativa por colunas de status (A Fazer, Em Andamento, Adiado, Concluído) com drag-and-drop nativo HTML5, navegação por teclado e fallback mobile por `<select>`. Ambos os componentes partilham o mesmo estado (`tasks` no App) e os mesmos handlers de dados (`useDataHandlers`).

---

## 2. O que ja existe (evidencia direta, sem opiniao)

### 2.1 TasksView (src/components/TasksView.tsx, 1287 linhas)
- Lista de tarefas com filtros por texto, status, prioridade, categoria.
- Modal único de criação/edição com campos: título, descrição, categoria, prioridade, status, data de entrega, hora, esforço estimado, recorrência (none/daily/weekly/monthly), meta vinculada, plano vinculado (FASE 2.5), subtarefas, notas ligadas, anexos.
- Template picker (apenas criação) e "salvar como template".
- Sugestão IA de categoria/prioridade via `POST /api/gemini/suggest-task` (L107-133).
- `toggleQuickStatus`: ciclo `todo → in_progress → completed → postponed → todo`; ao chegar em `completed` delega para `onToggleTaskStatus` (L447-468).
- `handleSubmit` (L305-441): ramo edição (L309-366) e criação (L367-423). Ambos geram recorrência quando status='completed' + recurrence!=none. Ambos chamam `recordActivity`. Edição regista 'status_changed' mesmo quando o status não mudou.
- `completedAt` definido na edição quando status transita para 'completed' (L313-315, D7 resolvido). **Não limpa `completedAt` quando status sai de 'completed'** (L315 usa `editingTask.completedAt`).
- Modal sem `role="dialog"`, sem `aria-modal`, sem `aria-labelledby`, sem foco retido, sem fecho por Escape (L781-1264).
- Delete aciona `ConfirmDialog` (L1272-1284).
- Subtarefas expandidas na lista usam `setTasks(tasks.map(...))` com `tasks` do fecho (L706-716) — risco de estado estalejado.

### 2.2 KanbanView (src/components/KanbanView.tsx, 258 linhas)
- Quatro colunas: todo, in_progress, postponed, completed.
- `onMoveTask` = `updateTaskStatus` (AppRouter L243).
- `updateTaskStatus`: se destino `completed` delega a `toggleTaskStatus`; senão regista 'status_changed' e atualiza estado (useDataHandlers L143-149).
- `isOverdue` usa `isBeforeDay(dueDate, todayLocalStr())` (L60-61, T4 resolvido), que normaliza via `normalizeDueDate`.
- Ordenação: `tasksByStatus` ordena por `a.dueDate.localeCompare(b.dueDate)` (L101) — ascendente, sem normalização, sem prioridade secundária.
- Comentário da ordenação (L99): "Mais recentes primeiro, dentro de cada coluna, por data de vencimento" — contradiz a ordenação ascendente (código faz soonest-first, não most-recent-first).
- Display de data: `task.dueDate.split('-').reverse().join('/')` (L224) — frágil para timestamptz (embora em estado pós-load seja YYYY-MM-DD).
- Drag-and-drop HTML5 nativo; teclado: Space/Enter seleciona, setas movem, Escape cancela (L69-89).
- `aria-grabbed` (deprecated), `role="list"` nas colunas, `role="listitem"` nos cartões, `tabIndex={0}`.
- Delete sem confirmação: chama `onDeleteTask` diretamente (L203) → `handleDeleteTask` com undo toast.
- Botão delete `opacity-0 group-hover:opacity-100` — invisível em touch.
- Fallback `<select>` de status com `sm:hidden` — visível em mobile (<640px); em tablet (≥640px, grid-cols-2) fica oculto e sem drag (HTML5 DnD não funciona em touch) → **sem forma de mudar status em tablet**.
- Sem filtros, sem busca, sem ordenação por prioridade, sem WIP limits, sem swimlanes.

### 2.3 useDataHandlers (src/hooks/useDataHandlers.ts, 297 linhas)
- `toggleTaskStatus(id, source?)`: alterna completed↔todo, gera recorrência, regista 'completed' ou 'status_changed', define/limpa `completedAt` (L93-141).
- `updateTaskStatus(taskId, newStatus)`: se 'completed' delega a `toggleTaskStatus`; senão regista 'status_changed' e atualiza (L143-149). **Não limpa `completedAt` se status sai de 'completed'**.
- `handleDeleteTask(taskId)`: undo toast com commit-once guard (`let committed = false`, L224-227). `setTimeout(commitDelete, 5500)`. **Não restaura notas ligadas** no undo.
- `handleCreateQuickTask`: cria tarefa com `dueDate: todayStr` (frozen do App — cegueira temporal).
- Checagem de duplicação na recorrência (L121): `prev.some(t => (t.parentTaskId === taskToToggle.id || t.id === taskToToggle.parentTaskId || t.title === taskToToggle.title) && t.dueDate === nextDateStr && t.recurrence === taskToToggle.recurrence)` — mais abrangente que a do modal.

### 2.4 Camada de dados (src/data/repositories/core.repository.ts)
- **Save** (L338-401): mapeia apenas `id, user_id, goal_id, title, description, category, priority, status, due_date, recurrence, created_at, completed_at, updated_at`. **Não persiste**: `parentTaskId`, `dueTime`, `estimateMinutes`, `planId`.
- **Load** (L154-177): mapeia `id, title, description, priority, status, dueDate (isoToLocalDateStr), category, createdAt, recurrence, goalId, completedAt, subtasks`. **Não carrega**: `parentTaskId`, `dueTime`, `estimateMinutes`, `planId`.
- `due_date` guardado como `new Date(t.dueDate).toISOString()` (L353) — ISO timestamptz; carregado com `isoToLocalDateStr` (L170) → YYYY-MM-DD local.
- Persistência debounced (1.5s) com retry/backoff 1s→3s→8s (useAppData L156-186).
- `recordActivity` persistido em background (optimistic local + fire-and-forget Supabase, useAppData L76-77).

### 2.5 Recorrência (3 implementações)
1. **TasksView.handleSubmit edição** (L317-364): `new Date(dueDate + 'T12:00:00')`; checagem `prev.some(item => item.title === title && item.dueDate === nextDateStr && item.recurrence === recurrence)`.
2. **TasksView.handleSubmit criação** (L385-419): mesma lógica, com `parentTaskId: newTask.id`.
3. **useDataHandlers.toggleTaskStatus** (L109-140): mesma lógica de data; checagem mais abrangente (parentTaskId, self, title).
- Sempre gera próxima instância, sem data de fim, sem RRULE, sem dias específicos da semana.
- `parentTaskId` definido na criação da recorrência mas nunca persistido.

### 2.6 Sugestão IA (TasksView L107-133)
- Chama `POST /api/gemini/suggest-task` com `{ title, recentTasks: tasks.slice(0, 10) }`.
- **Não envia** `aiSettings` (provider/apiKey/model) — diferentemente de `useAIChat` (L374-376), `AIReviewFlow` (L44-46), `DailyBriefingCard` (L107-109), `AIPatternsFlow` (L39-41) que enviam `userApiKey/userProvider/userModel`.
- Servidor (legacy.controller.ts L134-155) aceita `userApiKey, userProvider, userModel` mas sem eles usa default do servidor.
- `recentTasks` = primeiros 10 do array (sem filtro de recência/status real).

### 2.7 useAIHandlers (src/hooks/useAIHandlers.ts)
- `handleCompleteTaskFromAI` (L137-141): chama `toggleTaskStatus(taskId, 'assistant')` — regista 'completed' com source 'assistant'.
- `handleRestoreTaskStatus` (L203-205): atualiza estado mas **não chama `recordActivity`**.

### 2.8 Dados não persistidos (triplo-drop)
| Campo | Estado | Save | Load |
|-------|--------|------|------|
| `dueTime` | ✗ Não incluído no create (L369-383) nem edit (L350-362) | ✗ | ✗ |
| `estimateMinutes` | ✗ Idem | ✗ | ✗ |
| `planId` | ✗ Idem | ✗ | ✗ |
| `parentTaskId` | ✓ Definido ao gerar recorrência (L333-346, L401-416, L123-135) | ✗ | ✗ |
| `prefillPlanId` | Prop declarada (L65) mas **nunca consumida** (sem useEffect) | — | — |

---

## 3. Avaliacao critica

### 3.1 Triplo-drop de campos: `dueTime`, `estimateMinutes`, `planId`
**Onde**: TasksView handleSubmit, ramo create (L369-383) e edit (L350-362); core.repository save (L344-358) e load (L164-177).
**Problema**: O modal exibe campos de Hora, Esforço Estimado e Plano, e o usuário pode preenchê-los. No entanto:
- `handleSubmit` create não os inclui no objeto `newTask`. Edit não os inclui no `updated`.
- `core.repository` save não mapeia `due_time`, `estimate_minutes`, `plan_id` no upsert.
- `core.repository` load não mapeia essas colunas.
- `prefillPlanId` (declarado em TasksViewProps) nunca é consumido — nenhum useEffect o lê.
**Por que importa**: Dados inseridos pelo usuário são silenciosamente descartados. O campo "Plano" no modal é cosmético: a tarefa nunca fica vinculada ao plano. O Time Blocking (`dueTime`) e a estimativa de esforço (`estimateMinutes`) são lidos por CalendarView, DailyTimelineCard, DailyTimeBlockView, mas como nunca são guardados, essas views mostram sempre `--:--` e 0 minutos. O rastreio plano→tarefa (FASE 2.5) está quebrado.

### 3.2 `parentTaskId` nunca persistido (recorrência quebrada após reload)
**Onde**: core.repository save (L338-358) e load (L154-177).
**Problema**: `parentTaskId` é definido nas três implementações de recorrência, mas nunca é guardado no Supabase nem carregado de volta. Após um reload, a cadeia de recorrência (tarefa original → instância gerada) perde-se. A checagem de duplicação em `toggleTaskStatus` (L121) usa `parentTaskId` — esta verificação falha após reload, podendo gerar duplicatas.
**Por que importa**: A funcionalidade de recorrência é parcialmente funcional apenas dentro de uma sessão. Após reload, o vínculo entre instâncias desaparece.

### 3.3 Três caminhos de conclusão com logging divergente
**Onde**: (a) TasksView toggleQuickStatus (L447-468), (b) Kanban onMoveTask→updateTaskStatus (AppRouter L243, useDataHandlers L143-149), (c) Modal de edição (handleSubmit L305-441).
**Problema**:
- `toggleQuickStatus` para destino `completed` delega a `onToggleTaskStatus` (= `toggleTaskStatus`) → regista 'completed' (com completedAt e recorrência). Para não-completed, atualiza localmente **sem `recordActivity`** (comentário C-03: "não há recorrência nem log necessário").
- Kanban onMoveTask→updateTaskStatus: para não-completed regista 'status_changed' (com detalhes). Para 'completed' delega a `toggleTaskStatus` → regista 'completed'.
- Modal edit: regista 'status_changed' **sempre**, mesmo quando o status não mudou (ex.: só editou o título) e mesmo quando o destino é 'completed' (deveria ser 'completed', não 'status_changed').
**Por que importa**: Uma ação equivalente do usuário ("marcar como Em Andamento") produz ou não entrada no histórico dependendo de onde é feita (lista vs Kanban vs modal). O histórico de atividades fica incompleto. A ação 'completed' nunca é registada pelo modal.

### 3.4 `completedAt` não limpo ao desfazer conclusão (2 de 3 caminhos)
**Onde**: TasksView edit (L315) e updateTaskStatus (L143-149).
**Problema**: `toggleTaskStatus` define `completedAt` como `undefined` quando status sai de 'completed' (L138). Mas:
- TasksView edit: `completedAtForUpdate` (L315) usa `editingTask.completedAt` quando status não é 'completed' → mantém o timestamp antigo.
- `updateTaskStatus` (Kanban): não mexe em `completedAt` → se arrastar uma tarefa concluída de volta para todo, `completedAt` permanece definido.
**Por que importa**: Inconsistência de dados: uma tarefa não concluída com `completedAt` preenchido corrompe relatórios e contagens de conclusão.

### 3.5 Kanban inacessível em tablet (touch + layout)
**Onde**: KanbanView, grid layout (L123) e fallback select (L227-237).
**Problema**: O `<select>` de mudança de status tem classe `sm:hidden` (escondido em ≥640px). Em tablets (768px–1023px), o grid usa `sm:grid-cols-2`. HTML5 DnD não funciona em touch (iOS Safari, Android Chrome). Sem teclado físico, o usuário não tem como mover tarefas entre colunas. O botão de delete é `opacity-0 group-hover:opacity-100` — invisível em touch. Acessibilidade incompleta.
**Por que importa**: Usuários de tablet (iPad, Samsung Tab) não conseguem usar o Kanban como ferramenta de gestão de fluxo.

### 3.6 Modal sem acessibilidade básica
**Onde**: TasksView L781-1264.
**Problema**: O modal de criação/edição não tem `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, nem `aria-describedby`. Não há focus trap (Tab pode sair para o fundo). Não há fecho por tecla Escape. O botão de fechar (X) funciona, mas sem suporte a leitores de tela para a função do modal.
**Por que importa**: Usuários de leitores de tela não percebem que estão num diálogo modal. O vazamento de foco pode causar confusão e operações acidentais.

### 3.7 Sugestão IA ignora configuração do usuário
**Onde**: TasksView L107-133; comparar com useAIChat L374-376, AIReviewFlow L44-46, DailyBriefingCard L107-109.
**Problema**: `handleAISuggestAttributes` envia apenas `{ title, recentTasks }`. Não envia `aiSettings` (provider, apiKey, model). O servidor aceita `userApiKey/userProvider/userModel` apenas do body — sem eles, usa o provider padrão do servidor. O usuário que configurou uma chave OpenAI/OpenRouter no Settings não vê esse provider usado para sugestão de categoria/prioridade.
**Por que importa**: Experiência inconsistente: o assistente de chat usa o provider configurado, a sugestão de tarefa não. O usuário pode achar que a IA não funciona bem sem perceber que está a usar o modelo padrão do servidor.

### 3.8 Recorrência sem RRULE, sem fim, monthly drift
**Onde**: Três implementações (TasksView L320, L388; useDataHandlers L115).
**Problema**:
- Apenas daily/weekly/monthly com offset fixo (+1, +7, +1 mês). Sem RRULE, sem suporte a "dia específico da semana" (ex.: segunda/quarta/sexta).
- Sem data de fim: a recorrência gera infinitamente a cada conclusão.
- `setMonth(nextDate.getMonth() + 1)` tem o bug clássico: 31 de Janeiro → `setMonth(1)` → 31 de Fevereiro → JS converte para 3 de Março (ou 2 em ano bissexto). A data deriva.
- Checagem de duplicação diverge entre modal (só título) e toggle (parentTaskId + título).
**Por que importa**: Usuários com padrões de recorrência realistas (ex.: "a cada 2 dias", "toda segunda e quinta") não conseguem configurá-los. A deriva mensal corrompe o prazo.

### 3.9 Ordenação Kanban: apenas por dueDate, sem prioridade, comment contradiz código
**Onde**: KanbanView L98-103.
**Problema**: `tasksByStatus` ordena apenas por `a.dueDate.localeCompare(b.dueDate)`. Sem ordenação secundária por prioridade (crítica/high primeiro). O comentário L99 diz "Mais recentes primeiro" (most recent first / descending), mas o código é ascendente (soonest first). Sem `normalizeDueDate` na ordenação.
**Por que importa**: Tarefas críticas podem ficar no fim da coluna. O comentário engana futuros mantenedores.

### 3.10 Delete undo não restaura notas ligadas
**Onde**: useDataHandlers L218-228.
**Problema**: `handleDeleteTask` desvincula notas via `unlinkNotesFromTask` (L223). No undo, faz `setNotes(prev => prev.map(n => n.linkedTaskId === undefined && task.id ? n : n))` — mapeia mas retorna `n` sempre, sem redefinir `linkedTaskId`. Anexos são eliminados/desvinculados antes do undo e não restaurados.
**Por que importa**: Undo de exclusão de tarefa não recupera dados vinculados (notas, anexos). O usuário que acidentalmente apagar uma tarefa perde notas e anexos.

### 3.11 Cegueira temporal: `todayStr` congelado no App
**Onde**: App.tsx L32; passado para useDataHandlers (handleCreateQuickTask usa como dueDate).
**Problema**: `const todayStr = todayLocalStr()` é recalculado a cada render do App, mas React não re-renderiza automaticamente à meia-noite. Uma tarefa criada após a meia-noite sem re-render recebe a data do dia anterior.
**Por que importa**: Quick capture e criação de tarefas após meia-noite podem ter data errada.

---

## 4. Comparacao com o padrao do mercado (Todoist, TickTick, ClickUp, Linear, Trello)

| Aspecto | Organiza Hub | Mercado |
|---------|-------------|---------|
| **RRULE / Recorrência avançada** | Apenas daily/weekly/monthly, sem fim, sem dias específicos | Todoist, TickTick: RRULE completo (a cada N dias, dias específicos, data de fim) |
| **Ordenação Kanban** | Só por dueDate, sem prioridade | Linear, Trello: drag para reordenar, prioridade visual, filtros na coluna |
| **Acessibilidade Kanban** | HTML5 DnD + teclado básico, sem suporte touch | Trello, Linear: DnD touch, API de acessibilidade completa |
| **Modal acessível** | Sem role/aria-modal/focus trap | Todoist, ClickUp: modais WCAG AA |
| **Time blocking** | Campo dueTime existe mas não é persistido | TickTick: calendário integrado com time slots |
| **Estimativa de esforço** | Campo estimateMinutes não persistido | Todoist, ClickUp: pomodoro, time tracking, estimativas visíveis |
| **Vínculo tarefa→plano** | planId não persistido, prefillPlanId não consumido | ClickUp: relações nativas entre tasks, docs, goals |
| **Histórico de conclusão** | 3 caminhos divergentes (toggle vs kanban vs modal) | Todos: ação única, log consistente |
| **Delete undo** | commit-once, notas não restauradas | Todoist: undo completo, incluindo conteúdo vinculado |
| **Sugestão IA** | Provider configurado ignorado, 10 tarefas sem filtro | Linear: AI nativa com contexto completo do projeto |
| **Subtarefas** | Sem indicação visual de progresso da tarefa-pai | Todoist: barra de progresso na tarefa pai |
| **Filtros Kanban** | Nenhum | Trello, Linear: filtros por label, prioridade, membro |

---

## 5. Funcionalidades ausentes ou fracas

| Gap | Classificação | Porque importa |
|-----|---------------|----------------|
| dueTime, estimateMinutes, planId não persistidos | **Erro grave** | Dados do usuário perdidos; time blocking quebrado; plano→tarefa não funciona |
| parentTaskId não persistido | **Erro grave** | Cadeia de recorrência quebrada após reload; duplicatas possíveis |
| 3 caminhos de conclusão com logging divergente | **Erro grave** | Histórico incompleto e inconsistente; auditoria enganosa |
| completedAt não limpo ao desfazer conclusão (2/3 caminhos) | **Erro** | Dados inconsistentes: tarefa não concluída com timestamp de conclusão |
| Kanban inacessível em tablet | **Erro** | Touch não funciona; select oculto; delete invisível |
| Modal sem role="dialog" / aria-modal / focus trap / Escape | **Erro** | Leitores de tela não reconhecem o modal; foco vaza |
| Sugestão IA ignora provider configurado | **Erro** | Experiência inconsistente; modelo padrão do servidor pode ser inferior |
| Recorrência: sem RRULE, sem fim, monthly drift, 3 dedups | **Atraso mercado** | Usuários com fluxos reais não conseguem configurar recorrência |
| Kanban sem filtros/busca/ordenação por prioridade | **Atraso mercado** | Kanban pouco funcional para mais de 15-20 tarefas |
| Delete undo não restaura notas nem anexos | **Erro** | Perda de dados vinculados ao desfazer |
| prefillPlanId declarado mas não consumido | **Erro** | Fluxo de criação vinculada (Plans→Tasks) não funciona |
| handleRestoreTaskStatus sem recordActivity | **Erro menor** | Restauro de status via IA não aparece no histórico |
| Subtask toggle na lista usa estado estalejado | **Erro** | Risco de race condition em renders rápidos |
| Cegueira temporal (todayStr não reage a meia-noite) | **Erro menor** | Quick capture após 00:00 pode ter data do dia anterior |
| Kanban date display fragile (split('-').reverse()) | **Erro menor** | Embora dueDate seja normalizado, código é frágil para timestamptz |

---

## 6. Melhorias recomendadas

1. **Persistir `dueTime`, `estimateMinutes`, `planId`** — adicionar ao objeto `newTask`/`updated` em TasksView.handleSubmit e ao mapeamento save/load em core.repository. Consumir `prefillPlanId` via useEffect similar ao `prefillGoalId`.

2. **Persistir `parentTaskId`** — adicionar ao upsert e load em core.repository. Completar a cadeia de recorrência.

3. **Unificar logging de conclusão**: modal edit deve registar 'completed' quando status muda para 'completed' (não 'status_changed'). Criar ação 'updated' no tipo `ActivityAction` para edições sem mudança de status.

4. **Limpar `completedAt` ao desfazer conclusão** — em TasksView edit (completadoAtForUpdate) e em updateTaskStatus (Kanban), definir `completedAt: undefined` quando `newStatus !== 'completed'`.

5. **Acessibilidade Kanban**: adicionar `<select>` visível em todos os breakpoints (não só mobile); para touch, usar botões de movimento ou `<select>` sempre visível. Tornar botão delete `opacity-0` apenas em hover com mouse (usar `@media (hover: hover)`). Adicionar `aria-live="polite"` para feedback de movimento.

6. **Acessibilidade modal**: adicionar `role="dialog"`, `aria-modal="true"`, `aria-labelledby` (apontando para o `<h3>`), `aria-describedby`. Implementar focus trap (focar primeiro input ao abrir, ciclo Tab, fechar com Escape). Registar o modal no `aria-hidden` do fundo.

7. **Enviar `aiSettings` na sugestão IA**: tal como `useAIChat`/`AIReviewFlow`/`DailyBriefingCard` fazem, extrair `getProviderKey(aiSettings, aiSettings.provider)` e enviar `userApiKey`, `userProvider`, `userModel` no body.

8. **Recorrência**: substituir lógica manual por uma implementação de RRULE (ex.: rrule.js). Adicionar data de fim, suporte a "a cada N dias", dias específicos da semana. Corrigir monthly drift.

9. **Ordenação Kanban**: adicionar ordenação secundária por prioridade (critical > high > medium > low). Usar `normalizeDueDate` na ordenação. Corrigir comentário ("Mais recentes primeiro" → "Prazo mais próximo primeiro").

10. **Restaurar notas no undo de delete**: no undo handler, redefinir `linkedTaskId` das notas que tinham `linkedTaskId === taskId` antes da deleção.

11. **Temporal refresh**: adicionar um timer que força re-render ao cruzar meia-noite, ou recalcular `todayStr` em cada chamada em vez de usar o valor congelado do App.

12. **Subtarefas**: evitar estado estalejado usando `setTasks(prev => ...)` (função atualizadora) no toggle inline. Adicionar barra de progresso na tarefa pai quando todas as subtarefas estão concluídas.

---

## 7. Prioridade

| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|----------|------|---------|---------|------------|---------------|
| 1. Persistir dueTime/estimateMinutes/planId | Bug | Alto | Baixo | **Crítica** | Dados perdidos; funcionalidade quebrada; correção localizada (3 arquivos) |
| 2. Persistir parentTaskId | Bug | Alto | Baixo | **Crítica** | Recorrência quebrada após reload; correção localizada |
| 3. Unificar logging de conclusão | Bug | Médio | Baixo | **Alta** | Histórico inconsistente; correção de action type e limpeza completedAt |
| 4. Limpar completedAt ao desfazer | Bug | Alto | Baixo | **Alta** | Inconsistência que afeta contagens; 2 linhas |
| 5. Kanban acessível em tablet | Bug | Alto | Médio | **Alta** | Touch break; UX de tablet inviável; impacto em usuários mobile |
| 6. Modal acessível | Bug | Alto | Médio | **Alta** | Não conformidade WCAG; quebra leitores de tela |
| 7. AI suggest com provider configurado | Bug | Médio | Baixo | **Média** | Experiência inconsistente; uso de modelo errado |
| 8. RRULE / recorrência avançada | Gap | Médio | Alto | **Média** | Funcionalidade base existe; dependência externa (rrule.js) |
| 9. Ordenação Kanban + prioridade | Gap | Baixo | Baixo | **Média** | UX de Kanban prejudicada sem ordenação por prioridade |
| 10. Restaurar notas no undo | Bug | Médio | Baixo | **Média** | Perda de dados vinculados ao desfazer |
| 11. Temporal refresh | Bug | Baixo | Baixo | **Baixa** | Corner case de meia-noite; impacto raro |
| 12. Subtarefas: estado estalejado | Bug | Baixo | Baixo | **Baixa** | Risco baixo; visível apenas em debug |

---

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 4.5 / 10**

O módulo Tarefas/Kanban oferece um conjunto razoável de funcionalidades (filtros, modal completo, templates, recorrência básica, Kanban com teclado, sincronização GCal, sugestão IA), mas sofre de **três bugs estruturais de persistência** (dueTime/estimateMinutes/planId nunca guardados, parentTaskId nunca guardado, completedAt não limpo consistentemente) e **três divergências de comportamento** (logging de conclusão, dedup de recorrência, delete UX entre lista e kanban). A acessibilidade do Kanban em touch e do modal está aquém do mínimo aceitável. A funcionalidade de recorrência é limitada demais para uso produtivo real. O módulo funciona para cenários básicos dentro de uma sessão, mas não é confiável para dados persistentes ou fluxos de trabalho sérios.

---

## Conflitos documentais

### Comentários vs código
1. **KanbanView L99**: "Mais recentes primeiro" — o código ordena por `a.dueDate.localeCompare(b.dueDate)` (ascendente, soonest-first). O comentário está errado.
2. **TasksView C-03 (L456-462)**: "não há recorrência nem log necessário" para transições não-completed — contradiz updateTaskStatus que SEMPRE regista 'status_changed' para a mesma transição via Kanban.
3. **TasksView D7 (L310-315)**: "seta completedAt quando a edição marca como concluída" — resolvido, mas não limpa ao desfazer.

### Funcionalidade declarada vs implementada
4. **FASE 2.5 — Plano**: `planId` no modal, `prefillPlanId` na prop, `ExecutionChainCard` lê `planId` — mas `planId` nunca é persistido. Vínculo tarefa→plano não funciona.
5. **D6 (recorrência)**: "vincula a recorrência à tarefa original" — `parentTaskId` definido em estado mas nunca no Supabase; cadeia perdida no reload.
6. **`handleRestoreTaskStatus` (useAIHandlers L203-205)**: restaura status sem `recordActivity` — histórico omite a operação.

### Divergência entre caminhos equivalentes
7. **Três implementações de recorrência**: cada uma com checagem de duplicação diferente (modal edit: title+dueDate+recurrence; modal create: idem; toggle: parentTaskId + self + title + dueDate + recurrence).
8. **Três caminhos de conclusão**: toggle regista 'completed' com completedAt e recorrência; Kanban via updateTaskStatus→toggleTaskStatus idem; modal edit regista 'status_changed' (nunca 'completed').
9. **Delete UX**: lista usa ConfirmDialog + undo toast; kanban usa undo toast direto (sem confirmação).
10. **completedAt cleanup**: toggleTaskStatus limpa; modal edit e updateTaskStatus (Kanban) não limpam.

---

## Informação insuficiente

- **RRULE**: não há implementação de RRULE nos arquivos auditados; a recorrência actual é apenas offset fixo (daily/weekly/monthly). A análise sobre "RRULE" baseia-se na ausência do padrão, não em código existente.
- **Acessibilidade do CalendarView**: não auditado; lista de subtarefas em CalendarView pode ter problemas similares.
- **Testes**: nenhum arquivo de teste foi encontrado nos diretórios auditados; não é possível afirmar se há cobertura para os bugs identificados.
- **Sincronização GCal**: `useCalendarSync` não foi auditado em detalhe; apenas as interfaces (`calendarLinks`, `calendarSyncErrors`, `onRetryCalendarSync`) foram verificadas.
- **Impacto de `todayStr` congelado no `useAutomationEngine`**: não foi verificado se o motor de automação usa `todayStr` do App ou `todayLocalStr()` internamente.

---

## Itens de Revalidação Rodada 2

| Item | Status | Observação |
|------|--------|------------|
| (1) 3 implementações divergentes de recorrência | **PERSISTE** | TasksView edit (L317-364), create (L385-419), toggleTaskStatus (L109-140). `parentTaskId` definido em todas. Checagem de duplicação diverge: modal usa title+dueDate+recurrence; toggle usa parentTaskId+self+title+dueDate+recurrence. |
| (2) Modal de edição não define completedAt ao concluir | **RESOLVIDO parcial** | D7: seta completedAt ao concluir (L313-315). **Não limpa** ao desfazer conclusão (L315 retém `editingTask.completedAt`); toggleTaskStatus limpa, updateTaskStatus não. |
| (3) Modal não chama recordActivity | **RESOLVIDO parcial** | D8: criação (L422) e edição (L366) chamam. Mas edição regista 'status_changed' mesmo quando status muda para 'completed' (deveria ser 'completed') e mesmo quando status não muda. |
| (4) Kanban isOverdue string + localeCompare | **RESOLVIDO** | T4: isOverdue usa `isBeforeDay` (normaliza). localeCompare no sort persiste (L101) mas devidoDate pós-load é YYYY-MM-DD, funciona. Comentário "Mais recentes primeiro" contradiz ordem ascendente. |
| (5) onMoveTask vs updateTaskStatus log divergente | **PERSISTE** | onMoveTask = updateTaskStatus (AppRouter L243). Divergência real: toggleQuickStatus (não-completed) não regista; updateTaskStatus (Kanban) regista; modal edit regista sempre. Três comportamentos diferentes. |
| (6) Sem ordenação por prioridade no Kanban | **PERSISTE** | tasksByStatus ordena apenas por `dueDate.localeCompare` (L101). Sem prioridade secundária. |
| (7) toggleQuickStatus sem recordActivity | **PERSISTE** | C-03 documenta como intencional. Mas cria divergência com Kanban (que regista). Histórico incompleto. |
| (8) commit-once guard (L225) e T12:00:00 | **PERSISTE** | L225 `let committed = false` + setTimeout 5500ms. `new Date(dueDate + 'T12:00:00')` em 3 implementações. T12:00:00 funciona porque load normaliza dueDate para YYYY-MM-DD. |

---

## M07 - Metas

### 1. Funcao no produto/sistema

O módulo Metas (GoalsView) gerencia objetivos estratégicos de curto, médio e longo prazo. Cada meta pode ter **marcos (milestones)**, **tarefas vinculadas**, **notas ligadas**, **planos ligados** e **anexos**. O progresso é calculado automaticamente com base em quatro modos selecionáveis: `milestones` (padrão: média de marcos + tarefas + hábitos), `tasks` (só tarefas), `numeric` (valor atual/alvo) e `manual` (slider 0-100). O módulo é acessado pela aba `goals` no `AppRouter.tsx` (linha 251) e recebe todo o workspace como props. A criação de tarefa vinculada navega para a aba tasks com `prefillGoalId` (App.tsx linhas 77-80). A deleção usa cascata em `cascade.ts` para desvincular tarefas, notas e planos.

---

### 2. O que ja existe (evidencia direta, sem opiniao)

- **CRUD completo**: criação e edição via modal (`GoalsView.tsx` linhas 190-248), deleção com `ConfirmDialog` (linhas 1101-1113) e `handleDeleteGoal` em `useDataHandlers.ts` (linhas 207-216).
- **Quatro modos de progresso**: selecionáveis no modal (`GoalsView.tsx` linhas 972-1004). `computeGoalProgress` em `goalSync.ts` (linhas 21-72) implementa os quatro modos com branches explícitos.
- **Marcos (milestones)**: toggle de conclusão via checkbox (linhas 576-610), adição rápida inline (linhas 620-653), deleção individual (linhas 601-608). Seed de criação no modal (linhas 1060-1075).
- **Tarefas vinculadas**: exibição no card expandido (linhas 655-694), botão "+ Criar Tarefa Vinculada" que navega para `tasks` com `prefillGoalId` (linhas 662-668, `App.tsx` linhas 77-80).
- **Notas ligadas**: criação inline (linhas 696-749), deleção (linhas 713-718).
- **Planos ligados**: exibição de leitura (linhas 752-772).
- **Anexos**: upload, download, deleção (linhas 774-831).
- **Filtros**: por horizonte temporal, categoria e status (linhas 380-433).
- **Tooltip de progresso**: decomposição marcos/tarefas no hover (linhas 486-494).
- **Status toggle no card**: pausar (linha 522-527), reativar (linhas 529-537), concluir (linhas 538-546) — diretamente no card, sem abrir modal.
- **Deleção em cascata**: `cascade.ts` (linhas 17-29) desvincula tarefas, notas e planos ao deletar meta.
- **recordActivity na criação via IA**: `handleCreateGoalWithTasks` em `useAIHandlers.ts` (linha 73) registra `'goal' 'created'`.
- **recordActivity na deleção**: `useDataHandlers.ts` (linha 215) registra `'goal' 'deleted'`.
- **Busca textual**: Header indexa metas pelo título e descrição (Header.tsx linha 136). Resultado navega para aba `goals` (linha 231) mas **sem deep link** ao card específico.

---

### 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **`recordActivity` ausente na edição de metas** — `GoalsView.tsx` `handleSubmit` (linhas 223-246) chama `setGoals` sem disparar `recordActivity`. Toggle de milestone (linha 258-274), addQuickMilestone (276-297) e deleteMilestone (299-313) também não registram. O `Historico` (HistoryView) não exibe alterações em metas, apenas criação e deleção. **Isso quebra a rastreabilidade de mudanças no módulo.**

2. **Tooltip de progresso ignora `progressMode`** — O tooltip (linhas 490-494) sempre mostra decomposição marcos + tarefas, mesmo quando o modo é `'manual'`, `'numeric'` ou `'tasks'`. Não menciona hábitos. A fórmula hardcoded no tooltip não usa `computeGoalProgress`. **Engana o usuário sobre como o progresso é realmente calculado.**

3. **Milestones não editáveis no modal de edição** — `handleOpenEditModal` (linha 181) seta `setMilestonesInput('')`. O textarea de milestones só aparece na criação (`!editingGoal`, linha 1061). Não há rename ou reorder de milestones. **Usuário não pode corrigir ou reorganizar marcos após a criação sem recriar a meta.**

4. **Fórmula de hábito no progresso frágil** — `goalSync.ts` linha 57: `Math.min(100, (h.streak / (h.weeklyTarget || 5)) * 100)`. Usa streak (dias consecutivos) contra weeklyTarget. Se streak > weeklyTarget, satura em 100% independente do valor real. Se weeklyTarget é 0, fallback para 5. **Não reflete o esforço real do hábito e pode mascarar progresso incompleto.**

5. **Deep link de metas na busca não existe** — Header.tsx linha 231: `onClick: () => handleResultClick('goals')` sem passar `goalId`. Diferente de tarefas (linha 227: `handleResultClick('tasks', t.id)`). **Usuário que encontra uma meta na busca é levado à aba genérica, não ao card específico.**

6. **Cegueira temporal completa** — `targetDate` é string YYYY-MM-DD sem validação, sem cálculo de tempo restante, sem alerta de vencimento, sem progresso temporal. O campo "Data Limite Estimada" (linha 938-948) é apenas informativo. **Nenhum produto de metas profissional ignora o tempo como variável de progresso.**

7. **Sem "arquivar" no card** — Os botões de status no card (linhas 520-546) oferecem pausar, reativar e concluir, mas não arquivar. Para arquivar, o usuário precisa abrir o modal de edição e mudar o status manualmente. **Inconsistência de UX: concluir está no card, arquivar só no modal.**

8. **`buildGoalFields` ainda tem `progress: 0` como default frágil** — `GoalsView.tsx` linha 203: `progress: 0 as number`. Embora exista proteção para edição (linhas 213-217), o valor default 0 do spread fica vulnerável a futuras regressões se a ordem do spread mudar. **Manutenção frágil.**

---

### 4. Comparacao com o padrao do mercado (ClickUp Goals, Notion relations+rollups, Todoist/TickTick sem metas)

| Aspecto | Organiza Hub | ClickUp Goals | Notion | Todoist / TickTick |
|---------|--------------|---------------|--------|-------------------|
| Modos de progresso | 4 (milestones, tasks, numeric, manual) | 4 (milestones, tasks, numeric, manual) | Rollup manual com formulas | Sem metas nativas |
| Tarefas vinculadas | Sim, com `goalId` | Sim, integração nativa | Relation property | N/A |
| Deep link busca-para-meta | **Não** | Sim, URL direta | Sim, link view | N/A |
| Progresso temporal | **Não** | Sim, "on track/at risk/behind" | Pode ser calculado | N/A |
| Marcos editáveis (rename/reorder) | **Não** (só toggle e delete) | Sim, drag-and-drop | Sim, inline edit | N/A |
| Histórico de edição de meta | **Parcial** (só created/deleted) | Sim, activity log | Sim, page history | N/A |
| Hábitos no progresso | Sim, frágil | Não (ClickUp não tem hábitos) | Pode ser calculado | N/A |
| Planos ligados | Sim, leitura | N/A | Relation | N/A |
| Anexos por meta | Sim | Sim | Sim, file upload | N/A |
| Notas ligadas | Sim, inline | Sim | Sim, inline | N/A |

O módulo tem **cobertura de funcionalidades básicas boa** (vincula tarefas, notas, planos, anexos; 4 modos de progresso), mas **falha nos refinamentos de usabilidade** que produtos maduros oferecem: deep link, edição de marcos, alertas temporais, e activity tracking completo.

---

### 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|-----|---------------|----------------|
| Ausência de `recordActivity` na edição de metas | **Erro** | Quebra a rastreabilidade do módulo. HistoryView não mostra "meta editada", "marco concluído", "modo alterado". |
| Deep link busca→meta não existe | **Incompleto** | Usuário busca meta, clica no resultado, cai na aba genérica sem o card aberto. Precisa reencontrar manualmente. |
| Marcos não editáveis (rename/reorder) | **Incompleto** | Erro de digitação em marco exige deletar e recriar. Ordem fixa impede priorização. |
| Fórmula de hábito frágil no progresso | **Atras-do-mercado** | streak vs weeklyTarget não escala; saturação prematura em 100% mascara progresso real. |
| Sem progresso temporal / alertas de vencimento | **Atras-do-mercado** | Produtos maduros (ClickUp, Asana) mostram "on track/at risk". Organiza Hub não distingue meta atrasada de meta no prazo. |
| Tooltip de progresso ignora `progressMode` | **Erro** | Mostra decomposição marcos+tarefas mesmo em modo 'manual' ou 'numeric'. Engana o usuário. |
| Sem "arquivar" no card | **Incompleto** | Concluir está no card, arquivar só no modal. Inconsistência. |
| `buildGoalFields` default `progress: 0` frágil | **Erro latente** | Se a ordem do spread mudar, o progresso derivado é zerado (regressão). |

---

### 6. Melhorias recomendadas (lista numerada concreta)

1. **Adicionar `recordActivity` em toda mutação de meta** — Chamar `recordActivity('goal', goalId, title, 'updated', '...')` em `handleSubmit` (edição), `toggleMilestone`, `addQuickMilestone`, `deleteMilestone`, e nos toggles de status no card. Passar `recordActivity` como prop para GoalsView.

2. **Corrigir tooltip de progresso** — Substituir a decomposição hardcoded (linhas 490-494) por chamada a `computeGoalProgress` e exibir apenas os componentes relevantes ao `progressMode` atual. Incluir hábitos quando presentes.

3. **Implementar edição de milestones no modal** — No `handleOpenEditModal`, pré-carregar `milestonesInput` com os milestones existentes (um por linha). No `handleSubmit` (edição), atualizar a lista de milestones a partir do texto. Adicionar botões de "subir" e "descer" para reorder.

4. **Revisar fórmula de hábito** — Substituir `streak / weeklyTarget` por `checkins no período / weeklyTarget * dias no período` ou usar `history.length` nos últimos N dias. Considerar `frequency` (daily/weekly) no cálculo.

5. **Implementar deep link para metas na busca** — No `Header.tsx`, passar `goalId` no `handleResultClick('goals', g.id)` e no `GoalsView.tsx`, aceitar `selectedGoalId` prop para auto-expandir o card correspondente.

6. **Adicionar indicador temporal** — Calcular `diasRestantes = diasEntre(hoje, targetDate)` e exibir no card. Adicionar alerta visual (vermelho) se `diasRestantes < 0` (atrasada) ou `diasRestantes < 30` (próximo do prazo).

7. **Adicionar botão "Arquivar" no card** — Quando status é 'completed' ou 'paused', mostrar botão de arquivar no card, simétrico aos outros toggles de status.

8. **Proteger `buildGoalFields` contra regressão** — Remover `progress: 0` do objeto base (linha 203) e setar progress apenas nos branches específicos, ou usar um `Partial<Goal>` mais explícito.

---

### 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|----------|------|---------|---------|------------|---------------|
| 1. recordActivity em todas mutações | Bug fix | Alto | Baixo (médio) | **P0 - Crítica** | Sem isso, HistoryView é cego para o módulo Metas. Viola a premissa de auditoria. |
| 2. Corrigir tooltip progresso | Bug fix | Médio | Baixo | **P1 - Alta** | Engana o usuário sobre o progresso real. |
| 3. Edição de milestones no modal | Feature | Alto | Médio | **P1 - Alta** | Impeditivo de usabilidade: não editar marcos após criar. |
| 4. Revisar fórmula de hábito | Bug fix | Médio | Baixo | **P1 - Alta** | Fórmula atual não escala e pode mascarar progresso. |
| 5. Deep link busca→meta | Feature | Médio | Médio | **P2 - Média** | Melhora a navegação, mas não bloqueia operação. |
| 6. Indicador temporal | Feature | Médio | Baixo | **P2 - Média** | Atraso em relação ao mercado, mas não crítico. |
| 7. Arquivar no card | Feature | Baixo | Baixo | **P3 - Baixa** | Inconsistência de UX, não bloqueia funcionalidade. |
| 8. Proteger buildGoalFields | Manutenção | Médio | Baixo | **P2 - Média** | Previne regressão futura. |

---

### 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 5.5 / 10**

O módulo Metas tem uma base sólida — CRUD funcional, quatro modos de progresso implementados, integração com tarefas, notas, planos e anexos, e deleção em cascata correta. No entanto, a ausência de `recordActivity` nas edições (P0), a impossibilidade de editar marcos (P1), a fórmula frágil de hábitos (P1), e a falta de deep link na busca (P2) revelam lacunas significativas de maturidade. O módulo **funciona**, mas não é **auditável** e carece de refinamentos de usabilidade esperados em um produto competitivo.

---

### Conflitos documentais (subsecao final)

1. **Comentário vs comportamento no tooltip de progresso** — O comentário em `goalSync.ts` (linhas 14-19) documenta corretamente que `computeGoalProgress` respeita `progressMode`. O tooltip em `GoalsView.tsx` (linhas 490-494) **ignora** `progressMode` e sempre mostra decomposição marcos+tarefas. O comportamento real do `computeGoalProgress` está correto, mas a UI não reflete isso.

2. **D2 (auditoria Rodada 2) documentado como corrigido, mas `buildGoalFields` ainda tem `progress: 0` como default** — O comentário D1 (linhas 213-217) diz que "ao editar, NÃO zerar o progresso derivado". A proteção existe via `existingGoal.progress`, mas o `progress: 0` no objeto base (linha 203) é uma bomba-relógio de manutenção: se a ordem do spread no `return { ...g, ...fields }` (linha 227) ou na criação (linha 240) mudar, o progresso é zerado. A correção D1 mitiga o sintoma, não a causa raiz.

3. **Fase 6.1 documenta "progresso considera milestones E tarefas vinculadas"** (linha 255-257) mas o tooltip (linha 490-494) **não** menciona hábitos, embora `computeGoalSync` os inclua no modo `milestones` (linha 56-58). Documentação e UI inconsistentes.

4. **`handleCreateGoalWithTasks` (useAIHandlers.ts) não usa `computeGoalProgress`** — Cria meta com `progress: 0` (linha 48) sem calcular progresso. Embora correto para criação, não há recálculo posterior. Se a IA cria metas com tarefas vinculadas, o progresso fica 0 até que o usuário toggle um milestone manualmente.

---

### Revalidacao Rodada 2

| Item | Status | Evidencia |
|------|--------|-----------|
| (1) computeGoalProgress IGNORA goal.progressMode | **RESOLVIDO** | `goalSync.ts` linhas 21-72: branches explícitos para 'manual', 'numeric', 'tasks', 'milestones'. |
| (2) buildGoalFields zera progress para modo padrao | **RESOLVIDO** | `GoalsView.tsx` linhas 213-217: preserva `existingGoal.progress` em modo milestones/tasks na edição. |
| (3) Milestones nao editaveis no modal | **PERSISTE** | `handleOpenEditModal` linha 181: `setMilestonesInput('')`. Modal de edição não carrega milestones. Sem rename/reorder. |
| (4) Formula de habit no progresso fragil | **PERSISTE** | `goalSync.ts` linha 57: `h.streak / (h.weeklyTarget \|\| 5) * 100`. streak vs weeklyTarget não escala. |
| (5) Toggle de status so no modal | **RESOLVIDO** | `GoalsView.tsx` linhas 520-546: pausar, reativar e concluir no card. (Arquivar ainda é modal-only.) |
| (6) Deep link de metas na busca nao existe | **PERSISTE** | `Header.tsx` linha 231: `handleResultClick('goals')` sem `goalId`. Task linha 227: passa `t.id`. |

---

# M08 - Habitos

**Auditoria senior — Rodada 2 (revalidacao dos 6 itens)**
**Arquivos auditados:** `src/components/HabitsView.tsx` (612 linhas, integral), `src/components/HabitHeatmap.tsx` (186), `src/data/streakUtils.ts` (126), `src/hooks/useDataHandlers.ts` (toggleHabitForDate), `src/types.ts` (Habit), `src/data/__tests__/streakUtils.test.ts`, mais `src/data/dateUtils.ts`, `src/data/repositories/core.repository.ts`, `supabase_migrations/fase_0_core_schema.sql`, `supabase_migrations/fase_10_2_habit_entries.sql` como evidencias de persistencia.

---

## 1. Funcao no produto/sistema

Modulo "Rastreador de Habitos Diarios e Semanais" do Organiza Hub: permite criar habitos (binarios ou com meta quantitativa declarada), marcar conclusao por dia na semana corrente, acompanhar streak (sequencia diaria/semanal), consistencia semanal (%), meta semanal, heatmap consolidado de todos os habitos e heatmap individual, vinculo opcional com metas (goalId, B4) e filtros por status (ativas/pausadas/arquivadas). Persistencia em Supabase via `core.repository.ts` (tabelas `habits` + `habit_entries`), apos refatoracao E11 (historico em tabela propria).

## 2. O que ja existe (evidencia direta, sem opiniao)

1. **Criacao de habito** com titulo, categoria, frequencia daily/weekly, meta de dias/semana (1-7), meta quantitativa opcional (targetPerDay+unit), dias de descanso (restDays, so Sab/Dom na UI) e meta vinculada (goalId). — `HabitsView.tsx:41-47, 97-117, 456-568`
2. **Grade semanal dinamica** (segunda a domingo ao redor de `new Date()`), com celulas clicaveis chamando `toggleHabitForDate(habit.id, day.dateStr)` sem nenhuma validacao de data futura. — `HabitsView.tsx:52-79, 280-305, 287`
3. **`toggleHabitForDate`** (useDataHandlers.ts:151-164): adiciona/remove a data em `history`, recalcula `streak = calculateStreak(nextHistory, todayStr, frequency, weeklyTarget, restDays)` e atualiza `bestStreak` via `Math.max` (linhas 161-162). `recordActivity` somente quando marca **hoje** pela 1a vez (linha 153-154).
4. **`calculateStreak`** (streakUtils.ts): diaria conta dias consecutivos terminando hoje **ou ontem** (folga de 1 dia incondicional, linhas 80-125); semanal conta semanas consecutivas que bateram `weeklyTarget`, com folga de 1 semana (linhas 30-77). `restDays` efetivo em 5 pontos: linha 28 (isRestDay), 45 (semanal pula descanso), 51 (effectiveTarget = max(1, weeklyTarget - restDays.length)), 85-89 (ancora = ultimo dia nao-descanso), 114-121 (skip de descansos nao marcados na sequencia).
5. **Heatmap consolidado** `habits.flatMap(h => h.history)` SEM filtro por habitStatus — `HabitsView.tsx:206-212`; heatmap individual `history={habit.history}` — `HabitsView.tsx:377-385`; intensidade = numero de conclusoes no dia (countCompletions) — `HabitHeatmap.tsx:74-76`.
6. **Filtro por status** aplicado apenas aos cards (linha 226: `filter(h => habitStatusFilter === 'all' || (h.habitStatus ?? 'active') === habitStatusFilter)`), com contagem no banner (linhas 215-222) e abas (190-201). Toggle pause/reativar/restaurar nos cards (347-363); **nenhum botao define 'archived'**.
7. **Consistencia semanal**: daily sempre compara com 7 dias; weekly com `weeklyTarget` — `HabitsView.tsx:129-137`; barra mostra `{completionsThisWeek} de {habit.weeklyTarget} ({consistency}%)` — linha 316.
8. **Exclusao** com ConfirmDialog; no confirm chama `prefs.clearHabitInsightsCache()` e remove do estado, SEM `recordActivity` — `HabitsView.tsx:595-609, 601-607`.
9. **Persistencia** (core.repository.ts): upsert de habits mapeia apenas `{id, user_id, name, category, streak, frequency, weekly_target, goal_id, updated_at}` (408-424); load mapeia `{id, title, category, streak, history(habit_entries), frequency, weeklyTarget, goalId}` (191-200). Tabela `habits` tem so as colunas `id, user_id, name, category, streak, history, frequency, weekly_target, created_at, updated_at` (fase_0_core_schema.sql:121-134); `habit_entries` so `user_id, habit_id, entry_date, created_at` (fase_10_2_habit_entries.sql:19-25).
10. **Testes** (streakUtils.test.ts): 8 casos diarios, 5 semanais, 3 restDays. Verificados manualmente contra o codigo: os 3 casos de restDays e a folga de 1 dia **refletem o comportamento real**.

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

### Revalidacao Rodada 2

1. **[PERSISTE] habitStatus sem efeito no heatmap consolidado.** `HabitsView.tsx:208` — `habits.flatMap(h => h.history)` mistura historico de ativos, pausados e arquivados. O filtro de status (linha 226) so atinge os cards; o "Mapa de Consistencia Consolidado (Todos os Habitos)" permanece identico ao pausar/arquivar. Pausar um habito deveria congelar sua contribuicao ao mapa consolidado. Impacto: metricas consolidadas nao refletem o estado real; o titulo "Todos os Habitos" engana.
2. **[PERSISTE] checkins — dead schema confirmado.** `types.ts:102` declara `checkins?: { date: string; value: number }[]`; grep em todo `src/` encontra **apenas essa declaracao** (nenhuma leitura/escrita/render). Nunca e criado no modal (HabitsView.tsx:101-113), nunca atualizado em `toggleHabitForDate`, nunca persistido (nem o upsert nem o load mapeiam; `habit_entries` nao tem coluna de valor). Campo morto integralmente.
3. **[RESOLVIDO (logica) / PERSISTE (persistencia)] restDays agora e respeitado no calculateStreak.** O bug da Rodada 1 foi corrigido: streakUtils.ts usa restDays em 5 pontos (28, 45, 51, 85-89, 114-121) e `toggleHabitForDate` o repassa (useDataHandlers.ts:160); testes cobrem (streakUtils.test.ts:83-105). **POREM** a correcao e apenas em memoria: `restDays` nao e gravado nem lido do banco (core.repository.ts:408-424/191-200; sem coluna em fase_0_core_schema.sql:121-134). Ao recarregar a pagina, os descansos somem e o streak volta a quebrar em sab/dom. Estado da Rodada 2: **parcial — logica ok, persistencia quebrada**.
4. **[PERSISTE] Marcacao de dias futuros sem validacao (streak inflavel).** `HabitsView.tsx:287` chama `toggleHabitForDate` para qualquer dia da semana gerada em `getWeekDays()` (52-77), que inclui os dias futuros da semana corrente; `toggleHabitForDate` (useDataHandlers.ts:151-164) nao guarda `dateStr > todayStr`. Consequencias: (a) consistencia semanal (linha 130) conta conclusoes futuras; (b) streak semanal (streakUtils.ts:40-53) conta conclusoes futuras da semana como batidas; (c) heatmap pinta dias futuros. Um usuario pode marcar a semana inteira na segunda-feira. Pior caso: streak diario nao e afetado (o loop anda para tras a partir de hoje), mas weekly sim.
5. **[PERSISTE] Streak nao recomputado na virada do dia (meia-noite).** `calculateStreak` e chamado SOMENTE dentro de `toggleHabitForDate` (grep: unica chamada de producao em useDataHandlers.ts:160). Nao ha recompute no mount nem timer/efeito de virada de dia. `getWeekDays()` e computado uma vez por render (HabitsView.tsx:79) e `todayLocalStr()` so na render. App aberto a meia-noite: grade semanal, "Hoje", consistencia e streak exibido (valor armazenado) ficam congelados ate um clique. Como o streak armazenado reflete a ultima interacao, um habito nao tocado ha 3 dias mostra streak antigo (a folga de 1 dia mitiga, mas nao atualiza o numero exibido).
6. **[RESOLVIDO em memoria / PERSISTE na persistencia] bestStreak atualizado em toggleHabitForDate, mas perdido no reload.** useDataHandlers.ts:161-162 — `bestStreak = Math.max(streak, h.bestStreak ?? h.streak ?? 0)` e a condicional preserva o maior. Logica correta. **POREM** `bestStreak` nao esta no upsert (408-424) nem no load (191-200) e nao ha coluna na tabela (fase_0_core_schema.sql:121-134): o recorde historico zera a cada refresh (cai para o streak atual via fallback `?? h.streak`). O campo e decorativo entre sessoes.

### Novos achados

7. **[ERRO] Perda silenciosa de TODOS os campos opcionais na persistencia — o mais grave do modulo.** O mapeamento Supabase dropa `bestStreak`, `habitStatus`, `targetPerDay`, `unit`, `restDays` e `checkins` nos dois sentidos (upsert 408-424; load 191-200) e a tabela `habits` nao tem colunas para eles (fase_0_core_schema.sql:121-134). Consequencias reais: **pausar um habito e recarregar a pagina reverte para ativo**; dias de descanso configurados somem; meta quantitativa e unidade somem. A feature de pausar (adicionada em Fase 6.9, types.ts:93-95) e usavel apenas dentro da sessao. Isso e distinto do item 3/6: e a causa raiz comum.
8. **[ATRAS-DO-MERCADO] Sem edicao de habito.** Nao ha fluxo de edicao (titulo, categoria, frequencia, meta, restDays, goalId) apos a criacao — so criar/excluir/pausar. O modal (419-588) so cria. Usuario que errou a meta quantitativa precisa excluir e recriar, perdendo historico.
9. **[ATRAS-DO-MERCADO] targetPerDay/unit coletados mas nunca exibidos nem usados.** Coletados no modal (HabitsView.tsx:45-46, 504-518) e guardados (110-111), mas o card nao os renderiza (272-274 so mostra `weeklyTarget`x/sem) e nenhuma logica consome (grep so encontra types.ts + HabitsView.tsx). O rodape do modal promete "8 copos/dia" (547), mas a UI nunca mostra progresso quantitativo; o habito continua binario na pratica.
10. **[ERRO] Inconsistencia visual na barra semanal de habitos diarios.** `getWeeklyConsistency` (129-137) calcula daily contra **7** dias; a barra (316) exibe `completionsThisWeek de habit.weeklyTarget` — ex.: 3 feitos, meta 5 → "3 de 5 (43%)", sendo 43% = 3/7. Denominador (5) contradiz o percentual (base 7). Tambem ignora `restDays` (meta efetiva deveria ser 7 - restDays).
11. **[ERRO menor] Sem validacao cruzada restDays x weeklyTarget na criacao.** E possivel criar daily com restDays=[0,6] e weeklyTarget=7 (semanal com meta 7 e 2 descansos → effectiveTarget=5, ok) — nao quebra, mas a UI nao informa a meta efetiva.
12. **[ATRAS-DO-MERCADO] 'archived' inalcançavel pela UI.** Os botoes (347-363) so alternam active/paused/restore; nenhum fluxo define `habitStatus: 'archived'` (o filtro "Arquivadas" em 190-201 nunca lista nada, e a persistencia nem guardaria o status). Codigo morto no ramo `archived` (botao "Restaurar", 357-362).
13. **[ATRAS-DO-MERCADO] Sem lembretes/notificacoes de habito** (Habitica/TickTick/Streaks enviam push/notificacao diaria). Existe `streakRiskAlert` em NotificationPreferences (types.ts:401) e um `prefs.clearHabitInsightsCache()` na exclusao, mas nada de lembrete no modulo.
14. **[INCOMPLETO] recordActivity ausente na edicao de habitos.** So ha log de `completed` (useDataHandlers.ts:154) e `created` via IA (useAIHandlers.ts:168). Excluir (HabitsView.tsx:601-607), pausar e reativar (347-363) nao gravam atividade — inconsistente com tasks, que logam created/completed/deleted/status_changed (useDataHandlers.ts:98-107, 147, 215, 225).
15. **[ERRO menor] cegueira temporal: `weekStartsOn` ignorado.** `prefs.getWeekStartsOn()` existe (preferences.repository.ts:133, default 1) e e exportado no backup (useDataHandlers.ts:255), mas `getWeekDays` (HabitsView.tsx:56), o heatmap (HabitHeatmap.tsx:25) e o streak semanal (streakUtils.ts:34) forcam segunda-feira. Usuario com preferencia de domingo ve semana incorreta no modulo de habitos.
16. **[INCOMPLETO] Acessibilidade.** Celulas do heatmap sao `<div>` com apenas `title`/popover hover, sem `role`, `tabIndex` ou foco (HabitHeatmap.tsx:164-176); grade da semana e `<button>` sem `aria-pressed`/`aria-label` (HabitsView.tsx:284-303); botoes de pause/delete so tem `title` (350-370). Leitor de tela nao percebe estado marcado/nao marcado.
17. **[INCOMPLETO] Titulo enganoso no heatmap individual.** "Mapa de Consistencia Anual" (HabitsView.tsx:382) mas renderiza 18 semanas / 126 dias (~4,2 meses) (HabitHeatmap.tsx:20-31).
18. **[TESTE OK] Regra de streak: teste reflete o comportamento real.** Verifiquei os 3 casos restDays e a folga de 1 dia contra o codigo — batem. Pontos de atencao: (a) a folga de 1 dia e **incondicional** (nao ha config por habito, como "allow breaks" do Streaks iOS); (b) os testes NAO cobrem historico com dias futuros (bug do item 4), nem habitos com habitStatus pausado/arquivado.

## 4. Comparacao com o padrao do mercado (Habitica, TickTick, Streaks iOS)

| Aspecto | Organiza Hub (M08) | Habitica | TickTick | Streaks iOS |
|---|---|---|---|---|
| Edicao de habito apos criacao | Ausente (item 8) | Completa (titulo, dificuldade, reset) | Completa | Completa |
| Meta quantitativa (valor/dia) | Campo morto (item 9) | N/A (dificuldade/recompensa) | Contadores por dia com valor | N/A (binario) |
| Dias de descanso / folga | So S/D na UI, logica ok, nao persiste (itens 3/7) | Config por habito | Config por habito | "Allow breaks" por habito |
| Streak com folga | 1 dia incondicional (streakUtils.ts:11-12) | Quebra imediata (padrao) | Quebra imediata | Quebra, salvo config |
| Lembretes/notificacoes | Ausente (item 13) | Dailies + push | Push por horario | Push por horario |
| Heatmap/visualizacao | 18 semanas, grid semanal | Grade diaria de Dailies | Heatmap anual estilo GitHub | Heatmap de aneis |
| Filtro status (pausado/arquivado) | Presente nos cards, ausente no consolidado (item 1) | Arquivamento real de habito | Pasta de concluidos | N/A |
| Recorde (best streak) | Corrigido em memoria, perdido no reload (item 6) | Best streak persistido | Persistido | Persistido |
| Acessibilidade heatmap | Divis sem role (item 16) | Semantica de lista | Celulas com title | VoiceOver labels |

O modulo fica abaixo do padrao em edicao, persistencia de config, lembretes e acessibilidade; o conceito de restDays corrigido na logica (item 3) e o melhor diferencial, mas nao sobrevive a um refresh.

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Persistencia de campos opcionais (bestStreak, habitStatus, targetPerDay, unit, restDays) | Erro (perda de dados) | Pausa/descanso/meta quantitativa revertem a cada reload; quebra a confianca no modulo |
| heatmap consolidado ignora habitStatus | Erro | Pausado/arquivado continuam pintando o mapa "de todos"; metrica nao reflete estado |
| checkins (valor/dia) — dead schema | Erro | Campo prometido no tipo sem qualquer efeito; dívida de schema |
| Marcacao de dias futuros sem guarda | Erro (integralidade) | Streak semanal e consistencia semanal inflaveis |
| Streak estatico a meia-noite / sem recompute | Erro | Numero exibido fica congelado; virada de dia nao atualiza |
| Sem edicao de habito | Atras-do-mercado | Usuario nao corrige meta/titulo sem perder historico |
| Meta quantitativa nao exibida nem usada | Atras-do-mercado | Feature "A2" prometida nao entrega progresso |
| Sem lembretes/notificacoes | Atras-do-mercado | Habito e o caso de uso que mais depende de lembrete diario |
| Archived inalcançavel na UI | Incompleto | Filtro "Arquivadas" e codigo de restore mortos |
| recordActivity ausente em pause/exclusao | Incompleto | Trilha de auditoria do modulo incompleta vs tasks |
| Acessibilidade heatmap/grade | Incompleto | Sem role/foco/aria-pressed; leitor de tela nao entende |
| weekStartsOn ignorado | Erro menor | Preferencia existente nao vale para habitos |
| Barra semanal "X de meta (%)" inconsistente (base 7) | Erro menor | "3 de 5 (43%)" confunde o usuario |
| Heatmap "Anual" com 18 semanas | Incompleto | Titulo nao corresponde ao render |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Persistir os campos opcionais de Habit no Supabase** (critico, resolve itens 3/6/7): migration adicionando colunas `best_streak integer`, `habit_status text DEFAULT 'active'`, `rest_days jsonb DEFAULT '[]'`, `target_per_day integer`, `unit text` (e, se for manter o conceito, `checkins jsonb` ou coluna `value` em `habit_entries`) a `habits`; espelhar nos mapeamentos de upsert (core.repository.ts:408-424) e load (191-200).
2. **Filtrar o heatmap consolidado por habitStatus** (item 1): `habits.filter(h => (h.habitStatus ?? 'active') === 'active').flatMap(h => h.history)` na linha 208, com tooltip indicando o filtro aplicado.
3. **Bloquear marcacao de dias futuros** (item 4): em `toggleHabitForDate` (useDataHandlers.ts:151), retornar cedo se `dateStr > todayStr`; na UI, desabilitar/estilizar celulas futuras (HabitsView.tsx:280-305) — Streaks iOS nem renderiza dias futuros.
4. **Recompute de streak e semana na virada do dia** (item 5): no App/HabitsView, um efeito com timer para a proxima meia-noite (ou `setInterval` de 1 min comparando `todayLocalStr()`) que re-renderize; opcionalmente recalcular `streak` de todos os habitos no mount via `calculateStreak(history, todayLocalStr(), ...)`.
5. **Implementar edicao de habito** (item 8): reutilizar o modal de criacao pre-populado (HabitsView.tsx:419-588) com PUT no estado; preserva historico.
6. **Exibir e usar a meta quantitativa** (item 9): no card, mostrar "3/8 copos hoje" com progresso; no clique da grade, para habito com `targetPerDay`, abrir mini-prompt de valor em vez de toggle binario (requer decidir o schema: `checkins` existente ou coluna em `habit_entries`).
7. **Calcular consistencia semanal com meta efetiva** (item 10): `target = Math.max(1, 7 - (habit.restDays?.length ?? 0))` para daily (e `weeklyTarget - restDays.length` para weekly), alinhando denominador da barra e percentual; mesma base que streakUtils.ts:51.
8. **Logar recordActivity em todas as acoes de habito** (item 14): 'paused'/'status_changed' ao pausar/reativar (HabitsView.tsx:347-363), 'deleted' no confirm (601-607), com acesso ao `recordActivity` ja existente.
9. **Expor archived na UI** (item 12): botao "Arquivar" alem de pausar; torna o filtro e o botao "Restaurar" funcionais.
10. **Respeitar weekStartsOn** (item 15): usar `prefs.getWeekStartsOn()` em `getWeekDays`, `HabitHeatmap` e na logica semanal de streakUtils (parametrizar dia de inicio da semana).
11. **Acessibilidade** (item 16): transformar celulas do heatmap em `<button>` (ou div com `role="gridcell"` + `tabIndex`), `aria-pressed`/`aria-label="Segunda 27/07: feito"` nas celulas da grade, `aria-label` nos botoes de pause/delete.
12. **Corrigir titulo do heatmap** (item 17): "Mapa de Consistência (18 semanas)" ou estender para 52 semanas.

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Persistir campos opcionais (bestStreak, habitStatus, restDays, targetPerDay, unit) | Correcao (dados) | Alto | Medio | P0 | Perda silenciosa de config e recorde a cada reload; base de todos os itens 3/6 |
| Bloquear dias futuros em toggleHabitForDate | Correcao (integralidade) | Alto | Baixo | P0 | Streak semanal e consistencia inflaveis; correcao de 2 linhas |
| Filtrar habitStatus no heatmap consolidado | Correcao (logica) | Medio | Baixo | P1 | Metrica consolidada enganosa com pausados/arquivados |
| Recompute de streak/semana na virada do dia | Correcao (cegueira temporal) | Medio | Baixo | P1 | Numeros congelados com app aberto a meia-noite |
| Consistencia semanal com meta efetiva (restDays) e denominador correto | Correcao (UI/logica) | Medio | Baixo | P1 | Barra "3 de 5 (43%)" contraditoria; confunde metas |
| recordActivity em pause/exclusao/reativar | Correcao (auditoria) | Baixo | Baixo | P2 | Trilha do modulo incompleta vs tasks |
| Edicao de habito | Funcionalidade | Alto | Medio | P2 | Padrao de mercado; evita recriacao com perda de historico |
| Exibir/usar meta quantitativa (checkins) | Funcionalidade | Medio | Medio | P2 | Fecha o dead schema A2 prometido |
| Lembretes/notificacoes de habito | Funcionalidade | Medio | Alto | P3 | Diferencial de mercado; exige infra de notificacao |
| Archived na UI | Funcionalidade | Baixo | Baixo | P3 | Filtro morto atualmente |
| weekStartsOn no modulo | Correcao (consistencia) | Baixo | Baixo | P3 | Preferencia existente ignorada |
| Acessibilidade (role/aria) | Qualidade | Medio | Medio | P3 | Sem leitura por screen reader |
| Titulo heatmap (18 semanas) | Correcao (UI) | Baixo | Trivial | P3 | Cosmetico |

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 4,5/10**

O nucleo do modulo (grade semanal, streak com folga e restDays na logica, heatmaps, filtros de status, vinculo com metas) funciona e os testes de streak refletem o comportamento real, mas o modulo e minado por tres falhas estruturais: (1) persistencia que dropa silenciosamente todos os campos opcionais — pausa, descansos, recorde e meta quantitativa nao sobrevivem a um reload; (2) integridade temporal ausente — dias futuros podem ser marcados e o streak nunca e recomputado na virada do dia; (3) features declaradas mas mortas — `checkins` e targetPerDay/unit existem no tipo e no modal sem nenhum efeito na UI ou na logica — o que o deixa no limite inferior do padrao de mercado (Habitica/TickTick/Streaks) em edicao, lembretes e acessibilidade.

### Conflitos documentais (subsecao final)

1. **Comentario vs comportamento — folga de streak:** docstring de streakUtils.ts:10-12 diz "uma folga de um dia, pra nao zerar so porque ainda nao passou o dia", mas o codigo aplica a folga de forma incondicional para TODO habito diario (linhas 95-106), sem configuracao por habito; nao e bug, mas a doc nao menciona que a folga vale sempre.
2. **Doc "meta quantitativa" vs realidade:** types.ts:96-102 e o rodape do modal (HabitsView.tsx:547, "8 copos/dia") prometem habito quantitativo; na pratica o toggle continua binario e o valor nunca e exibido (item 9). Documentacao (A2) nao corresponde ao codigo.
3. **Doc "Anual" vs 18 semanas:** HabitsView.tsx:382 rotula "Mapa de Consistência Anual" para um heatmap de 126 dias (~4,2 meses) (HabitHeatmap.tsx:20-31).
4. **Comment D3 em streakUtils.ts:114-121 vs comportamento:** o comentario diz "se o dia seguinte (o que acabamos de pular) é descanso", mas a condicao checa `isRestDay(currentCheck) || isRestDay(currentCheck + 1 dia)` — inclui tambem o dia atual; o comportamento (ignorar descansos nao marcados) esta correto e testado, mas a doc esta imprecisa.
5. **"Todos os Habitos" vs filtro:** titulo do heatmap consolidado (HabitsView.tsx:209) diz "Todos os Habitos" mesmo quando o filtro de status esta ativo nos cards (item 1) — conflito entre UI (filtro) e metrica (sem filtro).
6. **E11/backfill:** fase_10_2_habit_entries.sql:14-17 documenta que `habits.history` fica congelada, mas `core.repository.ts:196` ainda faz fallback `(Array.isArray(h.history) ? h.history : [])` e o upsert continua gravando `streak` sem recomputar no save — comportamento transicional nao documentado como tal.
7. **Informacao insuficiente:** nao ha schema SQL/documentacao que indique intencao de colunas para `best_streak`, `habit_status`, `rest_days`, `target_per_day`, `unit` ou `checkins` (grep nas migracoes: zero ocorrencias); sem isso, nao e possivel distinguir "feature planejada e nao concluida" de "schema abandonado" — registro como dead schema por ausencia total de uso.

---

---

# M09 - Planejamento diario e Planos

> Auditoria Rodada 2 — verificação item a item no código atual (branch/workspace
> `C:\Users\malj\App\produtividade`). Toda afirmação cita arquivo:linha.
> Nada de código-fonte foi alterado.

---

### 1. Funcao no produto/sistema

O modulo M09 agrupa duas areas complementares do Organiza Hub, ambas acessiveis
pela aba lateral `planning` (tabs internas) e a area `plans`:

1. **Planejamento diario** — "intencao executiva do dia" (mainFocus), ate 3
   prioridades inegociaveis (texto livre ou link para tarefa via `taskId`),
   anotacoes rapidas, hidratacao (0-8 copos) e mood — `DailyPlanningSection.tsx`.
   A partir do foco salvo, `DailyTimeBlockView.tsx` oferece time blocking em
   timeline de 06h-22h. `PlanningHeatmap.tsx` + `WellbeingTrends.tsx` mostram
   consistencia de planejamento (18 semanas) e bem-estar.
2. **Planos** — CRUD de planos estrategicos (cards) com categoria, prazo,
   status, meta vinculada (`goalId`), datas de inicio/alvo e milestones
   (`PlansSection.tsx`). `PlanReviewReminder.tsx` sugere revisao de planos
   ativos ha 90+ dias.

Persistencia real em Supabase (tabelas `planning` e `plans` via
`core.repository.ts`), com fetch inicial, save debounced 1.5s + retry/backoff e
`beforeunload` guard (`useAppData.ts`). `recentPlanningEntries` (14 dias)
alimenta heatmap e tendencias.

---

### 2. O que ja existe (evidencia direta, sem opiniao)

**Orquestracao / rotas**
- `PlanningView.tsx:38-49` — recebe `planning`, `setPlanning`, `tasks`, `plans`,
  `setPlans`, `goals`, `recentPlanningEntries`, `reviews`, `initialTab`.
- `AppRouter.tsx:278-291` (`case 'planning'`) e `317-328` (`case 'plans'`)
  passam `setPlans={setPlans}` nas duas rotas — **item 6 revalidado: RESOLVIDO**.
- `PlanningView.tsx:128-148` — `DailyTimeBlockView` so renderiza quando
  `planning.mainFocus.trim()` existe; `onAddTimeSlot`/`onRemoveTimeSlot`
  atualizam `priorities[i].timeSlot`.

**Formulario diario (`DailyPlanningSection.tsx`, 635 linhas)**
- `53-54` — `hasPlanningForToday` calculado por conteudo
  (`mainFocus.trim() || prioridades com texto`), NAO pela data.
- `56-65` — `useEffect([planning])` re-sincroniza todos os campos do form a cada
  mudanca do objeto `planning` (inclusive `setIsEditing(false)` quando ha
  conteudo).
- `67` — `pendingTasks = tasks.filter(t => t.status !== 'completed').slice(0, 50)`
  alimenta o `<select>` de vinculo de tarefa.
- `69-76` — `handleLinkTask` grava `{ text: task.title, taskId }` ou limpa o link.
- `78-133` — `handleGenerateSuggestion`: `setTimeout(..., 800)` + heuristicas
  locais (atrasadas, planos ativos, metas urgentes, tarefas de hoje) — **sem
  chamada a nenhum provider/LLM**.
- `135-150` — `handleSave` monta prioridades com
  `.map(p => ({ text: p.text.trim(), taskId: p.taskId }))` — **descartando
  `timeSlot` e `completed`**; preserva `waterIntake` e `mood` do estado.
- `152-159` — agua e mood gravam direto via `setPlanning` (nao passam pelo
  `handleSave`); nota de rodape `623-630` avisa que "agua e humor sao salvos
  instantaneamente" e o resto so ao clicar Salvar.
- `170-222` — empty state "Assistente Virtual Organiza" com botao
  "Gerar sugestao com IA"; `211-218` mostra contadores de tarefas/planos/metas.
- `224-346` — dashboard de leitura: foco + 3 prioridades (com badge
  Concluida/Em andamento se `taskId` resolve), anotacoes, mood, copos de agua.
- `348-634` — formulario de edicao + template (salvar/renomear/aplicar/excluir
  via `usePlanningTemplates`).

**Time blocking (`DailyTimeBlockView.tsx`)**
- `16` — `HOUR_SLOTS = 6..22`; `30-31` — blocos = prioridades com `timeSlot`.
- `62-65` — agrupa por hora de `p.timeSlot`; `90` — `linkedTask` se `taskId`
  resolve; `126-142` — lista "ainda nao alocadas" com `<select>` de hora.

**Planos (`PlansSection.tsx`)**
- `62-83` — submit cria/edita com `{ title, description, category, duration,
  status, goalId, startDate, targetDate, milestones }`; `createdAt` ISO.
- `85-96` — milestones com toggle/remove; `98-100` — delete com `ConfirmDialog`.
- `160-165` — `goalId` exibe titulo da meta ou fallback "Meta removida".

**Lembrete de revisao (`PlanReviewReminder.tsx`)**
- `19-23` — `daysSince` agora normaliza: `dateStr.includes('T') ?
  dateStr.slice(0,10) : dateStr + 'T12:00:00'`. `Plan.createdAt` e ISO completo
  (`PlansSection.tsx:78`, `core.repository.ts:241`) — contem 'T', entao o slice
  aplica e a data valida. **item 2 revalidado: RESOLVIDO (fix T6)**.

**Heatmap (`PlanningHeatmap.tsx`)**
- `13-22` — 126 dias (18 semanas) gerados com `toLocaleDateString('sv-SE')`.
- `47-69` — `plannedSet` de `plannedDates`; pct e streak contados dos mesmos
  126 dias. Dados: `recentPlanningEntries` vem de `fetchRecentPlanningEntries(
  user, 14)` (`useAppData.ts:134`) — **janela de 14 dias** alimentando grid de
  126.

**Templates (`usePlanningTemplates.ts`)**
- `8-21` — `STORAGE_KEY = 'orga_planning_templates'` (localStorage), sem userId;
  load/save direto em localStorage. **item 5 revalidado: PERSISTE**.

**Persistencia (`core.repository.ts`)**
- `202-218` — planning: busca `entry_date === hoje`, **fallback para o ultimo
  registro disponivel** (`planningData[planningData.length - 1]`).
- `232-242` — mapping de plans NAO le `milestones`, `startDate`, `targetDate`.
- `474-499` — save planning: upsert por `entry_date` + `user_id`, content JSON
  com `{ mainFocus, priorities, quickNotes, waterIntake, mood }` — **preserva
  `timeSlot`/`taskId` dentro de `priorities`**.
- `527-556` — save plans: content JSON so com `{ description, category, duration,
  status, goalId }` — **NAO persiste `startDate`, `targetDate`, `milestones`**.
- `310-311, 530-533` — cleanup de `goalId` orfao em tasks/habits/plans/notes;
  **nenhum cleanup de `priority.taskId`**.
- `622-647` — `fetchRecentPlanningEntries` retorna `date/waterIntake/mood`.

**Datas (`dateUtils.ts`)**
- `19-25` — `todayLocalStr()` (local, corrige bug UTC). `48-67` —
  `isoToLocalDateStr`/`normalizeDueDate`. Testes: `src/data/__tests__/
  dateUtils.test.ts`. Os componentes de planning NAO usam `todayLocalStr()`
  (usam `new Date().toLocaleDateString('sv-SE')` — DailyPlanningSection.tsx:81,
  136, 211; DailyTimeBlockView.tsx:24; PlanningHeatmap.tsx:19,26,57).

**Delete de tarefa (`useDataHandlers.ts`)**
- `218-228` — `handleDeleteTask` remove de `tasks`, desvincula notas, faz undo
  toast; **nao toca em `planning.priorities[].taskId` nem em
  `reviews.focusNextWeek[].taskId`**. **item 4 revalidado: PERSISTE**.

**Codigo morto**
- `PlansViewComponent.tsx` (356 linhas) — duplicata antiga do PlansSection, sem
  milestones/datas; grep por importacao nao retorna nenhum consumidor.

---

### 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **"Gerar sugestao com IA" e heuristica local, nao IA (rotulo enganoso).**
   `DailyPlanningSection.tsx:78-133` — o handler so faz `setTimeout` + regras
   deterministicas (`overdueTasks >= 2`, `activePlans`, `urgentMetas`,
   `todayTasks`). O rotulo do botao (`197-201`), o texto de loading
   ("Analisando tarefas e planos...") e o empty state "Assistente Virtual
   Organiza" (`179-186`) vendem IA que nao existe. O produto JA tem providers
   reais (AIChat/AIHub) — a sugestao poderia ser delegada a eles. Impacto:
   confianca do usuario e valor percebido do modulo; risco de reputacao.

2. **Data loss real: milestones/startDate/targetDate de planos nunca chegam ao
   banco.** `PlansSection.tsx:65-71` envia os campos; `core.repository.ts:538-544`
   grava apenas `description/category/duration/status/goalId`; `core.repository
   .ts:232-242` tambem nao le esses campos no fetch. Resultado: ao recarregar,
   milestones (FASE 2.1), progresso de etapas e janela de datas somem — o card
   mostra "Concluido" como status mas sem marcos. Impacto: feature aparente
   (UI) sem persistencia; progresso calculado descartado.

3. **`handleSave` apaga `timeSlot` e `completed` das prioridades.**
   `DailyPlanningSection.tsx:140-142` — `.map(p => ({ text, taskId }))` derruba
   os campos que `DailyTimeBlockView.tsx` e `PriorityItem.completed` usam. Como
   o time blocking so e editado na timeline e o planning so e gravado via
   `handleSave` quando o usuario edita o form, qualquer ajuste no form limpa os
   horarios alocados. O upsert do banco (`core.repository.ts:490-496`) guarda
   o que vier no estado, mas o estado ja chega sem `timeSlot`. Impacto: recurso
   de time blocking "some" sem aviso.

4. **`planning.date` nunca e comparado com hoje — foco de ontem mostrado como
   de hoje (titulo desonesto).** `core.repository.ts:206-208` faz fallback para
   o ultimo registro quando nao ha entrada de hoje; `DailyPlanningSection.tsx:53`
   calcula `hasPlanningForToday` so por conteudo; a UI nunca exibe `planning.date`
   nem checa `planning.date === todayLocalStr()`. O dashboard (`236-238`) mostra
   "Intencao Executiva do Dia" com conteudo de ontem. **item 3 revalidado:
   PERSISTE.**

5. **Orfao de `taskId` em prioridades apos excluir tarefa (link morto, sem
   cascade).** `handleDeleteTask` (`useDataHandlers.ts:218-228`) nao limpa
   `planning.priorities[].taskId`; `core.repository.ts` tambem nao (so ha
   cleanup de goalId). Em `DailyPlanningSection.tsx:257-258` o link morto vira
   `linkedTask = null` — renderiza o texto sem badge, silenciosamente. O mesmo
   vale para `reviews.focusNextWeek`. **item 4 revalidado: PERSISTE.**

6. **`useEffect([planning])` apaga edicao nao salva do form.** Ao clicar num
   copo de agua ou num mood durante a edicao (`handleWaterChange`/`handleMoodSelect`
   fazem `setPlanning`), o objeto `planning` muda → `DailyPlanningSection.tsx:56-65`
   roda e reseta `mainFocus/p1/p2/p3/quickNotes` a partir do estado antigo do
   planning — texto digitado e perdido. O rodape ate avisa para "clicar em
   Salvar", mas a propria acao instantanea (agua/mood) destrói a edicao.

7. **Janela de dados do heatmap inconsistente (14 dias vs 126).**
   `PlanningHeatmap.tsx:13-22` desenha 18 semanas; `useAppData.ts:134` busca
   so 14 dias de `recentPlanningEntries`. O heatmap subestima drasticamente a
   consistencia real (celulas antigas nunca preenchidas, mesmo com historico
   maior no banco — `fetchRecentPlanningEntries` filtra por `entry_date >=
   since-14d`, `core.repository.ts:626-635`). O streak de 366 iteracoes
   (`PlanningHeatmap.tsx:59`) tambem opera sobre o mesmo conjunto limitado.

8. **Templates por usuario no mesmo dispositivo (sem userId).**
   `usePlanningTemplates.ts:8-21` — localStorage com chave global
   `orga_planning_templates`; usuarios diferentes da mesma maquina veem os
   mesmos templates, e nada e sincronizado com Supabase. **item 5 revalidado:
   PERSISTE.** (Contraste: `task_templates` tem tabela por user.)

9. **Codigo morto duplicado: `PlansViewComponent.tsx`.** Nenhum import; versao
   mais pobre (sem milestones/datas) que so aumenta superficie de manutencao e
   confusao de auditoria.

10. **Acessibilidade parcial.** Botoes icone-only com `title` (nao `aria-label`);
    tabs (`PlanningView.tsx:68-100`) sem `role="tab"`/`aria-selected`; copos de
    agua (`DailyPlanningSection.tsx:319-339`) sao `<button>` sem `aria-label`
    (so numero visivel); heatmap usa `title` no `div` (`PlanningHeatmap.tsx:108`)
    — invisivel para teclado/leitor. Nao ha foco gerenciado nos modais de
    `PlansSection.tsx` (focus trap ausente).

11. **`suggestedByAI` e estado morto.** Setado true em `129`, false em `204`,
    nunca lido para render. Indicador de feature incompleta.

12. **Fuso/hora: `T12:00:00` residual.** Restante apenas onde e seguro
    (datas YYYY-MM-DD de inputs de date: `PlansSection.tsx:171,173`); o fix
    T6 cobriu o `PlanReviewReminder`. `daysSince` usa `new Date('YYYY-MM-DD')`
    (meia-noite UTC) vs `new Date()` local — borda de meia-noite pode variar 1
    dia, agora sem NaN. Ressalva menor.

---

### 4. Comparacao com o padrao do mercado (Sunsama, Motion, Todoist)

| Capabilidade | Organiza Hub (M09) | Sunsama | Motion | Todoist |
|---|---|---|---|---|
| Intencao/foco diario unico | Sim (mainFocus) | Sim (Daily Focus) | Auto | Parcial (prioridade) |
| 3 prioridades com link a tarefa | Sim (`taskId`) | Parcial | Nao | Sim (prioridade P1/P2) |
| Time blocking visual | Basico (select de hora por prioridade; sem drag) | Avancado (drag, calendar sync, duracao) | Auto-scheduling completo | Nao |
| Sugestao "IA" | **Fake (heuristica local + setTimeout)** | IA (replan) | IA real (auto-remarca) | NLP de entrada |
| Revisao diaria/semanal | Diaria (form) + weekly review (outro modulo) | Diaria end-of-day ritual | Nao | Parcial (Karma) |
| Planos/projetos com milestones | Sim na UI (nao persistido — ver #3.2) | Sim | Sim | Sim (subtasks) |
| Templates | Sim (localStorage, sem userId) | Parcial | Parcial | Sim (sync/cloud) |
| Consistencia/streak | Heatmap 126d (dados 14d — #3.7) | Nao | Nao | Sim (Streaks) |
| Calendario integrado | Tab separada (`calendar`) com Google sync | Nativo | Nativo | Integracao |
| Multi-usuario/sync | Supabase (planos/planning sim; templates nao) | Cloud | Cloud | Cloud |

Leitura: no eixo "ritual diario consciente" o modulo compete com Sunsama (foco +
3 prioridades + bem-estar); no eixo "IA/auto-scheduling" esta anos-luz atras de
Motion (e ainda rotula heuristica como IA); no eixo "planos" fica entre Todoist
e Sunsama, mas com perda de dados que nenhum deles tem.

---

### 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Sugestao diaria com IA real | Errado (fake AI) | Rotulo enganoso quebra confianca; providers ja existem no app |
| Persistencia de milestones/datas de planos | Errado (data loss) | Trabalho do usuario some no reload |
| `timeSlot`/`completed` preservados no save do form | Errado (data loss) | Time blocking alocado e apagado ao editar o form |
| Checagem `planning.date === hoje` + exibicao da data | Incompleto | Ontem aparece como hoje; sem contexto temporal |
| Cleanup de `taskId` orfao (cascade ao deletar tarefa) | Incompleto | Links mortos silenciosos; semelhante ao cleanup de goalId |
| Templates por usuario e sincronizados | Atras-do-mercado | Todos os concorrentes sincronizam templates na conta |
| Time blocking com drag & drop / duracao / conflito | Atras-do-mercado | Sunsama/Motion fazem scheduling de verdade |
| Auto-scheduling e re-planejamento automatico | Atras-do-mercado | Diferencial Motion; ausente |
| Heatmap com janela de dados correta (126d) | Incompleto | Metrica de consistencia subestimada |
| Navegacao por historico de dias (planejar ontem/amanha) | Atras-do-mercado | Só "hoje" e editavel; sem retrospectiva |
| Plan templates (tipo `PlanTemplate` existe em types.ts:321-329, sem uso) | Atras-do-mercado | Tipo declarado, feature nao entregue |
| Acessibilidade (aria, focus trap, tabs) | Incompleto | Barreira para leitores de tela/teclado |

---

### 6. Melhorias recomendadas (lista numerada concreta)

1. **Trocar o rotulo**: renomear para "Gerar sugestao" ou delegar a um provider
   real (AIChat/AIHub ja existem). Se mantiver heuristica, remover "IA" e
   "Assistente Virtual Organiza" do empty state; ou adicionar chamada real com
   fallback heuristico e badgetransparente "sugestao local".
2. **Persistir planos por completo**: incluir `startDate/targetDate/milestones`
   no content JSON do upsert (`core.repository.ts:538-544`) e no mapping de
   fetch (`:232-242`); migration/backfill para planos existentes.
3. **Preservar campos no save do form**: em `DailyPlanningSection.tsx:140-142`,
   propagar `timeSlot` e `completed` dos estados p1/p2/p3 (ou buscar da versao
   anterior de `planning.priorities` por indice).
4. **Guardar/rotular a data**: comparar `planning.date` com `todayLocalStr()`;
   se divergir, mostrar banner "planejamento de {data}" e exigir confirmacao
   para sobrescrever; exibir a data no dashboard de leitura.
5. **Cascade de `taskId`**: em `handleDeleteTask` (`useDataHandlers.ts:218-228`)
   limpar `planning.priorities` e `reviews.focusNextWeek`; ou reusar a mesma
   estrategia de `validTaskIds` usada para goalId em `core.repository.ts`.
6. **Quebrar o `useEffect([planning])`**: separar sync inicial (mount/planning.id)
   de mudancas de agua/mood; nao resetar campos de texto enquanto `isEditing`.
7. **Alinhar janela de dados**: `fetchRecentPlanningEntries(user, 126)` ou
   parametrizar o heatmap pela janela real; ajustar streak ao mesmo conjunto.
8. **Escopar templates por userId** (`orga_planning_templates:{userId}`) e
   considerar migrar para tabela Supabase (como `task_templates`).
9. **Remover `PlansViewComponent.tsx`** (codigo morto) ou manter uma unica
   implementacao com milestones/datas.
10. **Acessibilidade**: `aria-label` nos botoes icone-only, `role="tab"` +
    `aria-selected` nas tabs, `aria-label` nos copos de agua, focus trap nos
    modais, e tooltip acessivel no heatmap (ex: `<button>` com `aria-label`).
11. **Remover `suggestedByAI`** ou usa-lo (ex: badge "sugestao gerada").
12. **Plan templates**: implementar CRUD com o tipo `PlanTemplate` ja declarado
    (types.ts:321-329), ou remover o tipo para nao prometer.

---

### 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Persistir milestones/datas de planos (#6.2) | Bug/data loss | Alto | Medio | **P0** | Usuario perde trabalho ao recarregar; progresso de plano invalido |
| Preservar `timeSlot`/`completed` no save (#6.3) | Bug/data loss | Alto | Baixo | **P0** | Time blocking alocado e apagado por acao corriqueira (salvar form) |
| Rotulo honesto da "IA" (#6.1) | Confianca/etica | Medio | Baixo | **P1** | Rotulo enganoso; barato de corrigir agora |
| Checagem/exibicao de data (#6.4) | Correcao temporal | Alto | Baixo | **P1** | Ontem como hoje distorce planejamento e historico |
| Cascade de `taskId` (#6.5) | Integridade referencial | Medio | Baixo | **P1** | Links mortos silenciosos; ja ha padrao (goalId) |
| `useEffect` resetando form (#6.6) | Bug UX | Medio | Baixo | **P1** | Perde edicao digitada em fluxo comum |
| Heatmap 126d vs 14d (#6.7) | Dados/metrica | Medio | Baixo | **P2** | Metrica de consistencia subestimada |
| Templates por userId/sync (#6.8) | Privacidade/sync | Medio | Medio | **P2** | Vazamento entre contas na mesma maquina |
| Remover codigo morto (#6.9) | Manutencao | Baixo | Baixo | **P3** | Superficie de bug sem uso |
| Acessibilidade (#6.10) | Inclusao | Medio | Medio | **P2** | Barreira para leitores de tela; tabs sem estado ARIA |
| Plan templates (#6.12) | Feature | Medio | Medio | **P3** | Tipo ja declarado; atraso vs Todoist |
| `suggestedByAI` morto (#6.11) | Higiene | Baixo | Trivial | **P3** | Limpeza |

---

### 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 5.0 / 10**

**Frase:** O modulo tem um bom esqueleto de "planejamento diario consciente"
(foco, 3 prioridades, bem-estar, time blocking basico e heatmap) e o fix T6 do
reminder foi aplicado, mas dois bugs de perda de dados (milestones/datas de
planos nao persistidos e `timeSlot`/`completed` descartados no save), a "IA"
que e heuristica local rotulada como IA, a cegueira temporal (foco de ontem
mostrado como hoje) e a falta de cascade de `taskId` o colocam claramente atras
do padrao Sunsama/Motion — funcional na superficie, fragil nos dados.

---

### Conflitos documentais (subsecao final)

1. **Comentario vs codigo — `PlanReviewReminder.tsx:16-18`:** o comentario T6
   afirma que o fix normaliza `dateStr` antes de montar a data; o codigo
   (`:19-23`) confirma — RESOLVIDO, sem conflito.
2. **UI vs persistencia — `PlansSection.tsx:65-71` vs `core.repository.ts:538-544`:**
   a UI coleta `startDate/targetDate/milestones` e o banco nao os grava — a
   maior divergencia documental do modulo.
3. **Rodape vs comportamento — `DailyPlanningSection.tsx:627`:** "agua e humor
   sao salvos instantaneamente" — verdade via `setPlanning` + save debounced,
   porem o `useEffect` (`:56-65`) que dispara nessas mudancas reseta o form e
   pode apagar texto nao salvo: o aviso omite o efeito colateral.
4. **`types.ts:118` (`PriorityItem.completed`)** documenta prioridade
   concluivel; o save do form (`DailyPlanningSection.tsx:141`) descarta esse
   campo — campo documentado mas nao preservado.
5. **`types.ts:321-329` (`PlanTemplate`)** existe sem nenhum consumidor —
   tipo declarado, feature inexistente (grep por `PlanTemplate` retorna apenas
   a definicao).

---

### Revalidacao Rodada 2 (resumo dos 6 itens)

1. "Gerar sugestao com IA" sem IA — **PERSISTE** (setTimeout + heuristica,
   `DailyPlanningSection.tsx:78-133`; rotulo em `:199`).
2. `daysSince`/`T12:00:00` em createdAt ISO — **RESOLVIDO** (fix T6,
   `PlanReviewReminder.tsx:19-23`; `Plan.createdAt` e ISO, slice aplica).
3. `planning.date` vs hoje — **PERSISTE** (fallback em `core.repository.ts:206-208`,
   nenhuma comparacao; `DailyPlanningSection.tsx:53` usa so conteudo).
4. `taskId` orfao ao deletar tarefa — **PERSISTE** (sem cascade em
   `useDataHandlers.ts:218-228` nem em `core.repository.ts`).
5. Templates localStorage sem userId — **PERSISTE**
   (`usePlanningTemplates.ts:8-21`).
6. `PlanningView`/`setPlans` — **RESOLVIDO** (`AppRouter.tsx:285,324` passam
   `setPlans`; default `() => {}` em `PlanningView.tsx:43` e so fallback).

**Informacao insuficiente:** nao foi possivel confirmar sem ambiente/SQL: (a) se
a tabela `plans` possui colunas para `start_date/target_date/milestones` que o
repository simplesmente ignora, ou se elas nunca existiram (schema nao esta no
repo); (b) o comportamento real do upsert de `planning` sob concorrencia
(select `limit(1)` + upsert sem `onConflict` — `core.repository.ts:477-498`);
(c) se ha dados de planejamento mais antigos que 14 dias em producao que o
heatmap deixaria de exibir; (d) o efeito da borda de meia-noite do `daysSince`
UTC em producao; (e) acessibilidade real testada com leitor de tela (avaliacao
estatica apenas).

---

# M10 - Revisao semanal

**Auditor:** agente de auditoria (senior) | **Rodada:** 2 (revalidacao de 7 itens) | **Escopo:** `src/components/ReviewView.tsx`, `WellbeingTrends.tsx`, `WellbeingProductivityInsight.tsx`, `AIReviewFlow.tsx`, `src/types.ts` (WeeklyReview/PriorityItem), `src/App.tsx` + `src/hooks/useAIHandlers.ts` (handleSaveReviewDraft), `server/controllers/legacy.controller.ts` (generateReviewHandler), `src/data/repositories/core.repository.ts` (fetchRecentPlanningEntries), `src/hooks/useAppData.ts`.
**Metodo:** leitura integral do codigo; toda afirmacao tem evidencia arquivo:linha. Nunca foi editado codigo-fonte.

---

## 1. Funcao no produto/sistema

A Revisao Semanal e o ciclo de fechamento do planejamento do Organiza Hub (ancia de retencao; cf. `doc/AUDITORIA_RODADA2_COMPLETA.md` L742). Ela consolida: (a) estatisticas automaticas da semana (tarefas concluidas, pendentes, metas em evolucao); (b) comparacao semana-a-semana e serie historica de 8 semanas; (c) bem-estar agregado do planning diario (agua/humor); (d) reflexao qualitativa (aprendizados); (e) 3 focos para a proxima semana com vinculo opcional a tarefas reais; (f) rascunho IA via `POST /api/gemini/generate-review`; (g) historico navegavel de revisoes passadas com navegacao por semana (`weekOffset`). E complementado por dois paineis reutilizados do PlanningView: `WellbeingTrends` (tendencias de 30 dias) e `WellbeingProductivityInsight` (correlacao local bem-estar x produtividade).

---

## 2. O que ja existe (evidencia direta, sem opiniao)

- **Estatisticas automaticas da semana:** `ReviewView.tsx` L121-122 calcula `completedTasksThisWeek`/`completedTasksPrevWeek` via `isCompletedInBounds` (L115-119: `completedAt` com fallback `dueDate`); L125-128 diff percentual; L134-139 `eightWeekSeries` (8 semanas, `Array.from` com offset `weekOffset - (7 - i)`); mini-grafico de barras L319-334 (barra atual destacada `bg-indigo-600`).
- **Bem-estar do planning (F8):** L145-155 filtra `recentPlanningEntries` pela semana atual e calcula `avgWaterIntake` e `dominantMood`; exibidos L337-353. Fonte: `useAppData.ts` L62-64 + `core.repository.ts` L622-635 (`fetchRecentPlanningEntries`, 14 dias, `order entry_date ascending`).
- **Formulario de revisao:** aprendizados (L442-451, `required`), nota de bem-estar 1-5 (L459-476, default 4), 3 focos com `select` de vinculo a tarefa pendente (L486-548, `handleLinkFocusTask` L71-78). Salvamento L182-213 (`handleSaveReview`): idempotencia por `weekStartDate+weekEndDate` (L186-188) com update (L204-205) ou insert no topo (L207).
- **Rascunho IA:** L83-108 `handleGenerateAIDraft` → `fetch('/api/gemini/generate-review', { tasks, goals, habits })`; preenche `lessonsLearned` e p1/p2/p3. Backend: `legacy.controller.ts` L99-128 `generateReviewHandler` — **nao trunca nada**: L106-116 faz `.map(...).join('\n')` sobre TODAS as tarefas/metas/habitos; `server.ts` L43 `express.json({ limit: '2mb' })` e o unico teto (limite de payload HTTP, nao logico).
- **Vista de revisao salva:** historico lateral (L579-611, lista clicavel, mostra `Semana dd/mm a dd/mm` + `Score: n/5`), painel principal (L616-776): conquistas (L650-659), pendencias (L671-680), botao "Mover pendentes para proxima semana" (L682-701, match **por titulo** `pendingItems.includes(t.title)`), licoes (L708-715), focos com status "Cumprido/Pendente" quando vinculado a task (L723-745) e botao "Criar tarefa" quando nao vinculado (L749-769).
- **Fluxo alternativo de rascunho:** `AIReviewFlow.tsx` L19-83 (`generate` L34-66 envia `tasks, goals, habits` + `userApiKey/userProvider/userModel`; `handleSave` L73-83 monta `CompositeReviewAction`).
- **handleSaveReviewDraft (IA/chat):** `useAIHandlers.ts` L77-115 — recalcula `completedInWeek`/`pendingInWeek` a partir de `tasks` no momento do save (L78-89, `completedAt.split('T')[0]` — ver item 4 dos problemas), idempotencia L102-112 (update mantem `id` original), e `setActiveTab('review')` L114.
- **Tipos:** `WeeklyReview` em `types.ts` L131-140 (id, weekStart/EndDate, completedHighlights, pendingItems, lessonsLearned, focusNextWeek, wellbeingScore); `PriorityItem` L113-120 (`text`, `taskId`, `completed`, `timeSlot`).
- **Paineis de apoio:** `WellbeingTrends.tsx` L33-155 (media agua 30d, humor mais frequente, grafico de barras, heatmap, insights locais — ordena `[...entries].sort` L44 e pega `slice(-30)` L45). `WellbeingProductivityInsight.tsx` L30-78 `computeInsights` (correlacoes locais: agua x humor, bem-estar x produtividade via `wellbeingScore >= 4` e `completedHighlights.length`), L101-127 renderiza ate 4 cards.
- **Persistencia:** revisoes salvam via `useAppData.ts` L167 `saveUserData` (tarefas/goals/habits/planning/reviews/...). `recordActivity` existe (L77-92) e e usado em tasks/goals/habits/notes (via useDataHandlers/useAIHandlers), **mas nao ha `entityType: 'review'`** em `types.ts` L339 (`'task'|'goal'|'habit'|'note'|'plan'`).

---

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **Payload do rascunho IA sem limite logico.** `ReviewView.tsx` L91 envia `{ tasks, goals, habits }` integral; `legacy.controller.ts` L106-116 serializa todas as entidades no prompt, sem `slice`/cap/trim por item. O unico teto e o `express.json({ limit: '2mb' })` (`server.ts` L43) — exceder retorna 413 e o usuario ve so "Nao consegui gerar o rascunho inteligente com IA" (`ReviewView.tsx` L100). Com bibliotecas reais de tasks/goals/habits (subtasks, checkins, historicos), o prompt estoura o contexto do LLM ou o limite HTTP; tambem expoe dados desnecessarios. **Errado/incompleto.**
2. **`wellbeingScore` default 4, nunca derivado.** `ReviewView.tsx` L63 `useState<number>(4)`; `AIReviewFlow.tsx` L29 idem. O score 1-5 manual nunca e pre-preenchido a partir de `avgWaterIntake`/`dominantMood` (que ja estao calculados na mesma tela, L145-155). Resultado: duas fontes de bem-estar desconectadas — o score da revisao (subjetivo, enviesado por default 4) vs agua/humor do planning (objetivo, coletado diariamente). Isso distorce `WellbeingProductivityInsight.tsx` L59-65 ("Bem-estar >= 4 → +produtividade"), pois revisoes salvas sem tocar no score contam como bem-estar 4. **Errado (enviesamento de dado).**
3. **Prop `setTasks` foi usada na Rodada 2 — item (3) [RESOLVIDO].** Declarada opcional em `ReviewView.tsx` L41 e agora usada em dois pontos: "Mover pendentes para proxima semana" L682-701 e "Criar tarefa" L749-769. (Na Rodada 1 era morta; hoje nao e.) Ainda assim, o botao "Mover pendentes" casa **por titulo** (`activeReview.pendingItems?.includes(t.title)`, L689) — títulos duplicados/renomeados movem tarefas erradas ou nenhuma; sem `recordActivity` para o reschedule.
4. **`activeReviewId` inicial = `reviews[0]?.id` sem sort — item (4) [PERSISTE].** `ReviewView.tsx` L58. `reviews` e ordenado so por insercao (insert no topo, L207 e `useAIHandlers.ts` L111), nunca por `weekStartDate` desc. Como o formulario permite `weekOffset < 0` (L252-268), um usuario pode criar uma revisao de uma semana antiga e ela vira `reviews[0]`, abrindo o painel na revisao errada (mais antiga) apos montagem do componente. Alem disso, o estado e calculado so no mount (L58): se `reviews` chegar depois (carregamento async), `activeReviewId` fica `null` ate o clique.
5. **`isCompletedInBounds` usa `completedAt` com fallback `dueDate` — item (5) [PERSISTE].** `ReviewView.tsx` L115-119. Correto para tarefas legadas sem `completedAt`, porem o fallback atribui a semana pelo **prazo**, nao pela conclusao real: tarefa concluida 3 semanas apos o dueDate e contada na semana do dueDate. Pior: ha inconsistencia de fuso entre os dois caminhos de save — `ReviewView.tsx` L117 usa `toLocalDateStr(new Date(t.completedAt))` (local), enquanto `useAIHandlers.ts` L81 usa `t.completedAt.split('T')[0]` (UTC cru). Para usuarios em UTC-3, tarefa concluida as 21h local pode cair em datas diferentes nos dois caminhos. **Errado (inconsistente).**
6. **Serie de 8 semanas com mini-grafico — item (6) [RESOLVIDO].** `ReviewView.tsx` L134-139 + L319-334. Acompanha `weekOffset` (sempre relativa a semana navegada) e destaca a semana atual. Sem bug evidente.
7. **Idempotencia por weekStartDate+weekEndDate — item (7) [RESOLVIDO].** `ReviewView.tsx` L186-188 (update L204-205 / insert L207) e `useAIHandlers.ts` L102-112 (mesmo criterio, mantem id original). Na pratica: salvar duas vezes a mesma semana atualiza em vez de duplicar. Nota: os dois caminhos geram IDs por prefixos distintos (`r_` vs `r_ai_`), o que e aceitavel, mas a logica de idempotencia esta duplicada em dois arquivos.
8. **Historico de revisoes nao e pesquisavel.** `ReviewView.tsx` L579-611: apenas lista rolavel (`max-h-[420px]`); sem busca, sem filtro, sem ordenacao explicita. Com anos de revisoes semanais, localizar uma semana especifica exige rolagem manual. **Atras-do-mercado** (Reflect tem busca full-text).
9. **Sem `recordActivity` ao salvar revisao.** Nenhum dos dois caminhos de save chama `recordActivity` (nem `handleSaveReview` em `ReviewView.tsx` L182-213, nem `handleSaveReviewDraft` em `useAIHandlers.ts` L77-115). Pior, o tipo `ActivityEntityType` (`types.ts` L339) nao inclui `'review'`, entao o historico de auditoria do app e cego para o ato de criar/editar uma revisao semanal. **Gap estrutural.**
10. **Cegueira temporal residual.** `getWeekBounds` (L24-35) e `getCurrentWeekBoundsStr` (`dateUtils.ts` L86-95) usam `new Date()` local — ok. Porem `pendingTasksThisWeek` (L165-169) filtra por `dueDate` dentro da semana, sem considerar atrasados antigos ainda abertos. E `WellbeingProductivityInsight.tsx` L102 pega `recentPlanningEntries.slice(0, 30)` **sem ordenar**, enquanto a fonte (`core.repository.ts` L635) retorna `order ascending` (mais antigos primeiro) — o `slice(0,30)` pega os **30 mais antigos**, nao os 30 mais recentes; `WellbeingTrends.tsx` L44-45 corrige isso com `sort + slice(-30)`, mas o Insight nao. **Errado (janela de dados invertida).**
11. **Acessibilidade parcial.** Botoes de navegacao de semana (L252, L262) e o `X` de fechar (L274-278) sao so icones sem `aria-label`; o mini-grafico (L324-331) usa `div` com `title` sem `role="img"`/`aria-label`; o `select` de vinculo (L499-505) tem largura `w-9` sem label visivel (so `title`). Botoes de score tem `id` (L462) mas sem `aria-pressed`. Elementos de formulario tem ids (testaveis) e o botao principal tem id `submit-review-form`.

---

## 4. Comparacao com o padrao do mercado (Sunsama Weekly Review, Reflect)

- **Sunsama Weekly Review** (domingo guiado): pede 20-30 min, revisa o calendario da semana, arrasta tarefas nao concluidas para a semana seguinte (drag-and-drop real), define 3-5 prioridades e mede "tempo focado" real. O Organiza Hub cobre o esqueleto (estatisticas, pendencias, 3 focos), mas: (a) "mover pendentes" e por titulo e em lote, nao por item com drag; (b) nao usa tempo/calendario (nao ha dado de foco real, so contagem de conclusoes); (c) nao ha lembrete/agendamento da revisao (existe `weeklyReviewReminder` em `NotificationPreferences` L402, mas fora do escopo deste modulo).
- **Reflect** (notes + IA): a forca e o historico **pesquisavel/full-text** e o grafo de backlinks. O modulo local tem historico apenas rolavel (item 8) e os insights de correlacao sao heuristica local (aceitavel, mas sem justificativa de significancia estatistica; `WellbeingProductivityInsight.tsx` correlaciona `wellbeingScore` — enviesado pelo default 4 — com `completedHighlights.length`, cap 15).
- **Diferencial positivo local:** serie de 8 semanas e correlacao agua/humor x produtividade nao existem no Sunsama; a navegacao por `weekOffset` permite revisar semanas passadas (Sunsama tambem, mas com layout de calendario).

---

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Historico de revisoes sem busca/filtro/ordenacao | Fraca | Localizar uma semana especifica em anos de revisoes exige rolagem; quebra a funcao de "linha do tempo" da revisao |
| `recordActivity` nunca chamado ao salvar revisao (+ tipo `'review'` ausente em `ActivityEntityType`) | Ausente | O historico de auditoria (Fase 3.1) fica cego para criacao/edicao de revisoes; nao da para reconstruir "quando revisei e o que mudei" |
| Bem-estar: score manual desconectado de agua/humor; default 4 | Fraca/Errada | Duas fontes de bem-estar nunca se reconciliam; o default 4 enviesa o score e as correlacoes do Insight |
| "Mover pendentes" por titulo em lote, sem confirmacao granular | Fraca | Tarefas com titulo duplicado/renomeado sao movidas errado ou nao movidas; sem audit trail do reschedule |
| Rascunho IA sem limite/cap/trim (cliente e servidor) | Fraca | Payload cresce com a biblioteca; 413/estouro de contexto vira UX quebrada e custo LLM imprevisivel |
| `WellbeingProductivityInsight` usa `slice(0,30)` sem ordenar (fonte ascending) | Errada | Janela "ultimos 30 dias" na verdade pega os 30 registros mais antigos disponiveis — insight sobre dados velhos |
| Fuso inconsistente entre os dois caminhos de save (`toLocalDateStr` vs `split('T')[0]`) | Errada | Mesma tarefa concluida pode cair em semanas diferentes conforme o caminho (form vs IA/chat) |
| Sem edicao direta de uma revisao existente | Fraca | Para corrigir uma revisao antiga, o usuario precisa reabrir o formulario e navegar ate a semana (nao ha botao "editar" no painel) |
| Acessibilidade: botoes so-icone sem aria-label, grafico sem role | Fraca | Navegacao por leitor de tela/teclado prejudicada; grafico de 8 semanas inacessivel |
| Sem navegacao do modulo para as tarefas/metas daquela semana (link-out) | Fraca | O painel mostra titulos, mas nao leva ao detalhe da tarefa/meta correspondente |

---

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Limitar o payload IA no servidor** (`legacy.controller.ts` L106-116): aplicar `slice` por entidade (ex.: 100 tasks, 30 goals, 50 habits), truncar titulos/descricoes (ex.: 120 chars), somar/contar em vez de serializar subtasks/checkins/history; manter o `express.json limit` como teto e devolver erro 413 amigavel com mensagem PT-BR.
2. **Derivar/calibrar o `wellbeingScore`:** pre-preencher a partir de `dominantMood`+`avgWaterIntake` (ex.: mapear humor/hidratacao para 1-5) mantendo o botao manual como override; mudar o default de 4 para neutro (3) quando nao houver dados; documentar a fonte no card de bem-estar (L337-353) com a nota sugerida.
3. **Adicionar `'review'` a `ActivityEntityType`** (`types.ts` L339) e chamar `recordActivity('review', id, 'Revisão semana dd/mm', 'created'|'status_changed', ...)` nos dois caminhos de save (`ReviewView.tsx` L210 e `useAIHandlers.ts` L102-112).
4. **Ordenar e sincronizar `activeReviewId`:** `reviews` ordenado por `weekStartDate` desc antes de derivar `reviews[0]` (L58); usar `useMemo`/`useEffect` para atualizar `activeReviewId` quando `reviews` mudar (carregamento async), e setar como ativa a semana corrente quando existir.
5. **Unificar fuso dos dois caminhos:** criar helper `completedDateStr(t)` (`toLocalDateStr(new Date(t.completedAt))`) e usar em `useAIHandlers.ts` L81 no lugar de `split('T')[0]`.
6. **Corrigir `WellbeingProductivityInsight.tsx` L102:** ordenar por data e pegar `slice(-30)` (mesmo padrao de `WellbeingTrends.tsx` L44-45); a fonte `core.repository.ts` L635 ja vem ascending.
7. **Persistir `taskId` em `pendingItems`** (novo campo em `WeeklyReview`) e mover pendentes por id (`useAIHandlers` e `ReviewView` L689), com `recordActivity('task', ..., 'rescheduled')` por item; fallback por titulo so para dados legados.
8. **Historico pesquisavel:** input de busca por texto (titulos/licoes/focos) + filtro por intervalo de semanas + ordenacao por `weekStartDate` desc na lista L579-611.
9. **Edicao direta:** botao "Editar" em cada revisao no historico que abre o formulario com `weekOffset` correspondente e campos pre-preenchidos (reuso da idempotencia L186-188).
10. **Acessibilidade:** `aria-label` nos botoes ◀ ▶ X, `role="img"`+`aria-label` no mini-grafico e no heatmap do WellbeingTrends, `aria-pressed` nos botoes de score, label visivel/`aria-label` nos selects de vinculo.
11. **Reconciliar as duas implementacoes de rascunho/save** (`ReviewView.handleGenerateAIDraft` vs `AIReviewFlow.generate`; `handleSaveReview` vs `handleSaveReviewDraft`) em um unico hook/helper compartilhado, para eliminar drift de comportamento (payload, fuso, idempotencia).

---

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| 5. Unificar fuso (`toLocalDateStr` nos dois caminhos) | Correcao de bug | Alto (dados) | Baixo | P0 | Erro de atribuicao de semana depende do caminho usado; corrompe estatisticas silenciosamente |
| 6. `slice(-30)` ordenado no WellbeingProductivityInsight | Correcao de bug | Alto (dados) | Baixo | P0 | Insight mostra janela errada (dados mais antigos); custo zero de correcao |
| 1. Limitar payload IA (slice/trim no servidor) | Robustez/custo | Alto | Medio | P0 | Evita 413/estouro de contexto e custo LLM imprevisivel com bibliotecas grandes |
| 3. `recordActivity` + tipo `'review'` | Auditoria | Medio | Baixo | P1 | Fecha lacuna do historico de auditoria; tipo novo no union e trivial |
| 4. Ordenar reviews + `activeReviewId` reativo | Correcao de UX | Medio | Baixo | P1 | Abrir a revisao errada apos carregamento/montagem e confuso e recorrente |
| 2. Derivar `wellbeingScore` / default neutro | Qualidade de dado | Medio | Medio | P1 | Default 4 enviesa score e correlacoes; unifica as duas fontes de bem-estar |
| 7. `pendingItems` com taskId + mover por id | Funcionalidade | Medio | Medio | P1 | Move pendentes corretamente e com audit trail |
| 8. Historico pesquisavel | Mercado | Medio | Medio | P2 | Alinha ao padrao Reflect/Sunsama; necessario com volume de revisoes |
| 9. Edicao direta de revisao | Funcionalidade | Medio | Medio | P2 | Fluxo de correcao hoje e indireto |
| 10. Acessibilidade | Conformidade | Baixo | Baixo | P2 | Correcoes baratas com alto ganho de usabilidade |
| 11. Unificar implementacoes de rascunho/save | Manutencao | Medio | Alto | P3 | Drift existe, mas nao quebra a funcionalidade hoje |

---

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 6,5 / 10**

O modulo entrega o ciclo completo de revisao semanal (estatisticas, serie de 8 semanas, bem-estar, focos, IA, historico) com idempotencia correta por semana — mas e descalibrado por vieses de dado (score default 4, fuso inconsistente, janela invertida no Insight), por ausencia de auditoria (`recordActivity`) e por lacunas de mercado (historico nao pesquisavel, sem edicao direta).

---

## Conflitos documentais (subsecao final)

- `doc/AUDITORIA_RODADA2_COMPLETA.md` L749 descreve `handleGenerateAIDraft (L82-106)` chamando `/api/gemini/generate-review` — consistente com o codigo atual (`ReviewView.tsx` L83-108); numeracao de linhas deslocada, sem conflito de conteudo.
- `doc/AUDITORIA_RODADA2_COMPLETA.md` L695 acusa DailyPlanningSection de "Gerar sugestao com IA" sem IA (placeholder determinista) — **fora do escopo deste modulo** (pertence ao M9/PlanningView), mas nota-se que o ReviewView usa IA real e o PlanningView nao, o que e um desnivel entre modulos documentado.
- `doc/PLANO_IMPLEMENTACAO_RODADA2.md` L54 alega que os 4 endpoints legacy (`generate-review` inclusive) **nao chamam `getAuthenticatedUserId`** — **informacao desatualizada**: `legacy.controller.ts` L100-101 ja faz `const userId = await getAuthenticatedUserId(req); if (!userId) return res.status(401)` no `generateReviewHandler` (e nos demais). Plano trata de estado anterior ou de outra revisao.
- `doc/PLANO_IMPLEMENTACAO_ASSISTENTE_IA.md` L130 diz que `generate-review` nao devolve `provider` no payload (devolve so o JSON puro do LLM) — consistente com `legacy.controller.ts` L120-122 (`res.json(parsed)`), sem `_provider`.
- `src/components/AIReviewFlow.tsx` existe (215 linhas) mas **nao e importado por nenhum arquivo** (grep global em `*.tsx` so encontra a propria definicao). Conflito com a expectativa de que o fluxo guiado de revisao por IA esta em producao — o fluxo efetivamente usado pelo AI Hub e `AssistantWorkspacePage`/chat (`AssistantWorkspacePage.tsx` L171 `onSaveReview={onSaveReviewDraft}`), nao `AIReviewFlow`.

---

## Checklist final (conforme solicitado)

- **Payload IA (limites?):** NAO — corpo integral (`ReviewView.tsx` L91), servidor sem slice/trim (`legacy.controller.ts` L106-116); teto so HTTP 2mb (`server.ts` L43). [PERSISTE]
- **Cegueira temporal:** PARCIAL — `getWeekBounds`/`getCurrentWeekBoundsStr` locais corretos; porem fuso inconsistente entre saves (`ReviewView.tsx` L117 vs `useAIHandlers.ts` L81); fallback `dueDate` desloca conclusoes legadas; `pendingTasksThisWeek` ignora atrasados antigos. [PERSISTE]
- **Idempotencia (duplicados por semana?):** OK nos dois caminhos (`ReviewView.tsx` L186-188; `useAIHandlers.ts` L102-112). [RESOLVIDO]
- **Duas fontes de bem-estar:** SIM, desconectadas — score manual default 4 vs agua/humor (L145-155/L337-353). [PERSISTE]
- **Props mortas:** `setTasks` agora usada (L682-701, L749-769). [RESOLVIDO] — sem props mortas restantes no ReviewView (todas as props sao usadas).
- **Historico pesquisavel:** NAO — lista rolavel sem busca (L579-611).
- **recordActivity ao salvar revisao:** NAO — nenhum caminho chama; tipo `'review'` inexistente em `types.ts` L339.
- **Acessibilidade:** PARCIAL — formulario com ids e labels; botoes so-icone sem aria-label, grafico sem role/aria-label, score sem aria-pressed.

---

# M11 - Notas

> Auditoria sénior — módulo Notas e Documentos do Organiza Hub (base de conhecimento + editor + IA contextual).
> Data: sessão de auditoria; fonte primária: código real em `src/components/notes/*`, `src/components/NotesView.tsx`, `src/hooks/*`, `src/data/noteSearch.ts`, `src/types.ts`, `src/components/AppRouter.tsx`, `src/components/TasksView.tsx`, `src/hooks/useAppData.ts`, `server.ts`.

## 1. Funcao no produto/sistema

O módulo Notas é a "Base de Conhecimento" do Organiza Hub (`NotesToolbar.tsx:40`). Layout de 3 colunas — coleção | editor | contexto (`NotesShell.tsx:169-327`): à esquerda, lista com busca, categorias, ordenação, filtros por vínculo e lixeira; ao centro, editor markdown com modo view/edit/preview, undo/redo e autosave; à direita, painel de contexto com metadados (datas, categoria, tags), vínculos (tarefa/meta/notas relacionadas), ações de IA (extrair tarefas, resumir, busca contextual) e anexos. As notas vinculam-se a tarefas e metas (`Note.linkedTaskId`/`linkedGoalId`, `types.ts:259-260`), são persistidas em Supabase através do save debounced global (`useAppData.ts:159-186`) e alimentam o chat contextual/Q&A da IA (`noteSearch.ts`). O módulo é renderizado por `NotesView` (wrapper fino) → `NotesShell` (composição de 4 hooks de domínio).

## 2. O que ja existe (evidencia direta, sem opiniao)

**Arquitetura (3 colunas + hooks SRP).**
- `NotesShell.tsx` compõe 4 hooks com responsabilidades separadas: `useNoteEditorState` (título/conteúdo/autosave/histórico/seleção/vínculos), `useNoteAIActions` (resumir/extrair/busca contextual), `useNoteAttachments` (upload/download), `useNoteFilters` (busca/filtros/lixeira/arquivo/tags) — `NotesShell.tsx:68-86`.
- `NotesView.tsx:31-33` é wrapper fino que delega a `NotesShell`, preservando a interface de props (Restrição 2).
- 19 componentes + 4 hooks + `markdownRenderer.ts`/`markdownUtils.ts` + `notesConstants.ts`/`notesTypes.ts` sob `src/components/notes/` (verificação via glob).

**Editor e autosave.**
- Autosave com debounce de 800ms no hook: `setSaveStatus('saving')` → `setTimeout` 800ms → `'saved'` → `setTimeout` 2000ms → `'idle'` (`useNoteEditorState.ts:101-107`).
- Cada tecla dispara `handleContentChange` → `pushHistory(val)` + `handleSave({content: val})` (`useNoteEditorState.ts:135-139`); título dispara `handleSave({title: val})` a cada mudança (`NotesShell.tsx:212`).
- Persistência real é global: efeito em `useAppData.ts:159-186` com debounce de 1500ms + `saveUserData(session.user.id, {..., notes, ...})` + retry/backoff 1s→3s→8s e `saveStatus` próprio (idle/saving/saved/error). `saveStatusRef` alimenta guard de `beforeunload` (`useAppData.ts:188-199`).

**Histórico de versões (undo/redo).**
- Histórico em memória: `contentHistory: string[]` + `historyIndex` (`useNoteEditorState.ts:38-39`); `pushHistory` trunca o histórico a partir do índice e adiciona novo snapshot (`useNoteEditorState.ts:127-133`); `handleUndoContent`/`handleRedoContent` restauram e salvam (`useNoteEditorState.ts:141-157`).
- Botões ↩/↪ no cabeçalho, desabilitados por `canUndo`/`canRedo` (`NotesShell.tsx:206-211`; `NoteEditorHeader.tsx:84-105`), com tooltips "Desfazer (Ctrl+Z)"/"Refazer (Ctrl+Y)" (`NoteEditorHeader.tsx:91,100`).
- **Não existe** nenhum listener de teclado Ctrl+Z/Ctrl+Y no módulo (grep por `ctrlKey`/`metaKey` em `src/**` retorna apenas Ctrl+K em `App.tsx:112`, `AIAssistant.tsx:119`, `Header.tsx:259`).

**IA contextual.**
- `useNoteAIActions.ts`: `handleAIExtractTasks` (POST `/api/ai/extract-tasks`, `:91-95`), `handleAISummarize` (POST `/api/ai/summarize-note`, `:186-190`), `handleContextualSearch` (chama prop `onAIContextualSearch`, `:271-291`). Endpoints existem no servidor (`server.ts:73-74`).
- Captura de `sourceNoteId`/`requestContent` no início das operações assíncronas e comparação antes de aplicar mutações: extração (`useNoteAIActions.ts:85-86`), resumo (`:180-181`, `applySummary` valida `currentSelectedNoteId !== pendingSummary.sourceNoteId` → descarta, `:219-224`).
- Painel de revisão `AISuggestionReviewPanel.tsx`: checkboxes de tarefas extraídas e modos Inserir/Substituir/Copiar/Descartar para resumo.
- Busca semântica/Q&A existe no servidor (`/api/ai/semantic-search`, `server.ts:70`) e em `noteSearch.ts` (`retrieveRelevantNotes` — retrieval lexical com pesos título=4/conteúdo=1, `noteSearch.ts:65-91`; `extractSources` — marcadores `[[FONTE nota="..."]]`, `noteSearch.ts:100-111`).

**Vínculos nota↔tarefa/meta.**
- Do lado da nota: `NoteLinksCard.tsx` — select de tarefa/meta (edit) ou texto (view) + "Notas relacionadas" navegáveis por `onSelectNote` (`NoteLinksCard.tsx:47-127`).
- Do lado da tarefa: `TasksView.tsx:1149-1175` lista "Notas Ligadas" (conteúdo truncado + botão ✕ para apagar), e `handleAddLinkedNote` cria nota com `linkedTaskId` (`TasksView.tsx:237-249`).
- `NotesShell` deriva `linkedTask`, `linkedGoal`, `relatedNotes` (mesmo vínculo) e `noteAttachments` (`NotesShell.tsx:91-114`).

**Soft-delete/lixeira.**
- Tipo suporta: `isDeleted?: boolean; deletedAt?: string` (`types.ts:268-270`).
- Lixeira: toggle 🗑 no toolbar (`NotesToolbar.tsx:44-56`), filtro `showTrash` → `n.isDeleted` (`useNoteFilters.ts:46-47`), ordenação por `deletedAt` (`useNoteFilters.ts:92-93`), estado vazio "Lixeira vazia." (`NoteList.tsx:37`).
- Fluxo de delete no hook: `handleDelete` (só seta `deletingNoteId`, `useNoteFilters.ts:124-126`), `confirmDelete` (marca `isDeleted: true` + `deletedAt`, `useNoteFilters.ts:128-139`), `handleRestore` (limpa `isDeleted`/`deletedAt`; chama `onRestoreNote` se existir, `useNoteFilters.ts:141-148`), `handlePermanentDelete` (chama `onDeleteNote`, `:150-152`).
- Botão "Excluir" no cabeçalho do editor (`NoteEditorHeader.tsx:113-120`) → `NotesShell.tsx:214` → `filters.handleDelete`.

**Filtros e organização.**
- Busca textual em título/conteúdo/tags (`useNoteFilters.ts:58-65`); chips de categoria (`NotesFilters.tsx:34-47`); ordenação updatedAt/createdAt/title (`NotesFilters.tsx:52-61`); filtro de vínculo withTask/withGoal/noLink/withAttachment (`NotesFilters.tsx:63-74`; lógica `useNoteFilters.ts:73-86`); agrupamento Fixadas/Recentes(7d)/Notas (`NoteList.tsx:52-63`); tags editáveis no card de metadados (`NoteMetadataCard.tsx:84-129`); templates de nota (`notesConstants.ts` + dropdown `NotesToolbar.tsx:76-93`).

**Markdown.**
- Renderizador próprio (`MarkdownPreview.tsx` + `markdownRenderer.ts`): H1-H6, negrito, itálico, código inline, blocos de código com linguagem, links, imagens, listas, citações, HR, tabelas. Usa `React.createElement` (sem `dangerouslySetInnerHTML` — XSS-safe).

**Anexos.**
- Upload via `onUploadAttachment` (`useNoteAttachments.ts:28-51`), download via `getAttachmentSignedUrl` (`:53-68`), card `NoteAttachmentsCard.tsx` com contagem, tamanho formatado e feedback.

**recordActivity.**
- **Zero chamadas** `recordActivity` dentro de `src/components/notes/**` (grep vazio). Fora do módulo: `recordActivity('note', ..., 'deleted')` no hard-delete (`useDataHandlers.ts:241`) e `'created'` para nota criada via assistente de IA (`useAIHandlers.ts:181`).

**Acessibilidade.**
- Zero atributos `aria-*`/`role=` em todo o módulo (grep vazio em `src/components/notes`). Botões têm `title`, selects têm label visual; sem `aria-live` no badge de salvamento, sem `aria-expanded` no dropdown de templates.

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

**ERROS (funcionamento incorreto):**

1. **Botão "Excluir" é um no-op — soft-delete nunca acontece pela UI.** `NoteEditorHeader.tsx:113-120` → `NotesShell.tsx:214` chama `filters.handleDelete`, que apenas faz `setDeletingNoteId(id)` (`useNoteFilters.ts:124-126`). `confirmDelete` (`useNoteFilters.ts:128-139`) **nunca é invocado em lugar nenhum do código** (grep `confirmDelete(` em `src` → 0 ocorrências). Consequência: o botão Excluir não apaga nada (nem soft nem hard); a nota permanece na coleção; a lixeira nunca é populada pela UI (só por importação de dados). Estado `deletingNoteId` é código morto. Por que importa: ação destrutiva aparente sem efeito — falha funcional P0 visível ao utilizador.

2. **Feedback de "saved" é falso — sem verificação de persistência real.** `useNoteEditorState.ts:101-107`: `'saving'` → 800ms → `'saved'` → +2000ms → `'idle'`, incondicionalmente. A persistência real corre em outra camada com debounce de 1500ms + rede (`useAppData.ts:159-186`). O badge diz "Salvo" (verde) enquanto o dado pode ainda nem ter saído para o servidor ou ter falhado (o editor nunca recebe o `error` do App; `SaveStatus` define `'error'`/`'dirty'` em `notesTypes.ts:9` mas nenhum deles é jamais setado no hook). Duas camadas de debounce independentes (800ms editor + 1500ms app) e dois `saveStatus` desconectados. Por que importa: perda de confiança no estado de gravação; utilizador fecha a página confiando no "Salvo" (o `beforeunload` guard existe mas depende do status do App, não do editor).

3. **Histórico de versões é perdido ao trocar de nota — e Ctrl+Z/Ctrl+Y não existem.** `handleSelectNote` faz `setContentHistory([note.content]); setHistoryIndex(0)` (`useNoteEditorState.ts:57-58`): ao trocar de nota, todo o undo/redo da nota anterior desaparece; e como o histórico é só em memória (nunca persistido), sair da aba ou recarregar também o apaga. Os tooltips anunciam "Desfazer (Ctrl+Z)"/"Refazer (Ctrl+Y)" (`NoteEditorHeader.tsx:91,100`), mas não há listener de teclado — o atalho não funciona; só os botões. Por que importa: perda silenciosa de trabalho recuperável e atalho prometido mas inexistente.

4. **Exclusão de anexo é um no-op na UI do módulo.** `NoteAttachmentsCard.tsx:76-81` (✕) → `onDeleteConfirm` → `handleDeleteAttachmentConfirm` só seta `deletingAttachmentId` (`useNoteAttachments.ts:77-79`), estado que **não é consumido por nenhum componente** (não é passado ao card; não há diálogo de confirmação; `handleDeleteAttachment` é um stub que apenas limpa o estado, `useNoteAttachments.ts:81-89`). Por que importa: o ✕ do anexo não apaga nada; usuário acredita ter excluído.

5. **Hard-delete inconsistente fora do módulo.** `TasksView.tsx:251-253` e `GoalsView` chamam `onDeleteNote` → `handleDeleteNote` (`useDataHandlers.ts:236-242`) que **remove a nota do array** (`filter`) com `recordActivity('deleted')` — bypass total da lixeira/soft-delete do próprio módulo. Por que importa: a mesma entidade tem dois regimes de exclusão (soft no módulo, hard nas views de tarefa/meta); dados apagados de forma irreversível sem passar pela lixeira.

**INCOMPLETO (parcialmente implementado):**

6. **IA contextual (busca na nota) é código morto na prática.** A UI existe (`NoteAIActionsCard.tsx:98-139`) e o hook chama `onAIContextualSearch` (`useNoteAIActions.ts:271-291`), mas a prop nunca é fornecida: `AppRouter.tsx:331-355` não passa `onAIContextualSearch`; `NotesShell.tsx:274` renderiza a secção apenas se `!!onAIContextualSearch` → **nunca renderiza**. Existe endpoint `/api/ai/semantic-search` (`server.ts:70`) e retrieval em `noteSearch.ts`, mas o módulo de notas não os consome. Por que importa: funcionalidade anunciada na UI de IA fica invisível; a busca semântica implementada no servidor fica sem consumidor.

7. **Pinned/arquivar sem UI.** `Note.pinned`/`archived` existem (`types.ts:264-267`), `handleSave` aceita overrides (`useNoteEditorState.ts:89-90,119-120`), a lista mostra ★ e "arquivada" (`NoteListItem.tsx:30-33,75-82`) e agrupa Fixadas (`NoteList.tsx:52`), mas **nenhum componente oferece toggle de fixar/arquivar** (grep em `src/components/notes` por Pin/Fixar/Arquivar → só indicadores e filtros). `showArchived` existe no hook (`useNoteFilters.ts:35`) mas não há botão que o ligue (o toggle do toolbar só alterna lixeira; `NotesShell.tsx:179` força `setShowArchived(false)`). Por que importa: recursos "P1" declarados no tipo ficam inacessíveis ao usuário.

8. **Restaurar da lixeira sem UI e sem backend.** `handleRestore` existe (`useNoteFilters.ts:141-148`) mas nenhum componente o invoca; `onRestoreNote` é prop opcional (`NotesShell.tsx:38`) **nunca passada** por `AppRouter`/`App.tsx` (grep: 0 ocorrências fora das definições). Mesmo que a lixeira tivesse notas, não haveria botão "Restaurar" nem chamada ao servidor dedicada. Por que importa: a lixeira é um beco sem saída.

9. **recordActivity ausente para o ciclo de vida da nota.** Criar (manual ou template), editar e soft-deletar não geram nenhum registro de atividade dentro do módulo (grep vazio em `src/components/notes`). Só o hard-delete e a criação via AIHub registram (`useDataHandlers.ts:241`, `useAIHandlers.ts:181`). Por que importa: o histórico de atividade fica cego a 90% das operações sobre notas.

10. **Busca lexical com duplicação.** `noteSearch.ts:65-91` usa `title.includes(token)`/`content.includes(token)` — substring, não token; stopwords só para a pergunta; o título é incluído no conteúdo? Não — mas `content.includes(token)` cobre parcialmente o título se o token aparecer no corpo. Sem stemming/acentos (tokenize mantém acentos; "reunião" vs "reuniao" não casam). Menor prioridade, mas afeta a qualidade do Q&A.

**ATRÁS DO MERCADO (existente mas abaixo do padrão):**

11. **Markdown próprio, incompleto.** `MarkdownPreview.tsx:104` mapeia H1→`h3`, H2→`h4`, H3→`h5`, H4+→`h6` (cabeçalhos rebaixados dois níveis — provável erro de intenção). Checklists `- [ ]` dos próprios templates (`notesConstants.ts:16,24`) são renderizados como bullet comum (sem checkbox). Tabelas perdem células vazias (`filter(c => c.length > 0)`, `MarkdownPreview.tsx:141`). Inline regex quebra com `*` em palavras e links com parênteses (`markdownRenderer.ts:24`). Sem realce de sintaxe, sem escapar HTML nas células. Notion/Reflect usam renderizadores maduros (marked/micromark/ProseMirror) e edição WYSIWYG.

12. **Editor é textarea cru.** `NoteEditorCanvas.tsx:47-58` — sem atalhos de formatação (Ctrl+B/I), sem digitação slash, sem autocompletar, sem toolbar de formatação, sem contador de palavras, sem blocos. Notion/Nota/Obsidian superam amplamente.

13. **Sem busca semântica no módulo e sem sugestão de notas relacionadas por conteúdo** (só por vínculo compartilhado, `NotesShell.tsx:91-99`). Reflect/Notion AI sugerem notas por similaridade.

## 4. Comparacao com o padrao do mercado (Notion, Reflect, Apple Notes, Google Keep)

| Dimensão | Organiza Hub (Notas) | Notion | Reflect | Apple Notes | Google Keep |
|---|---|---|---|---|---|
| Persistência/feedback | "Salvo" falso (800ms sem verificação) | Indicador real por sync | Sync com estado real | Sync automática com status | Sync com status |
| Undo/Redo | Botões + Ctrl+Z anunciado mas **não implementado**; histórico perdido ao trocar de nota | Ctrl+Z global + histórico persistente por página | Ctrl+Z + histórico de versões | Ctrl+Z nativo + versões | Ctrl+Z básico |
| Editor | Textarea + markdown renderizado | WYSIWYG blocos + markdown | Markdown nativo | Rich text | Notas simples |
| Lixeira | Soft-delete no tipo, mas fluxo de UI quebrado (delete no-op) | Lixeira com restaurar + prazo | Lixeira com restaurar | "Apagados recentemente" com restaurar | Lixeira com restaurar |
| Vínculos | Nota↔tarefa/meta visíveis dos dois lados, mas **sem navegação clicável** em nenhuma direção | Backlinks clicáveis bidirecionais | Backlinks bidirecionais | N/A | N/A |
| IA | Extrair tarefas + resumir (funcionais); busca contextual **morta**; sem busca semântica no módulo | Notion AI (sumariza, extrai, responde sobre base) | IA integrada com RAG sobre notas | Apple Intelligence (resumo) | Gemini no Keep |
| Busca | Lexical substring, sem filtro por tag, sem semântica | Filtros por propriedade + full-text | Full-text + semântica | Full-text + OCR | Full-text + OCR |

Posicionamento: o módulo está funcional na base (CRUD de conteúdo, anexos, templates, IA de extração/resumo), mas o "contrato de confiança" (autosave, undo, lixeira, navegação de vínculos) está abaixo do mínimo dos concorrentes diretos — exatamente os recursos que diferenciam um "bloco de notas" de uma "base de conhecimento".

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Delete por UI quebrado (no-op) — lixeira inacessível | **Erro P0** | Ação destrutiva principal não funciona; dados nunca chegam à lixeira |
| Autosave com feedback falso (sem confirmação real) | **Erro P0** | Usuário fecha/recarrega confiando em "Salvo" falso; risco de perda e descrédito |
| Ctrl+Z/Ctrl+Y anunciados mas inexistentes; histórico perdido na troca de nota | **Erro P1** | Perda silenciosa de trabalho recuperável; atalho prometido não funciona |
| Excluir anexo é no-op (estado nunca consumido) | **Erro P1** | Botão ✕ de anexo não apaga; usuário enganado |
| Restaurar da lixeira sem UI e sem prop `onRestoreNote` | **Gap P1** | Lixeira sem saída — beco sem saída de dados |
| Busca contextual IA da nota (UI morta, prop nunca fornecida) | **Gap P1** | Feature de IA visível no design, invisível na prática; `semantic-search` do servidor sem consumidor |
| Toggle de fixar/arquivar sem UI | **Gap P2** | Pinned/archived existem no tipo e na lista, mas o usuário não consegue fixar/arquivar |
| recordActivity ausente no ciclo de vida da nota | **Gap P2** | Histórico de atividade cego para criar/editar/apagar notas no módulo |
| Editor markdown incompleto (H1-H6 rebaixados, checklists não renderizados, tabelas perdem células vazias, sem atalhos) | **Atras-do-mercado P2** | Templates usam `- [ ]` que não viram checkboxes; hierarquia de títulos errada; sem produtividade de escrita |
| Sem busca semântica / sugestão de notas relacionadas por conteúdo | **Atras-do-mercado P2** | Base de conhecimento não escala sem descoberta por similaridade |
| Acessibilidade: zero `aria-*`/`role`; sem `aria-live` no badge; atalhos só por `title` | **Gap P2** | Leitores de tela e navegação por teclado comprometidos; acessibilidade exigida como padrão |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Ligar o fluxo de exclusão (P0):** em `NotesShell`, substituir `onDelete={() => filters.handleDelete(...)}` por um fluxo que invoque `confirmDelete` (diálogo de confirmação) → marca `isDeleted` + `deletedAt` → `recordActivity('note', id, title, 'deleted')`; adicionar botão "Restaurar" no `NoteList`/item da lixeira que chame `handleRestore` + `recordActivity('note', ..., 'restored')`; passar `onRestoreNote` real do `App.tsx` (ex.: chamada ao repositório).
2. **Autosave com feedback real (P0):** unificar o status do editor com a persistência real — ou mover o debounce do App para o hook do editor com retorno de `Promise` do `saveUserData` (status `error` quando falhar), ou expor o `saveStatus` do App ao badge; eliminar o `setTimeout` cego de 800ms.
3. **Histórico persistente por nota (P1):** manter `contentHistory` por nota (ex.: `Map<noteId, string[]>` com índice) e restaurar ao selecionar; persistir snapshots (ex.: `note.revisionHistory` ou tabela) para sobreviver a reload; implementar listener global de Ctrl+Z/Ctrl+Y (com `preventDefault`) ou remover os tooltips enganosos.
4. **Corrigir exclusão de anexo (P1):** consumir `deletingAttachmentId` com diálogo de confirmação e chamar `handleDeleteAttachment` real (que invoca `onDeleteAttachment` + remove da lista); remover o stub `useNoteAttachments.ts:81-89`.
5. **Uniformizar exclusão (P1):** `TasksView`/`GoalsView` devem usar o mesmo soft-delete (marcar `isDeleted`) em vez de `handleDeleteNote` hard; centralizar num handler único.
6. **Ativar busca contextual (P1):** implementar `onAIContextualSearch` no `App.tsx` (usar `/api/ai/semantic-search` ou `retrieveRelevantNotes` + chat) e passá-lo ao `NotesView`; remover o gate `!!onAIContextualSearch` ou fornecer fallback local.
7. **Toggle de fixar/arquivar (P2):** botões ★/📦 no `NoteEditorHeader` ou `NoteMetadataCard` chamando `handleSave({pinned})`/`handleSave({archived})`; botão de arquivadas no toolbar.
8. **recordActivity no ciclo de vida (P2):** chamar `recordActivity('note', ...)` em `handleCreateNote`, `handleCreateFromTemplate`, `handleSave` (edição), soft-delete e restauro.
9. **Markdown (P2):** corrigir mapeamento de cabeçalhos (`H1→h1`); renderizar `- [ ]`/`- [x]` como checkboxes; preservar células vazias de tabela; melhorar a regex inline (escapes); ou adotar lib madura (marked/micromark) com sanitização.
10. **Acessibilidade (P2):** `aria-label` nos botões de ícone, `aria-live="polite"` no `SaveStatusBadge`, `aria-expanded` no dropdown de templates, foco gerenciado ao trocar de coluna.

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Ligar fluxo de exclusão + restaurar (itens 1, 5) | Correção de erro | Alto | Baixo-Médio | **P0** | Ação destrutiva principal não funciona; lixeira inacessível; risco de dados |
| Autosave com feedback real (item 2) | Correção de erro | Alto | Médio | **P0** | Confiança na persistência; risco de perda na saída |
| Histórico/undo persistente + Ctrl+Z real (item 3) | Correção de erro | Médio | Médio | **P1** | Perda silenciosa de trabalho; atalho prometido |
| Exclusão de anexo funcional (item 4) | Correção de erro | Médio | Baixo | **P1** | No-op visível na UI |
| Ativar busca contextual IA (item 6) | Funcionalidade | Médio | Médio | **P1** | Feature já construída (UI + servidor) sem consumidor |
| recordActivity no ciclo de vida (item 8) | Rastreabilidade | Médio | Baixo | **P2** | Histórico de atividade incompleto |
| Fixar/arquivar com UI (item 7) | Funcionalidade | Médio | Baixo | **P2** | Tipos existem; falta exposição |
| Markdown maduro (item 9) | Qualidade | Médio | Médio | **P2** | H1-H6 errados e checklists quebrados nos próprios templates |
| Acessibilidade (item 10) | Qualidade | Baixo-Médio | Médio | **P2** | Zero ARIA; leitores de tela comprometidos |
| Busca semântica no módulo (item 6 extensão) | Atras-do-mercado | Médio | Alto | **P3** | Diferencial competitivo, após estabilizar o básico |

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 5,0/10**

**Frase:** O módulo Notas tem uma base sólida e bem estruturada (3 colunas, hooks SRP, IA de extração/resumo com proteção contra nota trocada, templates, anexos), mas reprova nos "contratos de confiança" essenciais — exclusão que não exclui, autosave que confirma sem persistir, undo que desaparece ao trocar de nota e lixeira sem restauração — entregando uma experiência que promete mais do que cumpre.

### Revalidacao Rodada 2 (itens 1-5)

1. **(1) Autosave com feedback de sucesso falso — [PERSISTE].** `useNoteEditorState.ts:101-107` continua setando `'saved'` após 800ms sem verificar persistência; a persistência real (`useAppData.ts:159-186`, debounce 1500ms + rede) é desconectada do badge; `'error'`/`'dirty'` definidos em `notesTypes.ts:9` nunca são setados.
2. **(2) Histórico de versões perdido ao trocar de nota — [PERSISTE].** `handleSelectNote` continua resetando `contentHistory`/`historyIndex` (`useNoteEditorState.ts:57-58`); adicionalmente, confirmado que **Ctrl+Z/Ctrl+Y não possuem listener** em todo o app (grep `ctrlKey` → só Ctrl+K), apesar dos tooltips `NoteEditorHeader.tsx:91,100`.
3. **(3) handleSave com overrides não limpa timer anterior — [ALTERADO].** O `clearTimeout(saveTimerRef.current)` **agora existe** (`useNoteEditorState.ts:103`), corrigindo a reclamação original; porém persiste race residual: o `setTimeout` aninhado de volta a `'idle'` (linha 106) não é rastreado/limpo (pode setar `'idle'` prematuro sobre um save mais novo) e não há cleanup ao trocar de nota/desmontar.
4. **(4) Soft-delete isDeleted com lixeira visível — [PERSISTE] (e pior).** A lixeira é visível (`NotesToolbar.tsx:44-56`) e o tipo suporta `isDeleted`/`deletedAt` (`types.ts:268-270`), e `onRestoreNote` existe como prop (`NotesShell.tsx:38`); **mas** `confirmDelete` e `handleRestore` nunca são chamados por nenhum componente (grep: 0 usos), `onRestoreNote` nunca é passado pelo `AppRouter`, e `TasksView`/`GoalsView` fazem hard-delete via `handleDeleteNote` (`useDataHandlers.ts:236-242`) — a lixeira não pode ser populada pela UI.
5. **(5) Vínculo nota→tarefa unidirecional — [PERSISTE].** `NoteLinksCard.tsx` mostra a tarefa/meta vinculada e `TasksView.tsx:1149-1175` mostra as notas ligadas, mas **não há navegação clicável em nenhuma direção**: a nota não leva à tarefa (sem callback de navegação para a aba Tasks) e a nota ligada na tarefa não abre o módulo Notas (só lista conteúdo + ✕). A criação de tarefa com `sourceNoteId` (`useDataHandlers.ts:230-234`) não cria o vínculo inverso automático.

## Conflitos documentais (subsecao final)

- **`useNoteAttachments.ts:84-85` vs realidade:** comentário "A lógica completa fica no NotesShell que tem acesso a attachments[]" — mas o `NotesShell` não implementa a exclusão; `deletingAttachmentId` não é consumido. Documentação interna contradiz o código.
- **`NoteEditorHeader.tsx:91,100` vs implementação:** tooltips prometem Ctrl+Z/Ctrl+Y; nenhum listener existe — documentação de UI descreve funcionalidade ausente.
- **`notesTypes.ts:9` vs uso:** `SaveStatus` define `'dirty'` e `'error'`, mas o editor nunca os emite — o contrato de tipos promete estados que o código não produz.
- **`NotesShell.tsx:274`/`NoteAIActionsCard.tsx` vs `AppRouter.tsx:331-355`:** o módulo renderiza busca contextual condicionada a `onAIContextualSearch`, prop que o app nunca fornece — feature documentada na UI, ausente na integração.
- **`types.ts:264-267` (pinned/archived "P1") vs UI:** recursos declarados e parcialmente renderizados (indicadores, agrupamento) sem nenhum controle de ativação — especificação de tipo à frente da interface.
- **`noteSearch.ts` (Q&A/semântica) vs módulo Notas:** a capacidade de retrieval existe para o chat contextual, mas o módulo Notas não a consome — funcionalidade pronta sem ponto de entrada no próprio módulo.

---

# M12 - Anexos

> Auditoria sénior — módulo Anexos do Organiza Hub (bucket privado Supabase Storage + metadados + view de gestão).
> Data: sessão de auditoria; fonte primária: código real — `src/components/AttachmentsView.tsx`, `src/data/repositories/attachments.repository.ts`, `src/types.ts` (Attachment), `src/App.tsx`, `src/components/AppRouter.tsx`, `src/hooks/useDataHandlers.ts`, `src/components/TasksView.tsx`, `src/components/GoalsView.tsx`, `src/components/notes/NoteAttachmentsCard.tsx`, `src/components/notes/useNoteAttachments.ts`, `src/components/notes/NotesShell.tsx`, `src/components/Header.tsx`, `src/components/DashboardView.tsx`, `src/hooks/useAppData.ts`, `src/data/search.ts`, `supabase_migrations/fase_5_2_attachments.sql`, `supabase_migrations/fase_6_3_attachments_goal.sql`, `supabase_migrations/fase_0_core_schema.sql`.

## 1. Funcao no produto/sistema

O módulo Anexos gere ficheiros do utilizador no Supabase Storage (bucket privado `attachments`) com metadados na tabela `attachments` (nome, path, tamanho, MIME, vínculos task/note/goal, data). O upload acontece nos contextos de entidade — edição de tarefa (`TasksView.tsx:256-267`), meta (`GoalsView.tsx:91-101`) e nota (`useNoteAttachments.ts:28-51`) — e os ficheiros podem ser vinculados a `linkedTaskId`/`linkedNoteId`/`linkedGoalId` (`types.ts:285-295`). A view `AttachmentsView` (aba "Anexos") lista, filtra, busca, transfere, desvincula e apaga; o Dashboard mostra "Anexos Recentes" (`DashboardView.tsx:1246-1287`) e a busca global do Header indexa `fileName` (`search.ts:133-138`). Fluxos de exclusão de entidade (tarefa/meta/nota) perguntam ao utilizador se quer apagar ou desvincular os anexos vinculados (`useDataHandlers.ts:200-205`, `App.tsx:413-428`).

## 2. O que ja existe (evidencia direta, sem opiniao)

**Camada de dados — Storage (correcto).**
- Bucket privado: `insert into storage.buckets (id, name, public) values ('attachments', 'attachments', false)` (`fase_5_2_attachments.sql:44-46`).
- Path por utilizador: `"${userId}/${uniquePrefix}-${safeName}"` (`attachments.repository.ts:64`); políticas RLS de Storage comparam o 1º segmento do path com `auth.uid()` (`fase_5_2_attachments.sql:52-71`). Comentário do repo documenta a convenção (`attachments.repository.ts:52-55`).
- URLs assinadas: `createSignedUrl(filePath, 60 * 60)` — 60 min (`attachments.repository.ts:149-158`).
- RLS na tabela: `attachments_select_own/insert_own/update_own/delete_own` com `auth.uid() = user_id` (`fase_5_2_attachments.sql:31-36`).
- Rollback de órfão no upload: se o insert de metadados falha, remove o ficheiro do Storage (`attachments.repository.ts:90-94`).
- Sanitização do nome: `file.name.replace(/[^a-zA-Z0-9._-]/g, '_')` (`attachments.repository.ts:63`).

**View `AttachmentsView` (correcta na base).**
- Props: `attachments`, `setAttachments`, `setActiveTab` (`AttachmentsView.tsx:21-25`); renderizada em `AppRouter.tsx:400-407` com exatamente essas 3 props.
- Filtros por vínculo: `all | task | note | goal | orphan` (`AttachmentsView.tsx:27-43`, lógica `:78-81`); busca por nome (`:83-86`).
- Delete com confirmação (`ConfirmDialog` danger, `:242-251`) e unlink com confirmação (`:253-262`).
- Update do array pai: delete → `setAttachments(prev => prev.filter(...))` (`:105`); unlink → `map` limpando os 3 vínculos (`:112-114`).
- Chip de navegação para a aba da entidade (`setActiveTab(linked.tab)`, `:197-205`).
- Estados vazios distintos (sem anexos vs. sem correspondência ao filtro, `:154-163`).

**Handlers globais (`useDataHandlers.ts`).**
- `handleUploadAttachment` (linhas 187-192): chama `uploadAttachment(session.user.id, file, linked)` e faz `setAttachments(prev => [uploaded, ...prev])` — array pai actualizado no upload.
- `handleDeleteAttachment` (linhas 194-198): `deleteAttachmentFile` + `filter` no array.
- Exclusão de entidade com anexos: `confirmAndResolveAttachments` (linhas 200-205) abre diálogo único no App (`App.tsx:413-428`) — "Apagar Anexo(s)" vs "Apenas Desvincular" — e depois apaga/desvincula via `handleDeleteAttachment`/`unlinkAttachment`.

**Upload nos contextos de entidade.**
- Tarefa: input `type="file"` sem `accept` (`TasksView.tsx:1238-1243`); handler `:256-267`; sem validação de tipo/tamanho.
- Meta: `GoalsView.tsx:824-829` (sem `accept`); handler `:91-101`.
- Nota: `NoteAttachmentsCard.tsx:106-111` (sem `accept`); `useNoteAttachments.ts:28-51` — feedback "Ficheiro enviado com sucesso!" / "Falha ao enviar ficheiro.".

**Download nos 4 pontos.**
- `AttachmentsView.tsx:91-99`: `getAttachmentSignedUrl` + `window.open(url, '_blank', 'noopener,noreferrer')`.
- `TasksView.tsx:269-277`: idem `window.open`.
- `GoalsView.tsx:103-111`: idem `window.open`.
- Notas: `useNoteAttachments.ts:53-68` — **único caminho com `<a>` real** (`document.createElement('a')` + `a.download`), mas com `target='_blank'`.

**Navegação a partir de outros pontos.**
- Dashboard "Anexos Recentes": clique vai só para a aba (`DashboardView.tsx:1270-1275`); orphan → `'dashboard'` (`:1270`).
- Busca global: `handleAttachmentClick` no Header — tarefa com deep-link `setSelectedTaskId(entityId)` (`Header.tsx:283-285, 288-296`); nota/meta só trocam de aba.

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

**ERROS (funcionamento incorreto):**

1. **Delete de anexo no módulo Notas é um no-op total (código morto).** Em `NoteAttachmentsCard.tsx:75-82` o botão ✕ chama `onDeleteConfirm` → `NotesShell.tsx:310` passa `att.handleDeleteAttachmentConfirm`, que **apenas** faz `setDeletingAttachmentId(id)` (`useNoteAttachments.ts:77-79`). Esse estado não é consumido por nenhum componente (grep: zero ocorrências fora de `notesTypes.ts:76` e do próprio hook; nenhum `ConfirmDialog` em `src/components/notes`). O `handleDeleteAttachment` do hook (`useNoteAttachments.ts:81-89`) é um stub que só limpa o estado e **nunca chama `onDeleteAttachmentProp`** — a prop `onDeleteAttachment` passada pelo AppRouter (`AppRouter.tsx:337-338`) é recebida mas jamais invocada. Por que importa: o utilizador clica ✕ em "Anexos" de uma nota e nada acontece — ação destrutiva aparente sem efeito (P0 de UX). Já flagrado na auditoria M11 (item 4), persiste.

2. **Download por `window.open` assíncrono — popup blocker quase certo na view principal.** `AttachmentsView.tsx:91-99` (e idêntico em `TasksView.tsx:269-277`, `GoalsView.tsx:103-111`): o `window.open` só roda **depois** de `await getAttachmentSignedUrl(...)` (rede). A janela já não é aberta dentro do gesto de clique síncrono do utilizador, logo a maioria dos blockers bloqueia a aba. Não há `<a href>` real; se bloqueado, não há feedback. Por que importa: o botão "Transferir" da view de Anexos pode simplesmente não fazer nada — funcionalidade central do módulo.

3. **`deleteAttachmentFile` ignora o resultado do `storage.remove` — órfãos e estados inconsistentes.** `attachments.repository.ts:117`: `await supabase.storage.from(...).remove([...])` sem capturar erro; depois apaga a linha do DB. Se o remove falhar (ex.: RLS/limite) e o delete do DB passar → bytes órfãos no bucket; se o remove passar e o delete do DB falhar → metadado sem ficheiro → signed URL partida. Não há compensação nem ordem reversa. Por que importa: integridade armazenamento↔metadados sem garantia.

4. **Exclusão de anexo sem confirmação fora da view do módulo.** `TasksView.tsx:1220-1227` e `GoalsView.tsx:801-807` chamam `onDeleteAttachment(att)` directo — apagam definitivamente do Storage sem `ConfirmDialog` (ao contrário da `AttachmentsView`, que confirma). O título do botão em Tasks é "Remover anexo" mas a acção é apagar permanentemente o ficheiro. Por que importa: acção irreversível (o ficheiro some do Storage) com um único clique, sem aviso.

5. **Upload silencioso: TasksView/GoalsView ignoram o retorno `null`.** `onUploadAttachment` devolve `Attachment | undefined` e falha → `null`/`undefined` sem feedback (`TasksView.tsx:256-267`; `GoalsView.tsx:91-101`). `handleUploadAttachment` ainda retorna `undefined` silenciosamente sem sessão (`useDataHandlers.ts:188`). Só as Notas mostram erro (`useNoteAttachments.ts:41-44`). Por que importa: ficheiros grandes (acima do limite do plano Supabase, ~50MB) ou erros de Storage falham em silêncio — utilizador acha que enviou.

**INCOMPLETO (parcialmente implementado):**

6. **Sem validação de tipo/tamanho em nenhuma camada.** Nenhum `<input accept=...>` (`TasksView.tsx:1238-1243`, `GoalsView.tsx:824-829`, `NoteAttachmentsCard.tsx:106-111`); nenhum `file.size`/`file.type` verificado no repo nem nos handlers. O limite real é imposto só pelo servidor (erro devolvido e engolido, ver #5). Por que importa: UX e superfície de erro arbitrária; sem mensagem de "máx. 50MB / tipo não suportado".

7. **Chip de navegação não abre a entidade — só troca de aba.** `AttachmentsView.tsx:197-205` faz `setActiveTab(linked.tab)`; `AppRouter.tsx:400-407` não passa `setSelectedTaskId`/`prefillGoalId`, logo em Tarefas o utilizador cai na lista sem a tarefa seleccionada; em Notas/Metas nem sequer abre a entidade. A busca global do Header tem deep-link para tarefas (`Header.tsx:283-285`) — inconsistência: busca aprofunda, view de Anexos não. Por que importa: o chip promete "Ir para Tarefa" mas não leva à tarefa.

8. **Sem preview inline de imagens/PDFs.** Nenhum `<img>`, `<iframe>` ou modal de preview no módulo; a signed URL (60 min) só serve download. Notion/ClickUp/Drive mostram thumbnails e preview no clique. Por que importa: caso de uso básico de anexos (conferir imagem anexa sem baixar) ausente.

9. **Sem upload na própria AttachmentsView.** A aba "Anexos" recebe apenas `attachments/setAttachments/setActiveTab` (`AppRouter.tsx:400-407`) — não há input de ficheiro; anexos "órfãos" só nascem do fluxo de desvincular. O empty state "Nenhum anexo enviado ainda." (`AttachmentsView.tsx:158-160`) não oferece acção. Por que importa: a view não é um ponto de captura; utilizador que quer anexar algo avulso não tem caminho.

10. **Ordenação por `localeCompare` de string ISO.** `AttachmentsView.tsx:88` e `DashboardView.tsx:1267`: `(b.createdAt || '').localeCompare(a.createdAt || '')`. Funciona para ISO uniforme (mesmo formato/tz), mas é frágil: o fallback `''` desordena registos sem `createdAt`, e a ordenação depende do formato da string, não do instante. `Date.parse` seria robusto. Por que importa: ordem de "Anexos Recentes" pode divergir do real com dados heterogéneos.

**ATRÁS DO MERCADO (ver secção 4):**

11. Sem quotas/limites de armazenamento visíveis; sem multi-upload/drag&drop; sem ícones por MIME (Paperclip genérico, `AttachmentsView.tsx:169-171`); sem versões; sem lixeira de anexos; sem partilha/link público; anexos indisponíveis em modo offline (`fetchAttachments` retorna `[]` para `'offline-dev-admin'`, `attachments.repository.ts:26`).

## 4. Comparacao com o padrao do mercado (Notion, ClickUp, Google Drive)

| Aspecto | Organiza Hub (M12) | Notion | ClickUp | Google Drive |
|---|---|---|---|---|
| Upload de ficheiros | Via entidades (task/goal/note) apenas; sem drag&drop; 1 ficheiro | Drag&drop/multi na página | Drag&drop/multi no task | Drag&drop/multi nativo |
| Download | `window.open` assíncrono (bloqueável) em 3/4 pontos; `<a>` em notas | `<a>` real, download directo | `<a>` real | `<a>` real com stream |
| Preview inline | Nenhum | Imagens/PDF/áudio embutidos | Thumbnails + preview | Viewer integrado (imagem, PDF, docs) |
| Validação upload | Nenhuma (só servidor) | Tipos permitidos + limites claros | Limite por plano + aviso | Limites por plano com UI |
| Gestão central | Filtros task/note/goal/orphan + busca | View de ficheiros com drag | View de ficheiros + pastas | Pastas, estrelas, recentes |
| Segurança | Bucket privado + RLS + signed URLs (boa) | ACLs por workspace | ACLs por task | ACLs granulares |
| Restauro/versões | Não | Histórico de versões | Versionamento de ficheiros | Versionamento + lixeira 30 dias |
| Navegação a partir do anexo | Troca de aba (sem abrir entidade) | Link para a página/bloco | Abre o task | — |
| Limites visíveis | Não | Não mostra quota | Mostra uso do plano | Mostra quota |

Diferencial positivo raro: bucket privado + RLS por path + signed URLs de 60 min — paridade de segurança com o mercado. O resto (download, preview, validação, navegação profunda) está abaixo do padrão mínimo dos três concorrentes.

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Download com link real (não `window.open` assíncrono) | Erro (P1) | Funcionalidade central pode ser bloqueada pelo popup blocker, sem fallback nem feedback |
| Delete de anexo nas notas (código morto) | Erro (P0) | Botão ✕ não faz nada — falha funcional visível ao utilizador |
| Validação de tipo/tamanho no upload | Incompleto (P1) | Falhas de limite de plano em silêncio; sem mensagem orientadora |
| Preview inline de imagens/PDF | Ausente | Caso de uso básico de anexos; concorrentes têm nativo |
| Upload na própria AttachmentsView | Ausente | View não captura anexos; sem caminho para anexo avulso/órfão |
| Navegação profunda do chip (abrir a entidade) | Incompleto | "Ir para Tarefa" não abre a tarefa — promessa de UX não cumprida |
| Confirmação de delete consistente (Tasks/Goals) | Incompleto | Acção irreversível sem aviso em 2 dos 3 pontos de delete |
| Feedback de erro de upload (Tasks/Goals) | Incompleto | Falhas invisíveis; utilizador assume que enviou |
| Quota/uso de armazenamento | Ausente | Sem noção de limite do plano |
| Multi-upload / drag&drop | Ausente | Padrão de produtividade; anexar 5 ficheiros = 5 cliques |
| Ícones/thumbnails por tipo MIME | Ausente | Lista homogénea dificulta reconhecimento rápido |
| Ordenação robusta por `Date.parse` | Incompleto | `localeCompare` + fallback `''` fragilizam "Recentes" |
| Anexos em modo offline | Ausente | `offline-dev-admin` nunca vê anexos (`attachments.repository.ts:26`) |
| Undo de tarefa não restaura vínculos de anexos | Incompleto | `handleDeleteTask` desvincula/apaga antes do toast; undo repõe só a tarefa (`useDataHandlers.ts:224-227`) |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **P0 — Ligar o delete de anexos nas Notas:** em `NotesShell.tsx` adicionar `ConfirmDialog` ligado a `att.deletingAttachmentId` e chamar `onDeleteAttachment` real (o stub `handleDeleteAttachment` de `useNoteAttachments.ts:81-89` deve invocar a prop ou ser removido junto com o estado morto).
2. **P1 — Download com link real:** trocar `window.open` por `<a href={url} download target="_blank">` renderizado com a URL assinada (ou `createObjectURL`/fetch→blob com `download` forçado e nome original). Aplicar em `AttachmentsView.tsx:91-99`, `TasksView.tsx:269-277`, `GoalsView.tsx:103-111` — unificar com o padrão já usado em notas (`useNoteAttachments.ts:58-63`), que deve cair o `target='_blank'` para respeitar o `download`.
3. **P1 — Validação de upload:** em `attachments.repository.ts` ou nos handlers, checar `file.size` (limite do plano, ex. 50MB) e lista de `file.type` permitidos; retornar erro estruturado; exibir feedback em Tasks/Goals (igual às Notas).
4. **P1 — Integridade do delete:** em `deleteAttachmentFile` capturar o resultado do `storage.remove` e só apagar o metadado em sucesso; em falha, devolver `false` com motivo (e, se o DB falhar após o remove, tentar re-upload/compensação ou log).
5. **P2 — Upload na AttachmentsView:** adicionar input de ficheiro com `onUploadAttachment(file, {})` — precisa passar `handleUploadAttachment` via `AppRouter` (`AppRouter.tsx:400-407`) e `userId`.
6. **P2 — Preview inline:** para `mimeType` imagem/PDF, mostrar thumbnail ou abrir modal com a signed URL (`getAttachmentSignedUrl`) — reutiliza a infra já existente.
7. **P2 — Navegação profunda:** passar `setSelectedTaskId`/`prefillGoalId` para `AttachmentsView` (via AppRouter) e abrir a entidade após `setActiveTab` — paridade com o Header (`Header.tsx:283-285`).
8. **P2 — Confirmação consistente:** usar `ConfirmDialog` para delete em `TasksView`/`GoalsView` (ou centralizar num handler único com confirmação).
9. **P3 — Ordenação robusta:** substituir `localeCompare` por comparação de `Date.parse` (`AttachmentsView.tsx:88`, `DashboardView.tsx:1267`).
10. **P3 — UX de lista:** ícone por MIME, tamanho na coluna, contagem por vínculo no chip, e quota de armazenamento simples (soma de `fileSize` vs limite).

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Ligar delete de anexos nas Notas (#1) | Correção (bug P0) | Alto | Baixo | **Crítica** | Funcionalidade quebrada com um clique; código morto já conhecido desde M11 |
| Download com link real (#2) | Correção (bug P1) | Alto | Baixo | **Crítica** | Função central do módulo pode não funcionar (popup blocker) |
| Validação de tipo/tamanho + feedback (#3) | Correção | Médio | Baixo | Alta | Falhas silenciosas geram perda de dados percebida |
| Integridade delete Storage↔DB (#4) | Correção | Médio | Baixo | Alta | Evita órfãos e metadados sem ficheiro |
| Upload na AttachmentsView (#5) | Funcionalidade | Médio | Médio | Alta | Torna a view um ponto de captura real |
| Preview inline (#6) | Funcionalidade | Médio | Médio | Média | Padrão de mercado; usa infra já existente |
| Navegação profunda do chip (#7) | Funcionalidade | Médio | Baixo | Média | Cumpre a promessa do chip "Ir para Tarefa" |
| Confirmação de delete em Tasks/Goals (#8) | Correção | Médio | Baixo | Média | Consistência de acções irreversíveis |
| Ordenação por Date.parse (#9) | Robustez | Baixo | Baixo | Baixa | Casos raros com dados heterogéneos |
| Ícones/thumbnails/quota (#10) | UX | Baixo | Médio | Baixa | Polimento; pós-núcleo funcional |

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 5,5/10**

A camada de dados é sólida (bucket privado, RLS por path, signed URLs de 60 min, rollback de órfão no upload) e a view central tem filtros, busca e confirmações; mas o módulo é minado por um delete de anexos morto nas Notas, download bloqueável por popup blocker, ausência total de validação de upload, sem preview, sem upload na própria view e navegação que não abre a entidade — funcionalidade "mediana com erros funcionais no caminho mais usado".

---

### Conflitos documentais (subsecao final)

1. **Migrations contraditórias — tipo e semântica de `linked_*`:** `fase_5_2_attachments.sql:18-20` define `linked_task_id uuid references tasks(id) on delete cascade` e `linked_note_id uuid references notes(id) on delete cascade`, mas `tasks.id` e `notes.id` são `text` no schema real (`fase_0_core_schema.sql:64, 208`). A FK `uuid references text` é inválida na prática. `fase_6_3_attachments_goal.sql:10-12` corrige para `text` com `ON DELETE SET NULL`, mas usa `CREATE TABLE IF NOT EXISTS` — não altera a tabela já existente criada pela 5.2, e **não recria** os índices `idx_attachments_task_id/note_id` nem as policies `*_own` (cria só uma policy `attachments_rls` de SELECT, `fase_6_3:26-28`). Ou seja: aplicando só a 6.3 num DB novo, a tabela nasce sem índices de vínculo e sem policies de INSERT/UPDATE/DELETE; aplicando 5.2 depois 6.3, prevalece o schema com FK uuid inválida + CASCADE (delete de tarefa apagaria o metadado do anexo, deixando o ficheiro órfão no Storage, `fase_5_2:18` vs. comportamento esperado "desvincular" da app, `attachments.repository.ts:130-146`). **Informação insuficiente:** não há migration que ALTER a tabela para `text`/`SET NULL` — o schema em produção real não é verificável só pelo código.
2. **RLS duplicada:** `fase_6_3` faz `DROP POLICY IF EXISTS "attachments_rls"` e cria a mesma policy de SELECT; as policies da 5.2 (`attachments_select_own` etc.) não são tocadas — duas policies de SELECT sobrepostas na mesma tabela (permissivo por OR).
3. **`fase_5_2` versus implementação de unlink:** a migration prevê `ON DELETE CASCADE` para vínculos, mas o produto promete "desvincular sem apagar" (`unlinkAttachment`, `attachments.repository.ts:130-146`) — se o schema CASCADE estiver activo, apagar uma tarefa via SQL apaga os metadados de anexos silenciosamente, divergindo do fluxo da UI.
4. **Export/import de anexos é só metadados:** `handleExportData` inclui os campos do anexo (`useDataHandlers.ts:254`) e `handleImportData` restaura (`:284`), mas o `filePath` aponta para a pasta do utilizador antigo (`attachments.repository.ts:64`) — importar o backup noutra conta gera signed URLs quebradas (RLS por path). Não há re-upload/renaming no import. **Informação insuficiente:** se o formato de backup pretende suportar anexos, o import está incompleto; se não, exportar metadados de anexos é ruído.
5. **Modo offline:** `fetchAttachments` retorna `[]` para `'offline-dev-admin'` (`attachments.repository.ts:26`), e `handleUploadAttachment` depende de `session?.user?.id` (`useDataHandlers.ts:188`). **Informação insuficiente:** o fluxo `handleOfflineLogin` (`App.tsx:46`) não foi auditado aqui — não é possível afirmar se o utilizador offline vê anexos ou se upload falha silenciosamente; mas a view em modo offline certamente não mostra anexos.

---

---

# M13 - Calendario

## 1. Funcao no produto/sistema

O modulo Calendario e o centro de planejamento visual do Organiza Hub. Consolida tarefas, habitos, planejamento diario e eventos do Google Calendar em uma grade mensal/semanal com painel de detalhe ao lado. Permite: (a) criar tarefas rapidas em uma data, (b) editar o planejamento diario (foco, 3 prioridades vinculaveis a tarefas), (c) registrar humor e hidratacao, (d) arrastar tarefas entre datas, (e) importar eventos do Google Calendar (somente leitura), (f) configurar limite de carga de trabalho por dia. O estado de planejamento do dia de hoje e compartilhado com o resto do app via `planning` (DailyPlanning); planejamentos de outros dias usam um dicionario proprio em localStorage. A sincronizacao com Google Calendar opera em segundo plano via `useCalendarSync`, criando/atualizando/deletando eventos no calendario do usuario.

## 2. O que ja existe (evidencia direta, sem opiniao)

- **Grade mensal/semanal**: `CalendarView.tsx` renderiza um grid 7xN de celulas (<button>) com alternancia entre modo mes e modo semana (L143, L400-411, L484-621). Navegacao por botoes "Mes anterior/proximo", "Semana anterior/proxima", "Hoje" (L147-160, L180-181).
- **Painel de detalhe do dia**: ao clicar em uma celula, o painel direito (col-span-5, L626-968) exibe (a) formulario de Planejamento Diario (foco, 3 prioridades com vinculo a tarefa, humor, anotacoes, hidratacao), (b) lista de tarefas do dia com check-in e delecao, (c) registro de habitos.
- **Workload visual**: exibe indicador de sobrecarga (vermelho) quando `getOpenTaskCount(cell.dateStr) > workloadLimit` (L500-508). Limite configurado por input numerico, persistido em `localStorage.getItem('orga_app_workload_limit')` (L88-99, L452-458).
- **Plannings dict**: estado `plannings` (Record<string, DailyPlanning>) inicializado de `localStorage.getItem('orga_app_plannings_dict')` (L59-72), salvo no mesmo localStorage em cada alteracao (L115-117). O save (`handleSavePlanning`, L274-298) mescla no dict e, se a data for hoje, tambem chama `setCurrentPlanning(updatedPlanning)` para propagar ao estado global do app.
- **Criacao rapida de tarefa**: formulario inline (L851-877) cria Task com `dueDate = selectedDateStr`, prefixo `t_cal_`, prioridade medium, categoria selecionavel.
- **Drag-and-drop**: `handleDragStart/Over/Drop/End` (L331-352) move a tarefa entre celulas alterando `t.dueDate`.
- **Google Calendar display**: `fetchGoogleCalendarEvents(14)` chamado no mount (L328-330); eventos renderizados como blocos read-only ate 2 por celula (L565-574).
- **Time Blocking**: `DailyTimeBlockView.tsx` (usado em PlanningView, nao em CalendarView) exibe timeline 06:00-22:00 com prioridades que possuem `timeSlot` e tarefas com `dueTime` (L16-158).
- **Sincronizacao Google**: `useCalendarSync.ts` (L35-162) gerencia 4 refs de controle, estado `calendarLinks`/`calendarSyncErrors`, e um useEffect que (a) verifica status de tasks nao verificadas, (b) deleta eventos de tasks removidas (com 150ms de intervalo), (c) cria/atualiza eventos de tasks com dueDate alterada (com 300ms de intervalo). O backend `calendar.service.ts` (L142-230) usa access_token renovado via refresh_token OAuth, cria eventos all-day (`start: {date: dueDate}`, L176-177), e persiste vinculo em `task_calendar_links`.
- **Importacao de eventos**: backend `importEventsHandler` (calendar.controller.ts L119-139) chama `CalendarService.importCalendarEvents` que lista eventos da Google Calendar API (L290-330). Registrado em `server.ts` L59 com `calendarLimiter` (600/h).
- **Refresh token**: salvo em `google_tokens` via `supabaseAdmin` (calendar.service.ts L96-126) e reutilizado para renovar access_token (L36-87). O frontend envia `provider_refresh_token` no login pelo Google (useAppAuth.ts L37-42).

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

**E1 — Dupla fonte de verdade do planejamento diario.** CalendarView mantem `plannings` dict em localStorage (`orga_app_plannings_dict`, L61) enquanto o app usa `planning` na arvore de estado do React, persistido no Supabase tabela `planning` (core.repository.ts L474-499). Apenas a data de hoje propaga entre os dois (L292-294). Consequencias: (a) planejamentos de dias nao-hoje sao device-local e nunca chegam ao Supabase, (b) se o usuario edita o planejamento de hoje em PlanningView, CalendarView mostra versao stale do dict ate remontar, (c) ao salvar o planejamento de hoje no CalendarView, o campo `timeSlot` das prioridades (definido em DailyTimeBlockView) e perdido — handleSavePlanning nao inclui timeSlot (L279). **Impacto: ALTO** — perda de dados e inconsistencia cross-device.

**E2 — getTasksForDate usa comparacao de string bruta.** `t.dueDate === dateStr` (L355) nao normaliza timestamptz. A funcao alimenta a exibicao de tarefas nas celulas e na checklist do dia. Se alguma tarefa chegar com dueDate em formato ISO (timestamptz), ela desaparece da celula mas ainda e contada por `getOpenTaskCount` (que usa `isSameDay`, L104-105) — o workload badge e a checklist mostram numeros diferentes. **Impacto: MEDIO** — bug silencioso de inconsistencia visual.

**E3 — useCalendarSync sem limite de tasks por ciclo.** O loop de sync (L111-149) processa todas as tasks com dueDate alterada em sequencia, sem cap. Com 200 tasks, sao ~200 chamadas POST com 300ms de intervalo = ~60s de background, cada uma consumindo o calendarLimiter (600/h). Em cenarios de importacao macica ou reset, pode exaurir o rate limit compartilhado com outros endpoints (google-token, import-events, status). **Impacto: MEDIO** — risco de 429 e fila longa.

**E4 — Deletados sem superficie de erro.** `deleteTaskFromGoogleCalendar` (L96-108) ignora o retorno booleano; se a delecao falhar, nao ha indicacao na UI, nem retry, nem registro. Contrasta com `syncTaskToGoogleCalendar` que povoa `calendarSyncErrors`. **Impacto: MEDIO** — falhas silenciosas de limpeza de eventos.

**E5 — Cegueira temporal na importacao de eventos.** `listEvents` (google/calendar.ts L222) extrai `startDate = ev.start?.dateTime?.slice(0,10)` — a data UTC de um evento com horario. Esta string e comparada com `cell.dateStr` (data local) em CalendarView L565. Eventos entre 00:00 e o offset do fuso (ex: 21:00-23:59 UTC-3) aparecem no dia errado. **Impacto: BAIXO-MEDIO** — afeta apenas usuarios com eventos timed perto da meia-noite local.

**E6 — DailyTimeBlockView usa split('T')[0] UTC.** `DailyTimeBlockView.tsx` L26: `t.dueDate?.includes('T') ? t.dueDate.split('T')[0] : t.dueDate` — extrai a data UTC de timestamptz, nao a data local. Inconsistente com `dateUtils.isoToLocalDateStr` que usa `new Date(isoString)` (hora local). **Impacto: BAIXO** — raro, pois tasks carregadas do Supabase ja vem normalizadas para YYYY-MM-DD (core.repository L170).

**E7 — CalendarView nao exibe estado de sync.** CalendarView nao recebe `calendarLinks`/`calendarSyncErrors` (AppRouter L293-303 vs L231-233). O usuario que usa o calendario nao ve se uma tarefa foi sincronizada com Google Calendar nem se ha erro — essa indicacao so existe em TasksView. **Impacto: BAIXO** — experiencia de integracao incompleta.

**E8 — workload limit sem userId.** `orga_app_workload_limit` (L90, L98) e global ao navegador, sem escopo de usuario. Dois usuarios no mesmo browser compartilham o limite; logout limpa (useAppAuth L63-70) mas durante sessao concorrente ha interferencia. **Impacto: BAIXO** — raro em app single-user.

## 4. Comparacao com o padrao do mercado (Google Calendar, Sunsama, Motion, TickTick)

| Aspecto | Organiza Hub | Google Calendar | Sunsama | Motion | TickTick |
|---|---|---|---|---|---|
| Grade mensal/semanal | Sim, alternavel | Sim, multiplas vistas | Sim, timeline diaria | Sim, agenda+timeline | Sim, 4 vistas |
| Planejamento diario acoplado ao calendario | Sim, formulario inline | Nao nativo | Sim, daily planning | Nao | Nao |
| Time blocking | Sim, em PlanningView (DailyTimeBlockView) | Sim, arrasta eventos | Sim, time blocks nativos | Sim, agendamento automatico | Sim, arrasta tarefas |
| Sincronizacao Google Calendar | Sim, unidirecional (task->event) | Nativo | Bidirecional | Bidirecional | Bidirecional |
| Importar eventos como tarefas | Nao (backend existe, frontend so exibe) | N/A | Sim | Sim | Sim |
| Workload/limite diario | Manual, config por input | Nao nativo | Sim, horas estimadas | Sim, IA otimiza | Sim, pomodoro |
| Vistas multiplas (dia/mes/semana/ano) | Mes e semana | Dia/semana/mes/ano/agenda | Dia/semana | Dia/semana/mes | Dia/semana/mes/ano |
| Drag-and-drop tarefas | Sim, entre celulas | Sim, entre dias | Sim | Sim | Sim |
| Planejamento cross-device | Parcial (sincroniza apenas hoje) | Completo | Completo | Completo | Completo |
| Habitos no calendario | Sim, mini-dots | Nao | Sim | Nao | Sim |
| Estado de espirito/hidratacao | Sim | Nao | Sim (mood) | Nao | Nao |

**Atraso detectado**: (a) planejamento multi-dia nao persiste no servidor (device-local), (b) importacao de eventos como tarefas existe so no backend, sem frontend, (c) falta de vista de dia, (d) time blocking existe mas nao integrado ao calendario (so em PlanningView).

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Planejamento multi-dia so vive em localStorage | **Fraca** | Perde-se ao trocar de dispositivo; heatmap/tendencias cegas (recentPlanningEntries); `timeSlot` perdido ao salvar no calendario |
| Importacao de eventos do Google como tarefa nao implementada | **Fraca** | Backend endpoint existe; frontend so exibe como blocos read-only (L565-574). Roadmap E2 reconhece o gap |
| getTasksForDate usa comparacao de string nao normalizada | **Fraca** | Inconsistencia entre contagem de workload e exibicao de tarefas na celula |
| useCalendarSync sem limite de tasks por ciclo | **Fraca** | Risco de exaustao do rate limit 600/h; fila longa em background |
| Sem indicacao de sync no calendario (calendarLinks ausente) | **Fraca** | Usuario do calendario nao ve quais tarefas estao sincronizadas com Google |
| Time blocking nao integrado ao calendario (so em PlanningView) | **Ausente** | CalendarView nao permite definir timeSlot; ao salvar, perde timeSlot definido em PlanningView |
| Overlay de dia (vista diaria) | **Ausente** | Mercado oferece; o painel lateral substitui mas nao ha rota / view de dia dedicada |
| Acessibilidade: aria-selected, aria-current, aria-pressed, skip link | **Fraca** | Celulas sao botoes (bom), mas sem atributos ARIA de selecao; drag-and-drop apenas mouse |
| Google events multi-day so exibe inicio e fim | **Fraca** | Filtro `ev.startDate === cell.dateStr \|\| ev.endDate === cell.dateStr` (L565) — evento de 3 dias so aparece nos dias 1 e 3 |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Unificar fonte de verdade do planning**: migrar `plannings` dict para armazenamento no Supabase (tabela `planning` ja existe). O estado `plannings` do CalendarView deve ser populado com fetch de planning entries do backend, nao de localStorage. Ao salvar, persistir no Supabase. Remover `orga_app_plannings_dict`. Incluir `timeSlot` no save.

2. **Normalizar getTasksForDate**: substituir `t.dueDate === dateStr` por `isSameDay(t.dueDate, dateStr)` (ja disponivel em dateUtils.ts L109-114), consistente com getOpenTaskCount e getWorkloadMinutes.

3. **Capacitar useCalendarSync**: adicionar limite de tasks por ciclo (ex: 20 por lote) com paginacao; implementar retry com backoff para falhas de rede; expor erros de delecao no estado `calendarSyncErrors`.

4. **Corrigir cegueira temporal na importacao de eventos**: em `listEvents`, converter `startDateTime` para data local com `isoToLocalDateStr` (dateUtils.ts L48-50) em vez de `slice(0,10)`.

5. **Integrar time blocking ao calendario**: adicionar input de horario (timeSlot) para cada prioridade no formulario de planejamento diario do CalendarView, e/ou vincular DailyTimeBlockView ao painel lateral.

6. **Adicionar indicador de sync no calendario**: passar `calendarLinks` e `calendarSyncErrors` para CalendarView e exibir icone de status (sincronizado/erro) nas tarefas das celulas.

7. **Implementar importacao de eventos como tarefa**: adicionar botao "Importar como tarefa" nos blocos de evento do Google, chamando endpoint de criacao de tarefa.

8. **Adicionar vista de dia**: toggle "Dia" ao lado de "Mes" e "Semana", com timeline horizontal e blocos de tempo editaveis.

9. **Melhorar acessibilidade**: adicionar `aria-selected` nas celulas, `aria-pressed` nos botoes de humor/hidratacao, `aria-label` nos botoes de navegacao, alternativa de teclado para drag-and-drop.

10. **Escopar workload limit por usuario**: incluir `userId` na chave do localStorage ou migrar para Supabase (tabela `user_preferences`).

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Unificar fonte de verdade do planning | Arquitetura | Alto | Medio | **P0** | Perda de dados confirmada (timeSlot, device-local); heatmap cego; inconsistencia cross-views |
| Normalizar getTasksForDate | Bug | Medio | Baixo | **P0** | Inconsistencia visual entre workload badge e checklist |
| Capacitar useCalendarSync | Robustez | Medio | Medio | **P1** | Risco de 429 e falhas silenciosas de delecao |
| Corrigir cegueira temporal import eventos | Bug | Baixo | Baixo | **P1** | Eventos timed aparecem no dia errado perto da meia-noite |
| Indicador de sync no calendario | UX | Baixo | Baixo | **P2** | Usuario sem feedback visual de sync no modulo que mostra datas |
| Time blocking integrado ao calendario | Funcionalidade | Medio | Medio | **P2** | Perda de timeSlot ao salvar no calendario; funcionalidade existe mas fragmentada |
| Importar evento como tarefa | Funcionalidade | Medio | Medio | **P2** | Backend existe; gap reconhecido no roadmap E2 |
| Vista de dia | UX | Baixo | Alto | **P3** | Desejavel mas esforco significativo; painel lateral atenua |
| Acessibilidade | Conformidade | Baixo | Medio | **P3** | Nao bloqueia uso, mas falha em conformidade WCAG basica |
| Escopar workload limit | Suporte multi-usuario | Baixo | Baixo | **P3** | Apenas relevante em multi-usuario no mesmo browser |

## 8. Veredito do modulo (nota 0-10 + frase)

### Nota: 6,5 / 10

**O modulo entrega uma visao integrada de tarefas, habitos e planejamento diario com boa usabilidade visual, mas a dualidade de persistencia (localStorage vs Supabase) compromete a confiabilidade dos dados multi-dia, e a sincronizacao com Google Calendar carece de robustez contra falhas.**

### Conflitos documentais (subsecao final)

- **Auditoria Rodada 2, item T5**: declarou que `getOpenTaskCount` e `getWorkloadMinutes` foram corrigidos para usar `isSameDay`. **CONFIRMADO RESOLVIDO** (L104-105, L109). Porem, `getTasksForDate` (L355) permanece com comparacao bruta — a auditoria anterior nao cobriu esse caminho.
- **Auditoria Rodada 2, item (1)**: "planning salvo no Calendario usa localStorage — DUAS fontes de verdade". **PERSISTE** — nao houve migracao. O problema se agravou com a constatacao de que `timeSlot` e perdido ao salvar pelo calendario.
- **Auditoria Rodada 2, item (2)**: "workload limit em localStorage sem userId". **PERSISTE** — sem alteracao.
- **Auditoria Rodada 2, item (3)**: "getOpenTaskCount/getWorkloadMinutes comparam dueDate === dateStr sem normalizacao". **ALTERADO** — as duas funcoes foram corrigidas para `isSameDay`, mas `getTasksForDate` (L355) e `getHabitsForDate` (L356) e `handleSavePlanning` (L276) e a exibicao de eventos do Google (L565) permanecem com comparacao string bruta ou inclusao de array. O problema original foi resolvido apenas parcialmente.
- **Auditoria Rodada 2, item (4)**: "plannings do Calendario nao alimentam recentPlanningEntries". **PERSISTE** — `fetchRecentPlanningEntries` (core.repository.ts L622-647) le apenas da tabela Supabase `planning`; o dicionario localStorage do CalendarView (datas nao-hoje) nunca chega la.
- **Auditoria Rodada 2, item (5)**: "useCalendarSync dispara por task com dueDate sem limite de tasks por ciclo". **PERSISTE** — nao ha cap no loop de sync (L111-149).
- **Auditoria Rodada 2, item (6)**: "sync sequencial com await 150ms entre deletes". **PERSISTE** — implementado conforme descrito (L107). A avaliacao confirma que e um design intencional, nao um bug.
- **Documento FASE_5_PROPOSTA_CALENDAR.md**: propunha `importEventsHandler` como endpoint medio. **CONFIRMADO** — implementado em calendar.controller.ts L119, registrado em server.ts L59. O frontend consome (CalendarView L328-330) mas apenas para exibicao read-only; a importacao como tarefa (roadmap E2) nao foi implementada.
- **doc/PLANO_IMPLEMENTACAO_RODADA2.md E2**: "Importar eventos do Google como tarefas no dia; exibir no calendario com icone distinto." — **NAO IMPLEMENTADO** no frontend. Backend endpoint existe.

---

---

# M14 - Automacao

**Auditor:** agente de auditoria (Rodada 2, revalidacao dos itens 1-6)
**Escopo:** src/components/AutomationView.tsx; src/hooks/useAutomationEngine.ts; src/data/repositories/automations.repository.ts; src/types.ts (AutomationRule/ProposedAutomation); src/App.tsx (montagem do motor); server/services/automation.service.ts; server/services/scheduler.service.ts; suporte: src/data/dateUtils.ts, src/hooks/useAppData.ts, migrations fase_3_2/11_1/12_1, supabase_migrations/fase_0_core_schema.sql.
**Data:** sessao atual. Nenhum codigo-fonte foi editado (somente leitura).

---

## 1. Funcao no produto/sistema

Automação é a funcionalidade de "regras gatilho→ação" sobre tarefas: quando uma tarefa atrasa N dias (`overdue`) ou fica presa em "Em Andamento" há N dias (`stale_in_progress`), o sistema aplica uma de três ações — elevar prioridade (`raise_priority`), mudar status (`set_status`) ou reagendar (`reschedule`). Papéis no produto:
- **View** (`AutomationView.tsx`): CRUD visual das regras, templates no estado vazio e pré-visualização de impacto. Não avalia nada sozinha (comentario L9-12).
- **Motor de frontend** (`useAutomationEngine.ts`): `useEffect` que avalia regras contra `tasks` e aplica mutações via `setTasks`, montado na raiz do `App` (App.tsx L128-146) — roda com o app aberto.
- **Motor de backend** (`automation.service.ts` + `scheduler.service.ts`): ciclo diário disparado por `setInterval` de 30 min, executado apenas na janela `DIGEST_HOUR_UTC` (default 8h UTC; env.ts L35), chamado em `server.ts` L136.
- **Camada de dados** (`automations.repository.ts`): CRUD de regras, idempotência `automation_runs`, preferências de notificação.

## 2. O que ja existe (evidencia direta, sem opiniao)

- Regra tipada: `AutomationActionType = 'raise_priority' | 'set_status' | 'reschedule'`; `AutomationTriggerType = 'overdue' | 'stale_in_progress'`; `AutomationRule` com `triggerDays`/`actionValue?` (types.ts L364-376). `ProposedAutomation` para regras propostas pela IA (types.ts L383-389).
- View com: formulário de criação/edição (L174-287), 3 templates no estado vazio (L41-60), toggle ativar/desativar (L349-355), editar (E1, L341-347), apagar (L357-363), pré-visualização de impacto (D4, L141-150 e L266-268).
- Motor frontend: guardas por regra ativa (L67-68), cálculo de `daysOverdue` com `isBeforeDay`/`normalizeDueDate` (T7, L83-88), `daysSinceCreated` (L90-96), avaliação de gatilhos (L101-106), guarda de idempotência por dia via `activityLog` + tag `#automation:<ruleId>` + `action === 'status_changed'` (L108-113), aplicação em um único `setTasks` (L162-168) e `recordActivity` fire-and-forget (L171). Comentário declarando as deps "correcto e deliberado" (L39-45).
- `recordActivity` é `useCallback([session?.user?.id])` com atualização otimista + persistência fire-and-forget (useAppData.ts L77-92).
- Repositório: `createAutomationRule`/`updateAutomationRuleEnabled`/`deleteAutomationRule` (L51-109); idempotência `recordAutomationRun`/`hasAutomationRunToday`/`fetchAutomationRuns` (L115-178) — mas NENHUM consumidor no frontend (grep: só no barrel `repository.ts` L67-69 e arquivos antigos; o motor importa apenas create/updateEnabled/delete, useAutomationEngine.ts L12-13).
- Backend: `runAutomationForUser` replica o mesmo motor (automation.service.ts L12-124) com idempotência via `automation_runs` UNIQUE(rule_id, task_id, run_date) (migration fase_12_1 L31; check no service L58-66 e insert L93-97). `runAutomationCycle` itera usuários com regras ativas na janela horária (L126-155). Scheduler: `setInterval(30min)` (scheduler.service.ts L16-19).
- `tasks.due_date` é **timestamptz** (fase_0_core_schema.sql L72). O frontend persiste mutações via save debounced 1.5s com retry/backoff (useAppData.ts L159-186).
- `automation_runs` migration declara explicitamente: "O motor roda no backend com service_role (nunca no cliente)" (fase_12_1 L34) — contrariado pela existencia do motor no cliente.
- `undoToast` existe no App (App.tsx L101, L441-447) mas não é usado pelo motor de automação (grep: nenhuma referencia em useAutomationEngine/AutomationView).

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

### Revalidacao Rodada 2 (status por item)

**(1) Dois motores, idempotencia divergente — [PERSISTE]**
- Frontend: `useEffect` em useAutomationEngine.ts L64-173, deps `[tasks, automationRules, activityLog, activityLogLoading, isDataLoaded]`; guarda de idempotência por **parsing de string** no activity_log (tag `#automation:<ruleId>` + `action === 'status_changed'` + `createdAt.slice(0,10) === todayStr`, L108-113). Backend: ciclo diário via scheduler (scheduler.service.ts L16-19) com idempotência por `automation_runs` (UNIQUE rule+task+date, fase_12_1 L31).
- **Não há comunicação entre os dois**: o frontend nunca consulta/grava `automation_runs` (as funções existem no repositório mas não são chamadas) e o backend grava activity_log **sem** a tag `#automation` (automation.service.ts L77/80/88: `logDetails` sem tag). Logo, a guarda do frontend não reconhece aplicações do backend e vice-versa.
- Consequência: com `SUPABASE_SERVICE_ROLE_KEY` configurada e app aberto no mesmo dia, a mesma regra pode ser aplicada 2x no mesmo dia (fonte de verdade indefinida; risco de `raise_priority` escalar 2 níveis/dia). Hoje o impacto real é limitado porque o gatilho `overdue` do backend está morto (ver item 2), mas `stale_in_progress` e `reschedule` do backend funcionam e podem duplicar com o frontend.

**(2) daysOverdue com comparacao de string — [RESOLVIDO no frontend / PERSISTE no backend e na view]**
- Frontend: corrigido (T7) — `isBeforeDay` + `normalizeDueDate` (useAutomationEngine.ts L83-88; dateUtils.ts L55-67, L120-125). OK para `due_date` timestamptz.
- Backend: **NÃO corrigido** — `if (task.due_date && task.due_date < todayStr)` (automation.service.ts L40) compara string bruta; com `due_date timestamptz` (serializado pelo PostgREST como ISO com offset, ex. `2025-06-10T00:00:00+00:00`), `task.due_date < '2025-06-10'` é sempre `false` (posição 10: `T` vs fim-de-string). Mesmo se passasse, `new Date(task.due_date + 'T12:00:00')` gera `Invalid Date` → `NaN >= triggerDays` é falso (L41-44). **O gatilho `overdue` do backend nunca dispara em produção** para qualquer `due_date` não-nulo. Só `stale_in_progress` funciona (usa `created_at.slice(0,10)`, L48-51).
- View: pré-visualização ainda usa `t.dueDate < todayLocalStr()` bruto (AutomationView.tsx L150) → subconta tarefas com dueDate timestamptz; e `createdAt.slice(0,10)` em UTC (L145).

**(3) Acoes aplicadas sem confirmacao — [PERSISTE]**
- `raise_priority`, `set_status` e `reschedule` são aplicados sem confirmação do usuário e sem feedback: nenhum toast/undo (o `undoToast` existe no App L101 mas o motor não o usa), nenhum aviso na UI de que a automação agiu. O único rastro é o activity_log (se `recordActivity` não falhar silenciosamente). O texto da view até divulga ("Regras que agem sozinhas", L158), mas não há auditoria visível nem reversão.

**(4) recordActivity fora das deps do useEffect — [RESOLVIDO com ressalva]**
- Comentário documenta a escolha como deliberada (L39-45). Risco de stale closure é baixo: `recordActivity` é `useCallback([session?.user?.id])` (useAppData.ts L77-92) e usa update funcional (`setActivityLog(prev => ...)`), sem estado antigo capturado. Ressalva: (a) se a identidade da sessão mudar em runtime, o efeito mantém o closure antigo até uma dep mudar; (b) `activityLog` nas deps faz o motor reavaliar **todas** as regras × tarefas a cada entrada de log (inclusive de ações manuais), O(regras×tarefas) por mudança de log.
- **Falha relacionada na própria guarda de idempotência**: `entry.createdAt.slice(0,10)` usa `new Date().toISOString()` (UTC) comparado com `todayStr` **local** (useAutomationEngine.ts L112 + useAppData.ts L88). Perto da meia-noite (UTC±), a guarda não reconhece as próprias entradas do dia e a regra pode ser **reaplicada no mesmo dia** (ex.: 23:30 local em UTC-3 → entrada com data UTC de amanhã). É exatamente a classe de bug que a migration fase_12_1 (L5-10) diz ter resolvido — mas só para o backend.

**(5) Idempotencia por dia impede re-aplicacao apos mudar triggerDays — [PERSISTE]**
- Guarda é per-dia nos dois motores (frontend L108-113; backend UNIQUE rule+task+date). Se o usuário mudar `triggerDays` de 3 para 1 no mesmo dia, tarefas já processadas só voltam a ser avaliadas no dia seguinte. Comportamento por design, mas sem feedback de que a mudança não terá efeito imediato.

**(6) set_status com actionValue default 'postponed' silencioso — [PERSISTE]**
- `actionValue` default `'postponed'` no estado do form (AutomationView.tsx L69); `openEditForm` cai para `'postponed'` quando a regra não tem `actionValue` (L86). Regra `set_status` sem `actionValue` (ex.: criada via IA, `handleCreateAutomationRuleFromAI` L191-199) **não faz nada silenciosamente** em ambos os motores (`rule.actionValue && rule.actionValue !== task.status`, useAutomationEngine.ts L129-131; automation.service.ts L78). O usuário que editar essa regra vê "Adiado" pré-selecionado e, ao salvar, grava `postponed` sem perceber.

### Problemas adicionais identificados na Rodada 2

**P-A. Edicao de regra NAO persiste (perda de dados).** `handleUpdateRule` só atualiza estado local (useAutomationEngine.ts L206-208); não existe `updateAutomationRule` (campos) no repositório — só `updateAutomationRuleEnabled` (automations.repository.ts L93-100). Editar nome/gatilho/dias/ação e recarregar → alterações perdidas. A feature E1 (editar, AutomationView.tsx L341-347) é funcionalmente falsa em persistência.

**P-B. Backend desalinhado em fuso e formato.** `reschedule` do backend usa `newDate.toISOString().slice(0,10)` (UTC, automation.service.ts L84) enquanto o frontend usa `toLocalDateStr` (local, useAutomationEngine.ts L145); `todayStr` do backend é UTC (`toISOString().slice(0,10)`, L132) vs local no frontend; `stale_in_progress` backend usa `created_at.slice(0,10)` UTC (L48). Mesma regra aplicada pelos dois motores pode produzir datas diferentes.

**P-C. Pre-visualizacao de impacto incorreta.** Conta **todas** as tarefas atrasadas, sem aplicar `triggerDays` (AutomationView.tsx L150: `tasks.filter(t => t.status !== 'completed' && t.dueDate < todayLocalStr())`), enquanto o motor só age com `daysOverdue >= triggerDays`. O número exibido ("Esta regra afetaria X tarefas atrasadas hoje") superestima o impacto real e usa comparação de string com timestamptz (subconta). Apenas o branch `stale_in_progress` aplica os dias (L142-149).

**P-D. Cascata sem limite e sem ordenacao.** No mesmo ciclo do efeito, **várias regras** podem gerar mutações para a mesma tarefa (todas aplicadas num `setTasks` único, L162-168): ex. regra `raise_priority` + regra `set_status` + regra `reschedule` simultâneas; prioridade pode subir 2 níveis/dia com 2 regras. Sem orçamento diário, sem teto de regras, sem prioridade/ordem configurável (ordem = `created_at asc`, automations.repository.ts L30).

**P-E. Divergencia de fontes de verdade de "hoje" e ausencia de disparo temporal real.** `todayStr` é capturado uma vez no App (`const todayStr = todayLocalStr()`, App.tsx L32) e nunca rola à meia-noite; o frontend só avalia quando deps mudam (app aberto + interação). Backend roda 1x/dia na janela `DIGEST_HOUR_UTC` (default 8h UTC, env.ts L35) — horário global, sem timezone por usuário (assimetria já documentada em FASE_0_DIAGNOSTICO_REFACTORING.md L309). Tarefa que vence à 1h da manhã só dispara quando o app abre ou na janela UTC das 8h.

## 4. Comparacao com o padrao do mercado (Motion, Zapier/IFTTT, Todoist zero automacao)

- **Motion**: automação é o núcleo do produto — reagendamento inteligente contínuo, regras com múltiplas condições, e **histórico/execuções visíveis** com efeito explicado. O M14 tem gatilho único (2 tipos) e ação única por regra, sem condições combinadas, sem agendamento próprio.
- **Zapier/IFTTT**: padrão de automação maduro = gatilho→ação com **teste de regra** (test run), logs de execução por passo, status de sucesso/erro por execução, e **limites/planos** explícitos. O M14 não tem teste, nem log de execução visível (a tabela `automation_runs` existe mas nada na UI a consome), nem tratamento de erro visível (erros viram `console.error`).
- **Todoist (zero automação)**: baseline honesto — o M14 está à frente (tem motor real + templates + pré-visualização), mas o diferencial mínimo aceitável de mercado (feedback de execução, undo, confirmação de ações destrutivas) não existe.
- **Em resumo**: o M14 está entre o Todoist (nada) e o Zapier (padrão maduro): o esqueleto existe e funciona quando o app está aberto, mas falta confiabilidade (2 motores divergentes), observabilidade (execuções/erros) e controle (confirmação, limites, teste).

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Persistencia da edicao de regra (handleUpdateRule local-only) | Errado (perda de dados) | Editar e recarregar perde a alteração — feature E1 enganosa |
| Gatilho `overdue` do backend morto (timestamptz vs string) | Errado | Backend nunca age em tarefas atrasadas; motor duplicado é inútil para o caso de uso principal |
| Fonte de verdade unica entre os 2 motores + idempotencia compartilhada | Errado | Dupla aplicação da mesma regra no mesmo dia (prioridade escala 2x) |
| Feedback ao usuario (toast/undo) quando a automacao age | Atras-do-mercado | Ações silenciosas quebram confiança; Motion/Zapier mostram execução |
| Historico de execucoes visivel (automation_runs existe, sem consumidor) | Atras-do-mercado | `fetchAutomationRuns`/`recordAutomationRun` implementados e mortos; usuário não sabe o que a automação fez |
| Confirmação para ações destrutivas (set_status, reschedule) | Atras-do-mercado | Mudar status/reagendar sem consentimento gera dados inesperados |
| Gatilhos e condições adicionais (vencendo em N dias, categoria, concluir, múltiplas condições, tempo real) | Atras-do-mercado | Escopo atual (2 gatilhos, 3 ações, 1 condição) cobre só o caso "esqueci a tarefa" |
| Teste de regra (dry-run/test run) | Atras-do-mercado | Pré-visualização existe mas não simula a regra (ver P-C); sem teste, regras erradas agem no mundo real |
| Limites/controle de cascata (nº regras, orçamento diário, ordenação) | Atras-do-mercado | Muitas regras ativas podem mutilar a mesma tarefa no mesmo ciclo |
| Acessibilidade (toggle sem role/aria, botões só com title, labels sem htmlFor) | Incompleto | AutomationView.tsx L349-355 (toggle sem `role="switch"`/`aria-checked`), L341-363 (ícones só com `title`), L183-217 (labels sem `htmlFor`) |
| Tratamento de erro visivel (create/delete/updateEnabled fire-and-forget) | Incompleto | `createAutomationRule` retorna null em erro e o usuário não vê nada (automations.repository.ts L76-79) |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Unificar o motor no backend como fonte de verdade**: manter `automation_runs` como idempotência única; no frontend, parar de aplicar mutações e apenas **exibir** as execuções (ou aplicar via backend e sincronizar). No mínimo: fazer o frontend checar/gravar `automation_runs` (funções já existem: `hasAutomationRunToday`/`recordAutomationRun`) e fazer o backend escrever a tag `#automation:<ruleId>` no activity_log para compatibilidade.
2. **Corrigir o gatilho `overdue` do backend**: usar `normalizeDueDate`-equivalente no service (ex.: comparar `due_date::date < todayStr` via SQL ou normalizar em JS antes de comparar/concatenar) e alinhar `todayStr` ao fuso do usuário (coluna de timezone ou fuso via `user_id`).
3. **Persistir a edição de regra**: adicionar `updateAutomationRule(ruleId, updates)` no repositório e chamá-lo em `handleUpdateRule` (useAutomationEngine.ts L206-208).
4. **Feedback + undo**: ao aplicar mutações, disparar `setUndoToast` (infra já existe, App.tsx L101/L441-447) com ação de reversão (guardar snapshot `{taskId, prior: Partial<Task>}`) e registrar as execuções em `automation_runs` no cliente também.
5. **Corrigir a pré-visualização** (AutomationView.tsx L141-150): aplicar o mesmo cálculo do motor (`normalizeDueDate` + `daysOverdue >= triggerDays`) e rotular como estimativa, não como fato.
6. **Corrigir a guarda de idempotência do frontend**: comparar datas normalizadas em fuso local (`isoToLocalDateStr(entry.createdAt)` ou `todayLocalStr()`), e incluir `'rescheduled'` na checagem de ação para a guarda cobrir `reschedule` (hoje a guarda só reconhece `status_changed`).
7. **Controle de cascata/limites**: por ciclo, no máximo 1 ação por tarefa (priorizar por ordem de regra e ação não-destrutiva primeiro), teto configurável de regras e de execuções/dia.
8. **Conferir `actionValue` na criação/edição**: validar que `set_status` exija `actionValue` explícito (não aceitar default silencioso) e remover o fallback cego `|| 'postponed'` (L86).
9. **Acessibilidade e observabilidade**: `role="switch"`+`aria-checked` no toggle, `aria-label` nos botões de ícone, `htmlFor`/`id` nos labels, e superfície de "execuções" na view consumindo `fetchAutomationRuns`.

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Unificar motores / idempotencia compartilhada | Correção (arquitetura) | Alto (dupla aplicação de dados) | Médio | **P0** | Risco de corromper prioridade/status/dueDate com 2 engines agindo no mesmo dia |
| Corrigir gatilho overdue do backend | Correção (bug) | Alto (função principal morta) | Baixo | **P0** | `task.due_date < todayStr` com timestamptz nunca é true — motor backend inútil p/ overdue |
| Persistir edição de regra | Correção (perda de dados) | Alto | Baixo | **P0** | Editar e perder a mudança no reload quebra a feature E1 |
| Corrigir guarda de idempotência (fuso + rescheduled) | Correção (bug) | Médio (reaplicação em borda de dia) | Baixo | **P1** | Bug de meia-noite pode dobrar ações no mesmo dia |
| Corrigir pré-visualização de impacto | Correção (bug) | Médio (informação errada ao usuário) | Baixo | **P1** | Número exibido não corresponde ao que a regra faz |
| Feedback/undo das ações | Melhoria (mercado) | Alto (confiança) | Médio | **P1** | Diferencial mínimo vs Motion/Zapier; infra de toast já existe |
| Histórico de execuções na UI | Melhoria (mercado) | Médio | Médio | **P2** | Tabela e funções prontas, falta consumidor |
| Confirmação de ações destrutivas | Melhoria (mercado) | Médio | Médio | **P2** | Alinhar com expectativa de consentimento |
| Limites e controle de cascata | Melhoria (robustez) | Médio | Médio | **P2** | Evita regras múltiplas mutilando a mesma tarefa |
| Mais gatilhos/condições + test run | Melhoria (mercado) | Alto (valor) | Alto | **P3** | Expande o escopo além de "tarefa esquecida" |
| Acessibilidade | Melhoria (qualidade) | Baixo-Médio | Baixo | **P3** | toggle/labels/botões sem ARIA |

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 4.5/10**

O módulo tem um esqueleto real e funcional no frontend (regras, templates, pré-visualização, log de atividade), mas é inseguro como produto: dois motores divergentes sem fonte de verdade única, edição de regra que não persiste, gatilho `overdue` do backend morto por comparação de string com timestamptz, ações aplicadas sem confirmação nem feedback, e idempotência frágil perto da meia-noite — antes de escalar em funcionalidades, é preciso decidir quem é o motor único e corrigir as bases de dados e de idempotência.

---

### Conflitos documentais (subsecao final)

1. **Migration fase_12_1 (L34) vs codigo real**: "O motor roda no backend com service_role (nunca no cliente)" — falso; o motor principal que efetivamente age é o `useEffect` do frontend (useAutomationEngine.ts), e o frontend nunca usa `automation_runs`.
2. **Migration fase_12_1 (L5-10) vs guarda do frontend**: a migration documenta a fragilidade da guarda por parsing de string no activity_log ("Se a gravação do log falhasse... a ação era reaplicada") como problema **resolvido**; mas o frontend continua usando exatamente essa guarda (L108-113), agora com um segundo bug de fuso (UTC vs local).
3. **Comentario do hook (useAutomationEngine.ts L39-45) vs achados**: "A guarda de idempotência usa o activityLog persistido no Supabase... para sobreviver a reloads sem duplicar automação" — a guarda não reconhece aplicações do backend (sem tag) nem entradas `rescheduled`; "Não modificar esta lógica sem evidência de bug real" — a evidência de bug real está documentada neste relatório (itens 1, 2 e 4).
4. **Doc AUDITORIA_COMPLETA_FASES_0_7.md (L83-85, L238-240)**: `recordAutomationRun`/`hasAutomationRunToday`/`fetchAutomationRuns` marcadas como implementadas ✅ — tecnicamente existem, mas **sem nenhum consumidor** (mortas); a auditoria anterior as listou como funcionalidade entregue sem verificar uso.
5. **AutomationView.tsx L158 ("Rodam sempre que uma tarefa muda") vs backend**: o backend só roda na janela `DIGEST_HOUR_UTC` (8h UTC global); a frase só descreve o motor do frontend.
6. **server/types/automation.ts L13-21 vs types.ts L364-376**: tipos duplicados em dois lugares (frontend/backend) com drift potencial (ex.: backend `AutomationRuleRow` não tem `created_at`, frontend tem) — dois contratos para a mesma entidade.

---

### Resumo (max 50 linhas)

**Nota:** 4.5/10 — esqueleto funcional no frontend, mas inseguro: 2 motores divergentes, edição sem persistência, backend overdue morto, ações sem feedback.

**5 problemas (errado/crítico):**
1. Dois motores (frontend useEffect vs backend scheduler) com idempotência incompatível (activity_log tag vs automation_runs UNIQUE) e zero comunicação — dupla aplicação possível no mesmo dia (useAutomationEngine.ts L108-113; automations.repository.ts L124-155; migration fase_12_1 L31).
2. Gatilho `overdue` do backend morto: `task.due_date < todayStr` + `+ 'T12:00:00'` com `due_date timestamptz` → comparação de string sempre false/NaN (automation.service.ts L40-44; schema L72).
3. Edição de regra não persiste: `handleUpdateRule` só atualiza estado local; não existe `updateAutomationRule` no repositório (useAutomationEngine.ts L206-208; automations.repository.ts).
4. Guarda de idempotência do frontend quebrada em borda de dia (createdAt UTC vs todayStr local) e cega para ação `rescheduled` (useAutomationEngine.ts L108-113, L151; useAppData.ts L88).
5. Ações aplicadas silenciosamente sem confirmação/undo/toast (infra `undoToast` existe, App.tsx L101, mas não é usada) e cascata sem limite: várias regras agem na mesma tarefa no mesmo ciclo (L162-168).

**5 gaps (ausente/atrás do mercado):**
1. Sem histórico de execuções visível — `automation_runs`/`fetchAutomationRuns` existem sem consumidor.
2. Sem feedback ao usuário quando a automação age (Motion/Zapier mostram execução e efeito).
3. Sem confirmação para ações destrutivas (set_status/reschedule).
4. Sem test run/dry-run e pré-visualização incorreta (conta atrasadas sem aplicar triggerDays, view L150).
5. Sem limites (nº regras, orçamento/dia, ordenação) e sem acessibilidade (toggle sem role/aria, labels sem htmlFor).

**Padrões transversais:**
- Datas por string em todo lugar (view, backend) apesar de `normalizeDueDate`/`isBeforeDay` existirem — adoção inconsistente do utilitário.
- "Falso fix": infraestrutura criada (automation_runs, funções de run) sem consumidor; comentários afirmando correção (hook L39-45, migration L5-10) contradizem o código.
- Fire-and-forget sem erro visível (recordActivity, create/delete/updateEnabled) — falhas silenciosas.
- UTC vs local inconsistente (todayStr, createdAt, reschedule backend, stale created_at).
- Dois contratos de tipo duplicados (types.ts vs server/types/automation.ts).

**Informacao insuficiente:**
- Se `SUPABASE_SERVICE_ROLE_KEY` está configurada em produção (sem ela, o motor backend nunca roda — scheduler desativado, scheduler.service.ts L11-14); sem isso, a dupla aplicação é potencial, não confirmada em runtime.
- Serialização real do PostgREST para `due_date` (assumido ISO com offset; confirmar com dados reais para atestar o item 2 empiricamente).
- Tamanho do activity_log/índices e volume real de regras×tarefas (impacto de performance do efeito O(regras×tarefas) por mudança de log).
- Se há UI de atividade que mostre as entradas de automação ao usuário final (existência do log não prova visibilidade).
- Comportamento de `recordActivity` em falha de rede (gravação otimista local vs falha na persistência — a guarda depende da entrada local, que existe, mas o estado real do Supabase pode divergir).

---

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

---

# M16 - Autenticação e conta

## 1. Função no produto/sistema

Autenticação, gestão de sessão, e administração de conta do Organiza Hub. Inclui login/registro por email+senha, login via Google OAuth, bypass offline para desenvolvimento, troca de senha, exclusão de conta, e preferências de perfil. O módulo é a porta de entrada do sistema — toda a experiência do usuário depende dele.

## 2. O que já existe (evidência direta, sem opinião)

### 2.1 Fluxo de autenticação (AuthView.tsx)
- Formulário de email+senha com toggle **Entrar** / **Criar conta** (linhas 15-145)
- `supabase.auth.signInWithPassword` para login (linha 59); `supabase.auth.signUp` para registro (linha 65)
- `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin, access_type: 'offline', prompt: 'consent', scopes: 'https://www.googleapis.com/auth/calendar.events' } })` (linhas 33-43)
- Botão "Modo Offline (Admin23)" condicionado ao prop `onOfflineLogin` (linhas 263-272)
- Link "Esqueceu?" exibe mensagem de suporte em vez de fluxo de reset (linha 174)
- Erro exibido em `<div>` sem `role="alert"` ou `aria-live` (linhas 201-205)
- URL `/entrar?mode=register` interpretado via `URLSearchParams` (linha 13)

### 2.2 Hook de autenticação (useAppAuth.ts)
- `useEffect` com `supabase.auth.getSession()` inicializa sessão (linha 21)
- `onAuthStateChange` escuta SIGNED_IN, atualiza estado, salva `provider_refresh_token` via `saveGoogleRefreshToken` (linhas 28-43)
- `handleLogout`: limpa localStorage por prefixos (`orga_app_`, `organiza:`, `custom_ai_`, `habit_insights_cache_`, `organiza_hub_`, `read_notification_ids`), depois chama `supabase.auth.signOut()` (linhas 59-88)
- `handleOfflineLogin`: condicionado a `import.meta.env.DEV` (linha 128); cria mock session com `id: 'offline-dev-admin'` (linhas 132-150)
- `enterApp`: redireciona para `/entrar?mode=register` (linhas 90-98)
- Monkey-patch de `window.history.pushState`/`replaceState` para rastrear `currentPath` (linhas 106-116)

### 2.3 Repositório de conta (account.repository.ts)
- `changePassword(newPassword)`: `supabase.auth.updateUser({ password })` (linha 19)
- `deleteAccount()`: envia `POST /api/account/delete` com Bearer token (linhas 31-55)

### 2.4 Backend de exclusão (account.service.ts)
- Valida sessão via `supabaseAdmin.auth.getUser(token)` (linha 13)
- Remove anexos do bucket 'attachments' (linhas 21-33)
- Exclui usuário via `supabaseAdmin.auth.admin.deleteUser(userId)` (linha 35)
- Rate limit: 5 requisições/hora (`accountDeleteLimiter`, rateLimits.ts linhas 31-37)

### 2.5 Backend Google refresh token (calendar.controller.ts / calendar.repository.ts)
- `saveGoogleRefreshToken`: `POST /api/auth/google-token` com `{ refreshToken }` (calendar.repository.ts linha 54)
- Backend valida sessão via `getAuthenticatedUserId` (calendar.controller.ts linha 26)
- Erro silencioso: caller apenas `console.warn` (useAppAuth.ts linha 41)

### 2.6 Preferências locais (preferences.repository.ts)
- `prefs` wrapper para localStorage com prefixo `orga_app_` (linha 13)
- Armazena: `last_user_id`, `user_name`, `user_email`, `active_tab`, `theme`, `dark_mode`, `sidebar_collapsed`, `timezone`, `week_starts_on`, `ai_settings`, preferências de notificação, `recent_searches`, `habit_insights_cache`
- `getHasEnteredApp`/`setHasEnteredApp` definidos (linhas 64-74) mas **nunca chamados** no código ativo

### 2.7 Perfil editável (ProfileSettingsPanel.tsx)
- Nome e email editáveis localmente: `setUserName(localName)` e `setUserEmail(localEmail)` (linhas 32-33)
- A mudança é salva apenas em localStorage via `prefs` (useAppAuth.ts linhas 56-57)
- **Não atualiza Supabase Auth** — email pode divergir

### 2.8 Troca de senha (PasswordSettingsPanel.tsx)
- Valida mínimo 6 caracteres e confirmação (linhas 21-28)
- Chama `changePassword(newPassword)` do `account.repository` (linha 31)
- Feedback de sucesso/erro exibido por 4 segundos (linha 41)

### 2.9 Zona de Risco (DangerZonePanel.tsx)
- Logout, exclusão de conta, limpar dados, carregar dados de exemplo — todos com ConfirmDialog (linhas 120-160)
- Exclusão de conta chama `deleteAccount()` e depois `onLogout()` (linhas 46-58)

### 2.10 App.tsx — roteamento
- Páginas públicas: `/privacy-policy`, `/terms-of-service` (linhas 222-227)
- Landing page `/` (linhas 230-238)
- Login `/entrar` ou `/login` (linhas 242-254)
- Redirect automático para `/dashboard` se autenticado (linhas 233, 246, 264)
- Nenhuma rota protegida por componente — guarda em `if (!session)` (linha 261)

### 2.11 Acessibilidade de AuthView
- `type="email"` e `required` nos inputs (linhas 157-158)
- Erro e mensagem em `<div>` sem `role="alert"` ou `aria-live` (linhas 201-211)
- Ícones SVG com `aria-hidden="true"` no Google (linha 253)
- Botão de mostrar/esconder senha presente (linha 192)
- Sem foco automático no primeiro campo

## 3. Avaliação crítica (lista numerada)

### Problemas (erros)

1. **Backdoor offline visível em produção (AuthView.tsx 263-272, useAppAuth.ts 125-151)**
   - Botão "Modo Offline (Admin23)" é renderizado em produção porque `onOfflineLogin` é sempre passado (App.tsx linha 253). A guarda `if (!import.meta.env.DEV)` (useAppAuth.ts linha 128) bloqueia a execução, mas o botão expõe ao usuário final a existência de um bypass de autenticação com identidade admin hardcoded (`offline-dev-admin`). O código hardcoded é um risco de segurança se o build de produção for mal configurado.
   - *Evidência*: `AuthView.tsx` linha 263 `{onOfflineLogin && (<button>...)}`; `App.tsx` linha 253 `<AuthView ... onOfflineLogin={handleOfflineLogin} />`; `useAppAuth.ts` linha 128 `if (!import.meta.env.DEV) { console.warn(...); return; }`

2. **Registro não cria onboarding (core.repository.ts 280-282, useAppData.ts 145-149)**
   - `initUserData` é um no-op (linha 280-282). Novo usuário loga e vê app vazio — sem dados de exemplo, sem tour, sem mensagem de boas-vindas. `getHasEnteredApp`/`setHasEnteredApp` (preferences.repository.ts 64-74) existem mas nunca são chamados. A experiência de primeiro login é confusa.
   - *Evidência*: `core.repository.ts` linha 280 `export async function initUserData(_userId: string): Promise<void> { return Promise.resolve(); }`; `useAppData.ts` linhas 145-149 `await initUserData(session.user.id); setTasks([]); setGoals([]); ...`

3. **Email do usuário editável localmente sem sincronizar com Supabase Auth (ProfileSettingsPanel.tsx 33, useAppAuth.ts 56-57)**
   - ProfileSettingsPanel permite editar o email, que é salvo em localStorage (`prefs.setUserEmail`). O email real do Supabase Auth permanece inalterado. O sistema passa a ter duas fontes de verdade: o email exibido na UI (localStorage) e o email de autenticação (Supabase). Cria confusão e risco de o usuário achar que trocou o email de login.
   - *Evidência*: `ProfileSettingsPanel.tsx` linha 33 `setUserEmail(localEmail)`; `useAppAuth.ts` linha 57 `useEffect(() => { prefs.setUserEmail(userEmail); }, [userEmail]);` — sem chamada a Supabase.

4. **"Esqueceu sua senha?" não implementa reset — apenas mensagem de suporte (AuthView.tsx 174)**
   - O link de "Esqueceu?" exibe mensagem "Entre em contato com o suporte para redefinir sua senha." (linha 174). Não há fluxo de `supabase.auth.resetPasswordForEmail()` nem tratamento de recovery URL. Usuário não consegue redefinir senha sem contatar o suporte manualmente — funcionalidade básica ausente.
   - *Evidência*: `AuthView.tsx` linha 174 `onClick={(e) => { e.preventDefault(); setMessage('Entre em contato com o suporte para redefinir sua senha.'); }`

5. **saveGoogleRefreshToken sem feedback de erro ao usuário (useAppAuth.ts 40-42)**
   - Se o salvamento do refresh token do Google falha (rate limit ou erro de rede), apenas `console.warn` é emitido. O usuário não é notificado. O Google Calendar Sync quebra silenciosamente mais tarde (token expirado, sem refresh).
   - *Evidência*: `useAppAuth.ts` linhas 40-42 `saveGoogleRefreshToken(...).then(ok => { if (!ok) console.warn('[useAppAuth] Falha ao guardar refresh_token do Google...'); })`

### Incompletudes

6. **Logout não limpa `orga_planning_templates` (useAppAuth.ts 63-70)**
   - A chave `orga_planning_templates` (usePlanningTemplates.ts linha 8) não é coberta por nenhum prefixo da lista de limpeza. O prefixo `orga_app_` não alcança `orga_planning_templates`. Vazamento de templates de planejamento entre contas no mesmo navegador.
   - *Evidência*: `usePlanningTemplates.ts` linha 8 `const STORAGE_KEY = 'orga_planning_templates';`; `useAppAuth.ts` linhas 63-70: prefixos não incluem `orga_` (apenas `orga_app_`).

7. **Google OAuth redirectTo = window.location.origin perde estado de navegação (AuthView.tsx 36)**
   - Após OAuth, o navegador retorna a `window.location.origin` (ex: `https://app.organizahub.com/`). O App.tsx então redireciona para `/dashboard`. Qualquer parâmetro de URL ou contexto de navegação anterior é perdido. Em dev, `origin` é `http://localhost:5173` — fora de contexto de produção. O `mode=register` não é preservado via OAuth.
   - *Evidência*: `AuthView.tsx` linha 36 `redirectTo: window.location.origin`

8. **Monkey-patch de pushState/replaceState frágil (useAppAuth.ts 106-116)**
   - O hook substitui funções globais do History API para rastrear mudanças de rota. Se o componente montar duas vezes (ex: StrictMode do React), o patch é aplicado duas vezes sem proteção. A limpeza (linhas 118-122) restaura a original, mas se falhar, o patch fica permanente.
   - *Evidência*: `useAppAuth.ts` linhas 106-116

9. **Acessibilidade insuficiente no AuthView (AuthView.tsx 201-211)**
   - Mensagens de erro e sucesso são `<div>` sem `role="alert"`, `aria-live="polite"` ou `aria-atomic`. Leitores de tela não anunciam feedback de autenticação. Sem indicação de estado de carregamento para leitores de tela (Loader2 com `aria-hidden` não é anunciado).
   - *Evidência*: `AuthView.tsx` linhas 201-211: `<div className="rounded-xl bg-red-950/40..."><p className="text-xs...">{error}</p></div>` — sem atributos ARIA.

10. **Nenhuma rota tem lazy loading ou guarda de autenticação no nível de rota (App.tsx 222-266)**
    - O roteamento é feito por `if (currentPath === X)` — todo o código é importado e carregado no início. A verificação de sessão é inline, não componível. Qualquer rota autenticada expõe o guard `if (!session) { window.location.pathname = '/entrar'; }` que é um page reload completo, perdendo estado da aplicação.
    - *Evidência*: `App.tsx` linhas 222-266

### Atraso em relação ao mercado (gaps competitivos)

11. **Sem autenticação biométrica/WebAuthn, sem 2FA, sem MFA (em nenhum arquivo)**
    - Todoist, Notion e serviços modernos oferecem 2FA/MFA. O Organiza Hub depende exclusivamente de email+senha e Google OAuth.

12. **Sem suporte a SSO/SAML/Enterprise (em nenhum arquivo)**
    - Supabase suporta SSO, mas o app não expõe configuração.

13. **Sem fluxo de reset de senha (AuthView.tsx 174)**
    - Todoist e Notion têm self-service password reset. Aqui o usuário precisa contatar suporte manualmente.

14. **Sem lazy loading ou code splitting por rota (App.tsx 222-266)**
    - Todo o bundle é carregado independente da rota. Notion e apps modernos fazem lazy loading.

15. **Sem analytics de login (falha de login, origem, dispositivo)**
    - Nenhum log de tentativa de login, sucesso, falha, ou métrica de segurança.

## 4. Comparação com o padrão do mercado (Todoist, Notion, Supabase auth patterns)

| Aspecto | Organiza Hub | Todoist | Notion | Supabase padrão |
|---------|--------------|---------|--------|-----------------|
| Reset de senha | ❌ Apenas msg de suporte | ✅ Self-service | ✅ Self-service | ✅ `resetPasswordForEmail` built-in |
| 2FA/MFA | ❌ Não | ✅ 2FA | ✅ 2FA | ✅ Suportado via API |
| Onboarding pós-registro | ❌ App vazio | ✅ Tour guiado | ✅ Template picker | ✅ `onAuthStateChange` + redirect |
| Sessão entre contas (logout) | ⚠️ Quase completo (1 chave escapa) | ✅ Limpeza total | ✅ Limpeza total | N/A (client-side) |
| Feedback de erro OAuth | ❌ Silencioso | ✅ Toast + ação | ✅ Banner | N/A |
| Acessibilidade em login | ❌ Sem aria-live | ✅ ARIA labels | ✅ ARIA labels | N/A |
| Roteamento lazy | ❌ Bundle único | ✅ Code splitting | ✅ Code splitting | N/A |
| Profile sync com Auth | ❌ Email local editável | ✅ Perfil centralizado | ✅ Perfil centralizado | ✅ `updateUser` |

## 5. Funcionalidades ausentes ou fracas

| Gap | Classificação | Por que importa |
|-----|---------------|-----------------|
| **Reset de senha ausente** | Crítico | Usuário bloqueado fora da conta sem poder recuperar acesso |
| **Onboarding pós-registro** | Alto | Novo usuário vê app vazio — abandono precoce |
| **Email editável sem sync Supabase** | Alto | Duas fontes de verdade; usuário acha que trocou email de login |
| **2FA/MFA** | Médio | Segurança de conta abaixo do padrão de mercado |
| **Google refresh token erro silencioso** | Médio | Calendar sync quebra sem aviso |
| **Logout não limpa `orga_planning_templates`** | Médio | Vazamento de templates entre contas |
| **Acessibilidade no AuthView** | Médio | Usuários de leitores de tela não recebem feedback de autenticação |
| **Botão offline visível em produção** | Alto | Exposição de bypass de autenticação (mesmo que bloqueado) |
| **SSO/SAML/Enterprise** | Baixo | Público-alvo não corporativo (por enquanto) |
| **Analytics de segurança** | Baixo | Sem detecção de ataques de força bruta ou padrões anômalos |

## 6. Melhorias recomendadas

1. **Remover botão offline em produção**: Condicionar a renderização do botão a `import.meta.env.DEV` no próprio AuthView, não apenas a guarda no handler. Ou usar variável de ambiente para compilar o botão condicionalmente.

2. **Implementar reset de senha**: Usar `supabase.auth.resetPasswordForEmail()` com um redirect URL que capture o recovery token e exiba formulário de nova senha.

3. **Criar onboarding pós-registro**: Detectar primeiro login via `onAuthStateChange` + `getHasEnteredApp` (já existe mas não usado). Exibir dados de exemplo, tour guiado, ou mensagem de boas-vindas.

4. **Sincronizar email com Supabase Auth no ProfileSettingsPanel**: Ao salvar perfil, chamar `supabase.auth.updateUser({ email: localEmail })` e exibir confirmação de verificação (se o email mudou).

5. **Adicionar feedback de erro para refresh token do Google**: Exibir toast ou notificação quando `saveGoogleRefreshToken` retorna false, com ação de relogin.

6. **Adicionar `orga_planning_templates` à lista de limpeza de logout**: Estender o array PREFIXES para incluir `'orga_planning_templates'` ou o prefixo `orga_` isolado (avaliar impacto).

7. **Melhorar acessibilidade do AuthView**: Adicionar `role="alert"` e `aria-live="polite"` nas mensagens de erro, `aria-busy` no botão de submit durante loading, `aria-label` nos ícones.

8. **Simplificar monkey-patch**: Substituir o patch de History API por um `<Route>` handler ou callback do framework de roteamento. Se mantiver, adicionar proteção contra dupla aplicação.

9. **Adicionar lazy loading nas rotas**: Usar `React.lazy()` + `Suspense` para carregar código apenas quando a rota é acessada. Reduz bundle inicial e melhora performance.

10. **Adicionar validação de força de senha no registro**: Mínimo 8 caracteres, com número e letra maiúscula — atualmente só `required` no HTML.

## 7. Prioridade

| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|----------|------|---------|---------|------------|---------------|
| Reset de senha (self-service) | Funcionalidade | Alto | Baixo (API Supabase built-in) | **P0** | Usuário pode ficar locked out sem suporte |
| Onboarding pós-registro | Experiência | Alto | Médio (componente + detecção) | **P1** | Reduz churn de novos usuários |
| Botão offline condicionado a DEV | Segurança | Alto | Mínimo (1 linha) | **P1** | Exposição de bypass em produção |
| Email sync com Supabase Auth | Dados | Médio | Baixo (updateUser) | **P1** | Duas fontes de verdade |
| Logout + `orga_planning_templates` | Dados | Médio | Mínimo (1 linha) | **P1** | Vazamento entre contas |
| Feedback erro Google refresh token | UX | Médio | Baixo (toast) | **P2** | Calendar sync quebra silencioso |
| Acessibilidade AuthView | Acessibilidade | Médio | Baixo (aria-live, role) | **P2** | Exclusão de usuários com deficiência |
| Lazy loading rotas | Performance | Médio | Médio (código splitting) | **P2** | Bundle inicial grande |
| 2FA/MFA | Segurança | Médio | Alto (requer setup Supabase) | **P3** | Padrão de mercado, mas não crítico para MVP |
| Simplificar monkey-patch | Manutenibilidade | Baixo | Baixo | **P3** | Risco baixo, apenas fragilidade |
| Analytics de segurança | Segurança | Baixo | Médio | **P3** | Sem auditoria de tentativas |
| SSO/SAML/Enterprise | Escalabilidade | Baixo | Alto | **P4** | Fora do escopo atual |

## 8. Veredito do módulo

**Nota: 5.5 / 10** — Funcionalidades básicas de autenticação operam (login, registro, Google OAuth, exclusão de conta), mas o módulo tem lacunas significativas de segurança, experiência do usuário, e acessibilidade. A ausência de reset de senha self-service é crítica. O onboarding inexistente e o email editável localmente criam confusão. O backdoor offline visível em produção, mesmo mitigado, é preocupante. A limpeza de dados no logout é quase completa, mas o resíduo de `orga_planning_templates` precisa ser corrigido. O uso do Supabase Auth como backend é sólido e bem implementado nos endpoints de exclusão e refresh token.

### Itens de revalidação Rodada 2

| Item | Status | Observação |
|------|--------|------------|
| (1) Offline login condicionado a DEV | **RESOLVIDO** com ressalva | Guarda `import.meta.env.DEV` presente (useAppAuth.ts 128). Botão ainda visível em produção — gating incompleto. |
| (2) saveGoogleRefreshToken sem feedback | **PERSISTE** | Apenas console.warn (useAppAuth.ts 41). Nenhum UI feedback. |
| (3) Logout limpa todos os dados | **ALTERADO** | Cobertura ampla (6 prefixos). Resíduo: `orga_planning_templates` (usePlanningTemplates.ts 8) não é limpo. |
| (4) Registro não cria onboarding | **PERSISTE** | `initUserData` é no-op (core.repository.ts 280). `getHasEnteredApp` definido mas nunca chamado. |
| (5) Google OAuth redirectTo perde estado | **PERSISTE** | `redirectTo: window.location.origin` (AuthView.tsx 36) — sem deep-link preservation. |
| (6) Monkey-patch pushState/replaceState | **PERSISTE** | Patching global History API (useAppAuth.ts 106-116). Cleanup no unmount, mas frágil. |

### Conflitos documentais

- **`getHasEnteredApp`/`setHasEnteredApp` (preferences.repository.ts 64-74)**: API definida e exportada, mas nunca invocada em nenhum fluxo de uso. Parece resquício de funcionalidade planejada. Cria expectativa de onboarding que não existe.
- **`ai_messages_${sessionId}`**: Armazenado via `lsGet`/`lsSet` com prefixo `orga_app_` (ai-sessions.repository.ts 166-171), mas removido via `localStorage.removeItem` direto sem prefixo (linha 145). Código morto: a remoção não encontra a chave real.
- **`handleOfflineLogin` guarda**: Comentário "S4 (auditoria Rodada 2): login offline com id de dev só é permitido em desenvolvimento — nunca em produção (evita backdoor admin)" (useAppAuth.ts 126-127). A intenção documentada está correta, mas a implementação (renderização do botão em produção) contradiz o princípio de *security by obscurity*.

## Checklist de backend security

- [✅] **Offline login condicionado a DEV**: Sim — `if (!import.meta.env.DEV)` (useAppAuth.ts 128). Botão visível em produção mas inerte. Risco: build mal configurado.
- [⚠️] **Logout limpa TODAS as chaves locais**: 6 prefixos cobrem ~20 chaves. Uma chave escapa: `orga_planning_templates` (usePlanningTemplates.ts 8). `sb-*` tokens Supabase limpos pelo `supabase.auth.signOut()`.
- [✅] **Refresh token do Google**: Armazenado no backend via service_role (POST /api/auth/google-token → CalendarController). Cliente não vê o token armazenado. Erro: apenas console.warn, sem feedback ao usuário.
- [❌] **Nome/email do usuário**: Duas fontes de verdade. Email editável localmente sem sincronizar Supabase Auth (ProfileSettingsPanel.tsx 33). Risco de divergência.
- [✅] **Troca de senha**: `updateUser({ password })` via Supabase Auth (account.repository.ts 19). Funciona. Mas sem reset de senha.
- [✅] **Excluir conta**: `POST /api/account/delete` com Bearer token → backend valida com service_role → remove anexos do bucket → `admin.deleteUser`. Rate limit 5/h. Bom.
- [❌] **Acessibilidade do AuthView**: Sem `role="alert"`, `aria-live`, `aria-busy` no loading. Erros não anunciados a leitores de tela.
- [⚠️] **Rotas**: Redirect pós-login para `/dashboard` (App.tsx 233). `/entrar?mode=register` funciona. Sem guarda de rota componível; verificação inline com page reload.

## Resumo

**Nota final: 5.5/10**

**5 problemas principais:**
1. Botão offline visível em produção (expõe bypass de autenticação)
2. Registro não cria onboarding (app vazio confunde novo usuário)
3. Email editável localmente sem sync com Supabase Auth (duas fontes de verdade)
4. Reset de senha ausente — apenas mensagem de "contate o suporte"
5. Google refresh token erro silencioso (Calendar sync quebra sem aviso)

**5 gaps principais:**
1. Logout não limpa `orga_planning_templates` (vazamento entre contas)
2. Google OAuth redirectTo perde estado de navegação
3. Acessibilidade insuficiente (sem aria-live, role=alert)
4. Monkey-patch frágil do History API
5. Nenhuma rota com lazy loading

**Padrões transversais:** O módulo usa Supabase Auth de forma competente nos endpoints de backend, mas a camada de UI/frontend tem lacunas de segurança, UX e acessibilidade. Várias funcionalidades "quase prontas" (hasEnteredApp, logout cleanup) têm resíduos de implementação incompleta. O backdoor offline é o ponto mais crítico — mesmo mitigado, a exposição visual em produção é inaceitável.

**Informação insuficiente:** Não foi possível verificar se o backend remove os dados do usuário das tabelas relacionais (tasks, goals, habits, etc.) na exclusão de conta — o service atual (account.service.ts) remove anexos e chama `admin.deleteUser`, mas a deleção em cascata depende de triggers/configuração do Supabase (foreign key CASCADE ou edge function) que não está no código deste repositório. Também não foi possível verificar a segurança do endpoint `/api/auth/google-token` quanto a rate limiting específico (usa o calendarLimiter genérico de 600/h — adequado). A implementação do `storeGoogleRefreshToken` no backend (CalendarService) não foi auditada — assume-se `service_role`.

---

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

---

## M18 - Landing, termos e privacidade

*Auditoria de produto público (não-núcleo) — Rodada 2. Fontes lidas integralmente: `src/components/LandingView.tsx` (776 linhas), `src/components/TermsOfServicePage.tsx`, `src/components/PrivacyPolicyPage.tsx`, `src/App.tsx`, `src/hooks/useAppAuth.ts`, `src/components/AuthView.tsx` (parcial, fluxo `mode`), `index.html`, `public/`. Nenhum código foi editado.*

### 1. Funcao no produto/sistema

- **Landing (`LandingView.tsx`)** é a vitrine pública montada na rota `/` quando não há sessão (`App.tsx:230-238`); é o único ponto de aquisição de visitantes, com CTAs que encaminham para `/entrar?mode=register` (cadastro) ou `/entrar` (login).
- **Termos de Serviço (`TermsOfServicePage.tsx`)** e **Política de Privacidade (`PrivacyPolicyPage.tsx`)** são páginas legais públicas, renderizadas antes de qualquer checagem de autenticação (`App.tsx:222-227`), acessíveis em `/terms-of-service`, `/termos-servico`, `/privacy-policy` e `/politica-privacidade`.
- O roteamento é feito por `currentPath` (`useAppAuth.ts:12`, atualizado via `popstate`/`pushState`/`replaceState` em `useAppAuth.ts:100-123`); a landing não usa router, apenas navegação por `window.location.href` (`LandingView.tsx:33-40`) e âncoras nativas (`#como-funciona`, `#recursos`, `#filosofia`).
- Público-alvo declarado: Angola (termos regidos pela legislação angolana, `TermsOfServicePage.tsx:118`; Lei n.º 22/11/17 de junho citada em `PrivacyPolicyPage.tsx:91`).

### 2. O que ja existe (evidencia direta, sem opiniao)

**Landing:**
- Cabeçalho fixo com logo, nav por âncoras (`LandingView.tsx:126-128`), botão de tema claro/escuro com `aria-label="Alternar tema"` (`LandingView.tsx:134-141`) e botões "Entrar"/"Começar Agora" (`LandingView.tsx:144-157`).
- Hero com H1, descrição, CTAs "Começar Agora — É Grátis" e "Ver Como Funciona" (`LandingView.tsx:190-206`); selos "Supabase RLS / Gemini IA / Zero Ruído" (`LandingView.tsx:209-225`); mockup de UI 100% construído em CSS (sem imagens externas): janela com abas interativas Kanban/Mapa de Consistência/Revisão Semanal (`LandingView.tsx:229-388`).
- Seções: "Como Funciona" (`id="como-funciona"`, linha 393), bloco "Assistente Gemini Conectado" (linha 499), "Recursos" (`id="recursos"`, linha 534, bento grid de 5 cards), "Filosofia & Arquitetura Técnica" (`id="filosofia"`, linha 632), CTA final (linha 695) e rodapé com "Organiza Hub © 2026", stack "React 19 • TypeScript • Supabase RLS" e botão "Acessar o App" (`LandingView.tsx:740-772`).
- Animações de scroll-reveal via IntersectionObserver (`LandingView.tsx:79-99`); estados `revealedSections` por seção.

**Termos (`TermsOfServicePage.tsx`):** TOC lateral com âncoras (`scrollTo`, linhas 149-152), 4 "quick facts" (linhas 27-48), conteúdo em Markdown com `ReactMarkdown` + `remarkGfm` (linhas 242-253), 10 seções (aceitação, descrição, elegibilidade, conta, conduta, propriedade intelectual, serviços de terceiros, limitação, lei aplicável, contacto), `LAST_UPDATED = '07 de agosto de 2026'` e `CONTACT_EMAIL = 'lucianoamos@gmail.com'` (linhas 11-12), rodapé com ano dinâmico `new Date().getFullYear()` (linha 269).

**Privacidade (`PrivacyPolicyPage.tsx`):** mesma estrutura visual; 8 seções (introdução, dados recolhidos, como usamos, armazenamento/segurança, partilha, direitos, cookies, contacto), mesmos `LAST_UPDATED` e `CONTACT_EMAIL` (linhas 11-12), menciona cookies essenciais sem rastreamento (linha 102), RLS/Supabase, TLS/encriptação em repouso (linha 78), prestadores Supabase/Google Cloud/Railway (linha 86), direitos sob Lei 22/11 de Angola (linha 91).

**Rotas públicas:** `/`, `/privacy-policy`, `/politica-privacidade`, `/terms-of-service`, `/termos-servico`, `/entrar`, `/login` são renderizadas antes dos guards de sessão (`App.tsx:222-266`). Usuário autenticado em `/` é redirecionado a `/dashboard` (`App.tsx:232-236`). Fluxo de cadastro: landing → `/entrar?mode=register` → `AuthView` lê `mode` da URL (`AuthView.tsx:11-13`).

**SEO:** `index.html` tem `<title>Organiza Hub</title>`, `meta description` em pt-PT ("gerir tarefas, notas, hábitos e calendário…") e `lang="en"` (linhas 2, 7, 10); `public/googleaa50508c97d4ce85.html` (verificação Search Console) presente; não há `robots.txt` nem `sitemap.xml`.

### 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **Coerência de idioma quebrada entre superfícies.** Landing é pt-BR ("Começar Agora", "Ver Como Funciona", "tarefas", "usuário" — ex. `LandingView.tsx:196, 686`); Termos/Privacidade são pt-PT ("aceder", "utilizador", "teus", "recolhemos", "contacto" — ex. `TermsOfServicePage.tsx:53, 72, 122`; `PrivacyPolicyPage.tsx:51, 98`); `index.html:2` declara `lang="en"`. É o mesmo produto público: visitante lê a landing em um registro e o documento legal em outro; leitores de tela ainda pronunciam todo o conteúdo como inglês. Importa: confiança jurídica e percepção de qualidade.

2. **CTA "Ver Como Funciona" leva ao login, não à seção.** `LandingView.tsx:200-205` chama `navigateToLogin('login')` — o botão promete ver como funciona (deveria rolar para `#como-funciona`, que existe, linha 393) e direciona para a tela de autenticação. Importa: quebra a expectativa do visitante no principal funil de conversão.

3. **Prop `onEnterApp` morta e lógica de navegação duplicada.** `LandingView.tsx:29, 42` declara e recebe `onEnterApp` mas nunca o usa (grep confirma: só nas linhas 29 e 42); o helper local `navigateToLogin` (`LandingView.tsx:33-40`) duplica o `enterApp` de `useAppAuth.ts:90-98` byte a byte. Importa: dead code e dois pontos de manutenção para a mesma regra de URL.

4. **Rodapé da landing não tem links para Termos/Privacidade.** `LandingView.tsx:740-772` contém apenas "Acessar o App"; nenhum `<a>` ou botão aponta para `/terms-of-service` ou `/privacy-policy` (grep confirma ausência de "termos"/"privacidade" no arquivo). As páginas legais também não se linkam entre si. Importa: requisito legal de acesso fácil a esses documentos (e o checklist deste módulo); hoje só existem via URL digitada.

5. **Suporte de tema da landing divergente do resto do app.** Landing mantém estado próprio de tema (`isDarkMode`, `LandingView.tsx:44-67`) persistido em `prefs`, mas `App.tsx:82-97` também gerencia `darkMode` — duas fontes de verdade no mesmo `prefs.getDarkMode()/setDarkMode()`. Importa: risco de dessincronização do tema ao transitar landing ↔ app (não verificado em runtime — ver "informação insuficiente").

6. **Data de copyright inconsistente e hardcoded.** Landing: "Organiza Hub © 2026" fixo (`LandingView.tsx:749`); Termos/Privacidade: `© {new Date().getFullYear()}` dinâmico (`TermsOfServicePage.tsx:269`; `PrivacyPolicyPage.tsx:253`). Em 2027 a landing mostrará ano errado. Importa: credibilidade e consistência documental.

7. **Cabeçalho da landing sem navegação mobile.** Links do nav ficam em `hidden md:flex` (`LandingView.tsx:125`); não há menu hambúrguer. Em telas pequenas, o visitante não tem acesso às âncoras "Como Funciona/Recursos/Filosofia". Importa: acessibilidade/usabilidade móvel (maioria do tráfego de landing).

8. **Âncoras sem `scroll-margin-top` na landing** (diferente das páginas legais, que usam `prose-h2:scroll-mt-24`, `TermsOfServicePage.tsx:233`): ao clicar em `#recursos`/`#filosofia` o topo da seção fica oculto sob o header sticky (`sticky top-0`, `LandingView.tsx:111`). Importa: navegação visual imperfeita — menor.

9. **Marcadores `{#id}` provavelmente renderizam como texto visível nos títulos legais.** Os cabeçalhos Markdown usam sintaxe `## Aceitação dos termos {#aceitacao-dos-termos}` (`TermsOfServicePage.tsx:51`; idem privacidade); o `components.h2` customizado (`TermsOfServicePage.tsx:245-249`) só injeta `id` via `slugFromHeading`, e `remark-gfm` não processa `{#id}` (sintaxe não-GFM). Sem plugin (`remark-heading-id`), o literal "{#aceitacao-dos-termos}" tende a aparecer no texto renderizado. Não confirmado em runtime (ver "informação insuficiente").

10. **Alegação "DADOS NUNCA REPASSADOS PARA TREINO" sem respaldo na política.** `LandingView.tsx:526` afirma que dados nunca vão para treino de IA; a Política de Privacidade não menciona treino de IA nem a relação com Gemini/Vertex AI (só "sugestões e análises", `PrivacyPolicyPage.tsx:72`). Importa: afirmação de segurança sem suporte documental — risco legal.

### 4. Comparacao com o padrao do mercado (landing pages de SaaS de produtividade)

- **Bom:** visual moderno (dark/light, mockup CSS nativo interativo — sem screenshots que quebram), mensagem de valor clara ("Sua mente serve para criar, não para acumular", `LandingView.tsx:181`), CTAs repetidos no topo/meio/fim, prova técnica (RLS, Gemini), rodapé com stack.
- **Atras do mercado:** (a) sem links de Termos/Privacidade no rodapé — padrão obrigatório em SaaS; (b) sem seção de preço nem FAQ, apesar de prometer "É Grátis"/"Sem Custos Ocultos" (`LandingView.tsx:196, 732`) — concorrentes (Notion, Todoist, TickTick, Linear) têm página de preços linkada no header; (c) sem SEO básico por rota (title/description/OG por página, canonical, sitemap) — landing e legais compartilham o mesmo `<title>Organiza Hub</title>` genérico; (d) sem banner de consentimento de cookies, embora a política declare uso de cookies; (e) sem identidade legal (empresa/NIF/endereço) nos documentos — padrão mínimo em termos de qualquer SaaS; (f) `lang="en"` para conteúdo 100% português; (g) sem verificação/avatares de social proof (testemunhos), comum em landing de produtividade — cosmético.

### 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Links para Termos/Privacidade no rodapé da landing | Atras-do-mercado | Acesso legal obrigatório; hoje só via URL manual |
| Banner/consentimento de cookies | Atras-do-mercado | A política diz usar cookies (`PrivacyPolicyPage.tsx:102`); sem consentimento há exposição legal (especialmente para público UE/BR) e o checklist do módulo não é atendido |
| Identidade legal (entidade, NIF, endereço) em Termos/Privacidade | Atras-do-mercado | "propriedade do seu desenvolvedor" (`TermsOfServicePage.tsx:92`) e e-mail pessoal `lucianoamos@gmail.com` não identificam o controlador de dados |
| SEO por rota (title, meta description, OG, canonical, sitemap) | Atras-do-mercado | `index.html` único para todas as rotas; landing não indexável com contexto próprio |
| Seção de preço/FAQ | Atras-do-mercado | Promessa "É Grátis" sem página de preços nem FAQ; decisão de conversão comprometida |
| Idiomas consistentes (pt-BR vs pt-PT vs `lang="en"`) | Errado | Fratura de idioma entre landing e legais; `lang` errada prejudica leitores de tela e SEO |
| `onEnterApp` morto + `navigateToLogin` duplicado | Errado | Dead code e regra de URL em dois lugares (`LandingView.tsx:33-40` vs `useAppAuth.ts:90-98`) |
| Navegação mobile da landing (menu) | Atras-do-mercado | Nav oculta em `hidden md:flex`; sem menu móvel |
| Divulgação de treino de IA consistente com a política | Incompleto | Alegação na landing (`LandingView.tsx:526`) sem contrapartida na política |
| Preferência `prefers-reduced-motion` para reveal/glow | Atras-do-mercado | Animações `opacity-0`/`translate-y-4` (`LandingView.tsx:166-168`) sem respeito a acessibilidade de movimento |

### 6. Melhorias recomendadas (lista numerada concreta)

1. Adicionar no rodapé da landing (`LandingView.tsx:740-772`) links reais para `/terms-of-service` e `/privacy-policy`, e cross-links entre Termos e Privacidade.
2. Corrigir o CTA "Ver Como Funciona" (`LandingView.tsx:200-205`) para rolar até `#como-funciona` (ex. `document.getElementById('como-funciona')?.scrollIntoView({ behavior: 'smooth' })`) em vez de `navigateToLogin('login')`.
3. Remover `onEnterApp` da interface/props de `LandingView` e usar o helper único `enterApp` de `useAppAuth` (ou extrair `navigateToLogin` para um utilitário compartilhado).
4. Padronizar o idioma: manter pt-BR na landing e nas páginas legais (ou pt-PT em tudo, dado o mercado Angola) e corrigir `index.html:2` para `lang="pt-BR"` (ou `pt-PT`).
5. Substituir "Organiza Hub © 2026" por ano dinâmico (`LandingView.tsx:749`).
6. Implementar banner de consentimento de cookies alinhado à `PrivacyPolicyPage.tsx:102` (apenas essenciais), com `localStorage` de aceite.
7. Preencher SEO por rota: `document.title`/meta/OG dinâmicos por página (landing vs termos vs privacidade), canonical e `sitemap.xml`/`robots.txt` no `public/` (o `googleaa50508c97d4ce85.html` já indica Search Console ativo).
8. Adicionar menu hambúrguer no header da landing para `hidden md:flex` (`LandingView.tsx:125`) e `scroll-margin-top` nas seções `#como-funciona/#recursos/#filosofia`.
9. Sanear os Markdown legais: remover a sintaxe `{#id}` dos títulos (ou adicionar plugin `remark-heading-id`) para evitar texto literal visível; manter a atribuição de `id` via `slugFromHeading`.
10. Alinhar a alegação de não-uso de dados em treino: adicionar à Política de Privacidade uma seção sobre IA/Gemini (dados usados apenas para gerar sugestões, não para treino) para respaldar `LandingView.tsx:526`.
11. Unificar a lista de prestadores: "Google Cloud (autenticação)" (`PrivacyPolicyPage.tsx:86`) vs "Google Cloud (Vertex AI / Gemini)" (`TermsOfServicePage.tsx:102`) e "Railway (hospedagem)" ausente dos Termos.
12. Definir entidade legal e contacto formal (nome da empresa/NIF/endereço) em ambos os documentos, substituindo o e-mail pessoal como único canal.

### 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Links Termos/Privacidade no rodapé da landing | Legal/UX | Alto | Baixo | 1 | Requisito legal básico; zero esforço |
| Correção do CTA "Ver Como Funciona" | Funcional | Alto | Baixo | 2 | Funil de conversão enganoso |
| Padronização de idioma + `lang="pt"` | Qualidade/SEO | Alto | Baixo | 3 | Afeta todo o público e acessibilidade |
| Ano dinâmico no rodapé da landing | Consistência | Médio | Trivial | 4 | Evita data errada a partir de 2027 |
| Remoção do dead prop/duplicação de navegação | Manutenção | Médio | Baixo | 5 | Evita regressões futuras |
| Banner de consentimento de cookies | Legal | Alto | Médio | 6 | Exposição legal declarada pela própria política |
| Sanear `{#id}` nos títulos legais | Correção de UI | Médio | Baixo | 7 | Texto provável visível nos documentos |
| SEO por rota (title/OG/canonical/sitemap) | SEO | Médio | Médio | 8 | Landing é o único canal de aquisição |
| Menu mobile da landing | UX | Médio | Médio | 9 | Tráfego móvel sem navegação |
| Seção de IA/treino na política | Legal | Médio | Baixo | 10 | Respalda alegação da landing |
| Entidade legal nos documentos | Legal | Alto | Médio | 11 | Identidade do controlador ausente |
| Unificar prestadores entre Termos e Privacidade | Consistência | Baixo | Baixo | 12 | Evita contradição documental |
| `prefers-reduced-motion` | Acessibilidade | Baixo | Baixo | 13 | Conformidade WCAG |

### 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 5.5/10** — A landing é visualmente forte e tecnicamente sólida (mockup CSS nativo, CTAs, rotas públicas corretas), mas o módulo público falha em fundamentos: idioma fraturado (pt-BR × pt-PT × `lang="en"`), ausência de links legais no rodapé, CTA enganoso, sem SEO por rota, sem consentimento de cookies e documentos legais sem identidade do controlador — apresentação de nível alto com governança de nível médio-baixo.

### Conflitos documentais (subsecao final)

- **Idioma:** landing em pt-BR (`LandingView.tsx:196, 686`) vs. Termos/Privacidade em pt-PT (`TermsOfServicePage.tsx:53, 118`; `PrivacyPolicyPage.tsx:91`) vs. `index.html lang="en"` (linha 2).
- **Data de copyright:** "© 2026" fixo (`LandingView.tsx:749`) vs. ano dinâmico nos legais (`TermsOfServicePage.tsx:269`, `PrivacyPolicyPage.tsx:253`).
- **Prestadores de terceiros:** Privacidade lista "Google Cloud (autenticação)" e "Railway (hospedagem)" (`PrivacyPolicyPage.tsx:86`); Termos lista "Google Cloud (Vertex AI / Gemini)" e não menciona Railway (`TermsOfServicePage.tsx:100-102`).
- **Uso de dados de IA:** landing afirma "DADOS NUNCA REPASSADOS PARA TREINO" (`LandingView.tsx:526`); a Política não aborda treino de IA.
- **Força normativa:** ambos os documentos citam `LAST_UPDATED = '07 de agosto de 2026'` e `lucianoamos@gmail.com` — consistentes entre si; nenhum dos dois referencia domínio próprio (nem certo nem errado — simplesmente ausente).
- **Sem conflito:** rotas públicas acessíveis sem login confirmadas (`App.tsx:222-266`); fluxo `?mode=register` funciona (`AuthView.tsx:11-13`); sem imagens/screenshots externos — mockups 100% CSS, item (2) de revalidação **RESOLVIDO**.

---

**Itens de revalidação Rodada 2:**
1. **Idioma inconsistente — PERSISTE**: pt-BR (landing) × pt-PT (legais) × `lang="en"` (`index.html:2`).
2. **Imagens/screenshots externos — RESOLVIDO**: nenhuma URL `s3.amazonaws.com`/`http(s)` em `LandingView.tsx` (grep sem matches); mockups em CSS puro não quebram.
3. **Navegação/âncoras — PERSISTE (parcialmente)**: âncoras `#como-funciona/#recursos/#filosofia` existem e batem com os `id` das seções (`LandingView.tsx:126-128, 393, 534, 632`); porém o CTA "Ver Como Funciona" desvia para o login (`LandingView.tsx:200-205`).
4. **Domínio/data — PERSISTE (parcial)**: nenhum documento referencia domínio (ausente, não errado); datas internas consistentes (07/08/2026), mas rodapé da landing hardcoded "© 2026" diverge do ano dinâmico dos legais.
5. **Seções de preço/FAQ/produtos — PERSISTE**: não existe seção de preço nem FAQ; "É Grátis"/"Sem Custos Ocultos" (`LandingView.tsx:196, 732`) não têm página que os sustente; cards de "Recursos" são descritivos (não decorativos falsos — os módulos existem: `useAutomationEngine`, `useCalendarSync` em `App.tsx`), mas as alegações de preço ficam sem suporte.

**Informação insuficiente:** (a) renderização real dos `{#id}` nos títulos dos documentos legais (não executei o app — só análise estática; sintaxe `{#id}` não é GFM e o `components.h2` não limpa o texto, mas confirmação exige runtime); (b) se `slugFromHeading` com `startsWith` colide quando o texto do título inclui o marcador; (c) sincronização real do tema landing↔app (duas fontes de verdade em `prefs`); (d) se o domínio de produção corresponde ao público angolano e qual URL canônica seria "certa" (nenhum domínio é citado em lugar algum); (e) quem é a entidade legal por trás de "nós" nos documentos (nenhuma menção).

---


---

## M19 — Bootstrap e config (server.ts, server/config/*, api/server.js, vercel.json)

### 1. Função no produto/sistema
Camada que sobe o servidor Express que serve o SPA e as APIs de IA/Calendar/Account/Digest, centraliza variáveis de ambiente tipadas, rate limiters e o cliente Supabase admin (service role). Em produção, o bundle `dist/server.cjs` roda como servidor Node; o `api/server.js` é o wrapper que tenta adaptar esse servidor ao ambiente serverless da Vercel.

### 2. O que já existe
Evidência direta:
- **`server.ts` (143 linhas):** `import 'dotenv/config'` como primeiro import; `WebSocket` de `ws` atribuído a `globalThis.WebSocket` antes de importar Supabase (necessário para Realtime no Node 20); Express com `express.json({ limit: '2mb' })`; `aiLimiter` aplicado via `app.use('/api/gemini/', aiLimiter)` e `app.use('/api/ai/', aiLimiter)`; rotas de Account (delete), Calendar (5 rotas), AI (summarize/test-key/chat/stats/feedback/semantic-search/extract-tasks/summarize-note/sessions CRUD/catalog/agents CRUD), Legacy (`/api/gemini/generate-review|suggest-task|detect-patterns|onboarding-plan`), Digest (today + ai-touch); todas as rotas registradas com `asyncRoute(handler)`; `app.use('/api', 404 JSON)` inline; `app.use(errorHandler)`; `process.on('unhandledRejection')` só loga; em dev usa Vite `middlewareMode`; em prod `express.static(dist)` + catch-all `app.get('*')` → `index.html` (com comentário sobre `googleaa50508c97d4ce85.html`); `startNotificationScheduler()`; `app.listen(PORT, '0.0.0.0')`.
- **`server/config/env.ts` (54):** getters tipados de `process.env` (NODE_ENV, PORT, VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GROQ_API_KEY, GEMINI_API_KEY, GOOGLE_CLIENT_ID/SECRET, RESEND_API_KEY, RESEND_FROM_EMAIL, DIGEST_HOUR_UTC); `validateEnv()` valida apenas `VITE_SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
- **`server/config/rateLimits.ts` (54):** `aiLimiter` 30 req/10min; `accountDeleteLimiter` 5 req/h; `calendarLimiter` 600 req/h (comentário admite que 120/h gerava falsos 429 em localhost single-user).
- **`server/config/supabase.ts` (57):** singleton `getSupabaseAdmin()` com service role; retorna `null` se credenciais ausentes (com warn); `autoRefreshToken: false`, `persistSession: false`; transport WebSocket.
- **`api/server.js` (21):** wrapper Vercel que `require` `dist/server.cjs` no primeiro request e delega `handler(req, res)`.
- **`vercel.json` (12):** rewrites `/api/(.*)` → `/api/server` e `/(.*)` → `/$1`.
- **`package.json`:** `name: "react-example"`; scripts dev/build/start/lint/test/vercel-build/deploy/verify-deploy; deps incluem `@dnd-kit/*`, `@google/genai`, `express`, `express-rate-limit`, `react 19`, `vite 6`; devDeps `playwright`, `vitest 4`, `tsx`, `esbuild`.
- **`public/`:** contém `favicon.svg` e `googleaa50508c97d4ce85.html` (arquivo de verificação do Google OAuth — o comentário do server.ts está correto).

### 3. Avaliação crítica
1. **[CRÍTICO] `api/server.js` é incompatível com o build — deploy Vercel quebrado ou fora de sincronia.** `server.ts` não exporta nada (termina em `startServer()`); o bundle `dist/server.cjs` confirma: termina em `startServer();` sem `module.exports`. O wrapper faz `handler = require(serverPath)` (objeto vazio) e depois `handler(req, res)` → `TypeError: handler is not a function`. Mesmo que fosse função, `app.listen` num ambiente serverless não entrega a requisição ao app. Ou o deploy usa outro caminho (não auditável aqui) ou a Vercel está fora do ar — o `scripts/verify-deploy.cjs` existe justamente para testar isso.
2. **`validateEnv()` nunca é chamado.** Só aparece na própria definição (env.ts:42). O servidor sobe sem `SUPABASE_SERVICE_ROLE_KEY` (warn silencioso) e sem chaves de LLM — falha em runtime por rota, contrariando o propósito documentado ("falhar rápido no startup").
3. **`apiGuard.ts` é código morto; `server.ts` usa versão inline.** O 404 JSON de `/api/*` está duplicado: exportado em `middleware/apiGuard.ts` (nunca importado) e inline em server.ts:104-106. Duas fontes da mesma regra.
4. **`middleware/async.ts` é código morto; `errorHandler.ts` duplica `asyncRoute`.** O barrel `middleware/index.ts` exporta apenas errorHandler/auth/apiGuard; o `asyncRoute` usado por server.ts é o duplicado dentro de `errorHandler.ts` (L43-49). Duas definições idênticas, uma nunca importada.
5. **Rate limits por IP, não por usuário.** `express-rate-limit` usa `req.ip` por padrão. `calendarLimiter` 600/h: usuários atrás do mesmo NAT/IP compartilham cota e um deles pode bloquear os demais (o próprio comentário reconhece o problema em produção multi-usuário). `aiLimiter` 30/10min cobre todas as rotas `/api/ai/*`, inclusive as baratas (sessions, catalog, agents) — navegação normal no Hub pode estourar a cota e derrubar o chat.
6. **Sem observabilidade de requisição.** Sem request id, sem log estruturado de método/rota/status; `unhandledRejection` e `errorHandler` só fazem `console.error(err)` — depurar um incidente em produção (qual rota, qual usuário, qual payload) é inviável com o estado atual.
7. **Sem Helmet/security headers e sem compression.** Express exposto sem `X-Content-Type-Options`, sem CSP (o errorHandler não define headers de segurança); sem gzip.
8. **`vercel.json`: rewrite `/(.*)` → `/$1` é um no-op e não há fallback SPA.** Rotas profundas fora de `/api/*` (ex.: `/dashboard`, `/revisao`) não chegam ao Express nem a um arquivo estático — no Vercel tendem a 404 (não há `output`/cleanUrls/fallback configurado). O servidor Node auto-hospedado cobre isso (catch-all `app.get('*')`), mas o deploy Vercel não.
9. **`package.json` `name: "react-example"`** — identidade do projeto nunca renomeada; `clean` remove `'server.js'` na raiz (arquivo que não existe; o real é `api/server.js`) — script legacy enganoso.
10. **Dependências mortas:** `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` no package.json, mas o layout foi reescrito sem dnd-kit (confirmado na Rodada 2 e no `useDashboardLayout` atual).
11. **`.env` local com segredos reais** (GEMINI_API_KEY, GROQ_API_KEY, SUPABASE_SERVICE_ROLE_KEY, GOOGLE_CLIENT_SECRET, RESEND_API_KEY) — protegido pelo `.gitignore` (OK), mas `APP_URL` presente no `.env` não é exposto pelo `env.ts` (variável órfã — ninguém a lê no backend).

### 4. Comparação com o padrão do mercado/engenharia
- **12-Factor:** config por ambiente OK (env.ts), mas o "fail fast" (validateEnv) não é invocado; log estruturado ausente (fator "logs"); processo sem graceful shutdown (fator "processos").
- **Deploy serverless:** o padrão é exportar o app Express (`module.exports = app`) e NÃO chamar `listen` no topo; aqui o build chama `listen` e não exporta nada — antí-padrão clássico de "funciona no meu Node, quebra na Vercel".
- **Segurança de aplicações Node/Express:** falta Helmet/headers, rate limit por usuário (OWASP: rate limiting deve ser por identidade quando disponível), sem observabilidade (OWASP A09 logging).
- **Bom:** `dotenv` primeiro, `express.json` com limite explícito, API guard 404 JSON (nunca HTML), errorHandler genérico sem vazar stacktrace, supabase admin como singleton lazy.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Wrapper Vercel incompatível com o build | Lacuna crítica | Deploy serverless não serve requisições |
| validateEnv nunca invocado | Melhoria relevante | Startup não falha rápido |
| Observabilidade (request id, logs estruturados) | Lacuna crítica | Incidente de produção indepurável |
| Rate limit por usuário | Melhoria relevante | NAT compartilhado bloqueia usuários |
| Helmet/security headers | Melhoria relevante | Hardening básico ausente |
| Graceful shutdown | Otimização opcional | Drops de requisição em deploy |
| Fallback SPA no Vercel | Melhoria relevante | Deep links 404 no serverless |

### 6. Melhorias recomendadas
1. **Corrigir o contrato Vercel:** exportar `app` de `server.ts` (ex.: `export const app = express()` + `startServer()` só quando `!process.env.VERCEL`), e no wrapper `api/server.js` importar esse export em vez de chamar `handler(req,res)`; ou remover o caminho Vercel e documentar deploy auto-hospedado (`node dist/server.cjs`) como oficial.
2. **Chamar `validateEnv()` no boot** de `server.ts` (após `dotenv/config`) e abortar com lista das variáveis faltantes — antes de `startServer()`.
3. **Unificar:** usar `apiGuard` do middleware no `server.ts` (remover inline) e eliminar o `asyncRoute` duplicado de `errorHandler.ts` (manter só o de `async.ts`, exportá-lo no barrel).
4. **Rate limit por userId quando autenticado** (keyGenerator que usa `req.headers.authorization` hasheado quando presente, senão IP).
5. **Adicionar request logging estruturado** (morgan/pino) com request id e tempo de resposta, sem logar payloads sensíveis; correlacionar com o `userId` quando disponível.
6. **Adicionar Helmet** (`helmet()`), `app.disable('x-powered-by')` e compression (`compression()`).
7. **Revisar `vercel.json`** com fallback SPA real (ex.: rewrite `/(.*)` → `/index.html` para não-`/api`) ou documentar a limitação; renomear `package.json` (`name`, `clean` script).

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Contrato Vercel (export app / sem listen serverless) | Bug de deploy | Alto | Baixo | **Crítica** | Sem isso o deploy serverless não funciona |
| validateEnv no boot | Robustez | Médio | Mínimo | **Alta** | Fail fast documentado mas inativo |
| Observabilidade | Operação | Alto | Médio | **Alta** | Sem logs não há debugging em produção |
| Unificar apiGuard/asyncRoute | Higiene | Baixo | Baixo | **Média** | Código morto + duplicação |
| Rate limit por usuário | Segurança | Médio | Médio | **Média** | Bloqueio entre usuários no mesmo IP |
| Helmet/compression | Segurança/Perf | Médio | Baixo | **Média** | Hardening básico |
| vercel.json fallback SPA | Deploy | Médio | Baixo | **Média** | Deep links 404 |

### 8. Veredito do módulo
**Nota: 5,0/10.** Bootstrap limpo e organizado (env tipado, limiters consolidados, admin lazy), mas o contrato de deploy serverless está quebrado (build sem export + wrapper que chama handler inexistente), o fail-fast documentado não é invocado e não há observabilidade — é um servidor que sobe bem e se comporta mal quando o ambiente muda.

### Conflitos documentais
- `env.ts` doc diz "Chama no startup do servidor para falhar rápido se algo faltar" — ninguém chama `validateEnv` no startup; a fonte de verdade é o código (não chamado); corrigir o doc ou o boot.
- `rateLimits.ts` doc justifica 600/h por "single-user localhost" — o produto é multi-conta; atualizar o comentário e reconsiderar o limite.
- `package.json` `name: "react-example"` vs nome real do produto (Organiza Hub) — renomear.

---

## M20 — Middleware (auth, apiGuard, errorHandler, async)

### 1. Função no produto/sistema
Camada transversal de segurança e robustez do Express: validação de sessão via token Supabase (`auth.ts`), guarda 404 JSON para rotas de API não mapeadas (`apiGuard.ts`), captura de rejeições de handlers assíncronos (`async.ts`) e tratamento global de erros sem vazar stacktrace (`errorHandler.ts`).

### 2. O que já existe
Evidência direta:
- **`middleware/auth.ts` (55 linhas):** `getAuthenticatedUserId(req)` — lê `Authorization: Bearer <token>`, chama `supabaseAdmin.auth.getUser(token)`, devolve `data.user.id`; retorna `null` se token ausente/malformado/inválido, se `supabaseAdmin` for `null`, ou em erro de rede (com `console.warn`). Comentário explícito: "Nunca confia num userId vindo do corpo da requisição — sempre valida o token."
- **`middleware/apiGuard.ts` (24):** `apiGuard(_req, res)` → `res.status(404).json({ error: 'Rota de API não encontrada.' })`.
- **`middleware/async.ts` (29):** `asyncRoute(fn)` — wrapper que encaminha rejeições para `next(err)`.
- **`middleware/errorHandler.ts` (49):** `errorHandler(err, req, res, next)` — `console.error('[server] Erro não tratado numa rota:', err)`; se `res.headersSent` retorna sem agir; senão `res.status(500).json({ error: 'Erro interno do servidor.' })`. **Contém também uma segunda definição de `asyncRoute` (L43-49), idêntica à de `async.ts`.**
- **`middleware/index.ts` (14):** barrel exporta `errorHandler`, `auth`, `apiGuard` — **não exporta `async.ts`**.
- Uso real: `server.ts` importa `{ asyncRoute, errorHandler }` do barrel e aplica `asyncRoute(...)` em todas as rotas; o 404 de `/api/*` é feito inline (server.ts:104-106), não via `apiGuard`.

### 3. Avaliação crítica
1. **Auth é chamada manualmente por handler, não como middleware de rota.** `getAuthenticatedUserId` é invocada dentro de cada controller (calendar/account/ai) em vez de um `requireAuth` aplicado por rota — padrão verboso e propenso a esquecimento (na Rodada 2 havia 4 endpoints legacy sem auth; revalidação do M21 confirma o estado atual por controller).
2. **Cada chamada a `getAuthenticatedUserId` é uma chamada de rede ao Supabase** (sem cache do token verificado, sem JWKS local). Uma tela que dispara N endpoints faz N round-trips ao auth; sem TTL, nem o access_token curto precisa de cache, mas o padrão de mercado (supabase-auth-helpers / JWT verificação local) evita a latência.
3. **`apiGuard.ts` e `async.ts` são código morto** (confirmado por grep): `apiGuard` nunca importado (server.ts usa versão inline); `async.ts` não exportado no barrel — o `asyncRoute` em uso é o duplicado dentro de `errorHandler.ts`. Duas definições da mesma função, uma morta; a guarda 404 em duas versões.
4. **`errorHandler` loga o erro inteiro sem contexto de rota.** `console.error('[server] Erro não tratado numa rota:', err)` não imprime método/path/userId/request-id; em produção não dá para correlacionar o erro com a requisição que o causou.
5. **`getAuthenticatedUserId` engole erro de rede como 401.** Se o Supabase estiver inalcançável, devolve `null` → a rota responde 401 (ou 400) em vez de 503 — o cliente trata como "sessão inválida" e pode deslogar o usuário indevidamente durante um blip de rede.
6. **Sem distinção de status:** token expirado vs token inválido vs rede — tudo vira `null`/401. Impossível o frontend distinguir "reautentique" de "tente de novo".

### 4. Comparação com o padrão do mercado/engenharia
- **OWASP A01 (broken auth):** o padrão é `requireAuth` como middleware com `req.userId` anexado e rota protegida declarativamente (`router.post('/x', requireAuth, handler)`); aqui é função manual — mesmo efeito, mais risco de esquecimento.
- **Boas práticas:** `res.headersSent` respeitado (SSE não quebra); erro genérico sem stacktrace vazando; fail-closed quando admin ausente (401 em vez de operar sem auth).
- **Faltam:** request-id/log estruturado, tratamento de 401 vs 503, caching de validação de token, centralização via middleware.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Middleware de auth declarativo por rota | Melhoria relevante | Padrão manual propenso a esquecimento |
| Distinção 401 (token) vs 503 (rede) | Melhoria relevante | Cliente desloga em blip de rede |
| Cache/validação local de token | Otimização opcional | Latência por chamada de rede |
| Contexto de rota no log de erro | Melhoria relevante | Debug em produção |

### 6. Melhorias recomendadas
1. Criar `requireAuth` middleware que chama `getAuthenticatedUserId`, anexa `req.userId` e responde 401 JSON; aplicar por rota (ou grupo) no `server.ts` — e adicionar `authRequired`/`authOptional` como opções.
2. Em `getAuthenticatedUserId`, distinguir falha de rede (devolver erro 503 via `next`) de token inválido (401) — ex.: retornar `{ userId | null, networkError: boolean }`.
3. Remover o `asyncRoute` duplicado de `errorHandler.ts`; exportar `async.ts` no barrel; usar `apiGuard` do middleware no lugar do inline do `server.ts`.
4. Enriquecer `errorHandler` com request id + método + path + duração (sem logar body/token) e manter o corpo da resposta genérico.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Distinção 401/503 | Robustez | Médio | Baixo | **Média** | Blip de rede não deve deslogar |
| requireAuth declarativo | Segurança | Médio | Médio | **Média** | Reduz esquecimento (4 endpoints legacy) |
| Unificar duplicatas (asyncRoute/apiGuard) | Higiene | Baixo | Baixo | **Média** | Código morto |
| Request id no log | Observabilidade | Médio | Baixo | **Média** | Correlação de incidente |

### 8. Veredito do módulo
**Nota: 6,5/10.** Middleware correto nos princípios (nunca confia em userId do corpo, erro genérico sem vazamento, headersSent respeitado) mas incompleto no padrão: auth manual por controller, 401/503 indistinguíveis e duas duplicatas mortas (apiGuard/async.ts) — a camada funciona, o desenho é frágil.

### Conflitos documentais
- Comentário em `errorHandler.ts` e `async.ts` dizem "Express 4 não reencaminha rejeições de handlers async" e se apresentam como a solução — verdade, mas a solução em uso é o duplicado; o arquivo `async.ts` inteiro é morto.
- `middleware/index.ts` não exporta `async.ts` — o doc/barrel contradiz a intenção de "tudo de middleware/ para imports limpos" (deixa a única função assíncrona de fora).

---

# M21 - Controllers (ai, legacy, calendar, account, digest)

## 1. Funcao no produto/sistema

Os controllers são a camada HTTP do backend do Organiza Hub: recebem `Request`/`Response` do Express, extraem a identidade do usuário via `getAuthenticatedUserId` (server/middleware/auth.ts), validam superficialmente o corpo, chamam os services (`callLLM`, `processChatStream`, `semanticSearch`, services de sessão/agente/calendário/conta/briefing) e devolvem JSON ou SSE. São registrados centralmente em `server.ts` (rotas em 51–96). Cobrem cinco grupos: IA/NEXO (ai.controller.ts, 372 linhas), IA legada `/api/gemini/*` (legacy.controller.ts, 251 linhas), Google Calendar (calendar.controller.ts, 164 linhas), exclusão de conta (account.controller.ts, 30 linhas) e digest/briefing proativo (digest.controller.ts, 112 linhas). A rota `/api/auth/google-token` também vive em calendar.controller.ts. O comentário do header de cada arquivo declara o contrato: "Separa lógica HTTP (validação, SSE, error handling) dos services".

## 2. O que ja existe (evidencia direta, sem opiniao)

**Autenticação — todos os handlers checam o userId:**
- ai.controller.ts: `chatHandler` L41-42, `summarizeHandler` L122-123, `testKeyHandler` L155-156, `statsHandler` L181-182, `feedbackHandler` L215-216, `listSessionsHandler` L239-240, `createSessionHandler` L246-247, `updateSessionHandler` L253-254, `deleteSessionHandler` L261-262, `getCatalogHandler` L269-270, `listAgentsHandler` L276-277, `createAgentHandler` L283-284, `deleteAgentHandler` L290-291, `semanticSearchHandler` L304-305, `extractTasksFromNoteHandler` L326-327, `summarizeNoteHandler` L355-356.
- legacy.controller.ts: `generateReviewHandler` L100-101, `suggestTaskHandler` L135-136, `detectPatternsHandler` L162-163, `onboardingPlanHandler` L185-186.
- calendar.controller.ts: `storeGoogleTokenHandler` L26-29, `syncTaskHandler` L54-57, `unlinkTaskHandler` L96-99, `importEventsHandler` L124-127, `statusHandler` L150-153.
- digest.controller.ts: `getTodayBriefingHandler` L19-23, `aiTouchBriefingHandler` L47-51.
- Todos retornam 401 com JSON quando `userId` é nulo.

**`getAuthenticatedUserId`** (server/middleware/auth.ts L28-55): valida o token `Bearer` via `supabaseAdmin.auth.getUser(token)`; nunca confia em userId vindo do corpo; devolve `null` em token ausente, inválido ou Supabase inalcançável.

**Registro das rotas em server.ts:** todos os handlers são enrolados com `asyncRoute(...)` (server.ts L51, 56-60, 65-90, 95-96), importado do barrel `./server/middleware` (L34). `errorHandler` é importado (L34) e aplicado como middleware global após o guarda `/api` 404 (L110). Rate limiters por grupo: `aiLimiter` em `/api/gemini/` e `/api/ai/` (L45-46) + aplicado individualmente em semantic-search (L70), extract-tasks (L73), summarize-note (L74), ai-touch (L96); `calendarLimiter` em todas as rotas de calendar (L56-60) e digest/today (L95); `accountDeleteLimiter` em /api/account/delete (L51).

**Validação manual inline:** chat exige `messages.length > 0` (L55-56); summarize idem (L128-130); testKey exige `apiKey` (L164-166); feedback valida `rating ∈ {up, down}` (L221-223); semanticSearch exige `query` + `items` array (L309-311); extractTasks/summarizeNote exigem `text` (L331-333, L360-362); legacy exige `title` (suggest-task L141-143) e `area` (onboarding-plan L191-193); calendar exige `taskId/title/dueDate` (L66-68) e `taskId` (L102-104); storeGoogleToken exige `refreshToken` (L32-34); digest valida `todayStr` com regex (L26-28, L60-61).

**Sanitização forte no onboarding-plan:** legacy.controller.ts L210-243 aplica enum fallback (VALID_PRIORITIES/VALID_CATEGORIES/VALID_TIMEFRAMES), regex de data, cap de 5 tarefas e 5 marcos, filtro de vazios — com comentário explícito do porquê (L204-209).

**Rate limit por IP:** rateLimits.ts usa `rateLimit` do express-rate-limit sem customizar o keyGenerator (L18-24, L31-37, L48-54) — padrão é por `req.ip`.

**Idempotência parcial:** `syncTaskHandler` — se já sincronizado, o service retorna `result.eventId` existente e o controller responde 200 (calendar.controller.ts L77-84); não duplica evento. `unlinkTaskHandler` idem (L106-112).

**Conflitos documentais:** calendar.controller.ts importa `getAuthenticatedUserId, isSupabaseAdminAvailable` de `../services/auth.service` (L14), enquanto digest.controller.ts e ai.controller.ts importam `getAuthenticatedUserId` de `../middleware/auth` (digest L8, ai L15). Dois caminhos de import para o mesmo conceito; é necessário verificar se services/auth.service reexporta o mesmo middleware (informação insuficiente — services/auth.service.ts não foi auditada neste módulo).

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **4 endpoints legacy SEM auth (Rodada 2: [RESOLVIDO]).** Os 4 handlers (generateReview L100, suggestTask L135, detectPatterns L162, onboardingPlan L185) agora chamam `getAuthenticatedUserId` e respondem 401. Antes podiam queimar tokens LLM anonimamente.

2. **aiTouchBriefingHandler aceitava briefing sem auth quando corpo fornecido (Rodada 2: [RESOLVIDO]).** A verificação de sessão (digest.controller.ts L47-51) agora acontece ANTES de processar `briefing` do corpo; o próprio código documenta a correção no comentário L44-46 ("S2 (auditoria Rodada 2): auth obrigatório em todos os caminhos").

3. **asyncRoute jamais usado (Rodada 2: [RESOLVIDO]).** server.ts importa `asyncRoute` (L34) e o aplica na REGISTRAÇÃO de cada rota (L51, 56-60, 65-90, 95-96); a definição (errorHandler.ts L43-49) faz `.catch(next)`, então rejeições de handlers async chegam ao errorHandler global em vez de deixar o request preso.

4. **errorHandler nunca importado (Rodada 2: [RESOLVIDO]).** server.ts importa o barrel `./server/middleware` (L34) e usa `app.use(errorHandler)` (L110) — não mais handler inline. O errorHandler (errorHandler.ts L19-35) respeita `res.headersSent` (importante para SSE já iniciado no chat).

5. **deleteAccountHandler extrai token manualmente (Rodada 2: [ALTERADO] — parcialmente justificado).** account.controller.ts L11-12 extrai o token do header `Authorization` manualmente e o passa para `deleteAccountService(token)` (L19) — não usa `getAuthenticatedUserId`. Diferente dos demais controllers; verifica-se que o service precisa do token JWT cru (não só do userId) para operações admin, mas o padrão de auth fica duplicado e a rota é protegida por rate limit próprio. Não é mais um bypass de auth, mas é inconsistência arquitetural.

6. **validateEnv não valida LLM keys (Rodada 2: [PERSISTE]).** env.ts L42-54 só valida `VITE_SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`. `GROQ_API_KEY` e `GEMINI_API_KEY` (L23-24) não estão na lista `required` — o servidor inicia mesmo sem nenhuma chave LLM configurada, e os endpoints de IA falham em runtime (ou usam chave do usuário) em vez de falhar rápido no startup.

7. **Rate limits por IP, não por usuário (Rodada 2: [PERSISTE]).** Nenhum limiter customiza `keyGenerator` (rateLimits.ts L18-24, L31-37, L48-54). Atrás de NAT/proxy todos os usuários dividem o mesmo bucket; um único usuário autenticado pode consumir o orçamento de 30 req/10min de todos (aiLimiter L18-24). E o `chatHandler` (rota mais cara, streaming LLM) NÃO tem `aiLimiter` na rota (server.ts L67) — só o prefixo `/api/ai/` tem, mas note: o prefixo cobre `/api/ai/chat`? Sim — `app.use('/api/ai/', aiLimiter)` (L46) aplica a TODAS as rotas sob `/api/ai/`, incluindo chat, summarize, test-key, stats, feedback, sessions, catalog, agents. Ou seja, o limiter cobre, mas é por IP e o limite de 30/10min é compartilhado entre TODOS os endpoints `/api/ai/*` — um usuário que faz 30 chamadas de chat em 10 min bloqueia summarize/test-key/sessions de todos os IPs no mesmo bucket.

8. **Validação de entrada é manual e não-schematizada.** Nenhum controller usa schema library (zod/ajv/celebrate). Cada handler valida campo a campo com `if`. Isso gera: (a) tipos `AIChatRequestBody` importados mas o corpo é usado como `any` em `processChatStream` (ai.controller.ts L77 `context: context as any`); (b) `summarizeHandler` monta prompt a partir de `m.content` sem limitar tamanho (L132-134); (c) `semanticSearchHandler` aceita `items` de tamanho arbitrário (L308-313) sob o limite global de 2mb (server.ts L43) — sem cap por endpoint.

9. **Erro do LLM vaza mensagem bruta para o cliente.** Padrão `error instanceof Error ? error.message : 'Internal Server Error'` devolve a mensagem de erro do provider (que pode conter detalhes de configuração, chaves parciais ou respostas do provider) — em `chatHandler` via SSE `event: error` (ai.controller.ts L101-104), e nos demais via 500 JSON (L138-142, L171-173, L227-231, L314-318, L348-351, L368-371; legacy L123-127, L150-154, L173-177, L246-250; digest L107-111). `testKeyHandler` ainda engole o erro e devolve `{ ok: false, error: err.message }` com status 200 (ai.controller.ts L171-173) — semanticamente errado (falha de validação não é 200).

10. **stats/feedback são globais, não por usuário.** `statsHandler` chama `getTelemetryStats()`, `getTelemetry()`, `getFeedback()` sem filtro de userId (ai.controller.ts L184-186) — qualquer usuário autenticado vê estatísticas agregadas de TODOS os usuários. Não há vazamento de PII direto (contagens), mas expõe métricas de uso global.

11. **importEventsHandler engole erro e devolve 200 com lista vazia.** calendar.controller.ts L136-138: qualquer falha vira `res.json({ events: [] })` com status 200 — o frontend não consegue distinguir "não há eventos" de "a integração falhou". Contrato de erro mascarado.

12. **SSE do chat: headers enviados antes da validação profunda.** `chatHandler` chama `res.writeHead(200, ...)` (L59-64) antes de saber se `processChatStream` vai funcionar; erros são comunicados via `event: error` com status HTTP já 200 (L104). Aceitável para SSE, mas erros de validação de corpo (400) são retornados antes do writeHead (L55-57) — correto.

13. **accountDeleteLimiter aplicado apenas à rota de delete, não a outras ações destrutivas.** account.controller.ts delete (server.ts L51) — ok; mas não há rate limit em `/api/ai/agents/:id` DELETE nem `/api/ai/sessions/:id` DELETE (server.ts L79-80, L84), que caem no `aiLimiter` de prefixo de 30/10min (por IP).

## 4. Comparacao com o padrao do mercado (OWASP Top 10, praticas REST, Express patterns)

- **OWASP A01 (Broken Access Control):** parcialmente tratado — toda rota verifica userId; mas `statsHandler` expõe métricas globais de todos os usuários a qualquer autenticado (dados de outro tenant). Endpoints de sessão/agente passam `userId` aos services com filtro `.eq('user_id', userId)` (session.service.ts L100-101) — o controller não assume RLS do lado do cliente; a checagem é no service. Correto.
- **OWASP A02 (Cryptographic Failures) / A05 (Security Misconfiguration):** chaves de API (`userApiKey`) são aceitas no corpo de chat/summarize/test-key/legacy/digest (ex.: ai.controller.ts L47-49) e usadas apenas em memória em `callLLM`; não são retornadas no corpo de resposta — ok. Porém o padrão de "trazer sua própria chave" via corpo amplia superfície: sem HTTPS obrigatório e sem key rotation do lado do servidor (informação insuficiente sobre TLS).
- **OWASP A09 (Security Logging and Monitoring):** `console.error` em todos os catches (ex.: ai.controller.ts L103, L140) com o objeto `error` completo no log do servidor; mensagem sanitizada vai ao cliente — divisão correta. Mas a mensagem bruta `err.message` que vai ao cliente NÃO é sanitizada (item 9).
- **REST/HTTP semantics:** `testKeyHandler` devolve falha com 200 (ai.controller.ts L171-173) — viola semântica de status; `importEventsHandler` mascara erro com 200 (calendar L136-138); `deleteAgentHandler` usa 500 para "falha ao excluir" (ai.controller.ts L295) quando 404 seria mais preciso — status codes imprecisos em 3 pontos.
- **Express patterns:** `asyncRoute` agora é aplicado consistentemente na camada de registro (padrão correto de Express 4); `errorHandler` global com `res.headersSent` guard é o padrão de mercado. Controllers ainda fazem try/catch local redundante (o wrapper já entrega rejeições ao errorHandler), duplicando o tratamento de erro — aceitável, mas inconsistente com o intent do middleware.
- **Validação:** mercado usa schema-first (zod/joi/ajv) antes de tocar o banco; aqui é manual inline — atrás do padrão para uma API com 25+ endpoints.
- **Rate limiting:** OWASP A04 (Insecure Design)/DoS: express-rate-limit por IP com janela curta e sem key por usuário — prática inferior ao padrão (limiter por identidade autenticada + Redis para multi-instância). `chatHandler` é o endpoint mais caro (streaming LLM) e está no bucket de 30/10min compartilhado com todos os endpoints `/api/ai/*`.

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Sem schema de validação de entrada (zod/ajv) em nenhum controller | Errado | Campos `any` (ai.controller.ts L77), prompts montados sem caps, `items` sem limite por endpoint; erros de forma só aparecem em runtime |
| Rate limit por IP, não por usuário | Errado | Buckets compartilhados atrás de NAT; um usuário consome o orçamento de todos; limiter de 30/10min cobre todos os /api/ai/* juntos |
| validateEnv não valida LLM keys (GROQ/GEMINI) | Errado | Startup "ok" com zero chaves LLM; endpoints de IA falham em runtime sem fail-fast |
| statsHandler expõe telemetria global (não filtrada por userId) | Errado | Vazamento entre tenants de métricas de uso; viola isolamento por usuário |
| testKeyHandler devolve falha com status 200 | Errado | Semântica HTTP quebrada; clientes não distinguem sucesso de falha sem inspecionar corpo |
| importEventsHandler mascara erro com 200 + lista vazia | Incompleto | Frontend não detecta falha de integração; troubleshooting cego |
| Mensagem de erro bruta do provider vazada ao cliente (SSE e 500) | Errado | Pode expor detalhes de infra/config; OWASP A05 (exposure) — deveria logar internamente e devolver genérico |
| Sem idempotency key em endpoints que criam/disparam (createSession, createAgent, chat, summarize, test-key) | Incompleto | Chamada dupla (retry de rede/cliente) duplica sessões, agentes e queima tokens LLM |
| Sem caps por endpoint em corpos grandes (semantic-search items, summarize messages) | Incompleto | Sob limite global de 2mb (server.ts L43) mas sem cap por rota; custo LLM proporcional ao corpo |
| auth duplicado em account.controller (token manual vs getAuthenticatedUserId) | Atras-do-mercado | Dois padrões de auth no mesmo código; manutenção e auditoria mais caras |
| Sem schema/contrato de tipos compartilhado entre backend e frontend para respostas (ex.: goal/tasks do onboarding-plan) | Atras-do-mercado | Contratos implícitos; quebras silenciosas quando o LLM muda forma de resposta |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Schema-first validation (zod ou ajv)**: criar `server/schemas/*.ts` (ex.: `chatSchema`, `summarizeSchema`, `feedbackSchema`, `calendarSyncSchema`, `onboardingPlanSchema`) e validar em cada handler antes de tocar o banco/LLM; devolver 400 com erros estruturados.
2. **Rate limit por usuário + janela por endpoint**: customizar `keyGenerator` do express-rate-limit para usar `req.userId` quando autenticado (com fallback por IP); separar buckets para `/api/ai/chat` (mais restritivo, ex.: 10/10min) e demais endpoints (ex.: 60/10min), em vez de um bucket único de 30.
3. **validateEnv**: incluir `GROQ_API_KEY`/`GEMINI_API_KEY` na lista `required` (env.ts L43-46) — ou ao menos avisar (warn) no startup quando nenhuma chave LLM estiver configurada.
4. **Escopar stats/feedback por usuário**: `statsHandler` deve filtrar por `userId` (telemetria por usuário), com flag de admin para agregado global.
5. **Sanitizar erro ao cliente**: manter log interno completo (`console.error`), devolver `{ error: 'Internal Server Error' }` genérico ao cliente; em `testKeyHandler`, devolver 400/502 em vez de 200 com `ok:false` e nunca repassar `err.message`.
6. **importEventsHandler**: devolver 500 com `{ error }` em falha (ou 200 com flag `{ events: [], degraded: true }`) para o frontend diferenciar vazio de erro.
7. **Unificar auth do account.controller**: usar `getAuthenticatedUserId` para validar a sessão; passar o token ao service apenas se o fluxo admin exigir — padroniza com os demais controllers.
8. **Idempotency**: aceitar `Idempotency-Key` (header) em `createSession`/`createAgent`/`chat` e persistir resposta por chave; documentar retry-safe em legacy.
9. **Caps por endpoint**: limite explícito de `items` (ex.: 100) no semantic-search e de mensagens/caracteres no summarize antes de montar o prompt.
10. **Limitar clientDisconnected/backpressure no SSE**: chatHandler já marca `clientDisconnected` (ai.controller.ts L70-71); adicionar `res.on('error')` e timeout de inatividade para liberar recursos de streams órfãos.

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Rate limit por usuário + bucket separado p/ /api/ai/chat | Segurança | Alto | Baixo | P0 | Endpoint LLM mais caro protegido só por IP compartilhado; risco de abuso/DoS e bloqueio coletivo |
| Escopar stats/feedback por userId | Segurança | Alto | Baixo | P0 | Vazamento de métricas entre usuários (OWASP A01) |
| Sanitizar erro ao cliente (SSE + 500) | Segurança | Alto | Baixo | P0 | `err.message` do provider pode expor config; hoje vai cru em chat/summarize/legacy/digest |
| testKeyHandler: status code correto | Correção | Médio | Baixo | P1 | Semântica HTTP 200-enquanto-falha engana clientes |
| importEventsHandler: não mascarar erro | Correção | Médio | Baixo | P1 | Falha de integração invisível ao usuário |
| Schema-first validation (zod) | Robustez | Médio | Médio | P1 | Elimina `any`, prompts sem cap e erros de forma em runtime |
| validateEnv com LLM keys | Operacional | Médio | Baixo | P1 | Fail-fast no startup evita runtime errors surpresa |
| Unificar auth em account.controller | Manutenção | Baixo | Baixo | P2 | Dois padrões de auth; risco de regressão |
| Idempotency keys em create/chat | Robustez | Médio | Alto | P2 | Retries duplicam sessões/agentes e queimam tokens |
| Caps por endpoint (semantic-search, summarize) | Custo | Médio | Baixo | P2 | Limita custo LLM proporcional ao corpo |

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 7.0/10** — A Rodada 2 corrigiu os 4 problemas críticos de autenticação (legacy sem auth, ai-touch sem auth, asyncRoute e errorHandler agora efetivos), e o padrão de auth por handler com `getAuthenticatedUserId` está consistente e correto; o que rebaixa a nota são os problemas estruturais que persistem: rate limiting por IP (não por usuário) num endpoint LLM de streaming caro, telemetria global exposta a qualquer usuário, erros brutos do provider vazando ao cliente, validação de entrada manual sem schema e `validateEnv` que ignora as chaves LLM — problemas de segurança/custo que independem do bom trabalho de sanitização já feito no onboarding-plan.

### Conflitos documentais (subsecao final)

- **Import de auth em dois caminhos:** calendar.controller.ts L14 importa `getAuthenticatedUserId, isSupabaseAdminAvailable` de `../services/auth.service`, enquanto ai.controller.ts L15 e digest.controller.ts L8 importam `getAuthenticatedUserId` de `../middleware/auth`. Não confirmado se `services/auth.service` reexporta o mesmo middleware ou tem implementação própria — informação insuficiente (services/auth.service.ts não auditado neste módulo).
- **Comentário "validation sets (movidos de server.ts)"** em legacy.controller.ts L64-66: declara que a validação foi movida do server.ts para o controller, mas `VALID_PRIORITIES`/`VALID_CATEGORIES`/`VALID_TIMEFRAMES` são usados APENAS no onboarding-plan (L223-238); generate-review, suggest-task e detect-patterns não aplicam esses sets — a validação não é uniforme entre os 4 legacy.
- **Rodada 2 item (5):** o item de revalidação dizia "deleteAccountHandler extrai token manualmente em vez de getAuthenticatedUserId" — o código atual mantém a extração manual (account.controller.ts L11-12), classificado [ALTERADO] porque a rota agora é protegida por `accountDeleteLimiter` + `asyncRoute` (server.ts L51) e o fluxo não é mais um bypass de auth; a divergência é arquitetural, não de segurança. Para classificação definitiva, verificar se `deleteAccountService` precisa do token JWT cru (informação insuficiente — account.service.ts não auditado).
- **statsHandler vs comentário de arquivo:** o header de ai.controller.ts L10 declara "Separa lógica HTTP dos services", mas statsHandler chama 3 services de telemetria sem filtrar por usuário — o comentário não documenta que a telemetria é global.

---

# M22 - Services (incl. services/ai)

Auditoria da Rodada 2. Fonte: código real (leitura integral dos arquivos listados + dependências citadas: `server/integrations/llm/router.ts`, `providers/gemini.ts`, `src/data/noteSearch.ts`, `server/config/supabase.ts`, `server/config/env.ts`, `server/types/requests.ts`, `server/types/automation.ts`). Nenhum arquivo foi modificado.

## 1. Funcao no produto/sistema

A camada `server/services` é a camada de lógica de negócio reutilizável entre controllers do backend do Organiza Hub. Subdivide-se em:

- **Conta e sessão**: `account.service.ts` (exclusão de conta + anexos no storage), `session.service.ts` (CRUD de sessões de IA + catálogo de skills), `auth.service.ts` (validação de token e lazy-init do cliente admin — a "fonte da verdade" para autenticação).
- **Agentes de IA**: `agent.service.ts` (CRUD de agentes personalizados em `ai_agents`).
- **Automação**: `automation.service.ts` (motor de regras `overdue` / `stale_in_progress` → `raise_priority` / `set_status` / `reschedule`, com registro em `automation_runs` e log em `activity_log`).
- **Google Calendar**: `calendar.service.ts` (OAuth, refresh token em `google_tokens`, sync task↔evento em `task_calendar_links`, import de eventos).
- **IA (`services/ai/`)**: `chat.ts` (orquestração de streaming + extração de ações), `context.ts` (snapshot do workspace para prompts + RAG lexical), `extractors.ts` (regex de ações estruturadas), `prompts.ts` (system prompts), `semanticSearch.service.ts` (relevância semântica via LLM), `telemetry.ts` (observabilidade em memória), `index.ts` (barrel).

## 2. O que ja existe (evidencia direta, sem opiniao)

- **Autenticação nunca confia no body**: `auth.service.ts:51-71` `getAuthenticatedUserId` extrai o token do header `Authorization` e valida via `supabaseAdmin.auth.getUser(token)`; `account.service.ts:13` idem. Nenhum serviço recebe `userId` do corpo da requisição como fonte de identidade.
- **Lazy-init do cliente admin**: `auth.service.ts:22-41` inicializa `_supabaseAdmin` na primeira chamada (comentário explícito sobre ESM hoisting/dotenv); `config/env.ts:13-36` usa getters lazy (acesso a `process.env` só no momento do acesso). `calendar.service.ts:23-27` lê credenciais Google via `env` centralizado (marcado C5 Rodada 2).
- **Tratamento de falha de rede na validação de sessão**: `auth.service.ts:63-70` captura exceção e devolve `null` → rota responde 401 sem derrubar o processo (comentário sobre Express 4/unhandled rejection).
- **Cascata de fallback de LLM**: `router.ts:38-99`/`116-181` ordem user key → Groq (system) → Gemini (system), com warn por etapa; streaming tem limitação assumida documentada (fallback só antes do primeiro chunk).
- **Limites nos providers HTTP**: `providers/groq.ts:32,40` / `openai.ts:33,41` / `opencode.ts:38,46` — `max_tokens: 1024` e `AbortSignal.timeout(12000)` (não-stream) / `timeout(30000)` (stream). **Exceção**: `providers/gemini.ts:19-67` (SDK `@google/genai`) não define `maxOutputTokens` nem timeout.
- **Regex de extração com validação de enum**: `extractors.ts` — `SUGERIR_TAREFA` (69-102), `CRIAR_REVISÃO` (109-138), 5 ações confirmáveis (153-226), `PROPOR_AUTOMACAO` (234-262) com `VALID_PRIORITIES`, `VALID_CATEGORIES`, `VALID_TRIGGER_TYPES`, `VALID_AUTOMATION_ACTIONS`, `VALID_TASK_STATUSES`; `stripRawActionMarkers` (271-273) e `createMarkerSafeChunkFilter` (287-315) evitam vazar marcação crua no streaming.
- **Enums centralizados**: `utils/validation.ts:14-29` (Set de valores válidos compartilhados). `utils/dates.ts` oferece `weekdayPt`, `daysBetween` (UTC), `describeDueDate`, `addDaysToDateStr` — note que `context.ts:24-44` **reimplementa** `weekdayPt`, `daysBetween` e `describeDueDate` localmente (duplicação, mesmo código).
- **RAG lexical sem custo de API**: `context.ts:167-198` usa `retrieveRelevantNotes` (`src/data/noteSearch.ts:65-91` — tokenização + stopwords, peso título=4/conteúdo=1, "retrieval simples", sem embeddings, provider-agnóstico).
- **Caps por seção no snapshot**: `context.ts` — tarefas pendentes `.slice(0, 15)` (121-124), metas `.slice(0, 10)` (136), hábitos `.slice(0, 10)` (147), notas títulos `.slice(0, 8)` (158), notas relevantes `retrieveRelevantNotes(..., 4)` (170) com conteúdo `.slice(0, 1500)` por nota (175), planos `.slice(0, 8)` (201).
- **Janela deslizante de histórico**: `chat.ts:120-148` — > 8 mensagens → mantém 6 recentes e condensa as anteriores (`slice(0, 150)` por mensagem antiga).
- **Telemetria**: `telemetry.ts:53-96` — `recordTelemetry(provider, latencyMs, ok)` com buffer de 300 (shift), `recordFeedback`, `getTelemetryStats` agregado por provider (contagem, latência média, taxa de sucesso). Registrada em `chat.ts:163` (ok) e `chat.ts:213-214` (falha, com provider do usuário).
- **Mapeamento de erros 429/503**: `chat.ts:216-222` — traduz rate limit / overload em mensagens amigáveis em pt-BR.
- **Filtro de escopo de agente**: `chat.ts:190-196` e `prompts.ts:109-111` — ações fora do `allowedActions` do agente são descartadas.
- **Idempotência de automação por dia**: `automation.service.ts:58-66` — checa `automation_runs` (rule_id+task_id+run_date) antes de aplicar; `agent.service.ts:85-98` `deleteAgentService` documentado como idempotente (D5 Rodada 2).
- **Correções da Rodada 1 confirmadas**: `session.service.ts:93-101` (S7: delete de mensagens agora filtra `user_id`); `calendar.service.ts:78-79` (S6: não loga userId completo — loga `userId.slice(0, 8)`); `calendar.service.ts:21` (C5: credenciais via `env.ts`).

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **Gatilho `overdue` do motor de automação está morto (bug funcional grave)** — `automation.service.ts:40-44`. `due_date` vem do Postgres como `timestamptz` (ex.: `2025-01-14T10:00:00+00:00`), mas o código compara com `todayStr` (`YYYY-MM-DD`) como string e depois **concatena**: `new Date(task.due_date + 'T12:00:00')` (linha 42) produz `Invalid Date` (ex.: `"2025-01-14T10:00:00+00:00T12:00:00"`). Logo `daysOverdue = NaN` e `NaN >= rule.trigger_days` é sempre `false` (linha 44) → **nenhuma tarefa atrasada é elegível**; `raise_priority`/`set_status`/`reschedule` com gatilho `overdue` nunca disparam. Impacto: regra mais usada do produto (padrão `trigger_type || 'overdue'`, linha 35) não funciona. **Revalidação Rodada 2 item (1): [PERSISTE]** (a comparação de string continua lá; o concat `'T12:00:00'` está exatamente na linha 42).

2. **Prompt do workspace sem teto total de tamanho (custo + risco de estouro de contexto)** — `context.ts:86-237`. Embora cada seção tenha `.slice()`, o total é a soma não limitada de: 15 tarefas (com título/prioridade/categoria + descrição do prazo), 10 metas, 10 hábitos, 4 notas × 1500 chars de conteúdo cru (`context.ts:175`), planos, planning, revisão. Não há verificação de tamanho acumulado antes de enviar ao provider (`chat.ts:114-115` envia `contextStr` direto para `callLLMStream`). Com workspace grande, o prompt pode exceder a janela de contexto (ex.: modelos Groq/Gemini flash) → erro 400/context length, ou custo elevado. **Revalidação item (2): [PERSISTE] parcialmente** — existem caps por seção (isso é novo/positivo), mas não há cap cumulativo nem contagem de tokens.

3. **Apenas 5 das 7 ações confirmáveis são extraíveis; `create_habit`/`create_note` inexistentes** — `extractors.ts:46-51` define `ConfirmableAction` com 5 variantes: `complete_task`, `reschedule_task`, `link_task_goal`, `reschedule_batch`, `complete_batch`. As regex `CONCLUIR_TAREFA` (188), `REAGENDAR_TAREFA` (199), `LIGAR_META` (212), `REAGENDAR_LOTE` (158), `CONCLUIR_LOTE` (173) cobrem exatamente essas 5. **Não existem regex nem tipos para `create_habit`/`create_note`** (nem no prompt `prompts.ts:69-98`, que só documenta SUGERIR_TAREFA, CRIAR_REVISÃO, CONCLUIR, REAGENDAR, LIGAR, LOTES, PROPOR_AUTOMACAO, FONTE). Se o roadmap prevê 7 ações, 2 estão em dívida técnica. **Revalidação item (3): [PERSISTE]**.

4. **Provider Gemini sem `maxOutputTokens` nem timeout** — `providers/gemini.ts:30-34` (generate) e `51-55` (generateStream) passam apenas `systemInstruction`; sem `maxOutputTokens` e sem `AbortSignal.timeout` (diferente de groq/openai/opencode, que têm `max_tokens: 1024` e timeouts 12s/30s). Uma resposta Gemini longa ou um stream travado pode rodar indefinidamente e sem teto de custo. Impacto: o roteador de fallback trata Gemini como último recurso (`router.ts:86-96,169-179`) — exatamente quando um timeout faria diferença.

5. **Erros engolidos tornam o contrato ambíguo para os controllers** — Padrão recorrente: `listAgentsService` (`agent.service.ts:33-35`) retorna `[]` em erro; `createAgentService` retorna `null` tanto por `!userId || !supabaseAdmin` quanto por falha de insert (`51, 75-77`); `updateSessionService`/`deleteSessionService` retornam `true` mesmo quando o insert/update/delete falhou (`session.service.ts:82-87, 91-105`); `semanticSearch` faz `catch { return []; }` (`semanticSearch.service.ts:60`). Impacto: o frontend não consegue distinguir "não existe" de "falhou" e não exibe erro ao usuário (ex.: sessão que não foi persistida parece salva).

6. **Automação: update de task sem filtro `user_id` + corrida check-then-insert** — `automation.service.ts:99-102` `.update(mutation).eq('id', task.id)` sem `.eq('user_id', userId)` (defense-in-depth ausente; as tasks vieram do próprio usuário, então o vetor prático é baixo, mas a query não está ancorada no dono). Além disso `automation_runs` é inserido **antes** do update (93-95) e sem `user_id`; se o update falhar, o run fica registrado e a tarefa nunca mais é reprocessada; se dois ciclos rodarem em paralelo (ex.: instâncias múltiplas), a checagem `maybeSingle` + insert (58-66) não é atômica sem unique constraint. Impacto: perda silenciosa de automação + possível dupla aplicação.

7. **PII/dados sensíveis vão ao provider LLM sem minimização** — `context.ts:96` envia `userName`; `context.ts:175` envia conteúdo cru de notas (até 1500 chars × 4 = ~6 KB); `prompts.ts:40-42` instrui o modelo a usar o nome e assinar "— NEXO"; `chat.ts:131` compacta mensagens antigas incluindo conteúdo integral truncado. Títulos de tarefas/metas/planos completos também vão (com `id` interno). Nada indica cifragem, sanitização ou consentimento explícito para envio a provedores terceiros (Groq/Gemini/OpenAI/OpenCode). Impacto: LGPD — dados pessoais do usuário transitam por APIs externas sem camada de anonimização; também vazam para logs de provedor.

8. **Telemetria em memória, sem persistência nem dimensão de usuário** — `telemetry.ts:38-56` buffer de 300 registros, `shift()` descarta os mais antigos; reinício zera tudo (limitação assumida e documentada nas linhas 12-14). `getTelemetryStats` agrega por provider apenas. Não há: contagem de tokens, custo estimado, dimensão por usuário/rota, nem exportação para métricas (Prometheus/OTel). Impacto: impossível auditar custo real por usuário ou detectar abuso/degradação pós-restart. **Revalidação item (4): [PERSISTE] — sem dado sensível** (só provider/latência/ok/ts — OK), mas cobertura mínima.

9. **Busca semântica é re-ranqueamento por LLM, não embeddings** — `semanticSearch.service.ts:37-60`: `callLLM` pontua até 30 itens (`MAX_ITEMS = 30`) e devolve 5 (`MAX_RESULTS = 5`, score ≥ 40). É uma chamada LLM por busca (custo e latência), sem índice de embeddings nem pré-filtro lexical; e o JSON parse `result.text.match(/\[[\s\S]*\]/)` (52) é frágil se o modelo embrulhar em markdown. Enquanto isso o RAG do chat (`context.ts`) é lexical. **Revalidação item (5): [RESOLVIDO quanto à dúvida]** — embeddings NÃO são usados; a consulta é por "relevância via LLM" (não por palavra-chave), confirmando o risco de custo.

10. **Duplicação de cliente admin e de helpers de data** — `config/supabase.ts:57` exporta `supabaseAdmin` como const de módulo (avaliada no import), enquanto `auth.service.ts:22-41` mantém um segundo lazy-init próprio; `calendar.service.ts:13` importa `getSupabaseAdmin` de `./auth.service`, mas account/agent/automation/session importam de `../config/supabase`. Resultado: duas instâncias possíveis do cliente service_role e dois caminhos de inicialização (o módulo de `config/supabase.ts` depende de `env.ts` getters lazy — funciona, mas o comentário em `auth.service.ts:17-21` mostra que a equipe já sofreu com ordem de init). Helpers: `context.ts:24-44` reimplementa `weekdayPt/daysBetween/describeDueDate` que já existem em `utils/dates.ts` (49-60) — duplicação de lógica de data (fonte clássica de divergência).

11. **Contrato com controllers/frontend inconsistente** — `agent.service.ts` usa `systemPrompt`/`allowedActions` (camelCase) e converte para snake_case no insert (58-59); `session.service.ts:45` gera id `'sess_' + Math.random().toString(36).substring(2, 9)` — **colisão possível** (sem retry, sem `crypto.randomUUID`, sem tratar erro de unique no insert que é engolido na linha 62-64) e `user_id: 'anonymous'` quando não autenticado (48) — sessões anônimas são gravadas como dono `'anonymous'`. `types/requests.ts` exige `mode`/`provider`/`model` soltos sem validação (qualquer string aceita em `createSessionService`).

12. **`importCalendarEvents` sem validação forte de entrada no serviço** — `calendar.service.ts:290-329`: `days` é limitado a 1-90 (306), mas `days` pode ser `NaN`/negativo/string vindo do controller sem tipagem runtime; `Math.min(90, Math.max(1, NaN))` → `NaN` → `timeMax.setDate(...NaN)` gera data inválida silenciosamente. O resto dos serviços também assume entrada já validada pelo controller (nenhuma validação de entrada no próprio service).

## 4. Comparacao com o padrao do mercado (OWASP, 12-Factor, praticas de LLM apps: prompt limits, PII, fallback)

- **OWASP LLM Top 10 — LLM01 Prompt Injection / LLM02 Sensitive Information Disclosure**: o snapshot injeta conteúdo do usuário (notas, títulos) diretamente no prompt (`context.ts:175`) sem delimitação forte além de rótulos de texto; qualquer nota com instruções pode virar injeção no contexto do chat. A minimização de PII (item 3.7) fica abaixo do padrão de apps LLM maduros (redação de nomes/emails/conteúdo, consentimento, data-retention).
- **OWASP LLM09 / custo — Overreliance + Denial of Wallet**: `semanticSearch` faz chamada LLM por request (item 3.9) e o prompt total não tem teto (item 3.2); sem rate limit observado na camada de serviço, um usuário pode gerar custo ilimitado em chaves do sistema (fallback Groq/Gemini com chaves do servidor, `router.ts:74-96`). O `max_tokens` só existe nos providers HTTP (1024) e **não** no Gemini.
- **12-Factor — Config**: correto na direção (`env.ts` centralizado com getters lazy, validação em `validateEnv`, credenciais fora do código). Porém a duplicação de init do admin (item 3.10) viola o princípio de "um único caminho de configuração".
- **12-Factor — Logs**: telemetria em memória (item 3.8) é inferior a logs estruturados/exportáveis; perde-se histórico em cada deploy (stateless de processo, não de store externo).
- **Idempotência (12-Factor/API design)**: `automation_runs` não tem unique constraint assumido no código; o padrão check-then-insert (item 3.6) não é seguro sob concorrência — o padrão de mercado é upsert/unique + retry.
- **Fallback de cascata**: implementado e documentado (`router.ts`), com limitação de streaming assumida conscientemente — **isso está à frente** de muitos apps caseiros. O gap é a falta de uniformidade de limites entre providers (Gemini sem timeout, item 3.4).
- **Observabilidade de LLM**: falta contagem de tokens/custo por chamada (padrão em apps LLM de produção); `telemetry.ts` registra só latência/ok/provider.

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Gatilho `overdue` da automação nunca dispara (concat de data + NaN) | Errado (bug) | A regra padrão do produto não funciona; usuários com regras overdue acham que a automação está ativa |
| Prompt de IA sem teto total de tamanho/tokens | Incompleto | Estouro de contexto do provider, erro 400 ou custo imprevisível em workspaces grandes |
| `create_habit`/`create_note` não implementados (5 de 7 ações confirmáveis) | Atras-do-mercado | Roadmap de copiloto incompleto; IA não consegue criar hábito/nota diretamente |
| Provider Gemini sem `maxOutputTokens`/timeout | Incompleto | Resposta infinita/stream travado sem limite de custo no último provedor do fallback |
| Erros engolidos (`[]`/`null`/`true` em falha) | Errado (design) | Controllers/frontend não distinguem falha de vazio; UX de erro inexistente |
| Update de task e insert de run sem ancoragem `user_id` + corrida sem unique | Errado | Violação de defesa em profundidade; perda silenciosa de aplicação de regra sob concorrência |
| RAG lexical + reranker LLM, sem embeddings/índice vetorial | Atras-do-mercado | Qualidade de recuperação limitada a palavra-chave; custo por chamada no semanticSearch |
| Telemetria em memória sem tokens/custo/persistência | Incompleto | Sem auditoria de custo por usuário, sem histórico após restart |
| PII (nome, conteúdo de notas) enviada ao provider sem minimização/consentimento | Errado (LGPD) | Risco regulatório e de vazamento em logs de terceiros |
| Validação de entrada ausente nos services (modo/provider/model/days) | Incompleto | Entrada arbitrária do controller vira dado inválido silencioso (ex.: `NaN` em dias) |
| Duplicação de init do Supabase admin e de helpers de data | Atras-do-mercado | Dois caminhos de init, risco de ordem de import; divergência futura de lógica de datas |
| Id de sessão `Math.random()` (colisão possível, sem retry) | Incompleto | Colisão de PK derruba insert que é engolido; sessão criada "fantasma" |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Corrigir o gatilho `overdue`** (`automation.service.ts:40-44`): parsear `task.due_date` com `new Date(task.due_date)` (ou `addDaysToDateStr`/`daysBetween` de `utils/dates.ts`) e comparar datas, nunca strings concatenadas; adicionar teste de regressão com `due_date` timestamptz.
2. **Adicionar teto total de tokens ao snapshot** (`context.ts`): medir o tamanho acumulado (ex.: `Buffer.byteLength` ou estimativa de tokens) antes de montar o prompt e truncar por seção (notas primeiro, depois tarefas) quando ultrapassar um limite configurável (ex.: 8-12k chars); idealmente expor contagem no `buildWorkspaceSnapshot`.
3. **Uniformizar limites nos providers** (`providers/gemini.ts`): adicionar `maxOutputTokens` (ex.: 1024, coerente com os demais) e `AbortSignal.timeout`/timeout do SDK em `generate` e `generateStream`; expor `maxTokens?`/`timeoutMs?` como parâmetro opcional em `callLLM`/`callLLMStream` para os services controlarem por caso de uso.
4. **Implementar `create_habit`/`create_note`** (`extractors.ts` + `prompts.ts`): adicionar tipos `create_habit`/`create_note` ao union `ConfirmableAction`, regex `[[CRIAR_HABITO ...]]`/`[[CRIAR_NOTA ...]]`, validação de enums e documentação no system prompt, além do tratamento no handler do frontend.
5. **Parar de engolir erros**: retornar resultados discriminados (`{ ok: boolean; error?: string }` ou lançar exceções tipadas) em `listAgentsService`/`createAgentService`/`session.service`/`semanticSearch`; manter `[]`/`null` apenas para "não existe".
6. **Ancorar mutações no dono + idempotência real**: `.update(mutation).eq('id', task.id).eq('user_id', userId)` em `automation.service.ts:99-102`; incluir `user_id` no insert de `automation_runs`; garantir unique constraint em `(rule_id, task_id, run_date)` (ou usar upsert) para eliminar a corrida check-then-insert; inserir o run somente após o update bem-sucedido (ou registrar falha para retry).
7. **Minimizar PII no prompt**: opção de "modo privado" por sessão; redigir nome (usar primeiro nome apenas), truncar conteúdo de notas (ex.: 500 chars) e evitar enviar `id`s internos; documentar o fluxo de dados a provedores e a base legal (LGPD).
8. **Elevar a telemetria**: persistir em tabela ou exportar métricas; registrar `model`, `maxTokens` (se parametrizado), estimativa de tokens de entrada/saída e custo; manter apenas agregados (sem conteúdo de prompt) — o formato atual já é seguro (sem PII).
9. **Unificar init do admin e helpers de data**: usar apenas `getSupabaseAdmin()` (lazy, de `auth.service.ts` ou `config/supabase.ts`) e remover o export `supabaseAdmin` de módulo; substituir as cópias locais de `weekdayPt/daysBetween/describeDueDate` em `context.ts` pelo import de `utils/dates.ts`.
10. **Gerar id de sessão com `crypto.randomUUID()`** (`session.service.ts:45`) e tratar erro de unique no insert (não retornar sucesso quando o insert falhou); validar `mode`/`provider`/`model` contra enums em `validation.ts`.
11. **Blindar `importCalendarEvents`**: validar `Number.isFinite(days)` antes de calcular `timeMin/timeMax`; mover validação de entrada para os services (defesa em profundidade além do controller).

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Corrigir gatilho `overdue` (item 6.1) | Bugfix | Alto (regra principal inoperante) | Baixo | P0 | Funcionalidade central quebrada; correção pontual com teste |
| Anchoring `user_id` + unique em `automation_runs` (6.6) | Segurança/Confiabilidade | Alto (isolamento + idempotência) | Baixo | P0 | Evita escrita fora do escopo do dono e dupla aplicação |
| Teto total de tokens no snapshot (6.2) | Custo/Estabilidade | Alto (estouro de contexto) | Médio | P1 | Protege custo e disponibilidade em workspaces grandes |
| `maxOutputTokens`+timeout no Gemini (6.3) | Custo/Estabilidade | Médio | Baixo | P1 | Último provedor do fallback sem limite; risco de hang/custo |
| Erros engolidos → resultado discriminado (6.5) | Confiabilidade/UX | Médio | Médio | P1 | Contrato ambíguo com controllers afeta toda a camada |
| Implementar `create_habit`/`create_note` (6.4) | Funcionalidade | Médio (roadmap) | Médio | P2 | Completa o copiloto de 7 ações |
| Minimizar PII no prompt (6.7) | Compliance (LGPD) | Alto (regulatório) | Médio | P1 | Dados pessoais para provedores externos sem minimização |
| Telemetria persistente com tokens/custo (6.8) | Observabilidade | Médio | Médio | P2 | Decisão de modelo/limites sem dados após restart |
| Unificar init admin + helpers de data (6.9) | Manutenibilidade | Médio | Baixo | P2 | Remove duplicação e risco de ordem de import |
| `crypto.randomUUID()` + validação de sessão (6.10) | Confiabilidade | Baixo-Médio | Baixo | P2 | Colisão rara, mas insert engolido esconde falha |
| Validar entrada nos services / `days` (6.11) | Confiabilidade | Baixo | Baixo | P3 | Defesa em profundidade |

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 5.5 / 10**

O módulo de services tem bases sólidas — autenticação que nunca confia no body, cascata de fallback documentada, enums centralizados e defesas de streaming bem pensadas — mas carrega um bug funcional grave no coração do produto (gatilho `overdue` da automação morto), erros engolidos que corrompem o contrato com os controllers, ausência de teto de custo/tamanho nos prompts e de limites no provider Gemini, e um fluxo de PII para provedores externos sem minimização; é uma camada funcionalmente viva, porém insegura e cara de operar nos pontos onde mais importa.

### Conflitos documentais (subsecao final)

- **`types/automation.ts:24` (`ActionType = 'raise_priority' | 'set_status' | 'reschedule'`)** vs **`extractors.ts:22` (`VALID_AUTOMATION_ACTIONS = ['raise_priority', 'set_status']`)** vs **`utils/validation.ts:29` (`VALID_AUTOMATION_ACTIONS = ['raise_priority', 'set_status', 'reschedule']`)**: o motor de automação suporta `reschedule` (código em `automation.service.ts:81-89`), mas o extractor de `PROPOR_AUTOMACAO` rejeita `reschedule` — IA nunca pode propor regra de reagendamento, enquanto `validation.ts` o aceita. Fonte única de enums não está sendo usada (o `VALID_AUTOMATION_ACTIONS` de `validation.ts` não é importado por `extractors.ts`, que define o seu próprio).
- **`chat.ts:54-59` (`ConfirmableActionResult` com 5 variantes)** e **`extractors.ts:46-51` (`ConfirmableAction` com 5 variantes)**: consistentes entre si, mas o prompt em `prompts.ts` e o roadmap mencionam ações além dessas 5 (ex.: criar hábito/nota) sem implementação — ver item 3.3.
- **`context.ts:24-44`** reimplementa `weekdayPt/daysBetween/describeDueDate` idênticos a **`utils/dates.ts:26-60`**: duas versões do mesmo helper (risco de divergência futura); `context.ts` não importa `utils/dates.ts`.
- **Duas fontes de cliente admin**: `config/supabase.ts:57` (`supabaseAdmin` const de módulo) vs `auth.service.ts:22-41`/`86-88` (`getSupabaseAdmin` lazy) — os dois coexistem e são usados por serviços diferentes (item 3.10).
- **Documentação vs código em `automation.service.ts:35`**: `trigger_type || 'overdue'` assume que regras sem trigger_type são overdue; `types/automation.ts` não marca o campo como opcional — contrato de dados ambíguo.
- **`src/data/noteSearch.ts:16` e `context.ts:174`** documentam o RAG como "sem custo de API / provider-agnóstico", mas **`semanticSearch.service.ts`** introduz um segundo caminho de busca com custo de LLM por chamada — o "sem custo" vale só para o chat, não para a busca semântica (potencial confusão de leitura).

---

*Notas de revalidação Rodada 2: (1) gatilho overdue → [PERSISTE]; (2) prompt building → [PERSISTE parcial] (caps por seção existem, teto total não); (3) extractors 7 ações → [PERSISTE] (5 de 7; create_habit/create_note sem regex); (4) telemetry → [PERSISTE] (sem PII — seguro; cobertura mínima); (5) semanticSearch → [RESOLVIDO a dúvida] embeddings não são usados, é reranking via LLM.*

---

# M23 - Integracoes externas (LLM + Google)

> Auditoria de codigo (Rodada 2) — auditor senior. Fonte: leitura integral dos arquivos listados
> + evidencias de apoio (server.ts, env.ts, controllers, migrations, types). Nenhum codigo foi alterado.
> Legenda de revalidacao: [RESOLVIDO] / [PERSISTE] / [ALTERADO].

---

## 1. Funcao no produto/sistema

O modulo concentra toda a comunicacao do backend com provedores externos:

- **LLM (IA generativa)**: roteia chamadas de chat, resumo, review, sugerir-tarefa, deteccao de padroes,
  plano de onboarding, digest e semantic search para 4 providers — Groq, OpenAI, Gemini e opencode —
  com cascata de fallback para chaves do sistema quando o usuario nao fornece a propria chave
  (`server/integrations/llm/router.ts:38-99`). O streaming de chat faz SSE e esconde marcadores
  internos `[[...]]` do usuario durante a transmissao (`server/integrations/llm/filters.ts:27-56`;
  `server/controllers/ai.controller.ts:59-107`).
- **Google Calendar**: OAuth2 (refresh_token -> access_token), CRUD de eventos, sync de tasks
  (criar/atualizar/desvincular), importacao de eventos e status de vinculo
  (`server/integrations/google/calendar.ts:24-233`; `server/services/calendar.service.ts:36-362`).
  Dados de vinculo e token vivem em `google_tokens` e `task_calendar_links`, acessiveis apenas via
  service_role (RLS sem policies — `supabase_migrations/fase_8_1_google_tokens.sql:11-21`,
  `fase_8_2_task_calendar_links.sql:17-29`).

Consumidores diretos: `server/services/ai/chat.ts` (streaming), `server/services/ai/semanticSearch.service.ts`,
`server/controllers/ai.controller.ts`, `server/controllers/legacy.controller.ts`,
`server/controllers/digest.controller.ts`, `server/controllers/calendar.controller.ts`.

---

## 2. O que ja existe (evidencia direta, sem opiniao)

### 2.1 LLM — Router (`server/integrations/llm/router.ts`, 182 linhas)
- `callLLM` (nao-streaming): (1) se `userApiKey && userProvider` em {groq, openai, gemini, opencode},
  chama o provider escolhido **sem try/catch** (router.ts:46-71); (2) senao, tenta Groq com
  `env.GROQ_API_KEY` dentro de try/catch (router.ts:74-84); (3) depois Gemini com `env.GEMINI_API_KEY`
  dentro de try/catch (router.ts:86-96); (4) lanca `'No LLM provider available...'` (router.ts:98).
- `callLLMStream`: mesma cascata, mas o caminho de chave do usuario **esta dentro de try/catch**
  (router.ts:125-154) e cai para Groq/Gemini do sistema em caso de falha; ignora
  `userProvider === 'integrated'` (router.ts:125); verifica `groqKey.trim()`/`geminiKey.trim()`
  (router.ts:158, 170). Comentario assume conscientemente que fallback so e seguro antes do
  primeiro chunk (router.ts:105-115).
- **Ordem real de fallback (system): Groq -> Gemini.** OpenAI e opencode **nao participam** da
  cascata do sistema — so via chave do usuario (router.ts:47-70, 127-150).
- Sem retry/backoff em nenhum ponto (grep por `retry|backoff` em `server/` = 0 resultados).

### 2.2 LLM — Providers
- `base.ts`: interface `ILLMProvider` com `name`, `generate`, `generateStream` (52 linhas).
- `groq.ts` (92): POST `https://api.groq.com/openai/v1/chat/completions`, `AbortSignal.timeout(12000)`
  nao-stream / `(30000)` stream, `temperature 0.7`, `max_tokens: 1024`, modelo padrao
  `llama-3.1-8b-instant`; erro: `throw new Error('Groq API error: ${status} ${await response.text()}')`
  (groq.ts:26-49, 59-91).
- `openai.ts` (89): identico, host `api.openai.com`, modelo `gpt-4o-mini` (openai.ts:27, 35).
- `opencode.ts` (96): identico, host `opencode.ai`, headers extras `HTTP-Referer`/`X-Title`
  (opencode.ts:30-47, 65-83).
- `gemini.ts` (68): SDK `@google/genai`, modelo `gemini-2.0-flash`, `config.systemInstruction`;
  **sem timeout, sem maxOutputTokens, sem temperature** (gemini.ts:25-36, 46-67).
- `streaming.ts` (70): `readOpenAICompatibleStream` — decodifica corpo, acumula linha quebrada,
  filtra linhas `data:`, ignora `[DONE]` e linhas malformadas (try/catch vazio, streaming.ts:52-62),
  concatena `choices[0].delta.content`, retorna fullText (streaming.ts:23-69).
- `filters.ts` (57): `createMarkerSafeChunkFilter` — segura o chunk quando o acumulado casa
  `[[(?:SUGERIR_TAREFA|CONCLUIR_TAREFA|REAGENDAR_TAREFA|LIGAR_META|REAGENDAR_LOTE|CONCLUIR_LOTE|CRIAR_REVISÃO|PROPOR_AUTOMACAO|FONTE)\b`
  (filters.ts:33); libera texto anterior ao marcador e retem o resto ate o fim (filters.ts:35-56).
  **Duplicado integral em `server/services/ai/extractors.ts:287-315`** — e essa copia que o chat usa
  (`chat.ts:15` importa de `./extractors`). Nenhum import para `integrations/llm/filters.ts` nem para
  o barrel `integrations/llm/index.ts` foi encontrado (grep em `server/`).

### 2.3 LLM — Controllers / consumo
- `ai.controller.ts`: chat SSE com `event: chunk` / `event: done` / `event: error`
  (ai.controller.ts:59-107); `summarize` devolve `res.status(500).json({ error: message })` com a
  mensagem bruta do erro (ai.controller.ts:138-142); `test-key` devolve `err.message` ao cliente
  (ai.controller.ts:171-173).
- `chat.ts`: `processChatStream` aplica o filtro de marcadores, telemetria em memoria, e sanitiza
  apenas mensagens de erro contendo `429|quota|limit|RESOURCE_EXHAUSTED` e `503|overloaded|UNAVAILABLE`;
  demais erros sao relancados crus (chat.ts:212-225).
- `telemetry.ts`: agregados em memoria por processo (MAX 300), sem persistencia, reset no restart
  (documentado no proprio arquivo, telemetry.ts:38-56).
- Rate limits (`server.ts:45-46, 51, 56-60, 70-74, 95-96`): `aiLimiter` 30 req/10min por IP em
  `/api/ai/` e `/api/gemini/`; `calendarLimiter` 600 req/h por IP nas 5 rotas de calendar;
  `accountDeleteLimiter` 5/h. Todos `express-rate-limit` por IP.

### 2.4 Google Calendar — `server/integrations/google/calendar.ts` (234 linhas)
- `refreshAccessToken`: POST `oauth2.googleapis.com/token` com `grant_type=refresh_token`
  (calendar.ts:24-52). **Sem timeout/abort.** Retorna null em erro (logado com warn).
- `createEvent` / `updateEvent` / `deleteEvent` / `listEvents`: chamadas fetch diretas a
  `www.googleapis.com/calendar/v3/calendars/primary/events` (calendar.ts:61-233). **Nenhuma tem
  timeout/abort/retry.** `updateEvent` distingue 404 (`notFound`) (calendar.ts:124-129);
  `deleteEvent` trata 204/410 como sucesso (calendar.ts:162-164); `listEvents` usa
  `maxResults` (default 500), `singleEvents=true`, `orderBy=startTime`, **sem nextPageToken**
  (calendar.ts:202-207).

### 2.5 Google Calendar — `server/services/calendar.service.ts` (363 linhas)
- `getGoogleAccessToken`: le `refresh_token` de `google_tokens` por `user_id` via service_role e
  renova (calendar.service.ts:36-87). **Renova a cada chamada, sem cache.** Loga userId truncado
  (S6, calendar.service.ts:79).
- `storeGoogleRefreshToken`: upsert em `google_tokens` (calendar.service.ts:96-126). Loga userId
  **completo** (calendar.service.ts:120) — inconsistente com o S6 da linha 79.
- `syncTaskToCalendar`: verifica vinculo em `task_calendar_links` (PK user_id+task_id); se existe,
  update; se 404, apaga vinculo e cria novo; senao cria; por fim upsert do vinculo
  (calendar.service.ts:142-230). **Sem lock/transacao** entre leitura e escrita.
- `unlinkTaskFromCalendar`: apaga evento no Google (se token OK) e apaga o vinculo; se o delete no
  Google falhar, **o vinculo e apagado mesmo assim** (evento orfao permanece) (calendar.service.ts:240-281).
- `importCalendarEvents`: `timeMin` = meia-noite do fuso **do servidor**, `timeMax` = +dias (1-90,
  default 14) (calendar.service.ts:290-330). Retorna [] em qualquer falha.
- `getTaskCalendarStatus`: consulta `task_id IN (...)` sem chunking (calendar.service.ts:339-362).

### 2.6 Seguranca / segredos
- Chaves do sistema em `env.ts` (GROQ_API_KEY, GEMINI_API_KEY, GOOGLE_CLIENT_ID/SECRET)
  (env.ts:23-28); chaves de usuario chegam no body de `/api/ai/*`, `/api/gemini/*`, `/api/digest/today/ai-touch`
  e sao usadas apenas em memoria (header Authorization); nao ha logging do valor da chave
  (grep por log de body/chave nao encontrou). `express.json({ limit: '2mb' })` (server.ts:43).
- `google_tokens` e `task_calendar_links`: RLS habilitado, zero policies — so service_role acessa
  (migrations fase_8_1:17-21, fase_8_2:26-29). Todas as rotas de calendar/IA passam por
  `getAuthenticatedUserId` (calendar.controller.ts:26-27, ai.controller.ts:41-42).

---

## 3. Avaliacao critica (o que / onde / por que importa)

1. **Cascata de fallback incompleta e inconsistente entre streaming e nao-streaming**
   (`router.ts:46-71` vs `router.ts:125-154`). Em `callLLM` (resumo, review, digest, semantic search)
   a falha da chave do usuario **propaga o erro e nunca cai para as chaves do sistema**; em
   `callLLMStream` a mesma falha cai para o sistema. Resultado: o mesmo usuario ve sucesso no chat
   e erro 500 no resumo — comportamento divergente e surpreendente. Alem disso, a cascata real do
   sistema e **Groq -> Gemini apenas** (router.ts:74-96, 157-179): OpenAI e opencode, embora
   instanciados (router.ts:24-26), nao participam do fallback — o comentario do topo
   ("Groq (system) → Gemini (system)") confirma, mas o texto da tarefa sugeria groq->openai->gemini.
   *Item 1 da revalidacao: [ALTERADO] — cascata confirmada como Groq->Gemini; openai/opencode fora;
   divergencia user-key stream vs nao-stream [PERSISTE].*
2. **Gemini sem timeout, sem maxOutputTokens, sem abort** (`gemini.ts:25-36, 46-67`).
   Os 3 providers OpenAI-compatible tem `AbortSignal.timeout` (12s/30s) e `max_tokens: 1024`
   (groq.ts:32, 40, 69, 77; openai.ts:33, 41, 66, 74; opencode.ts:38, 46, 73, 81). O Gemini usa o SDK
   sem nenhuma dessas protecoes: uma chamada pendurada segura a request do servidor sem limite, e
   uma resposta gigante nao e truncada. *Item 4 da revalidacao: [PERSISTE].*
3. **Google Calendar: nenhuma chamada HTTP tem timeout/abort/retry** (`calendar.ts:30-39, 71-78,
   112-122, 151-158, 209-211`). Todas as 5 funcoes usam `fetch` sem `signal`. Se o Google nao
   responder, a request do Express fica presa indefinidamente ate timeout de rede do SO. *Item 6 da
   revalidacao (parcial): erros tratados sim (null/false + warn), retry NAO, abort NAO.*
4. **Sem retry/backoff em nenhum provider LLM nem no Google.** Qualquer 429/5xx de rate limit ou
   indisponibilidade vira erro imediato para o cliente. O chat so traduz 429/503 em mensagem
   amigavel (chat.ts:217-222); nao tenta de novo.
5. **Timezone do import de eventos depende do fuso do servidor** (`calendar.service.ts:308-313`):
   `timeMin` usa `setHours(0,0,0,0)` no fuso local do processo, convertido para UTC no `toISOString()`.
   Usuarios em fuso diferente do servidor veem a "meia-noite" deslocada. Alem disso,
   `listEvents` nao envia `timeZone` (calendar.ts:202-207) e eventos all-day sao criados com
   `{date}` sem timezone explicito (calendar.service.ts:173-178). *Item 5 da revalidacao: [PERSISTE
   parcial] — nao ha manipulacao de timezone; depende do padrao do Google + fuso do servidor.*
6. **Access token renovado a cada operacao, sem cache** (`calendar.service.ts:69-73` chamado de
   `refreshAccessToken` em toda chamada). Um sync de N tasks gera N trocas de token OAuth.
   O acesso e barato, mas desnecessario e amplia janela de falha de rede; e nao ha logica
   "refresha 1x e re-tenta" se um evento receber 401 no meio (o token expirado entre a troca e o uso
   vira falha silenciosa: `createEvent` retorna null, calendar.service.ts:210-212).
7. **Idempotencia do sync: resolvida para o caso de reload, nao para corrida concorrente.**
   A tabela `task_calendar_links` com PK (user_id, task_id) (migration fase_8_2:17-24) elimina a
   duplicacao por estado local perdido (bug documentado na migration). Porem
   `syncTaskToCalendar` faz read-check-create sem lock: duas requisicoes simultaneas para a mesma
   task podem ambas ver "sem vinculo" e criar 2 eventos; o upsert final mantem 1 vinculo e o outro
   evento fica orfao no Google (calendar.service.ts:162-229). *Item 5: [PERSISTE parcial].*
8. **Codigo duplicado e codigo morto no filtro de marcadores.** `filters.ts:27-56` e uma copia
   integral de `extractors.ts:287-315`; o chat usa a copia (`chat.ts:15`), e nada importa
   `integrations/llm/filters.ts` nem o barrel `integrations/llm/index.ts` (grep sem matches).
   Risco: as duas copias divergirem quando um novo marcador for adicionado (e.g., o regex de
   `KNOWN_MARKERS` precisaria ganhar o nome novo nos dois lugares). *Item 2 da revalidacao:
   [ALTERADO] — o filtro existe e funciona (segura marcador conhecido e libera so o que vem antes);
   mas a versao do modulo e redundante, e marcadores com nome desconhecido/errado vazam para o
   streaming ate o `done` (o regex so casa nomes conhecidos, filters.ts:33).*
9. **Erros do provider vazam ao cliente (mensagem bruta).** `summarizeHandler` e handlers legacy
   devolvem `error.message` (ai.controller.ts:139-141; legacy.controller.ts:119, 146, 169, 198);
   `testKeyHandler` devolve `err.message` (ai.controller.ts:171-173); no chat, o SSE `error` envia a
   mensagem original (ai.controller.ts:103-104) — exceto 429/503 que sao sanitizados (chat.ts:217-222).
   Nao vazam chaves (a chave vai so no header Authorization), mas vazam detalhes de quota/conta do
   provider e a classificacao por string-match (`includes('429')`) e fragil.
10. **Sem contabilidade de custo/uso.** `max_tokens: 1024` fixo limita custo (groq/openai/opencode),
    mas nao ha registro de tokens consumidos; a telemetria registra so provider/latencia/ok em
    memoria (telemetry.ts:21-26) e zera no restart (documentado). Gemini nao envia maxOutputTokens.
    Um usuario com chave propria pode gerar custo no provider dele sem nenhum tracking.
11. **Sem paginacao no listEvents** (calendar.ts:202-207): `maxResults=500` fixo e `nextPageToken`
    ignorado — janelas com mais de 500 eventos importam truncadas silenciosamente
    (`importCalendarEvents` retorna [] ou lista parcial indistintamente, calendar.service.ts:315-330).
12. **Falha de desvinculo deixa evento orfao** (calendar.service.ts:256-276): se `deleteEvent` falhar
    (rede/403), o vinculo e apagado mesmo assim e o evento permanece no Google sem referencia local
    — o usuario "desvinculou" mas o evento continua existindo.
13. **Logging inconsistente de userId** (calendar.service.ts:79 truncado vs 120 completo) e
    `storeGoogleRefreshToken` aceita qualquer refreshToken sem validar antes de persistir
    (calendar.controller.ts:31-36; calendar.service.ts:107-113).
14. **`callLLM` nao valida `.trim()` nas chaves do sistema** (router.ts:74, 86) enquanto
    `callLLMStream` valida (router.ts:158, 170): chave com espacos gera erro tratado nao-stream vs
    skip limpo no streaming. Inconsistencia menor.

---

## 4. Comparacao com o padrao do mercado (LLM apps + OAuth2)

| Pratica de mercado | Estado aqui | Evidencia |
|---|---|---|
| Timeout por chamada LLM (fetch/sdk) | Parcial: sim nos 3 OpenAI-compatible (12s/30s); **nao no Gemini** | groq.ts:32,69; openai.ts:33,66; opencode.ts:38,73; gemini.ts:25-36,46-67 |
| Retry com backoff exponencial + jitter em 429/5xx | **Ausente** | grep `retry/backoff` = 0; router.ts:76-96 (so catch+proximo provider) |
| Fallback entre providers com chave do sistema | Presente, mas so Groq->Gemini; OpenAI/opencode fora da cascata | router.ts:74-96, 157-179 |
| Fallback apos falha da chave do usuario | Parcial/inconsistente: stream cai para sistema, nao-stream nao | router.ts:46-71 vs 125-154 |
| Limite de tokens de saida (custo) | Presente (1024) em 3 providers; **ausente no Gemini** | groq.ts:40,77; openai.ts:41,74; opencode.ts:46,81; gemini.ts:30-34 |
| Tracking de custo/tokens | **Ausente**; telemetria so latencia/ok em memoria | telemetry.ts:21-26, 38-56 |
| Erro amigavel ao cliente sem vazar detalhe do provider | Parcial: chat sanitiza 429/503; demais endpoints devolvem mensagem bruta | chat.ts:217-222; ai.controller.ts:139-141, 171-173 |
| OAuth2: refresh token renovado quando access expira | Presente, mas **renova a cada chamada** (sem cache) e sem retry pos-401 | calendar.service.ts:36-87 |
| OAuth2: credencial revogada detectada | Parcial: warn generico, sem endpoint/UX de re-login proativo | calendar.service.ts:75-77 |
| Timezone explicito em datas (timeZone no Google API / fuso do usuario) | **Ausente**: import usa fuso do servidor; all-day sem timeZone | calendar.service.ts:308-313; calendar.ts:173-178, 202-207 |
| Idempotencia de sync (chave natural/guid) | Presente via PK (user_id, task_id); **sem lock** p/ corrida | fase_8_2:17-24; calendar.service.ts:162-229 |
| Rate limit por usuario/IP | Presente por IP (AI 30/10min, Calendar 600/h) | server.ts:45-46, 56-60 |
| Timeout nas chamadas OAuth/Calendar | **Ausente em todas** | calendar.ts:30-39, 71-78, 112-122, 151-158, 209-211 |
| Segredos em cofre/variavel de ambiente | Sim (env.ts); user keys so em memoria; tokens em tabela service-role-only | env.ts:23-28; fase_8_1:17-21 |

Veredito de comparacao: o modulo esta **atras do mercado** em resiliencia (timeout/retry/cache de
token OAuth) e **no padrao** (melhor que o tipico) em seguranca de segredos (service-role-only,
sem log de chaves) e em design do fallback; a idempotencia por tabela dedicada segue a pratica
recomendada (chave natural persistida no mesmo request da escrita).

---

## 5. Funcionalidades ausentes ou fracas

| # | Gap | Classificacao | Porque importa |
|---|-----|---------------|----------------|
| G1 | Retry com backoff (LLM e Google) | Ausente | 429/5xx/erros de rede viram falha imediata para o usuario; sem retry, queda momentanea do provider derruba a experiencia inteira |
| G2 | Timeout/abort no Gemini e em todas as chamadas Google Calendar | Ausente | Request do Express fica pendurada sem limite; recurso preso + UX travada |
| G3 | Cache do access_token OAuth + retry pos-401 | Fraca | Renova token a cada operacao (N trocas por sync); 401 no meio da operacao vira falha silenciosa sem renovar uma vez e re-tentar |
| G4 | Fallback da chave do usuario no callLLM (nao-stream) | Fraca/inconsistente | Mesmo erro de chave: chat cai para sistema, resumo/review dao 500 |
| G5 | Tratamento de timezone (fuso do usuario, timeZone na API) | Fraca | Import de eventos e dia-limite calculado no fuso do servidor; usuario em outro fuso ve fronteiras de dia erradas |
| G6 | Paginacao do listEvents (nextPageToken) | Ausente | >500 eventos na janela sao truncados silenciosamente |
| G7 | Tracking de custo/tokens consumidos | Ausente | Sem nocao de gasto por usuario/provider; decisao de modelo sem dados de tokens |
| G8 | Sanitizacao uniforme de erros do provider ao cliente | Fraca | Mensagens brutas (quota, detalhes de conta) expostas em summarize/test-key/legacy; deteccao por string-match fragil |
| G9 | Guarda de corrida no sync (lock/upsert-on-create) | Fraca | Duas requisicoes simultaneas podem criar evento duplicado no Google |
| G10 | Codigo unico do filtro de marcadores (2 copias; 1 morta) | Fraca (qualidade) | Barrel e filtro do modulo sem consumidor; novo marcador exige editar 2 arquivos identicos |
| G11 | Deteccao de marcador desconhecido/typo no streaming | Fraca | Marcador fora da whitelist vaza visivelmente ao usuario durante o streaming |

---

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Unificar fallback nos dois routers** (`router.ts`): envolver o caminho de chave do usuario do
   `callLLM` no mesmo try/catch do `callLLMStream`, com `console.warn` e queda para system keys.
2. **Adicionar OpenAI (e, se desejado, opencode) a cascata do sistema** com as chaves em `env.ts`
   (`OPENAI_API_KEY`/`OPENCODE_API_KEY` ainda nao existem — env.ts:22-28), seguindo Groq->OpenAI->Gemini.
3. **Timeout no GeminiProvider**: usar `AbortController` + `AbortSignal.timeout(30000)` no
   `httpOptions` do SDK `@google/genai` (gemini.ts:25-28, 46-49) e enviar `maxOutputTokens: 1024`
   no `config` (gemini.ts:30-34) para paridade com os demais.
4. **Retry com backoff** (2-3 tentativas, 500/429/503/timeout): implementar helper unico no router
   ou nos providers; nao retry para 4xx de auth.
5. **Timeout em todas as funcoes de `calendar.ts`**: `AbortSignal.timeout(15000)` em
   `refreshAccessToken`, `createEvent`, `updateEvent`, `deleteEvent`, `listEvents`.
6. **Cache do access_token**: armazenar `access_token + expires_at` em memoria (Map por userId) e
   renovar so quando expirado; em `createEvent/updateEvent/deleteEvent`, se resposta 401, renovar
   1x e re-tentar a mesma operacao antes de retornar erro.
7. **Timezone**: passar `timeZone` (do usuario, se disponivel) no `listEvents` (calendar.ts:202-207)
   e calcular `timeMin/timeMax` em UTC a partir do fuso do usuario (calendar.service.ts:308-313);
   manter all-day com `{date}` e `start.date` sem hora (correto hoje, mas documentar).
8. **Idempotencia com guarda**: usar `upsert ... on conflict` ou `insert ... returning` com
   tratamento de conflito PK + re-consulta em vez de read-check-create (calendar.service.ts:162-229);
   alternativamente lock pessimista por userId na sync.
9. **Erros padronizados**: criar taxonomy (RateLimit/Unavailable/Timeout/Auth) e mapear no chat e
   controllers; nunca devolver `error.message` bruto de provider (ai.controller.ts:139-141, 171-173;
   legacy.controller.ts:119-198).
10. **Telemetria de custo**: registrar `prompt_tokens/completion_tokens` (campos ja retornados pelas
    APIs OpenAI-compatible; tipos em `server/types/llm.ts:13-19` podem ser estendidos) alem de
    latencia/ok.
11. **Paginacao do listEvents**: loop com `nextPageToken` ate esgotar (com teto, ex.: 3 paginas) ou
    reduzir `maxResults` e documentar o truncamento.
12. **Limpar duplicacao**: remover `integrations/llm/filters.ts` e o barrel
    `integrations/llm/index.ts` (sem consumidores) ou fazer `chat.ts` importar do modulo e apagar a
    copia em `extractors.ts`; adicionar teste de streaming para o filtro (comentario do arquivo
    pede testes — filters.ts:12).
13. **Logging consistente**: aplicar o truncamento de userId (S6) em `storeGoogleRefreshToken`
    (calendar.service.ts:120) e nao logar refresh_token.
14. **Unlink com compensacao**: se `deleteEvent` falhar, retornar erro ao cliente e manter o vinculo
    (ou registrar evento orfao para limpeza posterior) em vez de apagar o vinculo (calendar.service.ts:256-276).

---

## 7. Prioridade

| # | Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|----------|------|---------|---------|------------|---------------|
| 1 | Timeout no Gemini e em todas as chamadas Google (R3, R5) | Correcao/resiliencia | Alto | Baixo | **P0** | Request pendurada sem limite = recurso preso e UX travada; correcao de poucas linhas |
| 2 | Retry com backoff (R4) | Resiliência | Alto | Medio | P0 | 429/5xx/queda de rede vira falha imediata hoje; padrao de mercado |
| 3 | Unificar fallback user-key no callLLM (R1) | Correcao de comportamento | Medio | Baixo | P1 | Divergencia stream vs nao-stream e visivel para o usuario final |
| 4 | Cache access_token + retry pos-401 (R6) | Resiliência/OAuth | Medio | Medio | P1 | Reduz trocas de token e recupera 401 transitorio sem falha silenciosa |
| 5 | Timezone do import (R7) | Correcao funcional | Medio | Medio | P1 | Usuarios em fuso != servidor veem fronteiras de dia erradas |
| 6 | Sanitizacao de erros ao cliente (R9) | Seguranca/UX | Medio | Baixo | P1 | Vazamento de detalhes de conta/quota do provider |
| 7 | Guarda de corrida no sync (R8) | Correcao de integridade | Medio | Medio | P2 | Duplicacao exige 2 requisicoes simultaneas; caso raro, mas destrutivo |
| 8 | OpenAI na cascata do sistema (R2) | Feature/resiliencia | Medio | Baixo | P2 | Depende de nova chave em env; aumenta disponibilidade |
| 9 | Paginacao listEvents (R11) | Correcao funcional | Baixo | Baixo | P2 | Truncamento silencioso so em janelas grandes |
| 10 | Telemetria de custo (R10) | Observabilidade | Medio | Medio | P2 | Sem dados de tokens nao ha controle de gasto |
| 11 | Remover duplicacao do filtro (R12) | Qualidade/manut. | Baixo | Baixo | P3 | Risco de drift; sem impacto funcional imediato |
| 12 | maxOutputTokens no Gemini (R3) | Custo/consistencia | Baixo | Baixo | P3 | Sem limite, resposta pode exceder cota |
| 13 | Unlink com compensacao (R14) | Correcao funcional | Baixo | Baixo | P3 | Evento orfao so em falha de rede no momento do unlink |

---

## 8. Veredito do modulo

**Nota: 6.5/10**

Base solida de seguranca (service-role-only, sem log de chaves) e design de idempotencia
(task_calendar_links com PK) — acima da media de apps pequenos — mas a resiliencia esta atras do
mercado: Gemini e todas as chamadas Google sem timeout, zero retry/backoff, fallback de chave do
usuario inconsistente entre streaming e nao-streaming, e OAuth renovando token a cada operacao sem
cache. O modulo funciona em producao para o caso feliz, mas degrada mal sob rate limit, rede
instavel ou fuso diferente do servidor.

---

## Conflitos documentais (subsecao final)

- **Comentario vs codigo — cascata**: router.ts:9-11 e 30-37 descrevem "user key → Groq → Gemini"
  como cascata, mas o codigo so cai para o sistema quando **nao ha** user key; com user key falhando,
  `callLLM` lanca direto (router.ts:46-71). A doc do proprio arquivo diz "CÓDIGO CRÍTICO: a ordem do
  try/catch determina o fallback" (router.ts:12-13) — a ordem atual nao cobre o caso de chave do
  usuario invalida no nao-streaming.
- **Duplicacao funcional — filtro de marcadores**: `integrations/llm/filters.ts:27-56` (escopo deste
  modulo) vs `server/services/ai/extractors.ts:287-315` (copia em uso pelo chat, chat.ts:15). Os dois
  arquivos tem o mesmo comentario e o mesmo regex; sem consumidor para a versao do modulo
  (grep por imports de `integrations/llm` sem matches) — risco de drift e ambiguidade sobre qual e a
  versao "oficial".
- **Rate limit de AI**: `aiLimiter` (30/10min) cobre `/api/ai/*` e `/api/gemini/*` por IP
  (server.ts:45-46) — `/api/digest/today/ai-touch` tambem tem aiLimiter (server.ts:96); o
  `/api/calendar/import-events` usa `calendarLimiter` 600/h, mas o controller devolve 503 quando o
  service role falta (calendar.controller.ts:120-122) enquanto os demais devolvem 501
  (calendar.controller.ts:23, 51, 92, 147) — divergencia de codigo de erro para a mesma condicao.
- **Logging de userId**: calendar.service.ts:79 trunca (`slice(0,8)`, fix S6) mas calendar.service.ts:120
  loga o UUID completo — politica de privacidade aplicada em um ponto e nao no outro.
- **Telemetria**: telemetry.ts:12-14 documenta a limitacao de reset no restart como intencional;
  nenhum outro arquivo contradiz, mas a decisao de "sem auditoria por usuario" conflita com o checklist
  de custo (nao ha como medir gasto por usuario).

---

## Apendice — Revalidacao Rodada 2 (itens solicitados)

1. **Cascata de providers com fallback** — [ALTERADO/PERSISTE]: ordem real Groq->Gemini (system);
   opencode/OpenAI fora da cascata (router.ts:74-96, 157-179). Divergencia user-key: stream cai para
   sistema, nao-stream propaga erro (router.ts:46-71 vs 125-154). [PERSISTE]
2. **filters.ts (marcadores no streaming)** — [ALTERADO]: filtra segurando chunks a partir do primeiro
   marcador conhecido (`KNOWN_MARKERS`, filters.ts:33) e liberando so o pre-texto; o texto retido vai
   processado no `done` (filters.ts:35-56). Copia em uso vive em extractors.ts:287-315; a versao do
   modulo e codigo morto. Marcadores fora da whitelist vazam durante o streaming. [PERSISTE (risco
   de vazamento de marcador desconhecido)]
3. **streaming.ts (SSE)** — [RESOLVIDO]: parse de `data: {...}` OpenAI-compatible, `[DONE]` ignorado,
   linhas malformadas descartadas sem derrubar a stream (streaming.ts:43-63); o controller re-emite
   `event: chunk/done/error` (ai.controller.ts:66-104). Sem heartbeat/keepalive e sem numero de
   sequencia — [PERSISTE] como gap menor.
4. **Gemini sem maxOutputTokens/timeout** — [PERSISTE]: confirmado (gemini.ts:25-36, 46-67).
5. **google/calendar.ts (refresh token, timezone, idempotencia, rate limit)** — [PERSISTE parcial]:
   refresh renovado a cada chamada sem cache (calendar.service.ts:69-73); timezone nao tratada
   (fuso do servidor no import, calendar.service.ts:308-313; sem `timeZone` na API, calendar.ts:202-207);
   idempotencia por PK (user_id, task_id) resolve o bug de reload documentado na migration fase_8_2,
   mas sem lock para corrida (calendar.service.ts:162-229); rate limit presente: calendarLimiter
   600/h/IP em todas as rotas (server.ts:56-60).
6. **Providers: erros tratados? retry? abort?** — [PERSISTE parcial]: erros sim (throw com status +
   body; null/false no Google); retry NAO (0 ocorrencias); abort parcial (AbortSignal.timeout nos 3
   OpenAI-compatible: groq.ts:32,69; openai.ts:33,66; opencode.ts:38,73; ausente no Gemini e em
   todas as chamadas Google).

---

## Checklist final (evidencia)

- **Custo/limites LLM**: `max_tokens: 1024` em groq/openai/opencode (groq.ts:40,77; openai.ts:41,74;
  opencode.ts:46,81); **ausente no Gemini** (gemini.ts:30-34, 51-55); timeout 12s/30s nos 3
  OpenAI-compatible; **sem timeout no Gemini**; payload max `express.json 2mb` (server.ts:43);
  fallback saudavel so no streaming; sem tracking de tokens.
- **Segredos**: chaves do sistema em env.ts (env.ts:23-28); userApiKey via body em memoria, sem log
  do valor; refresh_token em `google_tokens` service-role-only (fase_8_1:17-21). Nenhum vazamento de
  chave em logs encontrado; mensagens de erro de provider vazam ao cliente (detalhes de quota/conta),
  mas nao chaves.
- **OAuth2 Google**: refresh renovado (calendar.ts:24-52) porem a cada chamada; revogacao detectada
  so por warn (calendar.service.ts:75-77); timezone nao tratada; sem timeout/retry.
- **Idempotencia**: PK (user_id, task_id) + vinculo persistido no mesmo request (fase_8_2:17-24;
  calendar.service.ts:214-222) — cobre o bug de reload; corrida concorrente sem lock [gap].
- **Tratamento de erro**: provider errors com status/body nos logs (warn) e mensagem bruta ao cliente
  em summarize/test-key/legacy (ai.controller.ts:139-141, 171-173); chat sanitiza so 429/503.
- **RLS/autorizacao**: google_tokens e task_calendar_links sem policies (service_role apenas);
  `getAuthenticatedUserId` em todas as rotas de calendar/IA.

### Informacao insuficiente
- **Validacao da chave do usuario antes de armazenar/custo**: nao ha codigo provando onde o frontend
  persiste `userApiKey` (localStorage?) nem se alguma telemetria client-side (`activity_log`) registra
  a chave — fora do escopo dos arquivos auditados; recomendado auditoria no client.
- **Renovacao/rotacao de refresh token Google**: nao ha codigo de revogacao/limpeza de
  `google_tokens` quando o usuario desconecta o Google; fluxo de logout nao foi encontrado nos
  arquivos auditados (pode existir fora do modulo).
- **Comportamento de `httpOptions` do SDK @google/genai**: nao foi possivel confirmar sem inspecionar
  a versao do pacote se `AbortSignal` e suportado por `httpOptions`; a melhoria R3 depende dessa
  verificacao (node_modules/@google/genai).
- **Timeouts de rede do SO/host**: ausencia de `AbortSignal` nas chamadas Google pode ser mitigada em
  parte por timeouts de infraestrutura (proxy/load balancer) — nao verificado.

---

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

---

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

---

## M26 — Tipos e contratos (server/types/* vs src/types.ts)

### 1. Função no produto/sistema
Camada de contrato entre frontend e backend: define quais dados cada endpoint espera receber e devolve, e quais entidades o frontend manipula. O alinhamento (ou desalinhamento) entre os dois conjuntos de tipos determina se o app compila, se roda sem erros de runtime, e se os dados persistem corretamente.

### 2. O que já existe
Evidência direta (`src/types.ts` 480 linhas, `server/types/requests.ts` 157, `llm.ts` 40, `automation.ts` 24, `index.ts` 14):
- **Frontend:** `ActiveTab` (12+ valores: dashboard, tasks, kanban, planning, goals, habits, notes, calendar, history, automation, settings, plans, ai_hub, attachments); `Task` (25 campos, 5 opcionais); `Goal` (15 campos, 7 opcionais); `Habit` (17 campos, 5 opcionais); `DailyPlanning`/`Plan`/`WeeklyReview`/`Note`/`Attachment`/`AutomationRule`/`NotificationPrefs`; `ChatMessage` (10+ campos); `ConfirmableAIAction` (7 tipos); `LLMProvider` ('integrated'|'openai'|'groq'|'gemini'|'opencode'); `AIAgent` (12 campos); `AIActivityItem`; `ActivityEntityType`/`ActivityAction`; `ReferencedEntity`.
- **Backend (server/types):** `ChatMessage` (role + content); `ChatContext` (bounded fields por entidade); `AIChatRequestBody`/`AISummarizeRequestBody`/`AITestKeyRequestBody`/`AIFeedbackRequestBody`/`AISemanticSearchRequestBody`/`AIExtractTasksRequestBody`/`AISummarizeNoteRequestBody`; `CreateSessionRequestBody`/`UpdateSessionRequestBody`; `CreateAgentRequestBody`; `OpenAICompletionResponse`/`OpenAIStreamChunk`/`LLMResult`/`LLMStreamResult`; `AutomationRuleRow` (snake_case, 8 campos); `TriggerType`/`ActionType`.
- **Barrel** `server/types/index.ts` exporta requests, llm, automation.

### 3. Avaliação crítica
1. **[CRÍTICO] Feedback de mensagem quebrado: frontend e backend falam idiomas diferentes.** O frontend `rateMessage` (useAIChat.ts:524-531) envia `{messageId, rating}` para `POST /api/ai/feedback`. O backend `feedbackHandler` (ai.controller.ts:214-229) espera `{provider, rating}` e valida `provider` como obrigatório — **400 Bad Request sempre, qualquer feedback do usuário gera erro no console**. O tipo `AIFeedbackRequestBody` (server/types/requests.ts:108-112) declara `{messageId, rating, conversationId}` — mas é **órfão**: o controller usa seu próprio `FeedbackRequestBody` inline (`{provider, rating}`). O tipo declarado no barrel não serve a ninguém; o tipo real do controller é anônimo e incompatível com o frontend.
2. **[CRÍTICO] 11+ campos do frontend não existem em nenhuma migration** (confirmado em M25): `Task.dueTime`, `Task.estimateMinutes`, `Task.planId`, `Task.parentTaskId`; `Habit.bestStreak`, `Habit.habitStatus`, `Habit.targetPerDay`, `Habit.unit`, `Habit.restDays`, `Habit.checkins`; `Goal.progressMode`, `Goal.currentValue`, `Goal.targetValue`, `Goal.unit`; `Note.category`, `Note.tags`, `Note.pinned`, `Note.archived`, `Note.isDeleted`, `Note.deletedAt`; `Plan.startDate`, `Plan.targetDate`, `Plan.milestones`; `TaskTemplate.subtasks`. O tipo promete, o banco não aceita, o repositório não alerta.
3. **`AutomationRule` (frontend) vs `AutomationRuleRow` (backend):** frontend usa camelCase (id, name, enabled, triggerType, triggerDays, actionType, actionValue); backend/DB usa snake_case (user_id, trigger_type, trigger_days, action_type, action_value). O repositório do frontend mapeia a conversão, mas o controller `automation.service.ts` (backend) opera com os nomes do DB diretamente. O tipo `AutomationRuleRow` do backend não é compartilhado com o frontend — há drift potencial se um campo for renomeado de um lado só.
4. **`ChatMessage` frontend vs backend:** frontend tem 10+ campos (id, role, content, createdAt, origin, pending, error, provider, model, toolAction, isStreaming, rating); backend `server/types/requests.ts` define `ChatMessage {role, content}` — apenas 2 campos. A diferença é aceitável (backend recebe só o necessário), mas o LRD 3.3 documenta o contrato com 4 campos (inline, desatualizado).
5. **`statsHandler` expõe feedback global sem userId.** `GET /api/ai/stats` (ai.controller.ts:186-200) devolve contagens de up/down **de todos os usuários** a qualquer autenticado — telemetria cross-tenant.
6. **`AIFeedbackRequestBody` declarado e nunca usado** (server/types/requests.ts:108-112) — código morto. O barrel exporta, mas o controller define seu próprio tipo inline.
7. **`ActiveTab` inclui `'plans'` e `'ai_hub'` que não têm entrada na navegação** (Sidebar não expõe, mas AppRouter renderiza). `'attachments'` tem entrada na navegação? A Sidebar não tem item Anexos (M01 achou: sidebar sem item attachments). Beco sem saída parcial.
8. **`LLMProvider` inclui `'opencode'`** — provider implementado no servidor (providers/opencode.ts) mas não documentado em lugar nenhum (PRD/LRD não o mencionam; é uma adição recente).

### 4. Comparação com o padrão do mercado/engenharia
- **Padrão:** contratos compartilhados (monorepo `shared/types` ou `@organiza/types`). Aqui são dois conjuntos independentes que evoluem separadamente — o drift é inevitável e confirmado em 3 pontos (feedback, fields, automation rows).
- **Práticas de API REST:** validação de entrada por schema (zod/ajv) — aqui não há (M21).
- **Bom:** os tipos de request do server são separados e bem nomeados (AIChatRequestBody etc.); o barrel de tipos do servidor facilita imports.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Contrato feedback quebrado | Lacuna crítica | Feedback do usuário sempre 400 |
| Pacote de tipos compartilhado | Melhoria relevante | Drift inevitável entre cópias |
| Schema de validação (zod/ajv) | Melhoria relevante | Sem validação server-side |
| Telemetria cross-tenant (stats) | Lacuna crítica | Privacidade |

### 6. Melhorias recomendadas
1. **Corrigir feedback:** alinhar frontend e backend para o mesmo payload (recomendado: `{messageId, rating}`) e rejeitar o uso do tipo inline do controller; ou remover o endpoint se não houver consumidor funcional.
2. **Extrair tipos compartilhados** para um diretório `shared/types/` que ambos os lados importem — começando pelos contratos de request/response das APIs (ChatMessage, AIChatRequestBody, etc.).
3. **Adicionar validação de schema** (zod) nos endpoints de escrita — validar shape do payload antes de tocar no banco/LLM.
4. **Adicionar userId filter ao statsHandler** (ou remover o endpoint até ter feature de admin).
5. **Remover o `AIFeedbackRequestBody`** órfão se não for usar; ou implementá-lo no controller.
6. **Documentar `'opencode'`** (PRD/LRD) ou removê-lo se for experimental.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Corrigir feedback | Bug | Alto | Mínimo (2 tipos, 1 validação) | **Crítica** | Funcionalidade quebrada + erro no console |
| Types compartilhados | Arquitetura | Alto | Médio | **Alta** | Drift é fonte de bugs |
| Stats filter userId | Privacidade | Médio | Mínimo | **Alta** | Dados de todos expostos |
| Zod/ajv validation | Segurança | Alto | Alto | **Média** | Dependência externa |

### 8. Veredito do módulo
**Nota: 5,0/10.** Os tipos são razoavelmente organizados e o barrel do server é limpo, mas o contrato de feedback está quebrado (frontend e backend em payloads diferentes — 400 sempre), 11+ campos do frontend não têm coluna e o statsHandler vaza dados cross-tenant. O que compila não é o que roda.

### Conflitos documentais
- `AIFeedbackRequestBody` (server/types/requests.ts) declarado, nunca usado; o controller usa tipo inline `{provider, rating}` — contradição entre o barrel e a implementação.
- LRD 3.3 documenta `ChatMessage` com 4 campos (id, role, content, createdAt) — o real tem 10+; o frontend já envia e o backend recebe payloads com campos não documentados.
- `AutomationRuleRow` (server/types/automation.ts) não tem correspondente no frontend (o frontend define `AutomationRule` em types.ts com camelCase e sem `user_id`/FKs) — drift de fato, não de tipo.

---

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

---

# 6. Consolidação final

## 6.1 Lacunas transversais

Padrões que apareceram em três ou mais módulos auditados nesta rodada (nº de módulos entre parênteses):

1. **Persistência parcial: campos type-only dropados na primeira gravação (9 módulos).** `Task.dueTime/estimateMinutes/planId/parentTaskId`, `Habit.bestStreak/habitStatus/targetPerDay/unit/restDays/checkins`, `Goal.progressMode/currentValue/targetValue/unit` (+ `goals.status` que tem coluna mas não é mapeado), `Note.category/tags/pinned/archived/isDeleted/deletedAt`, `Plan.startDate/targetDate/milestones`, `TaskTemplate.subtasks` — todos existem no `types.ts`, **nenhum tem coluna em migration**, e o upsert do `core.repository` grava o estado inteiro por debounce 1,5s. O PostgREST ignora colunas inexistentes silenciosamente: streak zera, plano perde milestones, pausar hábito reverte. [M06, M08, M09, M11, M12, M13, M14, M17, M24, M25]
2. **Cegueira temporal e fuso fragmentado (15 módulos).** Três representações de data no mesmo sistema (`timestamptz` em tasks.due_date, `text 'YYYY-MM-DD'` em habit_entries, `date` em reviews/planning), backend computando `todayStr` em **UTC** enquanto o frontend usa data local, comparações cruas `dueDate === todayStr`/`dueDate < todayStr` espalhadas por Sidebar, Kanban, Header, Calendário, Automação, Digest — apesar de `getDateOnly()/normalizeDueDate()/isSameDay()` existirem em `dateUtils.ts`. Consequência mais grave: **round-trip de `due_date` regride 1 dia por ciclo save/load em fusos negativos** (save `new Date('YYYY-MM-DD').toISOString()` = meia-noite UTC; load `isoToLocalDateStr` = dia local). [M01, M02, M03, M04, M06, M07, M08, M09, M10, M13, M14, M17, M22, M24, M25, M27]
3. **localStorage direto fora da camada de repositório (7 módulos).** `Header` (read_notification_ids, sem prefixo), `useDashboardLayout` (sem userId), `useCommandPalette` (sem userId), `useCustomSkills` (sem userId), `usePlanningTemplates` (sem userId), CalendarView (`orga_app_plannings_dict` — dupla fonte de verdade do planning), workload limit. O LRD 1.2 documenta a regra; o logout limpa só parte das chaves — **vazamento entre contas na mesma máquina** (templates de planejamento, layout, skills, busca). [M01, M02, M03, M05, M09, M13, M16, M17]
4. **`recordActivity` ausente em mutações fora do handler central (10 módulos).** Edição de metas, hábitos (pausar/excluir), planos, notas (ciclo de vida inteiro), planejamento, anexos (upload/delete/unlink), automação (edição/aplicação), revisões — nada registra; `ActivityEntityType` (types.ts:339) nem tem `'review'`, `'plan'`, `'note'`. O Histórico é uma trilha de auditoria com buracos; M15 confirma por grep: `recordActivity` só existe em 5 arquivos. [M06, M07, M08, M09, M10, M11, M12, M14, M15, M17]
5. **Erros engolidos como contrato (7 módulos).** 14+ pontos no data layer retornam `[]/null/false` com `console.error`; services retornam `[]/null/true` mesmo em falha (agent/session/semanticSearch); `deleteAttachmentFile` ignora o resultado do `storage.remove` (órfãos no bucket); `SaveStatus 'saved'` após 800ms cego; fire-and-forget sem retry perde linha do activity_log. O controller não distingue "não existe" de "falhou" — e o usuário nunca vê erro. No outro extremo, **erro bruto do provider LLM vaza ao cliente** (SSE `event: error` + JSON 500). [M11, M12, M15, M21, M22, M23, M24]
6. **Contratos frontend↔backend desalinhados (7 módulos).** Campo-fantasma `periodStart` (Sidebar) vs `weekStartDate` (tipo) vs `period_start` (DB); servidor devolve `sources:[{noteTitle}]` e o frontend lê `s.title` (chip vazio); feedback de mensagem: frontend envia `{messageId, rating}`, backend exige `{provider, rating}` → **400 sempre**; `AIFeedbackRequestBody` órfão; `AutomationRuleRow` (server) vs `AutomationRule` (frontend) sem correspondência; `statsHandler` expõe telemetria global sem userId. [M01, M04, M10, M14, M21, M26]
7. **Código implementado mas inacessível/morto/stub (12 módulos).** CommandPalette nunca montada (import `.jsx` inexistente); busca semântica chama o backend e descarta `data.results`; ações `create_habit`/`create_note` inalcançáveis; `AIReviewFlow.tsx` (215 linhas) sem import; botão "Excluir" de nota é no-op (`confirmDelete` nunca chamado); excluir anexo é stub; Ctrl+Z/Ctrl+Y têm tooltip e nenhum listener; `updateAutomationRule` não existe (edição de regra não persiste); `automation_runs`/`fetchAutomationRuns` sem consumidor; 9 de 15 widgets do Dashboard renderizam sem gating; `apiGuard.ts`/`async.ts` mortos; `validateEnv` nunca chamado; `reorder` de widgets sem UI. [M02, M03, M04, M05, M09, M10, M11, M12, M14, M15, M19, M20, M26]
8. **UI promete, código não entrega — rótulos enganosos (7 módulos).** "Gerar sugestão com IA" é heurística local com `setTimeout(800)`; "Salvo" falso no editor de notas; "Ver Como Funciona" vai para o login; "Criar Meta no Banco" é no-op (prop não repassada); métricas falsas na sidebar do Hub (24/1500); export promete "restauração completa" e omite reviews/plans/templates/rules e anexos; aviso "chave enviada apenas para o provedor" quando a chave trafega pelo servidor do app. [M05, M09, M11, M17, M18]
9. **Duas fontes de verdade com merge heurístico (5 módulos).** `chatContext.messages` vs `localSessionMessages` (heurística `m.role === 'assistant'` pega mensagem errada durante streaming; mensagens do usuário do Hub somem da UI); planning em `orga_app_plannings_dict` (CalendarView) vs tabela `planning` (PlanningView); motores de automação frontend (useEffect) vs backend (setInterval) com idempotência incompatível; autosave do editor de notas (800ms) vs pipeline do App (1500ms); `buildDigestForUser` vs `buildDailyBriefing` (mesma lógica, duas cópias). [M04, M11, M13, M14, M27]
10. **Autorização com furos de defesa em profundidade (6 módulos).** `automation.service.ts` atualiza tasks com service_role **sem `.eq('user_id', userId)`**; mutações por id do data layer (update/delete de automation_rules, unlinkAttachment, habit_entries, subtasks) dependem 100% da RLS sem filtro explícito; `statsHandler` devolve telemetria de todos os usuários a qualquer autenticado; botão offline de login visível em produção; rate limits por IP (um usuário bloqueia os demais no NAT); `google_tokens` corretamente sem policy (único caso certo). [M16, M19, M21, M22, M24, M26, M27]
11. **Docs marcam RESOLVIDO o que não foi integrado ou quebrou (5 módulos+).** Rodada 2 marcou widgets/paleta/semântica/persistência de hábitos/recorrência como resolvidos; a revalidação mostra: paleta não montada, filtros decorativos, semântica sem exibição, bestStreak/habitStatus/restDays sem coluna, `parentTaskId` nunca persistido (apesar de definido nas 3 implementações), E10 (round-trip de datas) ainda quebrado. Ao mesmo tempo, a Rodada 2 está **desatualizada para melhor** em backend (legacy agora autentica; asyncRoute aplicado). [M01, M02, M03, M04, M06, M08, M21]

## 6.2 Oportunidades estratégicas

1. **Confiança de dados como moat (persistência correta).** Corrigir schema + fuso + round-trip de datas é a maior alavanca: hoje streak zera, plano perde milestones, hábito pausado reverte. Nenhum concorrente pessoal (Todoist, TickTick, Habitica) tem esse tipo de "contrato de durabilidade" documentado; o Organiza pode se posicionar como "o app onde seus dados sobrevivem" — e só então qualquer feature de retenção funciona.
2. **Notificação v2: digest por fuso + revisão semanal + streak em risco (retenção).** O código já tem 80% (notification_log idempotente, prefs, buildDigest). Falta timezone por usuário e ligar `weekly_review_reminder`/`streak_risk_alert`. Nenhum app pessoal envia um resumo da SUA revisão semanal com seus focos e bem-estar; Sunsama cobra US$ 20/mês por menos.
3. **Command Palette + deep links universais (`openEntity`).** A paleta existe (263 linhas, nunca montada), o `entityId` chega ao histórico e aos resultados. Montar ⌘K com ações (criar tarefa/nota, perguntar à IA, navegar) e deep link de TODAS as entidades (não só tarefas) custa pouco e entrega o padrão Notion/Linear que nenhum concorrente pessoal brasileiro tem.
4. **Automação confiável = "Zapier pessoal".** Unificar os dois motores, corrigir o gatilho overdue e expor o histórico de execuções vira um diferencial (Motion cobra caro por auto-scheduling; aqui a pré-visualização de impacto já existe na UI). Com cron externo, roda sem app aberto — a automação que funciona é a que vira hábito.
5. **Copiloto que executa (7/7 ações).** Completar as ações inalcançáveis (`create_habit`, `create_note`) e expor no Hub todas as 7 com confirmação + `recordActivity` com autoria de assistente. É a tese do PRD 2.1 ("faces do mesmo dado") levada à IA: não um chat com contexto, mas um assistente que altera o workspace com trilha auditável.
6. **Busca semântica integrada.** O backend (reranking via LLM router) existe e é pago; o frontend descarta os resultados. Integrar "onde escrevi sobre X?" resolve o caso de uso de conhecimento (notas) que Notion/Reflect têm e nenhum app de tarefas tem — e reutiliza a cascata de providers já construída.

## 6.3 Roadmap recomendado

### Curto prazo (1–3 semanas) — correções de baixo esforço e alto impacto, sem infraestrutura nova
| Item | Origem (módulo/melhoria) |
|---|---|
| Corrigir contrato de feedback (alinhar payloads ou remover endpoint) | M26.1 |
| `.eq('user_id', userId)` em todas as mutações da automação | M27.1 / M22 |
| Migration de correção: colunas type-only + attachments (tipos+SET NULL) + `goals.status` mapeado | M25.1–2 |
| Chamar `validateEnv` no boot; remover código morto (apiGuard/async.ts, AIReviewFlow, `src/h`) | M19.2–3 / M20.3 / M10 |
| Consertar delete de nota (no-op) e delete de anexo (stub) — P0 de UX | M11.1 / M12.1 |
| Decidir CommandPalette: montar (código pronto) ou remover; corrigir import `.jsx` | M03 |
| Corrigir `lang`/idioma da landing e CTA "Ver Como Funciona" | M18 |
| Persistir `dueTime`/`estimateMinutes`/`planId`/`parentTaskId` (3 campos + cadeia de recorrência) | M06.1–2 |

### Médio prazo (1–3 meses) — fecha percursos e cria retenção
| Item | Origem |
|---|---|
| Cron externo (Vercel Cron/pg_cron) + execução imediata no boot + timezone por usuário | M27 |
| Unificar motores de automação; persistir edição de regra; histórico de execuções visível | M14 |
| Reset de senha, onboarding pós-registro, logout limpa todas as chaves | M16 |
| Export/import corrigido (planning sem corromper, versão+shape, anexos) | M17 |
| Planejamento com fonte única (planning no calendário vs PlanningView) + timeSlot persistido | M09 / M13 |
| `recordActivity` em metas/hábitos/planos/notas/planejamento/revisões/anexos + tipos `'review'` etc. | M07/M08/M10/M11/M12/M15 |
| Janela correta do WellbeingProductivityInsight (slice(-30)) + payload IA com teto total de tokens | M10.1 / M22.3 |
| Montar CommandPalette ⌘K com ações + deep links universais (`openEntity`) | M03 / M02 / M07 |

### Longo prazo (3+ meses) — diferenciação
| Item | Origem |
|---|---|
| Copiloto 7/7 ações executáveis no Hub com confirmação e trilha | M04 |
| Busca semântica integrada no frontend (reranking + RAG lexical) | M23 / M03 |
| Agentes com `allowedActions` enforced no backend + skills isoladas por userId + atividade de IA real | M05 |
| Billing real (remover PRO hard-coded) — só com sinal de procura medido | M17 / M16 |
| Revisão semanal como ciclo fechado (reminder por fuso + digest) | M10 / M27 |

## 6.4 Notas de conflito documental

1. `AUDITORIA_RODADA2_COMPLETA.md` afirma CommandPalette/filtros/semântica/widgets **resolvidos**; o código atual mostra paleta nunca montada, filtros decorativos, semântica sem exibição e 9 widgets sem gating. Fonte de verdade: código. Atualizar Rodada 2 (e as notas da Rodada 1).
2. `AUDITORIA_RODADA2_COMPLETA.md` afirma `bestStreak`/`habitStatus`/`restDays`/`checkins` **resolvidos**; o `core.repository` não mapeia e o schema não tem colunas — pausar hábito reverte no reload. Fonte: código + migrations. Atualizar.
3. `AUDITORIA_RODADA2_COMPLETA.md` afirma `parentTaskId` definido em uma das 3 implementações de recorrência; o código define em todas as 3 e **não persiste em nenhuma**. Fonte: código. Atualizar.
4. `AUDITORIA_RODADA2_COMPLETA.md` afirma 4 endpoints legacy sem auth e `asyncRoute` nunca usado; o código atual autentica os 4 e `server.ts` aplica `asyncRoute` em todas as rotas. Fonte: código (mudou para melhor). Atualizar — este é um caso em que a Rodada 2 está desatualizada.
5. `Organiza_LRD.md` RF46 afirma histórico de chat "não persistido"; o código persiste sessões/mensagens (parcialmente em localStorage). Fonte: código. Atualizar LRD.
6. `Organiza_LRD.md` 3.3 documenta `ChatMessage` com 4 campos; o tipo real tem 10+. Fonte: código. Atualizar LRD.
7. `Organiza_LRD.md` 1.2 afirma "nenhum componente chama supabase/localStorage diretamente"; Header/useDashboardLayout/useCommandPalette/useCustomSkills/usePlanningTemplates violam. Fonte: código. Atualizar LRD.
8. `server/config/env.ts` comenta "Chama no startup do servidor para falhar rápido"; `validateEnv` nunca é chamado. Fonte: código. Corrigir boot ou comentário.
9. `fase_10_2_habit_entries.sql` afirma "O código passa a ler/escrever daqui"; só as datas de conclusão são lidas — valores/checkins continuam type-only. Fonte: código. Atualizar migration.
10. `fase_12_1_automation_runs.sql` documenta "inserir run → se ok, aplicar mutação"; `automation.service.ts` insere antes e não trata conflito de unicidade. Fonte: código. Corrigir serviço.
11. `KanbanView.tsx` L99 comenta "Mais recentes primeiro"; o código ordena ascendente (soonest-first). Fonte: código (comentário errado).
12. `LandingView.tsx` "© 2026" fixo vs ano dinâmico em Termos/Privacidade; `index.html` declara `lang="en"` com conteúdo pt-BR/pt-PT. Fonte: código + público. Padronizar.
13. `PLANO_IMPLEMENTACAO_RODADA2.md` afirma endpoints legacy sem auth — desatualizado (legacy.controller.ts:100-101 autentica). Fonte: código.
14. `server/types/requests.ts` `AIFeedbackRequestBody` (messageId/rating/conversationId) é órfão; o controller usa tipo inline `{provider, rating}` incompatível com o frontend. Fonte: código. Unificar.

---

*Auditoria Rodada 3 concluída: 27 módulos (4 revalidações das Rodadas 1–2 + 14 módulos de frontend + 9 de backend), cada seção com evidência arquivo:linha. Onde não havia evidência lida, escreveu-se "informação insuficiente". O código vence a documentação; conflitos registrados em 6.4. Notas médias: Sidebar 6,5 · Dashboard 6,5 · Busca/Paleta 5,0 · Assistente IA 6,5 · Agentes/Skills 4,5 · Tarefas/Kanban 4,5 · Metas 5,5 · Hábitos 4,5 · Planejamento/Planos 5,0 · Revisão semanal 6,5 · Notas 5,0 · Anexos 5,5 · Calendário 6,5 · Automação 4,5 · Histórico 5,5 · Autenticação 5,0 · Configurações 6,5 · Landing 5,5 · Bootstrap 5,0 · Middleware 6,5 · Controllers 7,0 · Services 5,5 · Integrações 6,5 · Data layer 5,5 · Schema 4,5 · Tipos 5,0 · Jobs 4,0.*
