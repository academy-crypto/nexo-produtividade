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
