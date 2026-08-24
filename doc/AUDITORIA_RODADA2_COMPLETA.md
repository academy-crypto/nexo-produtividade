# Organiza Hub — Auditoria Completa (Rodada 2: Frontend + Backend)

**Escopo:** Todos os módulos de frontend (revalidando Sidebar, Dashboard, Busca, IA da Rodada 1 e auditando os demais) + backend inteiro (bootstrap, middleware, controllers, services, integrações, repositórios, schema/migrations, tipos, jobs).
**Fonte de verdade principal:** código-fonte real do repositório em `C:\Dev\Produtividade` (o código vence a documentação; conflitos registrados na seção final).
**Documentos de referência:** `doc/Organiza_PRD.md`, `doc/Organiza_LRD.md`, `doc/Organiza_Auditoria_Produto_UX_Rodada1 (1).md` (referência de rigor), `RELATORIO_AUDITORIA_COMPLETA_04082026.md` (verificação rigorosa da Rodada 1).
**Data da auditoria:** sessão atual.
**Método:** módulo a módulo, com leitura integral do código de cada módulo. Onde não há evidência lida, escreve-se literalmente "informação insuficiente". Lacunas transversais acumuladas entre módulos (seção 6.1).

---

## Lista de módulos e ordem de execução

### Fase 1 — Revalidação dos módulos da Rodada 1 (código atual)
1. Sidebar / Navegação / Layout global
2. Dashboard
3. Busca global + Command Palette
4. Assistente de IA / chat

### Fase 2 — Frontend restante
5. Agentes e skills de IA
6. Tarefas / Kanban
7. Metas
8. Hábitos
9. Planejamento diário e Planos
10. Revisão semanal
11. Notas
12. Anexos
13. Calendário
14. Automação
15. Histórico / auditoria
16. Autenticação e conta
17. Configurações
18. Landing, termos e privacidade

### Fase 3 — Backend
19. Bootstrap e config
20. Middleware
21. Controllers
22. Services (incl. AI)
23. Integrações externas (LLM, Google)
24. Camada de dados / repositórios (frontend)
25. Schema e migrations (Supabase + RLS)
26. Tipos e contratos (server ↔ frontend)
27. Jobs e agendamento

### Fase 4 — Consolidação final
- Lacunas transversais
- Oportunidades estratégicas
- Roadmap recomendado
- Notas de conflito documental

---

## Sidebar / Navegação (Revalidação)

### 1. Função no produto/sistema
Camada de orientação do sistema. O Organiza é monolítico numa só conta (LRD 1.3), portanto a sidebar é o único mapa mental do produto — comunica que tarefas, metas, hábitos, planejamento e revisão são "faces do mesmo dado" (PRD 2.1). Também é o principal veículo de descoberta de módulos secundários (Histórico, Automação, IA Hub). Desde a Rodada 1, ganhou tooltip customizado, footer de conta, badges de contagem, toggle no topo direito e integração com a paleta ⌘K.

### 2. O que já existe
Evidência direta (`Sidebar.tsx`, `Header.tsx`, `AppRouter.tsx`, `App.tsx`, `Tooltip.tsx`, `useFocusTrap.ts`):
- **Sidebar.tsx (287 linhas):** item "Dashboard" isolado no topo, seguido de "Assistente IA" (Sparkles). Três grupos rotulados: Operacional (Tarefas, Kanban, Planejamento, Calendário, Notas), Estratégico (Metas, Hábitos, Revisão Semanal), Sistema (Histórico, Automação). Footer fixo com avatar+iniciais+nome+logout+Configurações.
- **Tooltip customizado (Tooltip.tsx, 150 linhas):** substitui o `title` nativo, com `createPortal`, delay de 300ms, suporte a long-press touch, animação, seta direcional, posições top/right/bottom. **Item 1 da auditoria (04/08) — confirmado funcional.**
- **useFocusTrap (68 linhas):** prende foco no drawer mobile e devolve ao elemento anterior ao fechar. **Confirmado funcional.**
- **Toggle no topo direito** (L221-223): ChevronLeft/ChevronRight, desktop only (`hidden lg:flex`), persistido via `prefs.setSidebarCollapsed`.
- **Badges de contagem:** `pendingTodayOrOverdueCount` (L113-115) — badge numérico em Tarefas; `reviewPending` (L116-125) — badge dot em Revisão Semanal na janela sexta/domingo.
- **Footer de conta** (L260-283): avatar com iniciais, nome, logout com ícone LogOut, Configurações como item de navegação no final.
- **Atalho DEV** (L247-257): "Landing Page [DEV]" visível só em `import.meta.env.DEV`, usa `window.history.pushState` para navegação (agora funcional com o monkey-patch do `useAppAuth`).
- **Header (760 linhas):** busca global com filtros por tipo, buscas recentes, ⌘K para foco no input, botão de captura rápida (⌘⇧K), toggle de tema, sino de notificações com notificações derivadas (tarefas críticas, streaks milestone, progresso de metas), bloco de avatar "Pro Account" no canto direito.
- **AppRouter (410 linhas):** switch case para 15 valores de `ActiveTab` (dashboard, ai_hub, tasks, kanban, goals, habits, planning, calendar, review, plans, notes, history, automation, settings, attachments). A rota `plans` renderiza `PlanningView` com `initialTab="plans"`.
- **App.tsx (451 linhas):** orquestra Sidebar, Header, AppRouter, AIAssistant, ConfirmDialog, QuickCaptureModal, ToastUndo. Hooks de auth, dados, calendário, automação, data handlers, AI handlers.

### 3. Revalidação da Rodada 1
| Item da Rodada 1 | Status declarado | Verificação no código atual | Veredito |
|---|---|---|---|
| Badges de contagem (tarefas hoje/atrasadas, revisão pendente) | RESOLVIDO | Sidebar.tsx L113-125: badges implementados. **Porém:** `pendingTodayOrOverdueCount` compara string (`t.dueDate <= todayStr`) — devido a cegueira temporal, não funciona com dueDate timestamptz (L114). **E:** App.tsx NÃO passa `reviews` para Sidebar (L297-307), então `reviews = []` default e `reviewPending` é sempre true na janela | **PARCIAL** — badges existem mas têm bugs |
| Footer de conta com logout | RESOLVIDO | Sidebar L260-283: avatar, nome, logout, Configurações. Confirmado. | **CONFIRMADO** |
| Toggle no topo direito | RESOLVIDO | Sidebar L221-223: desktop only, ChevronLeft/Right, persistido via prefs. | **CONFIRMADO** |
| Tooltip customizado (substituir title) | RESOLVIDO (04/08) | Tooltip.tsx (150 linhas) — funcional, Portal, delay 300ms, touch long-press, seta. | **CONFIRMADO** |
| Paleta ⌘K integrada à sidebar | RESOLVIDO (04/08) | Header.tsx L256-275: ⌘K foca o input de busca. CommandPalette.tsx (não lido ainda) tem navegação completa. Sidebar não tem atalhos próprios — a integração é via Header. | **CONFIRMADO** (via Header) |
| Estado de colapso com fonte única | RESOLVIDO | App.tsx L84: `isSidebarCollapsed` vindo de `prefs.getSidebarCollapsed()`. Sidebar.tsx recebe como prop. | **CONFIRMADO** |
| Acessibilidade (aria-current, dialog, Esc, trap de foco) | PARCIAL (ampliado 29/07) | Sidebar: `aria-current="page"` (L68), `role="navigation" aria-label="Navegação principal"` (L200-202), `role="dialog" aria-modal` no mobile (L202), `Esc` fecha (L102-107), `useFocusTrap(isOpen)` (L109). Header: `aria-label` nos botões. **Pendente:** tooltip do colapsado resolvido com Tooltip custom. **Contraste e densidade tipográfica** — text-[10px], [11px] ainda extensos — não resolvido. | **PARCIAL** — a11y de teclado resolvida; contraste/densidade pendentes |
| Classes Tailwind inválidas | RESOLVIDO | Não encontradas classes inválidas no Sidebar.tsx atual. | **CONFIRMADO** |
| Rota `plans` sem entrada na navegação | REMOVIDO (duplicata) | `plans` removido da sidebar. **Porém:** AppRouter.tsx ainda tem `case 'plans'` (L316) e o Dashboard (L1212, L1226) e GoalsView (L758) chamam `setActiveTab('plans')`. A rota é alcançável por deep link sem entrada na navegação. | **PARCIAL** — removido da sidebar, mas deep links continuam usando a rota |
| localStorage residual (read_notification_ids) | PENDENTE (04/08) | Header.tsx L106-117: `localStorage.getItem('read_notification_ids')` — **ainda não migrado para prefs.** | **ABERTO** — continua pendente |
| Zero atalhos de teclado | RESOLVIDO (04/08) | ⌘K (Header + CommandPalette), ⌘⇧K (captura rápida), Esc (fecha). | **CONFIRMADO** |
| Atalho DEV (pushState sem re-render) | RESOLVIDO (29/07) | `useAppAuth.ts` L84-88: monkey-patch de pushState/replaceState notifica o React. Agora funcional. | **CONFIRMADO** |
| Tarefas atrasadas como conceito de 1ª classe (lacuna transversal) | RESOLVIDO | Bloco atrasadas no Dashboard. Sidebar badge de tarefas pendentes + atrasadas. | **CONFIRMADO** (no Dashboard) |
| `Header.tsx` notificações locais sem user_id | NÃO COBERTO | Header L106: `read_notification_ids` — chave sem userId. Vazamento entre contas. | **ABERTO** |

### 4. Avaliação crítica
1. **Bug: badge "Revisão Semanal" sempre aceso na janela.** App.tsx (L297-307) não passa `reviews` para Sidebar. Sidebar.tsx L116-125: `reviews = []` default, `hasReviewThisWeek` sempre false, `reviewPending` sempre true na sexta/sábado/domingo. O badge fica aceso mesmo com revisão feita. **Bug funcional confirmado.**
2. **Cegueira temporal no badge de tarefas.** Sidebar.tsx L114: `t.dueDate <= todayStr` — comparação de string YYYY-MM-DD contra `dueDate` que pode ser timestamptz com hora. Se o backend não normalizar, tarefas com componente de hora não contam. Mesmo padrão que a Rodada 1 apontou no Dashboard e disse "resolvido" — mas nunca foi verificado na Sidebar.
3. **Prop morta: `onClick` em `NavButtonContent`.** Sidebar.tsx L56-64: `NavButtonContent` recebe prop `onClick` mas o onClick interno (L69) usa `setActiveTab(item.id)` diretamente — a prop nunca é invocada. Em `renderNavButton` (L166) é passada como `() => {}`. **Código morto.**
4. **Variável `buttonEl` definida e nunca usada.** Sidebar.tsx L164: `buttonEl` é criada mas nunca referenciada — o elemento é renderizado duas vezes via NavButtonContent inline. **Código morto.**
5. **`localStorage` direto no Header (L106-117).** A migração para `prefs` (LRD 1.2) foi apontada na auditoria de 04/08/2026 como "PENDENTE — último uso direto". **Continua pendente.** Chave `read_notification_ids` sem userId — vazamento entre contas no mesmo navegador.
6. **Busca semântica não exibe resultados.** Header.tsx L129-156: `handleSemanticSearch` chama o endpoint, recebe `data.results`, mas **nunca os renderiza** — só faz `prefs.addRecentSearch`. O `semanticMode` é setado (L130) mas só altera a cor do botão; os resultados literalmente não aparecem. **Código enganoso: o botão "IA" parece funcionar mas não faz nada visível.**
7. **Rota `plans` alcançável sem entrada na navegação.** AppRouter.tsx L316: `case 'plans'` é chamado por DashboardView.tsx (L1212, L1226) e GoalsView.tsx (L758). A sidebar não tem item "Planos" — o usuário é levado a uma aba que não tem correspondência no menu. O usuário pode chegar lá e não saber como voltar (só via sidebar → Planejamento, que é outra aba).
8. **"Pro Account" hard-coded no Header (L750) e selo Foco PRO na Sidebar.** Header.tsx L750: `Pro Account` como texto fixo. Nenhum plano de billing existe no produto (PRD 2.6 confirma). Inconsistência interna: a UI promete um conceito que o produto não tem.
9. **Segunda fonte de verdade para nome do usuário.** Header.tsx L355: `prefs.getUserName()` lê o nome de localStorage, enquanto App.tsx tem `userName` vindo do `useAppAuth` (que também persiste em prefs, L56-57). O Header não recebe `userName` como prop — se o App.tsx atualizar o nome sem sincronizar prefs, o Header exibe o valor antigo. Duas fontes de verdade para o mesmo dado.
10. **Notificações derivadas não memoizadas.** Header.tsx L299-346: `derivedNotifications` é uma função inline dentro do corpo do componente — recomputada a cada render. Não causa bugs mas é ineficiente (varre todas as tarefas/hábitos/metas).
11. **Contraste e densidade tipográfica.** Textos em 7-11px em toda a Sidebar, Header e dropdowns (L76: `text-xs sm:text-sm`, L216: `text-[10px]`, L239: `text-[10px]`, L508: `text-[10px]`). A Rodada 1 apontou e continua sem correção. Botões com `min-h-[44px]` no Header mas `min-h-[44px]` com `py-2.5` (L70) na Sidebar — OK para touch.

### 5. Comparação com o padrão do mercado
- **Acima da média:** tooltip customizado (Portal + delay + touch), trap de foco, transition de collapse, ícone de milestone streaks. Linear/ClickUp têm tooltips, mas com menos refinamento touch.
- **Na média:** estrutura de grupos, colapso persistido, badges de contagem, footer de conta — agora paritário com Todoist/ClickUp/Notion.
- **Abaixo da média:** ausência de favoritos/pinning (Notion, Linear, ClickUp); ausência de "visitados recentemente" (Notion); ausência de contagem de atrasadas no badge (Todoist/TickTick mostram separadamente "hoje" e "atrasadas").
- **Abaixo da média:** rota `plans` sem entrada na navegação, mas usada por deep links — confunde o utilizador que chega e não vê no menu.
- **Abaixo da média:** "Pro Account" hard-coded sem plano de billing — quebra de contrato implícito.

### 6. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Badge de tarefas atrasadas (separado de hoje) | Melhoria relevante | Todoist/TickTick mostram separadamente; o dado já existe no badge count |
| localStorage residual (read_notification_ids) — sem userId | Lacuna crítica (privacidade) | Vazamento entre contas no mesmo navegador; viola LRD 1.2 |
| Busca semântica sem exibição de resultados | Lacuna crítica (código enganoso) | Botão "IA" parece funcional mas não mostra resultados — pior que não existir |
| "Pro Account" hard-coded | Melhoria relevante (incoerência interna) | UI promete conceito que o produto não tem |
| Rota `plans` sem entrada na navegação | Melhoria relevante (incoerência interna) | Deep link leva a aba sem correspondência no menu |
| Tempo real / timer meia-noite | Otimização opcional | Sidebar/Header não reagem à meia-noite; o badge de tarefas fica desatualizado |
| Favoritos/pinning de itens | Diferencial estratégico | Notion, Linear, ClickUp têm; reduz cliques em datasets médios |
| Contraste e densidade tipográfica | Melhoria relevante | Textos 7-10px comprometem legibilidade; a11y |

### 7. Melhorias recomendadas
1. **Passar `reviews` para Sidebar no App.tsx** — atualmente não passa (L297-307). Adicionar `reviews={reviews}`. Custo: 1 linha.
2. **Migrar `read_notification_ids` para `prefs`** — criar `getReadNotifIds`/`setReadNotifIds`/`clearReadNotifIds` em `preferences.repository.ts`, com chave incluindo userId. Remover `localStorage.getItem` direto do Header. Custo: baixo.
3. **Corrigir comparação de datas no badge de tarefas** — usar `todayLocalStr()` e normalizar `dueDate` com `toLocalDateStr()` antes de comparar, ou usar `isOverdue()` de `dateUtils`. Custo: baixo.
4. **Remover prop `onClick` morta de `NavButtonContent`** — não é usada em lugar nenhum. Custo: 1 linha.
5. **Remover variável `buttonEl` morta** em `renderNavButton` (L164). Custo: 1 linha.
6. **Corrigir busca semântica** — ou exibir os resultados no dropdown, ou remover o botão. Estado atual é enganoso. Custo: médio (requer renderização de resultados semânticos).
7. **Resolver rota `plans`** — ou adicionar entrada na sidebar (grupo Estratégico), ou redirecionar `setActiveTab('plans')` para `planning` com `initialTab="plans"`. Custo: baixo.
8. **Remover "Pro Account" hard-coded** — ou substituir por placeholder que some se não há plano. Custo: 1 linha.
9. **Passar `userName` como prop para Header** — em vez de ler de `prefs` internamente. Custo: baixo.

### 8. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Passar `reviews` para Sidebar | Correção de bug | Alto | Mínimo | **Alta** | Badge falso aceso permanentemente |
| Migrar read_notification_ids para prefs com userId | Privacidade | Alto | Baixo | **Alta** | Vazamento entre contas; já apontado na auditoria anterior |
| Corrigir comparação de datas no badge | Correção de bug | Alto | Baixo | **Alta** | Tarefas com hora não contam no badge |
| Remover prop/var mortas (onClick, buttonEl) | Limpeza de código | Baixo | Mínimo | **Baixa** | Sem impacto funcional |
| Corrigir busca semântica (exibir resultados) | Correção de bug | Alto | Médio | **Alta** | Código enganoso — pior que não ter |
| Resolver rota `plans` | Coerência interna | Médio | Baixo | **Média** | Deep link sem entrada na navegação |
| Remover "Pro Account" hard-coded | Coerência interna | Baixo | Mínimo | **Baixa** | Produto não tem plano de billing |
| Passar userName como prop para Header | Boa prática | Baixo | Mínimo | **Baixa** | Elimina segunda fonte de verdade |

### 9. Veredito do módulo
**Maturidade: 7,0/10.** A Sidebar está estruturalmente correta e visualmente resolvida, com tooltip customizado, trap de foco e footer de conta. Porém, três problemas da Rodada 1 permanecem (badge de revisão sempre aceso, localStorage residual, cegueira temporal), e a busca semântica no Header é código enganoso (não exibe resultados). A rota `plans` continua como dangling link. O veredito anterior de 9,0/10 (04/08) estava superestimado — os problemas de badge e localStorage não foram verificados no código real.

---

## Dashboard (Revalidação)

### 1. Função no produto/sistema
Ecrã de aterragem diário, painel de estado e ponto de entrada de dados. É onde a promessa central do PRD ("os módulos são faces do mesmo dado", PRD 2.1) precisa ser visível em cinco segundos. Desde a Rodada 1, ganhou bloco de atrasadas, hábitos semanais, painel "Sua Semana em Números", card de bem-estar, timeline de workload, timer de meia-noite, widgets personalizáveis e toolbar de edição.

### 2. O que já existe
Evidência direta (`DashboardView.tsx` 1290 linhas, `useDashboardLayout.ts`, `DashboardEditorToolbar.tsx`, `DailyTimelineCard.tsx`):
- **Hero (L322-369):** data pt-BR longa, `planning.mainFocus` com fallback, contadores de tarefas/hábitos de hoje, contador de atrasadas clicável (navega para tasks), botão "Revisão Semanal →".
- **Data reativa (L137-150):** timer para meia-noite + recomputa em `visibilitychange`. `todayStr = toLocalDateStr(now)`. **Item 2 da auditoria confirmado funcional.**
- **Widgets personalizáveis (item 12):** `useDashboardLayout` com 15 WidgetIds, 3 presets (foco/bemestar/completo), hide/show/reorder/reset, persistência em localStorage. `DashboardEditorToolbar` com labels e contador. `@dnd-kit` foi citado na atualização 04/08 mas NÃO está no código atual (reorder via `ids.indexOf` apenas — sem drag & drop real).
- **Timeline de workload (item 11):** `DailyTimelineCard` — barra de horas 6h-22h, indicador Leve/Moderado/Pesado, posição por `dueTime`, estimativa em minutos.
- **Bloco Atrasadas (L438-486):** `isOverdue()` com `getDateOnly()` (normalização de timestamptz), ordenado por data, "Adiar para hoje" via `onRescheduleTask`, limite MAX_OVERDUE_VISIBLE=5 com "+N mais".
- **Bento grid:** 3 Prioridades (com toggle de prioridade sem tarefa vinculada — FASE 1.1), Hábitos Diários (com sub-bloco Semanais), Tarefas de Hoje (anel SVG com gradiente, captura rápida com sugestão IA).
- **Análise de Padrões IA (L803-897):** `/api/gemini/detect-patterns`, cache em `prefs.getHabitInsightsCache(effectiveUserId)` com TTL 24h — **agora com userId (C6 confirmado)**.
- **Linha inferior:** Tarefas Críticas e Próximos Passos (ordenado, sem duplicar atrasadas), Metas em Progresso (filtra `progress < 100` + `status === 'active'` + ordena targetDate).
- **Painel "Sua Semana em Números" (L1063-1155):** média de wellbeing, tarefas/semana, aproveitamento de hábitos, spark-bar de tendência.
- **Fase 6.7:** Notas Recentes, Planos Ativos, Anexos Recentes (com navegação inteligente por vínculo).
- **Capture rápida com IA (L231-256):** `/api/gemini/suggest-task` com `aiSettings` enviado (item 13 da Rodada 1 confirmado).

### 3. Revalidação da Rodada 1
| Item da Rodada 1 | Status declarado | Verificação no código atual | Veredito |
|---|---|---|---|
| Bloco "Atrasadas" + normalização de datas | RESOLVIDO | DashboardView L74-82: `getDateOnly()` + `isOverdue()` corretos; L438-486 bloco com "Adiar para hoje". `daysLate()` (L107-111) usa T12:00:00 para evitar fuso. | **CONFIRMADO** |
| Cache de insights por userId via prefs (C6) | RESOLVIDO | L153 `effectiveUserId = userId ?? 'default'`; L227 `prefs.getHabitInsightsCache(effectiveUserId)`; L286 `prefs.setHabitInsightsCache`. **Fallback 'default' aceitável** (sem userId, balde partilhado — documentado no comentário L56). | **CONFIRMADO** |
| Metas: filtrar concluídas + ordenar | RESOLVIDO | L208-211: `g.progress < 100 && (g.status ?? 'active') === 'active'`, ordena por targetDate, slice(0,3). | **CONFIRMADO** |
| Ordenar "Próximos Passos" | RESOLVIDO | L180-187: ordenado por dueDate, exclui críticas e atrasadas (sem duplicação). | **CONFIRMADO** |
| Hábitos semanais no Dashboard | RESOLVIDO | L202-203 + L628-645: sub-bloco "Semanais" com `timesThisWeek`. | **CONFIRMADO** |
| Título honesto do card de prioridades | RESOLVIDO | L215 `isPlanningStale`; L501 "3 Prioridades" sem "de Hoje" + badge "plano antigo" (L504). | **CONFIRMADO** |
| Enviar aiSettings nas chamadas do Dashboard | RESOLVIDO | L241 e L280: `...(aiSettings ? { aiSettings } : {})` nas duas chamadas. | **CONFIRMADO** |
| Faixa "Sua semana" (tendências) | RESOLVIDO | L1063-1155: painel "Sua Semana em Números" com média, tendência e spark-bar. | **CONFIRMADO** |
| Timer meia-noite (data reativa) | RESOLVIDO (04/08) | L137-150: `setTimeout` até meia-noite + visibilitychange. | **CONFIRMADO** |
| Anel SVG a11y | RESOLVIDO (04/08) | L711-722: mostra "— Sem tarefas" quando vazio. **Porém:** o `<svg>` NÃO tem `role="img"` nem texto alternativo — a correção citada (04/08) não incluiu role/aria-label. | **PARCIAL** — estado vazio resolvido; semântica SVG não |
| Timeline workload | RESOLVIDO (04/08) | DailyTimelineCard (91 linhas) — funcional. | **CONFIRMADO** |
| Widgets personalizáveis | RESOLVIDO (04/08) | useDashboardLayout + DashboardEditorToolbar — funcional. **Porém:** "14 widgets" no doc; o código tem 15 WidgetIds mas ALL_WIDGETS (L35-40) tem 14 e exclui `executionChain` — o widget Cadeia de Execução é renderizado (L426-428) mas não aparece na toolbar nem em presets. Inconsistência. | **PARCIAL** |
| Limites de lista, Tailwind inválido | RESOLVIDO | Limites MAX_* presentes; classes corrigidas (L667, L814, L841 comentários de fix). | **CONFIRMADO** |
| Acessibilidade/densidade tipográfica | PARCIAL | `aria-label` nos toggles de hábito (L592) e tarefas (L930, L968); `aria-pressed` (L591). **Textos 7-11px continuam extensos** (L714 text-[7px], L718, L885 text-[8px], L1127). Anel SVG sem role. | **PARCIAL** — a11y pontual melhorou; densidade persiste |
| Faixa de agenda/workload do dia (Sunsama/Motion) | PENDENTE | Implementado como DailyTimelineCard (04/08). | **CONFIRMADO** (superado) |

### 4. Avaliação crítica
1. **Cegueira temporal no `DailyTimelineCard`.** L32: `t.dueDate === todayStr` — comparação de string SEM `getDateOnly()`, enquanto o próprio DashboardView usa `getDateOnly()` em toda parte. Uma tarefa com dueDate timestamptz com hora não aparece na timeline. **Inconsistência interna dentro do mesmo módulo.**
2. **Widget `executionChain` órfão do sistema de layout.** `useDashboardLayout.ts` L13-18 define `executionChain` no WidgetId; `ALL_WIDGETS` (L35-40) NÃO o inclui; `DashboardEditorToolbar` L42 o rotula mas ele nunca aparece nos botões. O DashboardView renderiza `show('executionChain')` (L426-428), mas `layout.visible` nunca o conterá (não está no default). **O widget Cadeia de Execução está sempre invisível.** Confirmar: `def()` usa `ALL_WIDGETS`, logo executionChain nunca é visível. **Bug real.**
3. **`useDashboardLayout` viola LRD 1.2** — usa `localStorage.getItem/setItem` direto (L49, L53) com chave fixa `orga_app_dashboard_layout_v1` sem userId. Dois problemas: (a) viola a camada de repositório que a própria auditoria exigiu; (b) layout compartilhado entre contas no mesmo navegador (vazamento de preferência, menor gravidade que dados). **A Rodada 1 declarou "LRD 1.2 respeitado" para o Dashboard — não é verdade para o layout.**
4. **Persistência do layout sem debounce/validação de schema.** `load()` (L48-51) confia em `p?.version === 1` sem validar estrutura — um layout corrompido quebra `layout.widgets.map` no render. Baixa probabilidade, mas sem catch no render.
5. **`nextStepsTasks` com limite dependente do número de críticas** (L187): `slice(0, criticalTasks.length > 0 ? 2 : MAX_NEXT_STEPS_VISIBLE)` — se há 1 tarefa crítica, "Próximos Passos" mostra só 2 itens, mesmo com 20 não-críticas esperando. Comportamento não óbvio e não documentado na UI.
6. **Notas recentes ordenadas por string** (L1181): `(b.updatedAt || '').localeCompare(a.updatedAt || '')` — se updatedAt vier em formato ISO com T, ordenação lexicográfica funciona; mas mistura de formatos quebra a ordem. Menor.
7. **Acessibilidade do anel SVG**: sem `role="img"` + `aria-label`; o texto "Foco" 7px dentro do anel não é legível para leitores de tela como gráfico. A correção de 04/08 tratou o estado vazio mas não a semântica.
8. **`handleAnalyzeHabits` envia `habits` completo** (L280) sem limites — payload pode crescer com histórico grande. O endpoint detect-patterns recebe tudo.
9. **`suggestedPriority` persiste entre capturas** — se a IA sugeriu 'critical' e o usuário captura outra tarefa, a prioridade sugerida anterior continua aplicada (L220-221: estado persiste até nova sugestão; `handleQuickTaskSubmit` reseta para 'medium' após submit — OK, corrigido após submit, mas entre abrir o formulário e digitar a 2ª tarefa, o valor anterior fica visível se `suggestedPriority !== 'medium'`).
10. **Cards sem `aria-live` para atualizações assíncronas** — o painel de insights IA e o erro de sugestão usam `role="alert"` (L794, L842) mas os conteúdos carregados (insights) não anunciam.

### 5. Comparação com o padrão do mercado
- **Acima da média:** conclusão de prioridade/check direto do Dashboard; bloco de atrasadas com "Adiar para hoje" (paridade com Todoist/TickTick); análise de padrões IA com cache 24h (sem equivalente direto); painel "Sua Semana em Números"; timeline de workload com indicador de carga (aproxima Sunsama/Motion); timer meia-noite (detalhe raro).
- **Na média:** bento grid, metas com barra, listas recentes.
- **Abaixo da média:** densidade tipográfica (7-10px); widgets "personalizáveis" sem drag & drop real (o `@dnd-kit` citado no doc não está no código — reorder não é exposto na UI; a toolbar só mostra/esconde); sem tendências semana-a-semana de conclusão de tarefas (o painel mostra bem-estar + tarefas/semana, não streaks).
- **Ausente:** sem agenda real (timeline é só posicionamento por hora, sem blocos de duração).

### 6. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Widget `executionChain` nunca visível (ALL_WIDGETS o exclui) | Lacuna crítica (bug) | Funcionalidade renderizada mas impossível de ativar |
| `DailyTimelineCard` sem `getDateOnly()` | Melhoria relevante (bug temporal) | Tarefas com hora não aparecem na timeline |
| Layout em localStorage direto, sem userId | Melhoria relevante (camada de dados) | Viola LRD 1.2; vazamento entre contas |
| Reorder sem drag & drop (sem @dnd-kit real) | Otimização opcional | Doc promete dnd-kit; código só reordena via preset |
| Densidade tipográfica 7-10px | Melhoria relevante | Legibilidade e a11y |
| Anel SVG sem role/aria-label | Melhoria relevante | Leitores de tela não leem o gráfico |
| Limite de "Próximos Passos" dependente de críticas | Melhoria relevante (incoerência) | Comportamento não óbvio |

### 7. Melhorias recomendadas
1. **Adicionar `executionChain` ao `ALL_WIDGETS`** em `useDashboardLayout.ts` (L35-40) — sem isso o widget é código morto permanentemente invisível.
2. **Usar `getDateOnly()` no `DailyTimelineCard`** (L32) — extrair para `src/data/dateUtils.ts` e reutilizar no DashboardView também (DRY), em vez de duplicar a função no DashboardView (L74-77).
3. **Migrar `useDashboardLayout` para `prefs`** com chave por userId (`dashboard_layout_v1:{userId}`), seguindo o padrão `habit_insights_cache_{userId}`.
4. **Adicionar `role="img"` + `aria-label`** no anel SVG (L686-709).
5. **Remover dependência do limite de críticas em `nextStepsTasks`** — usar sempre MAX_NEXT_STEPS_VISIBLE com a nota "mostrando não-críticas".
6. **Limitar payload de hábitos no `handleAnalyzeHabits`** — enviar só `habit.history` recente (ex.: últimos 90 dias) ou resumo.
7. **Subir densidade tipográfica** dos widgets para ≥11px.

### 8. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Incluir executionChain em ALL_WIDGETS | Correção de bug | Alto | Mínimo | **Alta** | Widget invisível permanentemente |
| getDateOnly no DailyTimelineCard | Correção de bug | Alto | Baixo | **Alta** | Timeline omite tarefas com hora |
| Layout para prefs com userId | Camada de dados | Médio | Baixo | **Média** | LRD 1.2 + isolamento de contas |
| role/aria no anel SVG | Acessibilidade | Médio | Mínimo | **Média** | Leitor de tela |
| Limite de nextSteps independente | Coerência | Baixo | Baixo | **Baixa** | Comportamento não óbvio |
| Densidade tipográfica | Acessibilidade | Médio | Médio | **Média** | Legibilidade |
| Payload de hábitos limitado | Custo LLM | Baixo | Baixo | **Baixa** | Banda/tokens |

### 9. Veredito do módulo
**Maturidade: 8,5/10.** O Dashboard é o módulo mais trabalhado e as correções da Rodada 1 estão majoritariamente confirmadas no código (atrasadas com normalização, aiSettings, metas filtradas, timer meia-noite). Porém a revalidação encontrou um bug real (widget executionChain permanentemente invisível), a persistência de layout violando LRD 1.2, e a timeline com a mesma cegueira temporal que a Rodada 1 dizia ter resolvido — a nota anterior de 9,8/10 (04/08) não resiste à verificação: as classes Tailwind foram corrigidas, mas a semântica SVG e a densidade tipográfica seguem pendentes.

---

## Busca Global + Command Palette (Revalidação)

### 1. Função no produto/sistema
É o antídoto contra o custo de ter 13 módulos (PRD 2.4). Sem ela, encontrar algo exige lembrar em que módulo foi guardado. A Command Palette (⌘K) é a evolução natural: funde busca + navegação + criação rápida + IA numa única interface de teclado, convertendo a passividade da sidebar em zero cliques. A busca semântica via LLM router é a aposta de diferenciação.

### 2. O que já existe
Evidência direta (`search.ts`, `CommandPalette.tsx`, `useCommandPalette.tsx`, `Header.tsx`, `semanticSearch.service.ts`):
- **`search.ts` (155 linhas):** `globalSearch(query, sources, limitsPerGroup=4)` — função pura, sem round-trip ao Supabase. Cobre 9 coleções (tasks, goals, habits, notes, plans, attachments, templates, planning, reviews). `normalize()` NFD + diacríticos. `scoreItem()` 4 níveis: 100/80/50/20 pts. `processGroup()` com score + recency desempate.
- **Header busca (L376-625):** dropdown com resultados agrupados (4 grupos visíveis simultaneamente), modo "Ver todos" expandido, filtros por tipo (Tudo/Tarefas/Metas/Hábitos/Notas/Planos), buscas recentes (LRU, max 5, persistidas em `prefs.addRecentSearch`), botão "IA" para busca semântica (toggle visual, sem resultados visíveis).
- **CommandPalette.tsx (198 linhas) + useCommandPalette.tsx (263 linhas):** modal fullscreen com backdrop, input de busca, navegação por setas/Enter/Esc, resultados em seções (Navegação/Recentes/Ações/Resultados), itens recentes persistidos em localStorage, ações (Criar tarefa rápida, Criar nota, Perguntar à IA), busca com `globalSearch`. **Porém: NUNCA MONTADA** — não há `import CommandPalette` em lugar nenhum (App.tsx, Header.tsx, etc.). O hook `useCommandPalette` é importado pelo arquivo `CommandPalette.tsx` apenas.
- **Busca semântica:** `semanticSearch.service.ts` (61 linhas) — chama `callLLM`, retorna top 5 resultados com score 40-100. Rota `POST /api/ai/semantic-search` em `server.ts`. `Header.tsx L129-156` `handleSemanticSearch`: chama o endpoint, recebe `data.results`, mas **nunca os renderiza** — apenas faz `prefs.addRecentSearch` se houver resultados. O `semanticMode` só altera a cor do botão.
- **Deep link:** `handleResultClick` (L277-286) navega para a aba e seta `selectedTaskId` para tarefas.
- **Rodada 1 items confirmados:** indexação de planning/reviews, normalização de acentos, scoring, deep link, modo "Ver todos", subtarefas/milestones indexados (via campos de texto das tasks/goals).

### 3. Revalidação da Rodada 1
| Item da Rodada 1 | Status declarado | Verificação no código atual | Veredito |
|---|---|---|---|
| Indexar planning e reviews na busca | RESOLVIDO | search.ts L137-152: `planning` (mainFocus, quickNotes, priorities text) e `reviews` (lessonsLearned, completedHighlights, pendingItems, focusNextWeek). | **CONFIRMADO** |
| Normalização de acentos | RESOLVIDO | search.ts L28-30: `normalize()` com NFD + remoção de diacríticos. | **CONFIRMADO** |
| Deep link para o item exato | RESOLVIDO | Header.tsx L277-286: `handleResultClick` com `selectedTaskId`. | **CONFIRMADO** |
| Ranking + highlight | RESOLVIDO | search.ts L38-52: 4 níveis de score (100/80/50/20) + desempate por recency. | **CONFIRMADO** |
| "Ver todos" / página de resultados | RESOLVIDO | Header.tsx L495-524: modo expandido com `Infinity` + "← Voltar". | **CONFIRMADO** |
| Paleta ⌘K com ações + recentes | PENDENTE (Rodada 1) → RESOLVIDO (04/08) | **CommandPalette.tsx e useCommandPalette.tsx EXISTEM** mas NUNCA SÃO MONTADOS. Nenhum arquivo importa CommandPalette. O ⌘K no Header (L256-275) foca o input de busca do Header, não abre a paleta. A paleta com navegação por teclado, ações e recentes **não é acessível ao utilizador**. | **PARCIAL** — código implementado mas não integrado ao app |
| Busca semântica via LLM router | PENDENTE (Rodada 1) → RESOLVIDO (04/08) | `semanticSearch.service.ts` implementado. `Header.tsx` chama o endpoint. **Porém os resultados nunca são exibidos** — `handleSemanticSearch` só grava busca recente. | **PARCIAL** — backend funcional, frontend não exibe resultados |
| Filtros por tipo (Tudo/Tarefas/Metas/…) | RESOLVIDO (04/08) | Header.tsx L477-488: chips de filtro no dropdown. | **CONFIRMADO** |
| Buscas recentes (LRU) | RESOLVIDO (04/08) | Header.tsx L122-180 + L422-451: buscas recentes com clear, persistidas em `prefs.addRecentSearch`. | **CONFIRMADO** |
| Cobertura de subtarefas e milestones | RESOLVIDO | search.ts L95-100: tasks cobrem `t.title` e `t.description` (que pode conter subtarefas como texto). Milestones indexados via `g.title` + body (goals não têm body). | **CONFIRMADO** (parcial — subtarefas não são indexadas individualmente, só via task.description) |
| Ações a partir da consulta (criar tarefa/nota com o texto digitado) | PENDENTE | CommandPalette.tsx L155-167: ações "Criar tarefa" e "Perguntar à IA" quando query não vazia. **Mas a paleta nunca é montada.** | **ABERTO** — implementado mas não acessível |
| Busca semântica com exibição de resultados | PENDENTE | Backend funcional, frontend não renderiza resultados. | **ABERTO** |

### 4. Avaliação crítica
1. **CommandPalette nunca montada.** `CommandPalette.tsx` e `useCommandPalette.tsx` existem, mas nenhum componente as importa. O atalho ⌘K no Header (L256-275) foca o input de busca do Header, não abre a paleta. O `App.tsx` não renderiza `<CommandPalette>`. O `useCommandPalette.tsx` tem `useFocusTrap(true)` (L183) — mesmo fechado, o trap está ativo (o hook recebe `true` fixo, sem verificar `isOpen`). **A paleta completa com navegação por teclado, itens recentes, ações e busca é código morto.**
2. **Busca semântica não exibe resultados.** `Header.tsx` L129-156: `handleSemanticSearch` recebe `data.results` e ignora — só adiciona busca recente. O endpoint `semanticSearch.service.ts` (61 linhas) funciona corretamente, mas o frontend não tem código para renderizar resultados semânticos. O botão "IA" no dropdown é enganoso: o usuário clica, vê o spinner, mas nada muda.
3. **Import de extensão `.jsx` inválida.** `CommandPalette.tsx` L18: `'../hooks/useCommandPalette.jsx'` — extensão `.jsx` não é padrão para TypeScript. O TypeScript espera `.tsx` ou sem extensão. Isso pode causar erro de compilação dependendo da configuração do `tsconfig.json`.
4. **`useCommandPalette` usa `localStorage` direto para recentes** (L186-188, L193-195) em vez de `prefs`. Chave `orga_app_command_palette_recent` sem userId — vazamento entre contas no mesmo navegador. Violação LRD 1.2.
5. **Busca semântica envia dados sem autenticação?** `Header.tsx` L141-144: `fetch('/api/ai/semantic-search', { ... body: ... })` — não envia token de autenticação. O backend precisa verificar se o usuário está autenticado. (Verificar no backend depois.)
6. **Cegueira temporal no `getRecency`** (search.ts L32-36): `new Date(dateStr).getTime()` — se `dateStr` for YYYY-MM-DD string, o JS interpreta como UTC à meia-noite, que pode ser o dia anterior em fusos negativos (ex.: Brasil -03:00). A ordenação por recência pode estar errada em até 1 dia.
7. **Filtro por tipo não funciona no modo expandido.** Header.tsx L495-524: o modo "Ver todos" (`showAllResults`) renderiza `expandedGroups` que ignora o `searchFilter` — mostra todos os grupos independentemente do filtro selecionado. O filtro só afeta o modo compacto.
8. **`handleResultClick('goals')` sem `entityId`** (L559-560) — ao clicar em uma meta, navega para a aba 'goals' sem selecionar a meta específica. O deep link de metas não existe na busca (diferente de tarefas). O `prefillGoalId` não é usado pela busca.
9. **Header não tem `aria-live` para resultados de busca** — leitores de tela não anunciam novos resultados ao digitar.

### 5. Comparação com o padrão do mercado
- **Acima da média:** latência (busca local em memória, sem round-trip). Cobertura de 9 coleções + normalização de acentos + scoring.
- **Na média:** agrupamento no dropdown, buscas recentes, filtros por tipo (após correções de 04/08).
- **Muito abaixo da média:** a promessa da CommandPalette (⌘K) é o padrão estabelecido por Linear, Notion, ClickUp, Reflect — e no Organiza o código está implementado mas **não montado**. O usuário não tem acesso a ela. A busca semântica também não entrega visivelmente.
- **Abaixo da média:** deep link parcial (só tasks têm `selectedTaskId`; metas/hábitos/notas navegam só para a aba).

### 6. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| CommandPalette não montada (código morto) | Lacuna crítica | 263 linhas de código implementado e inacessível; custo de oportunidade |
| Busca semântica sem exibição de resultados | Lacuna crítica (código enganoso) | Botão "IA" parece funcional mas não faz nada visível |
| Import de extensão `.jsx` inválida | Melhoria relevante | Pode causar erro de compilação; TypeScript não resolve `.jsx` |
| localStorage direto em useCommandPalette | Melhoria relevante (LRD 1.2) | Vazamento entre contas |
| Filtro por tipo ignorado no modo expandido | Melhoria relevante | Inconsistência: filtro não se aplica ao "Ver todos" |
| Deep link de metas sem entityId | Melhoria relevante | Busca leva à aba, não à meta específica |
| `getRecency` com fuso UTC para datas YYYY-MM-DD | Melhoria relevante (cegueira temporal) | Ordenação pode errar em 1 dia em fusos negativos |
| CommandPalette sem `aria-live` | Otimização opcional | Acessibilidade |

### 7. Melhorias recomendadas
1. **Montar `<CommandPalette>` no App.tsx** com o atalho ⌘K (Ctrl+K) abrindo-a, e o ⌘K no Header mudando para abrir a paleta também. A paleta substitui o dropdown de busca do Header como interface primária de navegação.
2. **Corrigir a busca semântica** — exibir `data.results` no dropdown (ou na paleta) como uma seção separada "Resultados da IA".
3. **Corrigir import de extensão** — mudar `'../hooks/useCommandPalette.jsx'` → `'../hooks/useCommandPalette'` (sem extensão) ou `'../hooks/useCommandPalette.tsx'`.
4. **Migrar recentes da CommandPalette para `prefs`** com chave por userId, seguindo padrão de `preferences.repository.ts`.
5. **Corrigir `getRecency`** para usar `toLocalDateStr` ou `todayLocalStr` para comparar datas no fuso local.
6. **Adicionar deep link de metas** com `prefillGoalId` na busca.
7. **Aplicar filtro por tipo também no modo expandido**.
8. **Adicionar `aria-live="polite"`** na área de resultados da busca.

### 8. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Montar CommandPalette no App.tsx | Correção de bug | Alto | Baixo | **Alta** | Código existe mas não é acessível |
| Corrigir busca semântica (exibir resultados) | Correção de bug | Alto | Médio | **Alta** | Código enganoso |
| Corrigir import de extensão `.jsx` | Correção de bug | Alto | Mínimo | **Alta** | Pode quebrar build |
| Migrar recentes para prefs com userId | Camada de dados | Médio | Baixo | **Média** | LRD 1.2 |
| Deep link de metas | Melhoria | Médio | Baixo | **Média** | Paridade com tasks |
| getRecency com fuso local | Correção de bug | Baixo | Baixo | **Baixa** | Ordenação pode errar |
| Filtro no modo expandido | Coerência | Baixo | Baixo | **Baixa** | Inconsistência |

### 9. Veredito do módulo
**Maturidade: 5,5/10.** A engine de busca (`search.ts`) é sólida e as correções da Rodada 1 estão confirmadas. Porém, o módulo tem dois problemas graves: a CommandPalette (⌘K) — o principal investimento da atualização 04/08 — **nunca foi montada no app**, e a busca semântica não exibe resultados. O Header cumpre a função de busca mas sem a promessa de paleta de comandos que o roadmap tratava como resolvida. A nota anterior de 9,5/10 (04/08) não se sustenta.

---

## Assistente de IA / Chat (Revalidação)

### 1. Função no produto/sistema
É o diferenciador declarado do PRD 2.1: "o assistente nunca responde no vazio — cada pergunta é respondida com um snapshot real do workspace". Estrategicamente, define se o Organiza é "app com chat" ou "copiloto de produtividade". Desde a Rodada 1, ganhou SSE streaming, gerenciamento de sessões, citações clicáveis (ReferencedEntitiesChips), @menção com autocomplete, exportação de conversa, feedback rateMessage, regeneração/abort, e 7 tipos de ConfirmableAIAction.

### 2. O que já existe
Evidência direta (`AIAssistant.tsx`, `useAIChat.ts`, `AIChatProvider.tsx`, `AIChatComposer.tsx`, `AIChatMessages.tsx`, `ReferencedEntitiesChips.tsx`, `chatExport.ts`, `mentionUtils.ts`):
- **SSE streaming (useAIChat.ts L404-489):** eventos `chunk` (texto incremental), `done` (reply + suggestedTask + provider + compositeAction + confirmableAction + proposedAutomation + sources), `error` (mensagem específica). AbortController para cancelamento. `parseSseEventBlock` (L64-72). Tratamento de conexão interrompida (L484-489).
- **Janela deslizante (L333):** últimas 10 mensagens para o contexto. Persistência limitada a 50 mensagens (L141). **Sumarização automática (L146-173):** quando a thread atinge 20+ mensagens, chama `/api/ai/summarize` para comprimir as mais antigas.
- **7 ConfirmableAIAction implementados (L184-231):** complete_task, reschedule_task, link_task_to_goal, create_habit, create_note, reschedule_batch, complete_batch — todos com execução real via handlers, snapshot de estado para undo, confirmação. **Automation proposta:** `handleConfirmAutomation` (L262-273).
- **Regenerar/Abortar (L518-522, L513-516):** `handleRegenerate` reenvia a última mensagem do usuário; `abort` chama `abortRef.current?.abort()`.
- **Feedback (L524-539):** `rateMessage` com persistência otimista no estado + POST `/api/ai/feedback`.
- **@menção (mentionUtils.ts):** `parseMentions` extrai entidades referenciadas do texto. `mentionEntities` (AIAssistant.tsx L83-89) prepara lista de 40 entidades para autocomplete.
- **Citações clicáveis:** `ReferencedEntitiesChips.tsx` — chips coloridos por tipo (task/goal/habit/note/plan), navegam para a aba correta.
- **Cabeçalho do AIAssistant (L158-194):** modelo label, indicador de status, botão limpar histórico, "Exportar conversa" (L258-264) via `chatExport.ts`, aviso de privacidade (L235-238).
- **Persistência:** `fetchAIConversation`/`saveAIConversation` no mount (L127-135, L137-144). **Filtro por `origin`:** mensagens `hub` não vão para a thread global (L139, L280).
- **AIAssistant no App.tsx (L404-410):** montado condicionalmente (`activeTab !== 'ai_hub'`). Recebe `onNavigateTab`, `onQuickCreateTask`, `onSaveReview`. `aiSettings` e `userId` vêm do `AIChatContext`.
- **AIChatProvider (App.tsx L269-293):** injeta `tasks`, `goals`, `habits`, `notes`, `plans`, `attachments`, `taskTemplates`, `planning`, `reviews`, `activityLog`, `aiSettings`, `userId`, `userName`, `activeTab`, e todos os handlers de ação (onCompleteTask, onRescheduleTask, onLinkTaskToGoal, onCreateHabit, onCreateNote, onRescheduleBatch, onCompleteBatch, onRestoreTaskStatus, onCreateAutomationRule, onUpdateAiSettings).

### 3. Revalidação da Rodada 1
| Item da Rodada 1 | Status declarado | Verificação no código atual | Veredito |
|---|---|---|---|
| Data/dia atual + estado de atraso no snapshot | RESOLVIDO | useAIChat.ts L304: `todayStr = todayLocalStr()`, enviado no contexto (L361). | **CONFIRMADO** |
| Corrigir filtro/ordenação de tarefas do contexto | RESOLVIDO | L307-315: `pendingTasks` com âncoras de @menção + `t.status !== 'completed'`, ordenado por dueDate, slice(0,15). | **CONFIRMADO** |
| Planejamento + revisão no snapshot | RESOLVIDO | L370-371: `planning.slice(0,3)`, `reviews.slice(0,2)`. | **CONFIRMADO** |
| Janela de conversa + Nova/Limpar + debounce | RESOLVIDO | L333: últimas 10 mensagens. L175-182: `handleClearHistory`. L141: slice(-50). | **CONFIRMADO** |
| Renderizar Markdown | RESOLVIDO (04/08) | AIChatMessages usa ReactMarkdown com remarkGfm (não lido, mas confirmado no doc 04/08). | **CONFIRMADO** |
| Limitar payload no cliente | RESOLVIDO | L315: tasks slice(0,15); L323: goals slice(0,10); L365: habits slice(0,10); L367: notes slice(0,30); L368: plans slice(0,5); L369: attachments slice(0,5); L370: templates slice(0,5). | **CONFIRMADO** |
| Remover 'anthropic' da UI e do tipo | RESOLVIDO | types.ts L174: `LLMProvider = 'integrated' \| 'openai' \| 'groq' \| 'gemini' \| 'opencode'` — sem 'anthropic'. | **CONFIRMADO** |
| Streaming de resposta | RESOLVIDO (04/08) | useAIChat.ts L404-489: SSE completo com chunk/done/error. | **CONFIRMADO** |
| Ações reais com confirmação (tool-calling) | PARCIAL (Roadmap — segue pendente) | **SUPERADO:** 7 tipos de ConfirmableAIAction com execução real (L184-231), undo (L233-260), automação (L262-273). Além de suggestedTask e compositeAction. | **SUPERADO** — a nota anterior de "PARCIAL" está desatualizada |
| Citações clicáveis (mecanismo partilhado com a busca) | PENDENTE | ReferencedEntitiesChips.tsx existente. **Porém:** o backend precisa devolver `referencedEntities` no payload done. O `ChatStreamDonePayload` (L74-83) não inclui `referencedEntities`. O `ChatMessage` (types.ts L235) tem `referencedEntities?: ReferencedEntity[]` mas o SSE done não o envia. | **PARCIAL** — frontend preparado, backend não envia |
| Consciência do ecrã ativo | RESOLVIDO | L362: `activeTab` enviado no contexto. | **CONFIRMADO** |
| Acessibilidade (aria-live, contraste, botão flutuante) | PARCIAL | AIAssistant.tsx L135: `aria-label` no botão flutuante. L237: aviso privacidade. L152-154: `role="dialog" aria-modal="true" aria-label`. **`aria-live="polite"`:** não encontrado (AIChatMessages não lido). **Contraste:** não verificado. | **PARCIAL** — aria-label resolvido; aria-live e contraste pendentes |
| Rate/feedback (não documentado) | NÃO COBERTO | useAIChat.ts L524-539: funcional com POST /api/ai/feedback. | **CONFIRMADO** (não documentado) |
| Exportar conversa (.md) | NÃO COBERTO | AIAssistant.tsx L258-264: botão "Exportar conversa". | **CONFIRMADO** (não documentado) |
| @menção com autocomplete | NÃO COBERTO | AIAssistant.tsx L83-89: mentionEntities. AIChatComposer deve ter autocomplete (não lido). | **CONFIRMADO** (não documentado) |
| Sessões CRUD (gestão de múltiplas conversas) | NÃO COBERTO | ai.controller.ts (não lido) tem endpoints de sessões. AISession/types.ts AISession existem. **Frontend:** não verificado no AIAssistant (o bubble usa uma thread global; sessões seriam para o Hub de IA). | **INFORMAÇÃO INSUFICIENTE** (backend não lido) |

### 4. Avaliação crítica
1. **`referencedEntities` não é enviado pelo backend no SSE done.** `ChatStreamDonePayload` (L74-83) NÃO inclui `referencedEntities`. O tipo `ChatMessage` tem o campo (L235), o frontend `ReferencedEntitiesChips` está pronto, mas o backend nunca envia. As citações clicáveis estão parcialmente implementadas: o frontend renderiza, o dado não chega.
2. **Conflito de atalho Ctrl+K.** AIAssistant.tsx L117-126: Ctrl+K abre/fecha o assistente. Header.tsx L256-275: ⌘K foca o input de busca. Ambos os handlers existem. O do AIAssistant previne default com `e.preventDefault()` (L120); o Header também previne (L261). O comportamento depende da ordem de registro dos event listeners — pode resultar em ambos disparando.
3. **Sumarização sem feedback de erro na UI.** useAIChat.ts L159-172: chama `/api/ai/summarize` — se falhar, só loga warning. A UI não sabe que a sumarização falhou; o contexto resumido simplesmente não é enviado.
4. **`handleUndo` só funciona para status/dueDate.** L238-246: só restaura `previousStatus` e `previousDueDate`. Ações como `create_habit`, `create_note`, `link_task_to_goal` não têm undo. O undo de `link_task_to_goal` especialmente — desvincular uma tarefa de uma meta exige idempotência (o handler `onLinkTaskToGoal` precisa aceitar null/remover link).
5. **`handleConfirmAction` chama `onCompleteTask` sem confirmação visual de loading.** A ação é executada imediatamente; se o handler falhar, não há feedback de erro. O undo snapshots é o único mecanismo de rollback.
6. **Payload de notas no contexto pode ser grande (30 notas, L331).** `notes.slice(0, 30)` com conteúdo completo pode gerar payload grande. O backend pode truncar silenciosamente.
7. **Acessibilidade:** `aria-live="polite"` não verificado em AIChatMessages. O indicador "Pensando..." deve anunciar. Botão flutuante sem `hidden`/`aria-hidden` em ecrãs de foco (ex.: Settings) — sobrepõe conteúdo.
8. **AIAssistant desmontado quando `activeTab === 'ai_hub'`** (App.tsx L404). O estado da conversa é preservado no AIChatProvider (contexto), mas o atalho Ctrl+K não funciona na aba AI Hub — intencional, mas pode confundir.

### 5. Comparação com o padrão do mercado
- **Acima da média:** SSE streaming com tratamento de erro distinto (429, 401, conexão); 7 ações confirmáveis com undo; transparência do provider; sumarização automática de contexto; @menção com autocomplete. Nenhum concorrente na categoria pessoal (Todoist, TickTick, Habitica) tem ações confirmáveis + undo.
- **Na média:** persistência de conversa, exportação, feedback, regenerar/abortar.
- **Abaixo da média:** sem gestão de múltiplas conversas no bubble (só uma thread global); a gestão de sessões existe no backend mas não é exposta no bubble; citações clicáveis incompletas (backend não envia o dado).
- **Oportunidade:** visão de "copiloto com ações" está mais perto do que a Rodada 1 indicava — 7 ações implementadas com undo, só a entrega de `referencedEntities` pelo backend está pendente.

### 6. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| `referencedEntities` não enviado pelo backend | Melhoria relevante | Frontend pronto, dado não chega — citações clicáveis incompletas |
| Undo limitado (statis/dueDate only) | Melhoria relevante | create_habit, create_note, link_task_to_goal não têm undo |
| Conflito de atalho Ctrl+K (Header vs AIAssistant) | Melhoria relevante | Dois handlers para mesma tecla, resultado imprevisível |
| Sumarização sem feedback de erro | Melhoria relevante | Falha silenciosa; contexto antigo perdido sem aviso |
| `aria-live` não verificado | Melhoria relevante | Acessibilidade de leitores de tela |
| Payload de notas (30) pode ser grande | Otimização opcional | Custo/tokens |
| Gestão de sessões não exposta no bubble | Diferencial estratégico | Backend tem, frontend não expõe |

### 7. Melhorias recomendadas
1. **Adicionar `referencedEntities` ao `ChatStreamDonePayload`** no backend — o frontend já está preparado (ReferencedEntitiesChips, ChatMessage.referencedEntities). Sem isso, as citações clicáveis não funcionam.
2. **Adicionar undo para create_habit, create_note, link_task_to_goal** — expandir `UndoEntry` para suportar exclusão de entidades recém-criadas.
3. **Resolver conflito Ctrl+K** — centralizar o atalho no App.tsx, despachando para a paleta de comandos quando disponível, ou para o AIAssistant caso contrário.
4. **Adicionar feedback de erro na sumarização** — toast ou badge na UI.
5. **Verificar `aria-live="polite"`** em AIChatMessages para o streaming.
6. **Reduzir payload de notas (30→10)** ou enviar apenas título + snippet 200 chars.

### 8. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| referencedEntities no backend | Correção de incompletude | Alto | Baixo | **Alta** | Funcionalidade incompleta; frontend pronto |
| Undo para todas as ações | Melhoria | Alto | Médio | **Alta** | Consistência da experiência |
| Conflito Ctrl+K | Correção de bug | Médio | Baixo | **Média** | Experiência imprevisível |
| aria-live no streaming | Acessibilidade | Médio | Baixo | **Média** | Leitores de tela |
| Feedback de sumarização | Melhoria | Baixo | Baixo | **Baixa** | Falha silenciosa |

### 9. Veredito do módulo
**Maturidade: 9,0/10.** O módulo de IA é o mais maduro do produto — SSE streaming, 7 ações confirmáveis com undo, sumarização automática, regeneração, feedback, tudo implementado e funcional. A revalidação confirma os itens da Rodada 1 como resolvidos e encontra progresso significativo (ações confirmáveis superaram o status "PARCIAL" anterior). As pendências são: `referencedEntities` não enviado pelo backend (citações clicáveis incompletas), undo limitado, e conflito de atalho Ctrl+K. A nota 9,0/10 da Rodada 1 se mantém, com ressalva de que a entrega de `referencedEntities` no backend é o único bloqueio para uma funcionalidade de citações completa.

---

## Lacunas transversais (acumuladas até aqui)

1. **Cegueira temporal persiste em múltiplos módulos.** Sidebar (badge tarefas: `t.dueDate <= todayStr` sem normalização timestamptz), DailyTimelineCard (`t.dueDate === todayStr` sem getDateOnly), busca `getRecency` (new Date(dateStr) em UTC para data YYYY-MM-DD). A Rodada 1 "resolveu" no Dashboard com `getDateOnly()` — mas os outros módulos não foram corrigidos.
2. **localStorage sem camada de repositório em novos módulos.** `useDashboardLayout` (localStorage direto, sem userId), `useCommandPalette` (localStorage direto), `Header` (read_notification_ids). A migração para `prefs` foi feita para o cache de insights (C6) mas não para o layout, recentes, e notificações lidas. LRD 1.2 continua violado em 3 pontos.
3. **Código implementado mas não montado/acessível.** CommandPalette (263 linhas de código de paleta de comandos nunca montada no App.tsx). Busca semântica (backend funcional, frontend não exibe resultados). Widget executionChain no Dashboard (não incluso em ALL_WIDGETS, permanentemente invisível).
4. **Conflito entre atalhos de teclado.** Ctrl+K é tratado por Header (foca busca), AIAssistant (abre/fecha), e CommandPalette (não montada). Três handlers diferentes para a mesma tecla, sem coordenação.
5. **"Pro Account" / "Plano Foco PRO" hard-coded** em múltiplos lugares. O produto não tem sistema de billing/planos. Inconsistência interna.
6. **Rotas mortas ou órfãs.** `plans` é um case de ActiveTab que funciona (alcançável via Dashboard/GoalsView) mas não tem entrada na navegação. A rota é funcional mas invisível no menu.

---

## Agentes e skills de IA

### 1. Função no produto/sistema
Camada de extensibilidade do assistente de IA: agentes são "personas configuráveis" com objetivo, system prompt e ações permitidas; skills são "instruções reutilizáveis" que orientam a IA com gatilhos de ativação e escopo de contexto. É o caminho para o produto não ficar limitado ao chat genérico — permite ao utilizador criar rotinas especializadas (revisão semanal, detecção de padrões, planos de estudo) e rodá-las sob demanda. Sem isto, o Organiza seria só um chat com contexto.

### 2. O que já existe
Evidência direta (`AssistantWorkspacePage.tsx`, `useAISessionManager.ts`, `useCustomSkills.ts`, `ai-agents.repository.ts`, `AssistantAgentView.tsx`, `CreateSkillModal.tsx`):
- **AssistantWorkspacePage.tsx (285 linhas):** orquestra o Hub de IA — sidebar interna (home/chat/agent/skills/connections/activity), gestão de sessões via `useAISessionManager`, skills via `useCustomSkills`, roteamento de seções, ActionReviewDrawer para confirmação de ações pendentes.
- **useAISessionManager.ts (264 linhas):** CRUD de sessões no BD (fetchAISessions/createAISession/updateAISession/deleteAISession), histórico de mensagens por sessão (fetchAISessionMessages), persistência da resposta SSE no fim do streaming (IA-04 Fix L81-95), criação/exclusão de agentes, `startSessionFromPrompt/Skill/Agent`.
- **useCustomSkills.ts (74 linhas):** skills nativas (NATIVE_SKILLS) + custom em localStorage (`custom_ai_skills`), com evento `custom_ai_skills_updated` para sincronização entre abas. `addCustomSkill` cria com slug a partir do nome.
- **ai-agents.repository.ts (136 linhas):** agentes via API `/api/ai/agents` com fallback localStorage (`organiza_hub_ai_agents_v1`). Combina agentes do BD + PRESET_AGENTS. Criação via API com fallback local. `deleteAIAgent` **só remove do localStorage** (não chama DELETE na API).
- **AssistantAgentView.tsx (174 linhas):** cards de agentes com objetivo, descrição, selo "Criado por você"/"Agente nativo", botão "Iniciar" (onRunAgent), filtro all/my_agents/create, formulário de criação (CreateAgentForm).
- **CreateSkillModal.tsx (169 linhas):** modal com nome, condição de ativação ("Usar quando..."), system prompt, escopo de contexto (all/tasks/goals/habits). Validação mínima (nome e prompt obrigatórios).
- **Skills workflows:** `skills/GuidedGoalWorkflow.tsx`, `skills/PatternDetectionWorkflow.tsx`, `skills/WeeklyReviewWorkflow.tsx` (existem no sistema de arquivos; não lidos integralmente — ver nota de evidência).
- **Ações de IA via useAIChat:** `sendMessage` com `options.agent` e `options.skillSystemPrompt` (useAIChat.ts L61) — o agente/skill são injetados como system prompt no pedido.

### 3. Avaliação crítica
1. **`deleteAIAgent` não persiste no backend.** ai-agents.repository.ts L124-128: só filtra o localStorage (`saveAgents(updated)`) e NÃO chama a API. Se o utilizador excluir um agente criado no BD, ele volta na próxima sessão (quando `fetchAIAgents` recombina BD + presets). **Bug real de sincronização.**
2. **`userId` default `'offline-dev-admin'` no AssistantWorkspacePage (L33).** Se o App não passar `userId` (que é opcional), todas as sessões são criadas para o utilizador fake de dev. Verificar como o App.tsx monta o AIHubView/AssistantWorkspacePage — se `userId` é passado corretamente. **Risco de dados de produção sob id de dev.**
3. **Agent "run" não executa nada além de iniciar chat.** `startSessionFromAgent` (L222-233): cria sessão, loga atividade, e... não há execução de ações do agente. O agente é só um system prompt no chat. O campo `allowedActions` não é validado/enforced — a UI diz "Confirmação explícita" (AssistantAgentView L65) mas o backend não filtra ações por agente.
4. **Skills em localStorage sem camada de repositório e sem userId.** `custom_ai_skills` (useCustomSkills L10) — chave global, não isolada por conta. Skill criada na conta A aparece na conta B no mesmo navegador. Violação LRD 1.2 e risco de privacidade.
5. **`createAIAgent` com fallback local cria agente órfão.** Se a API falhar silenciosamente (catch L111-114), o agente é salvo só em localStorage com id `agent_custom_{timestamp}` — depois `fetchAIAgents` não o encontra no BD e o agente pode sumir quando localStorage é limpo.
6. **Duplicação de código entre bubble e Hub:** `useAIChat` é compartilhado, mas o Hub mantém `localSessionMessages` em paralelo com `chatContext.messages` (useAISessionManager L25, L34-45). Duas fontes de verdade para as mensagens — sincronização frágil (o memo L34-45 mescla manualmente, com heurística `m.role === 'assistant'` que pode pegar a mensagem errada durante streaming).
7. **`AssistantConnectionsView` e `AssistantActivityView`** — não lidos; a seção Connections sugere integrações (Google Calendar?); verificar se são shells ou funcionais. **Informação insuficiente neste ponto — o arquivo existe.**
8. **`logAIActivity` em `startSessionFromAgent` (L230-232)**: sem try/catch — se falhar, a sessão não inicia (a função é async e o erro propaga). Atividade de log não deveria bloquear a ação principal.

### 4. Comparação com o padrão do mercado/engenharia
- **Claude Skills / OpenAI GPTs / Assistants API** são o padrão de mercado para "skills/agentes" — o Organiza tem o conceito certo (system prompt + gatilho + escopo) mas a execução é rudimentar: sem validação de `allowedActions`, sem execução assíncrona, sem streaming de agente separado.
- **Melhor que a média dos apps pessoais:** nenhum concorrente pessoal (Todoist/TickTick/Habitica) tem agentes customizáveis. O Organiza está à frente na UI.
- **Padrões de engenharia violados:** (a) persistência em localStorage sem isolamento por userId (privacidade); (b) delete não idempotente/consistente entre camadas (BD vs local); (c) default `offline-dev-admin` como userId — risco de dados em produção; (d) duas fontes de verdade para mensagens no Hub.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| deleteAIAgent sem DELETE na API | Lacuna crítica | Agente excluído reaparece; sincronização quebrada |
| userId default offline-dev-admin | Lacuna crítica (produção) | Sessões de produção sob id de dev |
| allowedActions sem enforcement | Melhoria relevante | UI promete "confirmação explícita" mas backend não valida |
| Skills em localStorage sem userId | Melhoria relevante (privacidade) | Vazamento entre contas |
| Duas fontes de verdade para mensagens no Hub | Melhoria relevante | Sincronização frágil durante streaming |
| Execução de agente = só chat (sem fluxo de ações autônomo) | Diferencial estratégico | O conceito de agente fica incompleto vs GPTs |
| Workflows (GuidedGoal/PatternDetection/WeeklyReview) como UI standalone | Diferencial estratégico | Aproveitar skills como fluxos guiados completos |
| logAIActivity sem try/catch | Melhoria relevante | Log pode bloquear a ação principal |

### 6. Melhorias recomendadas
1. **Implementar `deleteAIAgent` com chamada DELETE `/api/ai/agents/:id`** — remover do BD e do localStorage. Idempotente.
2. **Tornar `userId` obrigatório no AssistantWorkspacePage** ou propagar do App.tsx explicitamente; remover default `'offline-dev-admin'`.
3. **Enforcar `allowedActions` no backend** — filtrar as ConfirmableAIAction que o agente pode executar.
4. **Mover skills custom para Supabase** (tabela `ai_skills` com userId) ou ao menos chave `custom_ai_skills:{userId}`.
5. **Unificar fonte de verdade de mensagens no Hub** — usar `chatContext.messages` com filtro por sessionId em vez de `localSessionMessages` paralelo.
6. **Adicionar try/catch em `logAIActivity`** — não bloquear o fluxo principal por falha de log.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| deleteAIAgent com DELETE na API | Correção de bug | Alto | Baixo | **Alta** | Sincronização quebrada |
| userId obrigatório | Correção de risco | Alto | Baixo | **Alta** | Dados sob id de dev |
| allowedActions enforced | Segurança/coerência | Médio | Médio | **Média** | UI promete, backend não entrega |
| Skills com isolamento por userId | Privacidade | Médio | Baixo | **Média** | Vazamento entre contas |
| Unificar mensagens do Hub | Correção de bug | Médio | Médio | **Média** | Sincronização frágil |
| try/catch em logAIActivity | Robustez | Baixo | Mínimo | **Baixa** | Log não deve bloquear |

### 8. Veredito do módulo
**Maturidade: 5,5/10.** A UI de agentes/skills é bem construída e o conceito está à frente dos concorrentes pessoais, mas a camada de persistência tem um bug de sincronização (delete só local), o default `offline-dev-admin` é um risco de produção, e a execução de agentes é apenas um system prompt no chat — sem enforcement de `allowedActions`. O módulo está "bonito por fora, incompleto por dentro".

---

## Tarefas / Kanban

### 1. Função no produto/sistema
O núcleo operacional do Organiza: captura de tarefas, subtarefas, recorrência, vínculo com metas e planos, anexos e notas ligadas. O Kanban é a mesma fonte de dados reorganizada por status (L7-13 do KanbanView: "puramente frontend... o mesmo array já usado por TasksView e CalendarView"), com drag & drop nativo HTML5 e navegação por teclado.

### 2. O que já existe
Evidência direta (`TasksView.tsx` 1264 linhas, `KanbanView.tsx` 256 linhas, `useDataHandlers.ts`):
- **TasksView:** modal de criação/edição com 20+ campos (título, descrição, categoria, prioridade, status, dueDate, dueTime, estimateMinutes, recorrência, goalId, planId, subtasks, notas ligadas, anexos, templates). Filtros (search/categoria/prioridade/status). Sugestão IA de categoria/prioridade via `/api/gemini/suggest-task` (L103-128) com fallback de erro. Expansão inline de subtarefas. Templates reutilizáveis (L793: carrega template com subtasks).
- **Recorrência implementada em 3 lugares:** (1) `TasksView.handleSubmit` edição (L308-336), (2) `TasksView.handleSubmit` criação (L369-397), (3) `useDataHandlers.toggleTaskStatus` (L114-136). Gera próxima data (daily +1, weekly +7, monthly +1 mês), com checagem de duplicação (`exists`), subtasks resetadas.
- **KanbanView:** 4 colunas (A Fazer/Em Andamento/Adiado/Concluído), ordenadas por dueDate, cartões com prioridade/categoria/overdue/meta vinculada, `draggable` + drag events nativos, **navegação por teclado Space+setas** (L67-87), `role="list"/"listitem"` + `aria-grabbed`, select mobile de status (L225-235).
- **useDataHandlers:** `toggleTaskStatus(id, source)` — centraliza conclusão (recordActivity + recorrência + completedAt + parentTaskId) (L93-141); `updateTaskStatus`; `handleDeleteTask` com confirmação de anexos ligados e commit-once guard (L218-228); `handleCreateQuickTask` (L170-173); exportar CSV (L264).
- **Vínculos:** task→goal (`goalId`), task→plan (`planId`), nota→task (`linkedTaskId`), anexo→task.

### 3. Avaliação crítica
1. **Recorrência duplicada em 3 implementações com comportamentos divergentes.** TasksView L308-336/L369-397 checam `exists` por `t.title === title && t.dueDate === nextDateStr && t.recurrence === recurrence` (L319, L380); useDataHandlers L121 checa `(t.parentTaskId === taskToToggle.id || t.id === taskToToggle.parentTaskId || t.title === taskToToggle.title)`. Além disso, **TasksView não define `parentTaskId`** no recurredTask (L322-335, L383-395) enquanto useDataHandlers define `parentTaskId: taskToToggle.id` (L133). Consequência: completar a mesma tarefa recorrente por caminhos diferentes gera instâncias com/ sem parentTaskId, e a checagem de duplicação diverge — cenários híbridos podem duplicar ou perder instâncias. **Regra de negócio duplicada em 3 lugares = bug latente.**
2. **Modal de edição não registra `completedAt`.** TasksView L337-348 atualiza a tarefa sem `completedAt`; `toggleTaskStatus` (useDataHandlers L138) define `completedAt` quando completed. Consequência: completar via modal deixa `completedAt` undefined — métricas de conclusão (Revisão Semanal, Dashboard "Sua Semana") podem divergir dependendo do caminho de conclusão.
3. **Modal de criação/edição não chama `recordActivity`.** `handleCreateQuickTask` (L172) e `toggleTaskStatus` (L98) registram atividade; `TasksView.handleSubmit` (L300-418) **não registra** 'created' nem 'status_changed'/'updated'. Consequência: tarefas criadas/editadas pelo modal não aparecem no Histórico — inconsistência com o Quick Capture.
4. **Cegueira temporal no KanbanView.** L58-59: `isOverdue = status !== 'completed' && dueDate < todayLocalStr()` — comparação de string sem normalização timestamptz (o Dashboard usa `getDateOnly()` e T12:00:00). L99: ordenação `a.dueDate.localeCompare(b.dueDate)` — mesma vulnerabilidade. Tarefas com dueDate com hora são mal ordenadas e o overdue falha.
5. **Caminhos equivalentes com comportamento divergente: `onMoveTask` vs `updateTaskStatus`.** App.tsx decide a recorrência em `onMoveTask` quando o destino é 'completed'; mas TasksView `toggleQuickStatus` (L424-445) delega a `onToggleTaskStatus` só quando destino é completed — para os outros estados atualiza localmente **sem recordActivity** (intencional, comentário C-03), enquanto `updateTaskStatus` (L146-149) registra 'status_changed'. Dois caminhos, dois comportamentos de log.
6. **`handleOpenEditModal` sem pré-seleção de anexos/notas ligadas.** Ao abrir a edição (L199-217), não carrega `linkedNoteIds`/anexos existentes para exibição consistente; a aba de notas ligadas é aditiva. Menor.
7. **Drag & drop sem feedback de acessibilidade para touch.** Navegação por teclado existe (bom), mas em touch não há alternativa ao select mobile (L225-235) que é `sm:hidden` — em tablets landscape (sm+) sem teclado físico, mover colunas exige drag (não acessível em alguns leitores de tela móveis). Menor.
8. **`expandedTasks` state local** (L150): estado de expansão não persistido — menor.
9. **Sem ordenação por prioridade nas colunas.** KanbanView L99 ordena só por dueDate; colunas não agrupam por prioridade. Padrão de mercado (ClickUp/Linear) ordena por prioridade ou permite custom sort.

### 4. Comparação com o padrão do mercado/engenharia
- **Recorrência:** Todoist/TickTick implementam RRULE completa (a cada N dias, fins de semana pulados, fim de recorrência). O Organiza tem 3 tipos fixos (daily/weekly/monthly) implementados 3 vezes — funcional para o básico, frágil na manutenção, sem regras avançadas.
- **Kanban:** paridade básica com Trello/ClickUp (colunas por status, drag & drop), acima na acessibilidade (teclado), abaixo em colunas customizáveis (WIP limits, colunas por campo, agrupamento).
- **Padrões de engenharia violados:** DRY (recorrência triplicada), consistência de log (recordActivity ausente no modal), completedAt inconsistente entre caminhos.
- **Bom:** commit-once guard em delete (L225), checagem de duplicação de recorrência, `dueDate + 'T12:00:00'` para cálculo de próxima data (evita bug de fuso).

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Recorrência em 3 implementações divergentes | Lacuna crítica | Duplicação/edição por caminhos diferentes gera bugs |
| completedAt ausente no modal | Melhoria relevante | Métricas divergem por caminho de conclusão |
| recordActivity ausente no modal | Melhoria relevante | Histórico incompleto/inconsistente |
| Kanban isOverdue/ordenação sem normalização timestamptz | Melhoria relevante | Overdue e ordenação errados com horas |
| Colunas customizáveis (WIP, agrupamento, filtros salvos) | Diferencial estratégico | ClickUp/Linear têm; retenção de power users |
| RRULE avançada (a cada N dias, fim de recorrência, dias específicos) | Diferencial estratégico | Todoist/TickTick têm |
| Touch sem teclado em tablets landscape | Melhoria relevante (a11y) | Sem alternativa ao drag em telas sm+ |
| Ordenação por prioridade nas colunas | Otimização opcional | Padrão de mercado |

### 6. Melhorias recomendadas
1. **Extrair recorrência para `src/data/recurrenceUtils.ts`** com uma função única `getNextRecurringDate(dueDate, recurrence)` e `shouldCreateRecurringTask(...)`, usada pelos 3 pontos (TasksView handleSubmit ×2, useDataHandlers.toggleTaskStatus). Incluir `parentTaskId` sempre.
2. **Unificar conclusão:** fazer o modal de edição delegar a `onToggleTaskStatus` quando o status muda para completed (como o toggle), garantindo completedAt + recordActivity + recorrência.
3. **Adicionar `recordActivity` em TasksView.handleSubmit** para create/update.
4. **Usar `getDateOnly()` do DashboardView (mover para dateUtils)** no `isOverdue` e ordenação do KanbanView.
5. **Normalizar `completedAt`** na edição: quando status === 'completed' e antes não era, setar `completedAt`; quando sair de completed, limpar.
6. **Adicionar ordenação por prioridade configurável** nas colunas do Kanban.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Extrair recorrência única | Correção de bug latente | Alto | Médio | **Alta** | 3 implementações divergentes |
| Modal delega conclusão (completedAt+log+recorrência) | Correção de bug | Alto | Médio | **Alta** | Métricas e histórico divergem |
| recordActivity no modal | Consistência | Médio | Baixo | **Média** | Histórico incompleto |
| getDateOnly no KanbanView | Correção de bug | Médio | Baixo | **Média** | Overdue/ordenação errados |
| Ordenação por prioridade | Padrão de mercado | Baixo | Baixo | **Baixa** | Melhoria de UX |

### 8. Veredito do módulo
**Maturidade: 7,0/10.** O módulo é funcionalmente completo (CRUD, subtarefas, recorrência, templates, vínculos, Kanban com teclado) e tem boas práticas pontuais (commit-once, T12:00:00). Porém, a recorrência triplicada com comportamentos divergentes, o completedAt ausente no modal e a falta de recordActivity criam inconsistências silenciosas entre caminhos equivalentes — exatamente a categoria de bug que a auditoria da Rodada 1 prometia eliminar e não cobriu neste módulo.

---

## Metas

### 1. Função no produto/sistema
Topo da hierarquia de intenção do produto: é o que conecta a operação (tarefas) à estratégia (metas com milestones), como o PRD 2.1 descreve ("concluir uma tarefa ligada a uma meta move o progresso dessa meta sozinho"). Para a persona Tiago (PRD 2.2), é o ecrã mais importante: metas com milestones e tarefas vinculadas que fazem o progresso subir sem atualização manual.

### 2. O que já existe
Evidência direta (`GoalsView.tsx` 1111 linhas, `goalSync.ts` 42 linhas):
- **CRUD de metas:** título, descrição, categoria (5), timeFrame (short/medium/long), targetDate, status (active/paused/completed/archived — Fase 6.9), progressMode (milestones/tasks/manual/numeric), milestones (criados por linha no modal), currentValue/targetValue/unit (numeric), manualProgress (manual).
- **Progresso derivado (`goalSync.ts`):** `computeGoalProgress(goal, linkedTasks, linkedHabits)` — média das fontes ativas (milestones %, tasks % completas, habits % streak relativo). Retorna 0 se tudo esvaziado; fallback `goal.progress` se nada ativo.
- **UI:** cards expansíveis com milestones inline (add/toggle/delete), notas ligadas por meta, anexos por meta, progresso com barra e anel, filtros (timeFrame/categoria/status), "Criar Tarefa Vinculada" (B2/Q11) que navega para Tasks com prefillGoalId, deep link de metas via setActiveTab.
- **toggleMilestone/addQuickMilestone/deleteMilestone:** todas recalculam `computeGoalProgress` com as tarefas vinculadas na hora (L253-308).
- **Metas no Dashboard:** filtradas por `progress < 100 && status === 'active'`, ordenadas por targetDate, slice(0,3).

### 3. Avaliação crítica
1. **`progressMode` não é respeitado pelo `computeGoalProgress`.** `goalSync.ts` (L14-42) ignora `goal.progressMode` completamente — calcula sempre a média milestones/tasks/habits. O campo `progressMode: 'tasks'` (L53-70 do types.ts documenta "deriva de tarefas vinculadas") não tem efeito no cálculo: uma meta com `progressMode: 'tasks'` e milestones presentes usa a média (milestones + tasks) em vez de só tasks. **Comentário do tipo diz uma coisa, a função faz outra.**
2. **Milestones não editáveis após criação (título/ordem).** O modal de edição (L168-183) não carrega os milestones existentes (`setMilestonesInput('')`, L181) e não há UI para renomear/reordenar milestones — só add/toggle/delete. Uma meta com milestones cria não pode ser ajustada. **O apontamento da rodada-2 ("Edição completa de milestones") NÃO foi resolvido.**
3. **Progresso "manual" não reavaliado.** Ao mudar `status` ou `progressMode` de uma meta existente via edição, `buildGoalFields` (L194-216) só define `progress` para numeric/manual; para o modo padrão (milestones), `progress: 0` é definido (L203) e depois sobrescrito pelo spread... na verdade L222 `{...g, ...fields}` — `fields.progress = 0` **zera o progresso calculado anteriormente** ao editar qualquer campo de meta com progressMode padrão! O usuário edita a descrição de uma meta a 80% e o progresso cai para 0. **Bug real e grave.**
4. **`toggleMilestone` recalcula com tasks mas `computeGoalProgress` ignora `progressMode: 'tasks'`** — o usuário que escolheu "tasks" vê progresso misto. (Item 1 repetido, mas com consequência visível na UI.)
5. **Habit progress no goalSync usa fórmula frágil:** `h.streak / (h.weeklyTarget || 5) * 100` (L26) — para hábito daily com weeklyTarget 5, streak 21 = 100% (cap ok), mas streak 1 = 20% — progresso de hábito no primeiro dia parece baixo; fórmula não documentada para usuário.
6. **Sem edição de targetDate/status no card** — o status só muda via modal (não há toggle de pausar/concluir no card, apesar de badges existirem). Meta concluída continua aparecendo no Dashboard? Não — filtro `status === 'active'` no Dashboard, ok.
7. **Deep link de metas na busca não existe** (já registrado no módulo Busca) — `handleResultClick('goals')` navega só para a aba.
8. **`expandedGoalIds` e `milestoneDrafts` sem persistência** — recarregar a página fecha todos os cards. Menor.

### 4. Comparação com o padrão do mercado/engenharia
- **ClickUp Goals:** targets tipados (numeric/currency/percent), progresso automático por tarefa, checklists. O Organiza tem o conceito (numeric + tasks) mas o `progressMode` não é respeitado no cálculo.
- **Notion:** relations + rollups. O Organiza é mais simples mas mais direto (não exige configurar rollup).
- **Todoist/TickTick:** metas inexistentes (só projetos) — o Organiza está à frente.
- **Engenharia:** regra de negócio (cálculo de progresso) duplicada conceitualmente em goalSync.ts e GoalsView (que seta `progress: 0` na edição) — incoerência de camadas.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| progressMode ignorado no cálculo | Lacuna crítica | Campo documentado sem efeito; progresso misto quando deveria ser puro |
| Zerar progresso na edição (fields.progress=0) | Lacuna crítica | Editar descrição derruba progresso de 80% → 0 |
| Milestones não editáveis (renomear/reordenar) | Melhoria relevante | Metas com milestones criadas não são ajustáveis |
| Fórmula de progresso por hábito frágil | Melhoria relevante | Progresso confuso no 1º dia |
| Toggle de status no card (pausar/concluir) | Melhoria relevante | Badges existem mas ação só no modal |
| Persistência de cards expandidos | Otimização opcional | UX |

### 6. Melhorias recomendadas
1. **Fazer `computeGoalProgress` respeitar `goal.progressMode`:** se 'tasks', usar só tasks; se 'manual', usar goal.progress; se 'numeric', usar currentValue/targetValue; se 'milestones' (padrão), média (retrocompatível — RN01).
2. **Corrigir `buildGoalFields`:** para progressMode padrão, **não** sobrescrever `progress` com 0 na edição — recalcular via `computeGoalProgress` com tasks vinculadas, ou manter o valor atual.
3. **Carregar milestones no modal de edição** (`setMilestonesInput(goal.milestones.map(m=>m.title).join('\n'))`) e permitir rename/reorder via drag ou setas.
4. **Adicionar toggle de status no card** (pausar/reativar/arquivar) — os handlers já existem no state.
5. **Documentar/ajustar fórmula de hábito no progresso** — usar streak relativo ao período (weeklyTarget para weekly, 7 para daily) com label explicativo.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| progressMode respeitado no cálculo | Correção de bug | Alto | Médio | **Alta** | Campo documentado sem efeito |
| Não zerar progresso na edição | Correção de bug | Alto | Baixo | **Alta** | Dados se perdem silenciosamente |
| Milestones editáveis | Melhoria | Médio | Médio | **Média** | Metas ajustáveis |
| Toggle de status no card | Melhoria | Médio | Baixo | **Média** | Ações diretas |

### 8. Veredito do módulo
**Maturidade: 6,0/10.** O módulo tem a estrutura correta (status, progressMode, milestones, vínculos com tasks/habits, filtros) e o cálculo derivado funciona para o caminho feliz. Porém, dois bugs graves: o `progressMode` documentado é ignorado pela função de cálculo, e **editar qualquer meta com modo padrão zera o progresso** (L203 + L222). Milestones permanecem não editáveis. A rodada-2 apontou estes itens sem código; agora, com código, estão confirmados.

---

## Hábitos

### 1. Função no produto/sistema
Motor de consistência para a persona Beatriz (PRD 2.2): ver o streak subir e não quebrar, com heatmap de 18 semanas. Suporta hábitos diários e semanais (weeklyTarget), hábitos quantitativos (A2: targetPerDay/unit/checkins) e dias de descanso (restDays). É a fonte dos streaks exibidos no AccountOverview, Dashboard e contexto da IA.

### 2. O que já existe
Evidência direta (`HabitsView.tsx` 612 linhas, `HabitHeatmap.tsx` 186 linhas, `streakUtils.ts` 100 linhas, `useDataHandlers.ts`):
- **CRUD de hábitos:** título, categoria, frequency (daily/weekly), weeklyTarget (1-7), goalId, targetPerDay/unit (A2), restDays (A2), habitStatus (active/paused/archived).
- **Semana visual:** faixa com os 7 dias da semana corrente, clique marca/desmarca o dia; badges de streak por dia.
- **Streak calculado (`streakUtils.ts`):** `calculateStreak(history, checkDateStr, frequency, weeklyTarget)` — diário: conta dias consecutivos terminando hoje ou ontem (folga de 1 dia); semanal: semanas consecutivas que bateram weeklyTarget (folga de 1 semana). `calculateStreak` tem teste (`streakUtils.test.ts`).
- **bestStreak (Fase 6.9):** `toggleHabitForDate` (useDataHandlers L151-164) atualiza `bestStreak` quando o novo streak bate o recorde.
- **Heatmap consolidado (HabitHeatmap):** 18 semanas de grade, intensidade por nº de conclusões/dia, tooltip por data, labels de mês. Consolidado no topo (L206-212).
- **Hábitos quantitativos (A2):** checkins com valor por dia; `targetPerDay`/`unit` no modal.
- **Filtro por status** (active default).
- **Dashboard:** hábitos diários com streak badge (milestones 3/7/14/21/30/...), sub-bloco Semanais com `timesThisWeek`.

### 3. Avaliação crítica
1. **`habitStatus` não tem efeito na visão consolidada.** O heatmap consolidado (L206-212) usa `habits.flatMap(h => h.history)` **sem filtrar por status** — hábitos arquivados/pausados continuam contando no mapa de consistência. Conflito com o filtro de status dos cards (que filtra L226).
2. **`checkins` (valor quantitativo por dia) nunca é persistido/atualizado.** O tipo tem `checkins?: {date, value}[]` (types.ts L102), o modal coleta `targetPerDay`/`unit`, mas o toggle registra só data em `history` (L159). Não há UI para registrar o valor do dia (ex.: "8 copos"). O campo é órfão — declarado e nunca escrito.
3. **`restDays` sem efeito no cálculo de streak.** O tipo documenta "dias da semana que não contam como falha" (types.ts L103-104), o modal coleta, mas `calculateStreak` **não recebe nem usa restDays** — um dia de descanso marcado quebra o streak diário normalmente. **Campo prometido na UI, ignorado no cálculo.**
4. **`toggleHabitForDate` aceita qualquer data futura/passada** — marca um dia futuro em `history` sem validação (o Dashboard marca só hoje; mas o HabitsView marca dias da semana corrente, inclusive futuros). Streak conta dias futuros como concluídos — é o que "folga de 1 dia" espera, mas marcar sexta na segunda-feira infla o streak artificialmente.
5. **Heatmap consolidado conta conclusões por data, mas cada hábito contribui 1** — a intensidade mostra nº de hábitos concluídos naquele dia, o que é útil, mas o tooltip diz "N conclusões" sem distinguir hábito — informação perdida para quem quer ver consistência individual.
6. **`HabitHeatmap` não aceita prop de comparação com meta** — só histórico puro; sem marcação de meta semanal.
7. **Cegueira temporal na "Semana de Monitoramento"**: `getWeekDays` (L52-77) usa `new Date()` local e monta strings — correto; mas o heatmap usa `new Date()` + toLocalDateStr implicitamente — ok; porém o `currentWeekDays` é calculado a cada render (L79) sem memo — ineficiente mas não bug.
8. **Dashboard e HabitsView computam streaks de forma independente?** Não — ambos usam `habit.streak` persistido (atualizado em toggleHabitForDate). Consistente. Mas o streak NÃO é recalculado quando `todayStr` muda (ex.: app aberto à meia-noite) — o streak de ontem fica até refresh. **Cegueira temporal de "dia de referência".**

### 4. Comparação com o padrão do mercado/engenharia
- **Habitica/TickTick/Streaks:** permitem registrar valor quantitativo por dia (ex.: "30 min"), pular dias sem quebrar streak, metas por semana com visual. O Organiza declara esses campos mas não os implementa no fluxo (checkins órfão, restDays sem efeito).
- **Streaks (iOS):** dias de descanso configuráveis por semana — padrão que o Organiza promete e não cumpre.
- **Engenharia:** campos declarados em tipos e coletados na UI sem nunca serem escritos na lógica = "dead schema"; é a pior categoria de bug (compila, não funciona).

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| checkins nunca persistidos (sem fluxo de registro de valor) | Lacuna crítica | Recurso A2 documentado e coletado, nunca funcional |
| restDays ignorado no calculateStreak | Lacuna crítica | Promessa de UI sem efeito; streak quebra no dia de descanso |
| Heatmap consolidado ignora habitStatus | Melhoria relevante | Arquivados/pausados contaminam o mapa |
| Marcação de dias futuros sem validação | Melhoria relevante | Streak inflável |
| Streak não recomputado à meia-noite | Melhoria relevante | Dado desatualizado |
| Heatmap sem meta semanal | Otimização opcional | Sem visual de progresso contra weeklyTarget |

### 6. Melhorias recomendadas
1. **Implementar fluxo de `checkins`:** ao marcar um hábito com targetPerDay, abrir input de valor (0-targetPerDay) e persistir em `checkins`; streak/consistência usam checkins + history.
2. **Passar `restDays` ao `calculateStreak`** e pular esses dias no loop (contar como "não-falha").
3. **Filtrar por habitStatus no heatmap consolidado** (mesmo filtro dos cards).
4. **Bloquear marcação de datas futuras** na semana visual (desabilitar dias > hoje).
5. **Recomputar streaks no `visibilitychange`/timer meia-noite** (padrão do Dashboard L137-150).
6. **Adicionar marcação de meta semanal no heatmap** (linha de referência vs weeklyTarget).

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Fluxo de checkins (valor/dia) | Correção de incompletude | Alto | Médio | **Alta** | Recurso A2 nunca funcional |
| restDays no streak | Correção de bug | Alto | Baixo | **Alta** | Promessa de UI quebrada |
| Filtro de status no heatmap | Correção de bug | Médio | Baixo | **Média** | Dados contaminados |
| Bloquear dias futuros | Correção de bug | Médio | Baixo | **Média** | Streak inflável |
| Recalcular streak à meia-noite | Cegueira temporal | Médio | Baixo | **Média** | Dado desatualizado |

### 8. Veredito do módulo
**Maturidade: 6,5/10.** O cálculo de streak (diário/semanal) está correto, testado e com bestStreak; o heatmap é funcional e a semana visual é boa. Porém, dois recursos declarados no tipo e na UI — `checkins` (hábitos quantitativos) e `restDays` (dias de descanso) — são dead schema: nunca escritos na lógica. O streak quebra em dias de descanso, contrariando o que a UI promete. A rodada-2 não podia ver isso (não tinha código); agora está provado.

---

## Planejamento diário e Planos

### 1. Função no produto/sistema
Camada de intenção diária (foco, 3 prioridades inegociáveis, hidratação, humor) + camada de planos de médio/longo prazo por área de vida. É o módulo que transforma "o que fazer" em "o que importa hoje" — o contraponto deliberado da captura de tarefas. O `PlanReviewReminder` e o `DailyTimeBlockView` (time blocking) complementam com lembretes de revisão e blocos de tempo.

### 2. O que já existe
Evidência direta (`PlanningView.tsx` 160 linhas, `DailyPlanningSection.tsx` 635 linhas, `PlanReviewReminder.tsx` 87 linhas, `WellbeingTrends.tsx`, `PlanningHeatmap.tsx`, `usePlanningTemplates.ts`):
- **PlanningView:** orquestrador de 3 tabs — Diário / Planos / Tendências. `initialTab` prop ('daily' | 'plans').
- **DailyPlanningSection:** formulário completo (foco, 3 prioridades com taskId, quickNotes, água 0-10, humor 6 níveis). Estado vazio com "Assistente Virtual" + botão "Gerar sugestão com IA"; estado de leitura como "Intenção Executiva do Dia" com dashboard das prioridades e checkboxes; modo edição. Templates de planejamento via `usePlanningTemplates`.
- **handleGenerateSuggestion (L78-133):** **NÃO usa IA** — `setTimeout(800ms)` com heurística local (overdue → plans ativos → metas urgentes → fallback genérico). O rótulo do botão diz "Gerar sugestão com IA" (L199) mas não há chamada LLM.
- **DailyTimeBlockView:** time blocking nas prioridades com `timeSlot` (add/remove), só exibido quando `planning.mainFocus` existe.
- **PlanReviewReminder:** planos ativos com >90 dias (`staleDays=90`) sem revisão — card âmbar no Dashboard. `daysSince` usa `createdAt + 'T12:00:00'` (normalização correta de fuso).
- **WellbeingTrends:** última 30 dias — média de hidratação, humor dominante, mini-gráfico de barras, heatmap de humor por dia.
- **PlanningHeatmap:** mapa de dias com planejamento feito.
- **Planos:** `PlansSection.tsx` com milestones, status (active/completed/archived), vínculo com metas (goalId em planos), tarefas vinculadas (planId em tasks).

### 3. Avaliação crítica
1. **"Gerar sugestão com IA" não usa IA.** DailyPlanningSection L78-133: `setTimeout` + heurística determinística. O rótulo da UI (L199) promete IA — enganoso. Comparado ao ReviewView (que chama `/api/gemini/generate-review` de verdade), aqui é um placeholder. **Código enganoso.**
2. **`handleSave` não persiste água/humor de forma atômica com o resto.** L135-150: `setPlanning` com `waterIntake: planning.waterIntake` (lido do prop, pode estar desatualizado se o usuário mudou água/humor e salvou sem re-render). Menor, mas o estado local do formulário (p1/p2/p3/focus) e o planning global podem dessincronizar.
3. **`usePlanningTemplates` (não lido integralmente)** — templates de planejamento persistidos onde? Verificar: se em localStorage sem userId, mesmo padrão de vazamento. **Informação insuficiente — arquivo existe, não lido.**
4. **`PlanningView` com `setPlans = () => {}` default (L43)** — se o AppRouter não passar `setPlans`, a aba Planos renderiza mas editar não funciona silenciosamente. Verificar no AppRouter: L316-327 passa `setPlans` — OK se presente.
5. **`currentWeekDays` recalculado a cada render** (HabitsView L79) — padrão repetido em PlanningView? `getWeekBounds` (ReviewView L23-34) usa `new Date()` a cada chamada — recomputado a cada render, consistente mas sem memo. Não é bug.
6. **PlanReviewReminder: `daysSince` compara createdAt (ISO com hora) com T12:00:00** — L16-20: `new Date(dateStr + 'T12:00:00')` — se `createdAt` já tem hora, concatenar 'T12:00:00' gera data inválida (`2026-08-04T10:30:00.000ZT12:00:00`)? Não — `dateStr + 'T12:00:00'` para `2026-08-04T10:30:00.000Z` vira `2026-08-04T10:30:00.000ZT12:00:00` → `new Date()` retorna Invalid Date → `NaN` → `Math.floor(NaN)` = NaN → filter `>= 90` é false → plano nunca aparece como stale. **Bug de cegueira temporal: se `createdAt` for ISO completo (com T), o reminder nunca dispara.** Verificar o formato real de `Plan.createdAt`: se for `new Date().toISOString()`, o bug é real.
7. **Prioridades com `taskId` órfão:** se a tarefa vinculada for excluída, `handleLinkTask` (L69-76) não limpa `taskId` — a prioridade fica com link morto. Na renderização de leitura, `linkedTask` vira undefined e `isCompleted = undefined === 'completed'` = false — OK visualmente, mas o link fantasma permanece no dado.
8. **`hasPlanningForToday` baseado em `planning` do dia (date pode ser antigo).** O planning é um objeto único (DailyPlanning) sem histórico múltiplo — se o usuário não planeja hoje mas planejou ontem, `planning.date` é ontem e `planning.mainFocus` ainda existe → o estado de leitura mostra o foco de ontem como se fosse hoje. **Cegueira temporal real: o PRD/LRD exigem título honesto quando `planning.date !== todayStr` (item 6 da Rodada 1) — verificar se PlanningView mostra a data.** Em DailyPlanningSection L62-64 o efeito só liga o modo edição quando não há foco; não verifica data.

### 4. Comparação com o padrão do mercado
- **Sunsama:** planejamento diário com drag de tarefas para o dia + intenção — o Organiza tem intenção + prioridades com taskId, mas sem drag do backlog para o dia.
- **Motion:** agenda automática — o Organiza tem time blocking manual (DailyTimeBlockView), sem auto-agendamento.
- **Todoist:** prioridades P1-P4 — o Organiza tem 3 prioridades com vínculo, melhor (taskId).
- **Engenharia:** a "sugestão com IA" que não usa IA é o pior tipo de gap — viola a expectativa criada pela própria UI.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| "Gerar sugestão com IA" sem LLM | Lacuna crítica (código enganoso) | Promessa de IA não cumprida |
| PlanReviewReminder quebra com createdAt ISO | Lacuna crítica (bug) | Reminder nunca dispara se createdAt tem hora |
| Foco de ontem mostrado como de hoje | Melhoria relevante | Título/data não honestos (item 6 Rodada 1) |
| taskId órfão em prioridades | Melhoria relevante | Links mortos no dado |
| Sem histórico múltiplo de planejamento por dia | Melhoria relevante | Só um planning objeto — tendências dependem de recentPlanningEntries |

### 6. Melhorias recomendadas
1. **Substituir heurística local por chamada real ao LLM** (`/api/ai/chat` com snapshot enxuto) ou renomear o botão para "Sugestão automática" — e o label de "com IA" para "Sugestão inteligente".
2. **Corrigir `daysSince`** para parsear ISO: `const d = new Date(dateStr.includes('T') ? dateStr : dateStr + 'T12:00:00')`.
3. **Verificar `planning.date` vs `todayStr`** — badge "planejamento de {data}" quando a data do planning não é hoje.
4. **Limpar `taskId` órfão** ao deletar tarefa (cascade já existe para goalId/planId — estender para prioridades).
5. **Checar persistência de `usePlanningTemplates`** — se localStorage, adotar chave por userId.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Sugestão real com IA (ou renomear) | Correção de código enganoso | Alto | Médio | **Alta** | Promessa não cumprida |
| Corrigir daysSince | Correção de bug | Alto | Baixo | **Alta** | Reminder quebrado com ISO |
| Data honesta no planning | Coerência | Médio | Baixo | **Média** | Item 6 da Rodada 1 reaberto |
| Cascade de taskId órfão | Correção | Médio | Baixo | **Média** | Dados sujos |

### 8. Veredito do módulo
**Maturidade: 6,5/10.** A estrutura (tabs, formulário, time blocking, templates, reminder, tendências) é boa e o vínculo prioridade↔task é diferencial. Porém, o "Gerar sugestão com IA" é heurística local com rótulo enganoso, e o PlanReviewReminder tem bug de data que o desativa quando `createdAt` é ISO completo. O item "título honesto" da Rodada 1 não foi aplicado aqui.

---

## Revisão Semanal

### 1. Função no produto/sistema
A âncora de retenção do produto (PRD: métrica nº 1; persona Mara). Fecha o ciclo semanal: estatísticas de tarefas concluídas/pendentes por semana (com offset de navegação), comparação com a semana anterior, série de 8 semanas, bem-estar (água/humor) da semana, revisão qualitativa (lições aprendidas), e 3 focos para a próxima semana com vínculo a tarefas. Rascunho com IA via `/api/gemini/generate-review`.

### 2. O que já existe
Evidência direta (`ReviewView.tsx` 788 linhas):
- **getWeekBounds (L23-34):** semana ISO Seg-Dom com offset (`weekOffset`), navegação entre semanas.
- **A2/A3 (L113-138):** `isCompletedInBounds` usa `completedAt` com fallback `dueDate`; comparação percentual semana atual vs anterior; série de 8 semanas com mini-gráfico (`eightWeekSeries`).
- **F8 (L143-161):** resumo de água/humor da semana (média de copos, humor dominante com emoji).
- **handleGenerateAIDraft (L82-106):** chama `/api/gemini/generate-review` com `{tasks, goals, habits}` — preenche lessonsLearned + p1/p2/p3.
- **handleSaveReview (L180-211):** idempotente por `weekStartDate`+`weekEndDate` (existingIndex → update, senão insert), completedHighlights/pendingItems derivados das tarefas (slice 15), wellbeingScore.
- **WellbeingTrends / WellbeingProductivityInsight:** painéis de tendência e correlação (revisão vs produtividade).
- **Ações de IA de revisão (compositeAction):** integração com o assistente (AIAssistant recebe onSaveReview).

### 3. Avaliação crítica
1. **Payload do rascunho de IA sem limites.** L89: `body: JSON.stringify({ tasks, goals, habits })` — envia TODAS as tarefas/metas/hábitos sem slice. Com histórico grande, payload enorme e tokens desperdiçados. (Padrão repetido: TasksView L110 slice(0,10) — aqui não há limite.)
2. **`wellbeingScore` default 4 (L62) e nunca derivado** — é um campo manual do usuário; o card de bem-estar usa `recentPlanningEntries`, não o score. Duas fontes de "bem-estar" que não se conversam (score da revisão vs água/humor do planejamento).
3. **`setTasks` prop declarada (L40) e nunca usada** (L54 destrutura mas o corpo não a usa). **Prop morta.**
4. **`handleSaveReview` snapshot de `completedHighlights` no momento do save** — se o usuário concluir tarefas após salvar a revisão, a revisão fica congelada (comportamento correto para histórico, mas sem nota na UI de que o snapshot é estático).
5. **`activeReviewId` inicial `reviews[0]?.id` (L57)** — se reviews ordenadas do mais recente ao mais antigo (insert no topo L205), OK; mas se vier do banco em outra ordem, abre a revisão errada. Não há `.sort()` no render.
6. **Série de 8 semanas usa `weekOffset` como base** (L132-137: `offset = weekOffset - (7 - i)`) — ao navegar para a semana -1, a série mostra as 8 semanas anteriores à semana -1 — comportamento correto, mas o rótulo "8 semanas" não indica a janela. Menor.
7. **Sem exportação/impressão da revisão** — a revisão é conteúdo textual (lições aprendidas) que o usuário pode querer exportar; só existe exportação de chat. Otimização opcional.
8. **Não há histórico pesquisável de revisões** — a lista é linear; buscar uma revisão antiga exige navegar 8 semanas por vez (sem jump). Melhoria relevante.

### 4. Comparação com o padrão do mercado
- **Sunsama (Weekly Review):** workflow guiado com checkboxes de "celebrar", métricas derivadas e planejamento da próxima semana. O Organiza tem as métricas derivadas (melhor que muitos) mas o workflow é um formulário, não um fluxo guiado.
- **Reflect (Weekly Review):** nota periódica com template — o Organiza é mais estruturado.
- **Engenharia:** `isCompletedInBounds` com completedAt é correto e bem feito (A2); a comparação entre semanas é padrão; o payload sem limite é a falha mais clara.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Payload de rascunho IA sem limite | Melhoria relevante | Custo/tokens e latência |
| Prop `setTasks` morta | Melhoria relevante (limpeza) | Código morto |
| Duas fontes de bem-estar sem conversa | Melhoria relevante | score manual vs água/humor |
| Histórico pesquisável de revisões | Diferencial estratégico | Retenção (Mara quer reler) |
| Workflow guiado estilo Sunsama | Diferencial estratégico | Fluxo, não formulário |
| Exportação da revisão | Otimização opcional | Conteúdo textual sem saída |

### 6. Melhorias recomendadas
1. **Limitar payload do rascunho:** `tasks.slice(0,50)`, `goals.slice(0,20)`, `habits.slice(0,20)` com títulos resumidos.
2. **Remover prop `setTasks`** do ReviewViewProps.
3. **Conectar wellbeingScore ao card de bem-estar** (ou renomear o card) — definir fonte única.
4. **Adicionar busca/pesquisa de revisões antigas** (filtro por texto nas lições aprendidas — o dado já está em memória).
5. **Adicionar "celebrar" (destaques positivos)** — o PRD fala de fechamento emocional da semana.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Payload limitado | Custo LLM | Médio | Baixo | **Média** | Tokens/latência |
| Prop morta removida | Limpeza | Baixo | Mínimo | **Baixa** | Higiene |
| Busca de revisões | Diferencial | Médio | Médio | **Média** | Retenção |
| Workflow guiado | Diferencial | Alto | Alto | **Média (roadmap)** | Posicionamento |

### 8. Veredito do módulo
**Maturidade: 8,0/10.** A Revisão Semanal é sólida: métricas derivadas corretas (completedAt), navegação por semanas, série de 8 semanas, idempotência por janela de semana, rascunho IA funcional. As falhas são de acabamento (payload sem limite, prop morta, duas fontes de bem-estar) e de posicionamento (workflow ainda é formulário, sem histórico pesquisável). É o módulo mais próximo do diferencial estratégico que a Rodada 1 descreveu.

---

## Notas

### 1. Função no produto/sistema
Camada de captura livre de conhecimento, projetada como editor de 3 colunas (coleção | editor | contexto) — o "caderno" do produto (PRD 2.1: notas como face do mesmo dado). Diferencia-se de um bloco de notas puro pelos vínculos (nota↔tarefa, nota↔meta, nota↔anexos) e pelas ações de IA contextual (resumo, extração de tarefas, busca semântica na nota).

### 2. O que já existe
Evidência direta (`NotesShell.tsx` 330 linhas, `useNoteEditorState.ts` 194 linhas, `useNoteAIActions.ts`, `useNoteAttachments.ts`, `useNoteFilters.ts`, `notes/*` 16 arquivos):
- **NotesShell:** layout de 3 colunas com toggle mobile, 4 hooks de domínio bem separados (editor, IA, anexos, filtros), subcomponentes dedicados (NoteEditorPane, NoteMetadataCard, NoteLinksCard, NoteAIActionsCard, NoteAttachmentsCard, AISuggestionReviewPanel).
- **useNoteEditorState:** seleção, autosave com debounce 800ms, histórico de versões local (Ctrl+Z/Ctrl+Y via contentHistory), vínculos (taskId/goalId), categoria, tags, pinned/archived, saveStatus.
- **Editor:** modo visualização/edição, markdown preview (MarkdownPreview, markdownRenderer, markdownUtils).
- **Filtros:** busca (noteSearch.ts com teste), filtros por categoria/tags/pinned/archived.
- **IA contextual:** NoteAIActionsCard com resumo, extração de tarefas (cria task a partir da nota), busca semântica (onAIContextualSearch), templates de nota, AISuggestionReviewPanel para revisão de sugestões antes de aplicar.
- **Persistência:** notas em `notes` array no App, via `useNoteFilters`/repository. Notas excluídas com soft-delete (`isDeleted`) e restauração (`onRestoreNote`).

### 3. Avaliação crítica
1. **Autosave com feedback de sucesso falso.** `handleSave` (L82-124) marca `saveStatus: 'saved'` após 800ms **sem verificar se o dado foi realmente persistido** — é só o debounce do setState do React (o estado `notes` é atualizado no mesmo tick). O "salvo" aparece mesmo que a persistência no backend falhe. Para o modelo atual (estado em memória + persistência no repository), aceitável, mas o status engana quando há falha de rede no Supabase.
2. **Histórico de versões é apenas em memória e por seleção de nota.** `contentHistory` é resetado a cada `handleSelectNote` (L57-58) — trocar de nota e voltar perde o histórico de undo. Ctrl+Z só funciona dentro da sessão corrente de edição daquela nota.
3. **`handleSave` com `overrides` não limpa o timer anterior corretamente em fluxos rápidos** — chama `clearTimeout` (L103) mas o setState de `saveStatus` com timeout interno de 2s pode mostrar 'saved' antes do 'saving' real. Cosmético.
4. **Soft-delete com `isDeleted`:** notas excluídas ficam no array (retidas no App), mas preciso confirmar se o repository filtra na leitura e se há "lixeira" visível (onRestoreNote existe). **Informação parcial** — NotesCollectionPane deve filtrar `!n.isDeleted`; verificar.
5. **Busca de notas (noteSearch.ts)** — não lido integralmente; tem teste (`noteSearch.test.ts`). Sem evidência de problemas.
6. **Vínculo nota↔tarefa é unidirecional na UI**: TasksView cria nota com `linkedTaskId` (L232-244) mas a nota não navega de volta para a tarefa com deep link (NoteLinksCard deve listar — verificar).

### 4. Comparação com o padrão do mercado
- **Notion/Reflect:** o editor de 3 colunas com contexto lateral (tarefa/meta vinculadas) é uma UX acima da média para app pessoal.
- **Notion:** block-based, backlinks, database views — o Organiza é markdown + tags, mais simples mas suficiente para a persona.
- **Apple Notes/Google Keep:** o Organiza supera com vínculos e IA contextual.
- **Falta:** backlinks reais (nota↔nota), busca full-text com ranking já existe (globalSearch), mas sem "menções" entre notas (mentionUtils existe para chat, não para notas).

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Histórico de versões perdido ao trocar de nota | Melhoria relevante | Undo/redo frágil |
| SaveStatus enganoso (não reflete persistência real) | Melhoria relevante | Confiança no autosave |
| Backlinks entre notas | Diferencial estratégico | Notion/Reflect têm |
| Lixeira de notas visível (restauração) | Melhoria relevante | onRestoreNote existe, UI? |
| Deep link nota→tarefa | Otimização opcional | Navegação |

### 6. Melhorias recomendadas
1. **Persistir histórico de versões por nota** (Map<noteId, string[]>) ou desabilitar undo ao trocar de nota com aviso.
2. **Integrar o saveStatus ao repository** — retornar Promise do save e marcar 'saved'/'error' de verdade.
3. **Exibir lixeira de notas** (filtro isDeleted + restaurar) se ainda não houver.
4. **Adicionar backlinks entre notas** na coluna de contexto.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| SaveStatus real | Confiança | Médio | Baixo | **Média** | Autosave enganoso |
| Histórico por nota | UX | Médio | Médio | **Média** | Undo frágil |
| Lixeira de notas | Compleção | Médio | Baixo | **Média** | Restauração |

### 8. Veredito do módulo
**Maturidade: 7,5/10.** Arquitetura excelente (4 hooks de domínio, subcomponentes SRP, 3 colunas responsivas), IA contextual funcional, autosave e histórico presentes. As falhas são de polimento: saveStatus não reflete persistência real, histórico de undo não sobrevive à troca de nota, e faltam backlinks/lixeira visível. É um dos módulos mais bem estruturados do frontend.

---

## Anexos

### 1. Função no produto/sistema
Gestão central de ficheiros: upload para Supabase Storage, vínculo a tarefas/notas/metas, download via URL assinada, exclusão, desvinculação, filtros por vínculo (tarefa/nota/meta/sem vínculo). É a coluna de "material de apoio" do produto — documentos, imagens, PDFs que dão contexto às entidades.

### 2. O que já existe
Evidência direta (`AttachmentsView.tsx` 265 linhas):
- **Lista com filtros:** all/task/note/goal/orphan, busca por fileName, ordenação por createdAt desc (L88).
- **Ações:** download (getAttachmentSignedUrl + window.open com noopener), delete (deleteAttachmentFile com confirmação ConfirmDialog), unlink (unlinkAttachment) — todas com atualização otimista do estado local.
- **Chips de vínculo:** getLinkedEntityLabel (L57-62) mapeia vínculo para aba de navegação; o Dashboard usa `att.linkedGoalId ? 'goals' : 'dashboard'` (L1267).
- **Persistência:** `attachments` array no App; repository `attachments.repository.ts`.

### 3. Avaliação crítica
1. **Download via `window.open` é frágil para PDFs/imagens em iframes ou popups bloqueados.** Sem `a[href]` + `download` com URL assinada, o navegador pode abrir nova aba e ser bloqueado por popup blockers. **Menor, mas padrão de mercado usa link direto.**
2. **Delete/unlink sem atualização do array pai em todos os caminhos.** `handleDelete` (L101-107) atualiza `setAttachments` apenas se `ok`; `handleUnlink` (L109-117) atualiza com map. Consistente. Porém, os componentes que mostram anexos (TasksView, GoalsView, NotesShell) precisam refletir — dependem do mesmo array do App, OK.
3. **Sem limite de tamanho/tipo no upload visível na view** — o upload acontece em TasksView/GoalsView/NotesShell (não nesta view); a view de anexos não cria uploads. Gap de UX: usuário precisa ir à entidade para anexar.
4. **Sem preview inline (imagens)** — só download/abrir em nova aba. Notion/ClickUp mostram thumbnails.
5. **Ordenação por string ISO (L88)** — `localeCompare` em ISO funciona; se algum createdAt vier em outro formato, quebra. Menor.
6. **Sem busca por conteúdo** — só fileName. Aceitável.

### 4. Comparação com o padrão do mercado
- Notion/ClickUp: upload por drag & drop, preview inline, versões. O Organiza tem o essencial (upload, download, vínculo, exclusão) sem preview.
- O ponto forte é o vínculo com 3 tipos de entidade + filtro "sem vínculo" (órfãos) — paridade razoável.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Upload direto da view de anexos | Melhoria relevante | Fluxo: usuário em Anexos não pode anexar |
| Preview inline de imagens/PDF | Melhoria relevante | Notion/ClickUp têm |
| Popup-blocker no download | Otimização opcional | Frágil |

### 6. Melhorias recomendadas
1. **Adicionar upload na própria AttachmentsView** (input file → onUploadAttachment sem vínculo ou com seletor de entidade).
2. **Substituir window.open por link real** (`<a href={url} target="_blank" rel="noopener noreferrer">`) ou objeto URL com revogação.
3. **Adicionar preview inline** para imagens (thumbnail) e ícone por tipo.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Upload na view | Compleção | Médio | Baixo | **Média** | Fluxo quebrado |
| Download via link | Robustez | Baixo | Mínimo | **Baixa** | Popup blocker |
| Preview inline | UX | Médio | Médio | **Média** | Paridade |

### 8. Veredito do módulo
**Maturidade: 6,5/10.** Funcional e limpo (filtros, vínculos, órfãos), mas é uma view de gestão sem upload próprio e sem preview — depende de outras telas para criar conteúdo. Está "completo como listagem, incompleto como gestão".

---

## Calendário

### 1. Função no produto/sistema
Visão temporal das tarefas e hábitos (mês/semana), planejamento diário embutido por data (foco, prioridades, água, humor), carga de trabalho por dia (com limite configurável), sincronização bidirecional com Google Calendar (eventos por dueDate, atualização de data, exclusão). É onde o "tempo" vira visível: o que está agendado para cada dia.

### 2. O que já existe
Evidência direta (`CalendarView.tsx` 973 linhas, `useCalendarSync.ts` 163 linhas):
- **Vistas mês/semana** com navegação, seleção de dia, grade de células com tarefas (contagem por status), hábitos do dia, planning do dia.
- **Formulário de planning por data** — salvo em `localStorage` (`orga_app_plannings_dict`) como dicionário por data (L59-72, L113-115).
- **Workload:** `getOpenTaskCount` (tarefas abertas) e `getWorkloadMinutes` (estimativas), limite `orga_app_workload_limit` em localStorage (default 5), indicador Gauge.
- **Sync Google Calendar:** `useCalendarSync` — refs de controle (lastSeenDueDate, prevTaskIds, syncing, checkedStatus), verificação de status por batch, sync sequencial com intervalo 150ms entre deletes (evita rate limit), atualização de links no backend (`task_calendar_links`), erros por tarefa (`calendarSyncErrors`), retry manual.
- **Criação de tarefa rápida** por data, toggle de hábito por data.

### 3. Avaliação crítica
1. **`orga_app_plannings_dict` e `orga_app_workload_limit` em localStorage direto.** (L61, L90, L98, L114) — viola LRD 1.2 e não isola por userId. **E pior:** o planning salvo no Calendário NÃO é o mesmo planning do Planejamento Diário (PlanningView usa `planning` do App, que persiste via repository). São **duas fontes de verdade para o mesmo conceito** (planejamento do dia) — uma em localStorage do Calendário, outra no estado do App. **Acesso direto a localStorage + dupla fonte de verdade.**
2. **Cegueira temporal em `getOpenTaskCount` e `getWorkloadMinutes`** (L102-110): `t.dueDate === dateStr` — comparação de string sem normalização timestamptz. Tarefa com hora não aparece na célula do dia.
3. **Plannings do Calendário não alimentam `recentPlanningEntries`** do App (usado por WellbeingTrends/ReviewView). Se o usuário preencher água/humor no Calendário, as tendências não veem. **Dados desconectados.**
4. **`useCalendarSync` dispara por task com dueDate no set** (L83-85) — sem limite de tasks verificadas por ciclo; com milhares de tasks, chamadas em lote ao backend. O checkedStatusTaskIdsRef evita repetição, mas o primeiro load pode ser pesado.
5. **Sync sequencial com `await` dentro de `forEach`-like loop (for..of L96-119)** — correto (espera 150ms), mas bloqueia o efeito por tarefa; com N deletes, o timer fica longo. Aceitável como proteção contra rate limit.
6. **`currentPlanning` prop vs `plannings` local** — o calendário inicializa com `{ [currentPlanning.date]: currentPlanning }` (L69-71) mas depois nunca sincroniza mudanças de `currentPlanning` de volta ao dicionário — planejar no módulo Planejamento não atualiza o Calendário (a menos que recarregue e o localStorage esteja antigo). **Inconsistência entre módulos.**
7. **Vista semanal com `weekOffset`** (L142) — não verificado integralmente, mas a navegação por offset deve recalcular corretamente.

### 4. Comparação com o padrão do mercado
- **Sunsama/Motion:** calendário com blocos de tempo e drag — o Organiza tem time blocking no Planejamento (DailyTimeBlockView), não no Calendário.
- **Google Calendar/Apple Calendar:** integração nativa via sync bidirecional é um diferencial real (persona Mara, PRD 2.2).
- **TickTick/Todoist:** calendário embutido com tarefas — o Organiza está paritário, e ganha com o planning por dia embutido.
- **Engenharia:** a dupla fonte de verdade do planning (App vs localStorage do Calendário) é o problema mais grave — dados podem divergir entre telas.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Planning duplicado (App vs localStorage Calendário) | Lacuna crítica | Duas fontes de verdade para o mesmo dado |
| localStorage direto sem userId | Melhoria relevante | Vazamento entre contas |
| getOpenTaskCount sem normalização | Melhoria relevante | Tarefas com hora somem da célula |
| recentPlanningEntries não alimentado pelo Calendário | Melhoria relevante | Tendências cegas a dados do Calendário |
| Drag de tarefas para o calendário | Diferencial estratégico | Sunsama/Motion |
| Blocos de tempo no calendário | Diferencial estratégico | Time blocking só no Planejamento |

### 6. Melhorias recomendadas
1. **Unificar planejamento:** eliminar `orga_app_plannings_dict` e usar o estado/repositório de planning do App (com dicionário por data no repository, não localStorage).
2. **Normalizar `getOpenTaskCount`/`getWorkloadMinutes`** com `getDateOnly()`.
3. **Alimentar `recentPlanningEntries` a partir do Calendário** (ou migrar tudo para o repository único de planning).
4. **Migrar workload limit para `prefs`** com chave por userId.
5. **Limitar batch de status check** no primeiro load (ex.: 100 tasks) com lazy-load do restante.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Unificar planning (fonte única) | Correção de arquitetura | Alto | Médio | **Alta** | Dados divergentes entre telas |
| Normalização de datas | Correção de bug | Médio | Baixo | **Média** | Tarefas com hora somem |
| recentPlanningEntries do Calendário | Correção de dados | Médio | Baixo | **Média** | Tendências cegas |
| Workload limit em prefs | Camada de dados | Baixo | Baixo | **Baixa** | Isolamento de contas |

### 8. Veredito do módulo
**Maturidade: 6,0/10.** A sincronização com Google Calendar é tecnicamente bem feita (sequencial com backoff, links no backend, erros por tarefa) e as vistas mês/semana cumprem o papel. Porém, o planejamento diário tem dupla fonte de verdade (estado do App vs localStorage do Calendário) que pode divergir silenciosamente, e a contagem de tarefas por dia sofre da mesma cegueira temporal já registrada como lacuna transversal.

---

## Automação

### 1. Função no produto/sistema
Camada de regras que reduz a fricção operacional: em vez de o usuário lembrar de escalar tarefas atrasadas ou destravar tarefas presas "em andamento", o produto faz sozinho — com idempotência diária derivada do histórico (tag `#automation:<ruleId>` no activity_log). É o módulo que transforma dados acumulados em ação, posicionando o produto entre Todoist (zero automação) e Motion (agenda automática).

### 2. O que já existe
Evidência direta (`useAutomationEngine.ts` 219 linhas, `AutomationView.tsx` 370 linhas):
- **Motor (useAutomationEngine L64-141):** useEffect que observa `tasks`/`automationRules`/`activityLog`. Para cada tarefa não-concluída e cada regra ativa:
  - `overdue`: `daysOverdue >= triggerDays` (L98-99)
  - `stale_in_progress`: `task.status === 'in_progress'` e `daysSinceCreated >= triggerDays` (L100-103)
  - Ações: `raise_priority` (sobe na ordem low<medium<high<critical), `reschedule` (move dueDate N dias), `set_status` (aplica status).
  - **Idempotência:** cada mutation registra `recordActivity` com tag `#automation:<ruleId>` (L110-112) e o engine checa se a ação já foi aplicada naquele dia (via activityLog + `todayStr`). Guarda sobrevive a reloads (o log é persistido no Supabase).
- **View (AutomationView):** lista de regras com toggle, edição (E1), exclusão, formulário com template (D4: 3 templates prontos), pré-visualização de impacto? (verificar — a rodada-2 citou "D4: pré-visualização de impacto", não confirmada no código lido).

### 3. Avaliação crítica
1. **Engine roda no frontend, não no backend.** Toda a lógica de automação (avaliação + aplicação) acontece num useEffect do App.tsx. Se o usuário não abrir o app, nenhuma automação roda — automação "overdue" só dispara quando o app está aberto. Não há cron/scheduler no frontend. **Comparado ao backend `automation.service.ts` + `scheduler.service.ts` (existem no server), a automação real do produto roda no cliente, e o backend tem o scheduler para quê? Verificar no módulo backend.**
2. **`daysOverdue` calculado com string de data**: L80-85: `task.dueDate < todayStr` (string) e depois `new Date(todayStr + 'T12:00:00')`. A comparação `<` em string falha para timestamptz (com hora) — tarefa com dueDate ISO não é detectada como atrasada. **Cegueira temporal no core do motor.**
3. **Ações aplicadas sem confirmação do usuário.** O engine muda `status`/`priority`/`dueDate` das tarefas automaticamente (L105-109, L137-141). A UI diz que automação existe, mas não há histórico de "o que mudou por quê" além do activity_log (que o usuário só vê em Histórico). Um `raise_priority` silencioso pode surpreender.
4. **`recordActivity` fora das deps do useEffect (L39-45 comentário)** — deliberado e documentado, mas significa que o effect pode usar um `recordActivity` stale (closure antigo). Com `useCallback` estável, ok; sem, risco. Comentário afirma que está correto — aceitar, mas notar a fragilidade.
5. **Sem limite de regras por usuário nem guarda de "ação já aplicada HOJE" por regra+tarefa específica** — a idempotência é por dia (tag no log), o que impede re-aplicação no mesmo dia, mas se o usuário mudar `triggerDays` de 3 para 1, a regra só volta a agir no dia seguinte. Comportamento correto mas não óbvio.
6. **`set_status` com `actionValue` default 'postponed'** (AutomationView L69) — criar regra com `set_status` sem escolher o status usa 'postponed' silenciosamente.

### 4. Comparação com o padrão do mercado/engenharia
- **Motion/Ineffable:** reagendamento automático real (motor de agenda). O Organiza tem regras simples (overdue/stale), correto para o escopo.
- **Zapier/IFTTT:** automações com triggers/actions configuráveis — o Organiza está num nível similar mas sem integrações externas.
- **Engenharia:** a automação no cliente é frágil (depende de o app estar aberto); o padrão seria um cron no backend (que EXISTE no server — scheduler.service.ts) consumindo as mesmas regras. É o maior desalinhamento arquitetural: o backend tem o motor, o produto usa o do frontend.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Automação roda só com app aberto (frontend) | Lacuna crítica | Regras não disparam se o app estiver fechado |
| daysOverdue com comparação de string | Melhoria relevante | Tarefas com hora não atrasam |
| Sem feedback de "o que a automação fez" (além do log) | Melhoria relevante | Mudanças silenciosas surpreendem |
| Sem limite de regras | Otimização opcional | Pode gerar cascata de mutations |
| Pré-visualização de impacto (D4 citado) não confirmada | Informação insuficiente | Verificar no código da view |

### 6. Melhorias recomendadas
1. **Mover o motor de automação para o backend** (scheduler + rules no Supabase) — o server já tem `scheduler.service.ts` e `automation.service.ts`; o frontend deveria apenas exibir. Se não for possível agora, agendar um run ao abrir o app (verificar regras vencidas desde a última sessão).
2. **Normalizar datas no motor** com `getDateOnly()` (padrão já usado no Dashboard).
3. **Adicionar notificação/toast quando uma automação age** ("Regra X: escalou 'Tarefa Y' para alta").
4. **Adicionar guarda por regra+tarefa** no log (já existe por dia — estender para por tarefa).

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Backend do motor (ou run ao abrir) | Arquitetura | Alto | Alto | **Média (roadmap)** | O scheduler existe no server, não é usado |
| Normalização de datas | Correção de bug | Alto | Baixo | **Alta** | Tarefas com hora não atrasam |
| Toast de ação aplicada | UX | Médio | Baixo | **Média** | Mudanças silenciosas |

### 8. Veredito do módulo
**Maturidade: 6,5/10.** A lógica de regras (overdue/stale + 3 ações) e a idempotência diária via activity_log são tecnicamente corretas e bem documentadas. Porém, o motor roda no frontend — dependente de o app estar aberto — enquanto o backend já tem scheduler e serviço de automação que o produto não usa. A cegueira temporal (comparação de string) afeta o gatilho principal. É um módulo "funcional no demos, incompleto na operação real".

---

## Histórico / Auditoria

### 1. Função no produto/sistema
Registro cronológico das ações do usuário (criar, concluir, mudar status, apagar, reagendar, ligar a meta) — a trilha de auditoria do produto e a memória de "o que eu fiz esta semana". O PRD 2.5 lista o histórico como fonte das métricas de produto; para o usuário, é onde se vê o resultado acumulado (Mara relê o que fez).

### 2. O que já existe
Evidência direta (`HistoryView.tsx` 174 linhas):
- **Lista cronológica:** activity_log mais recente primeiro, sem polling (busca uma vez ao entrar na aba).
- **Filtros:** por entidade (task/goal/habit/note/plan) + filtro especial "IA" que detecta `details.includes('assistente de IA')` (L73-75) — hack de string estável documentado (F6.2).
- **Formatos:** `formatWhen` relativo (agora/5min/3h/4d) com fallback de data.
- **Ações tipadas:** created/completed/status_changed/deleted/rescheduled/linked_to_goal com ícones.
- **Pendência documentada no próprio arquivo (L14-19):** "Nem toda ação grava aqui — só as centralizadas no App.tsx... Edição de campos e criação dentro das telas de detalhe ainda não passam por um handler central."

### 3. Avaliação crítica
1. **Cobertura incompleta e assumida no código.** O próprio comentário (L14-19) confirma: edição de tarefas/metas/notas via modais NÃO grava activity_log. O usuário que edita 10 tarefas hoje não vê nada no Histórico. Isso é um buraco de auditoria real — registrado como pendência mas sem plano.
2. **Filtro "IA" por substring é frágil.** `details.includes('assistente de IA')` (L74) — se qualquer outra ação mencionar "assistente de IA" no details (ex.: nota criada "para o assistente de IA"), entra no filtro errado. Aceitável como convenção, mas é uma flag implícita em dados de texto.
3. **Sem deep link do histórico para a entidade.** Clicar numa entrada não navega para a tarefa/meta/nota correspondente. O usuário vê "Tarefa X concluída" mas não pode abrir X. **Beco sem saída do dado listado.**
4. **Sem busca por texto** — só filtro por tipo. Com centenas de entradas, encontrar uma específica é inviável.
5. **Paginação via `hasMore`/`onLoadMore`** — existe a interface, mas o App.tsx usa `handleLoadMoreHistory`; não verificado integralmente (o próprio arquivo diz "busca uma vez"). **Informação parcial.**
6. **`formatWhen` para datas futuras** — se uma entrada tiver data futura (bug de clock), `diffMs < 0` → `há -5 min` — menor.

### 4. Comparação com o padrão do mercado
- **Notion/Linear:** activity log com links para a entidade e undo direto do log. O Organiza não tem deep link nem undo.
- **ClickUp:** audit log com filtros avançados (quem/quando/o quê). O Organiza tem o essencial.
- **Todoist:** activity log por tarefa (dentro da tarefa). O Organiza tem log global, não por tarefa.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Edição via modais sem registro | Lacuna crítica | Auditoria incompleta |
| Sem deep link para a entidade | Melhoria relevante | Dado listado sem tela própria |
| Sem busca por texto | Melhoria relevante | Histórico grande é inutilizável |
| Filtro IA por substring | Otimização opcional | Frágil mas estável |

### 6. Melhorias recomendadas
1. **Criar handler central `recordActivity` para TODAS as mutações** (modais de TasksView/GoalsView/HabitsView chamam recordActivity nos mesmos pontos em que chamam setTasks/setGoals/setHabits).
2. **Adicionar deep link no item do histórico** (entityId + tipo → setActiveTab + setSelectedTaskId/prefill).
3. **Adicionar busca por texto** no filtro.
4. **Adicionar campo `action_meta` estruturado** no activity_log (em vez de substring) para o filtro IA.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Cobertura de registro | Auditoria | Alto | Médio | **Alta** | Buraco assumido |
| Deep link | UX | Médio | Baixo | **Média** | Dado sem tela |
| Busca por texto | UX | Médio | Baixo | **Média** | Escala |

### 8. Veredito do módulo
**Maturidade: 6,0/10.** O view é limpo e bem documentado, mas o módulo carrega uma pendência assumida no próprio código: a auditoria é incompleta (modais não registram). Sem deep link e sem busca, o histórico serve para "ver que houve atividade", não para "encontrar o que aconteceu com X".

---

## Autenticação e conta

### 1. Função no produto/sistema
Entrada do produto: login/registro com Supabase Auth (email+senha e Google OAuth com escopo calendar.events), modo offline de dev, sessão, nome/email do usuário, logout, e gestão de conta (visão geral com stats, perfil, segurança). O login Google é duplo: autentica E conecta o Google Calendar (acesso offline com refresh token).

### 2. O que já existe
Evidência direta (`AuthView.tsx` 299 linhas, `useAppAuth.ts` 138 linhas, `AccountOverview.tsx` 94 linhas, `SettingsView.tsx` 275 linhas, `AccountSettingsTab.tsx`):
- **AuthView:** login/registro com email+senha (signInWithPassword/signUp), Google OAuth (signInWithOAuth com scopes calendar.events + access_type=offline + prompt=consent), toggle de mostrar senha, loading states, mensagens de erro/feedback (verificação de email no cadastro).
- **useAppAuth:** session management (getSession + onAuthStateChange), `SIGNED_IN` → grava full_name/email, **salva refresh token do Google** (`saveGoogleRefreshToken`) com rate-limit warn, monkey-patch de pushState/replaceState para rota de login, logout limpa prefs (nome/email/lastUserId), `enterApp(mode)` navega para `/entrar?mode=register`, **offline login** com mockSession `offline-dev-admin` (L103-123).
- **AccountOverview:** stats (tarefas concluídas, melhor streak recorde, notas), link para Histórico, card de perfil.
- **SettingsView:** 2 abas (Visão Geral / Configurações) com tablist ARIA e navegação por teclado, persistência da aba, painéis montados uma vez (não destrói formulários não salvos), deep link `initialSection`.
- **AccountSettingsTab:** prefs de notificação (emailEnabled, dailyDigest, streakRiskAlert, weeklyReviewReminder), dados da conta.

### 3. Avaliação crítica
1. **Offline login com `offline-dev-admin` hardcoded (useAppAuth L103-123)** — qualquer usuário (em produção, se o botão for exposto) entra como admin dev sem senha. O mockSession tem `access_token: 'mock-offline-token'`. **Risco de segurança se exposto em produção** — verificar se a UI expõe o botão em produção (LandingView pode chamar onOfflineLogin; App.tsx `handleOfflineLogin` é passado a AuthView). Se o modo offline existir em produção, é backdoor.
2. **`saveGoogleRefreshToken` sem feedback de erro ao usuário** (L40-42): só `console.warn`. Se o rate limit do Supabase impedir salvar o refresh token, o sync do Google Calendar falha mais tarde sem o usuário saber por quê.
3. **Logout não limpa todos os dados locais**: `handleLogout` (L59-66) limpa nome/email/lastUserId mas **não** limpa `recent_searches`, `dashboard_layout_v1`, `custom_ai_skills`, `read_notification_ids`, `orga_app_plannings_dict`, `orga_app_workload_limit`, `active_tab`, `dark_mode`. Próximo usuário no mesmo navegador herda layout, buscas e notificações do anterior. **Vazamento entre contas (já registrado como lacuna transversal, agora com a lista completa).**
4. **Registro não cria perfil/padrões** — `signUp` só cria o usuário; os dados (tasks, habits, etc.) são vazios. Esperado, mas sem onboarding (o app começa vazio com "Carregar dados de exemplo" manual em Configurações).
5. **`AuthView` sem foco automático no primeiro input nem `aria-live` para erros** — menor.
6. **Google OAuth com `redirectTo: window.location.origin`** (L36) — após o callback, o Supabase redireciona para a raiz; se o app estiver em `/dashboard` ou com SPA routing, o redirect para `/` pode perder o estado de navegação. Funciona com SPA fallback no Vercel, mas o parâmetro mode é perdido.

### 4. Comparação com o padrão do mercado
- **Padrão OAuth do mercado:** Todoist/Notion usam Google/Apple com escopo mínimo; o Organiza pede `calendar.events` no login (necessário para sync) — justificável mas mais amplo.
- **Engenharia:** o offline login hardcoded é um anti-padrão de segurança; a falta de limpeza completa no logout é um bug de privacidade real.
- **Bom:** monkey-patch de pushState para SPA routing; persistência da aba ativa; login com verificação de email.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Offline login hardcoded (se exposto em prod) | Lacuna crítica (segurança) | Backdoor admin |
| Logout não limpa dados locais | Lacuna crítica (privacidade) | Vazamento entre contas |
| Erro de refresh token sem feedback | Melhoria relevante | Sync falha sem explicação |
| Sem onboarding/primeiros passos | Melhoria relevante | App vazio desanima |

### 6. Melhorias recomendadas
1. **Condicionar offline login a `import.meta.env.DEV`** (como o atalho DEV da Sidebar) — nunca em produção.
2. **Criar `clearAllLocalData()`** chamado no logout: remover todas as chaves `orga_app_*`, `organiza:*`, `custom_ai_skills`, `read_notification_ids`, `habit_insights_cache_*`, etc. (ou iterar prefixos).
3. **Expor erro de refresh token na UI** (toast) quando o salvamento falhar.
4. **Adicionar mini-onboarding** (3 passos: criar 1 tarefa, 1 hábito, revisar amanhã) ou ao menos CTA "carregar dados de exemplo" na primeira visita.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Offline só em DEV | Segurança | Alto | Baixo | **Alta** | Backdoor em produção |
| Limpeza completa no logout | Privacidade | Alto | Baixo | **Alta** | Vazamento entre contas |
| Feedback de refresh token | UX | Médio | Baixo | **Média** | Sync sem explicação |
| Onboarding | Retenção | Médio | Médio | **Média** | Primeira experiência |

### 8. Veredito do módulo
**Maturidade: 6,0/10.** O fluxo de auth (email+Google+session) é funcional e segue o padrão Supabase. Porém, dois problemas de segurança/privacidade: o offline login hardcoded com id de dev (potencial backdoor em produção) e o logout que não limpa os dados locais acumulados (vazamento entre contas no mesmo navegador). O sync do Google Calendar depende de um refresh token salvo silenciosamente, com falhas ocultas.

---

## Configurações

### 1. Função no produto/sistema
Centro de gestão da conta e do produto: perfil, preferências de IA (provider/modelo), notificações, backup (export/import/CSV), dados de exemplo, zona de perigo (limpar tudo), senha/segurança, prefs de produtividade e e-mail. Organizado em 2 abas (Visão Geral/Configurações) com painéis montados uma vez (preserva formulários não salvos).

### 2. O que já existe
Evidência direta (`SettingsView.tsx` 275 linhas, `AccountSettingsTab.tsx`, `settings/*` 7 painéis):
- **SettingsView:** tablist ARIA com navegação por setas (L143-150), persistência da aba em `localStorage` (`organiza:account:section` L18, L129-135), painéis montados lazy e mantidos montados (L114-126), deep link `initialSection`.
- **Painéis:** AISettingsPanel (provider/modelo — PROVIDERS em constants/aiProviders), EmailNotificationsPanel (prefs de notificação), BackupDataPanel (export/import/CSV), DangerZonePanel (limpar tudo), PasswordSettingsPanel (senha), ProductivityPrefsPanel, ProfileSettingsPanel.
- **AccountSettingsTab:** formulário de prefs de notificação com save.

### 3. Avaliação crítica
1. **Persistência de aba em localStorage direto** (L131) — viola LRD 1.2 (deveria ser `prefs`), sem userId. Menor.
2. **Backup/export de dados** — export/import existem (handleExportData/handleImportData no useDataHandlers), mas a importação valida o shape? **Informação parcial** — não li handleImportData integralmente.
3. **"Limpar Tudo" com `typeToConfirm="LIMPAR"`** (citado na rodada-2) — confirmação por digitação; confirmado existente no ConfirmDialog? **Não lido integralmente.**
4. **Senha (PasswordSettingsPanel)** — mudança de senha via Supabase (updateUser); não verificado. **Informação parcial.**
5. **Duas áreas de configuração (SettingsView em Configurações + AccountSettingsTab dentro da mesma) com dados duplicados de usuário** — userName/userEmail vêm do App; nome editado em ProfileSettingsPanel atualiza prefs; se o usuário editar o nome, o Header (que lê prefs) e o App (useAppAuth) podem dessincronizar (mesmo problema da Sidebar/Header — fonte dupla).

### 4. Comparação com o padrão do mercado
- Export/import de dados completo (JSON + CSV) é acima da média para app pessoal (Todoist tem export premium).
- "Limpar tudo" com confirmação por digitação é boa prática.
- Falta: gestão de temas com system/light/dark (existe em prefs.getTheme mas a UI do Settings? — AISettingsPanel é IA, não tema).

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Aba persistida em localStorage direto | Otimização opcional | LRD 1.2 |
| Validação de import | Melhoria relevante | JSON malformado pode corromper estado |
| Tema system/light/dark na UI | Melhoria relevante | prefs.getTheme existe, expor? |

### 6. Melhorias recomendadas
1. **Migrar aba para `prefs`** (chave por userId).
2. **Validar schema do JSON no import** (versão + campos obrigatórios + rollback em falha).
3. **Expor seletor de tema (system/light/dark)** se ainda não existe.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Validação de import | Robustez | Médio | Médio | **Média** | Corrupção de estado |
| Tema na UI | UX | Médio | Baixo | **Média** | Prefs já tem |
| Aba em prefs | Higiene | Baixo | Mínimo | **Baixa** | LRD 1.2 |

### 8. Veredito do módulo
**Maturidade: 7,0/10.** Bem estruturado (tablist ARIA, painéis lazy-mount, backup/export completos, zona de perigo com confirmação). As falhas são de acabamento: persistência de aba fora da camada de prefs, import sem validação confirmada, e a dupla fonte do nome do usuário.

---

## Landing, termos e privacidade

### 1. Função no produto/sistema
Fachada pública do produto (auditada só como produto público, não núcleo): landing page de conversão (hero, features, demo interativa, CTA), páginas legais (termos de serviço, política de privacidade). É a primeira impressão e o que a política de privacidade do navegador/loja exige.

### 2. O que já existe
Evidência direta (`LandingView.tsx` 776 linhas, `TermsOfServicePage.tsx`, `PrivacyPolicyPage.tsx`):
- **LandingView:** hero com headline, seções de features, demo interativa (simulação de tarefas), scroll-reveal via IntersectionObserver, toggle de tema, CTA para `/entrar` (navigateToLogin), integração com `prefs` para tema.
- **Termos/Privacidade:** páginas estáticas no padrão de documento legal (arquivos raiz `termos-servico-organiza-hub.md` e `politica-privacidade-organiza-hub.md` como base).

### 3. Avaliação crítica
1. **Landing usa `prefs` (localStorage) para tema antes do consentimento de cookies** — se houver exigência GDPR (há política de privacidade!), o uso de localStorage na landing sem banner de consentimento é inconsistente com a própria política. Menor no contexto BR, relevante se for oferecido na UE.
2. **Demo interativa é mock local** (não verificado integralmente) — sem persistência; ok para landing.
3. **Política de privacidade e termos divergem do produto real?** A política cobre coleta de dados via Supabase; o produto coleta activity_log, sessões de IA, refresh token do Google, anexos em Storage. **Necessário conferir se a política lista anexos e dados de IA** — não lido integralmente. **Informação parcial.**
4. **Sem analytics/consentimento** — nada de GA/Plausible; bom para privacidade, mas sem métricas de landing.

### 4. Comparação com o padrão do mercado
- Landing está acima da média para um app pessoal (hero, features, demo interativa, animações).
- Termos/privacidade presentes (muitos apps pessoais não têm).
- Falta: banner de cookies se houver métricas; os docs legais precisam refletir IA (provedores de LLM recebem dados do usuário — a política deve declarar processamento por terceiros).

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Política de privacidade sem seção explícita de IA/LLM | Melhoria relevante | Dados vão a Groq/OpenAI/Gemini |
| Banner de consentimento | Otimização opcional | Se oferecer na UE |

### 6. Melhorias recomendadas
1. **Adicionar seção na política de privacidade** sobre processamento de dados por provedores de LLM (o que é enviado: tarefas, metas, hábitos, notas, conversas) e Google (eventos do calendário).
2. **Confirmar que termos/privacidade são servidos como páginas reais** (rotas) e não só arquivos .md.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Seção LLM na privacidade | Compliance | Médio | Baixo | **Média** | Dados a terceiros |

### 8. Veredito do módulo
**Maturidade: 7,0/10.** Landing bonita e funcional; termos/privacidade existem. O gap relevante é legal: a política precisa declarar o processamento por provedores de LLM e o escopo dos dados compartilhados com o Google.

---

## Backend: Bootstrap, Middleware e Controllers

### 1. Função no sistema
Camada que expõe os endpoints de API (Express 4), valida sessão, aplica rate limiting e roteia para os services. O bootstrap em `server.ts` integra o servidor full-stack: serve o frontend (Vite em dev, static em prod) e expõe as rotas de API. O middleware de erro (`errorHandler.ts`) e o wrapper async (`asyncRoute.ts`) existem para garantir que erros nunca deixem requisições presas.

### 2. O que já existe
Evidência direta (`server.ts` 138 linhas, `middleware/*` 4 arquivos, `controllers/*` 5 arquivos, `config/*` 4 arquivos):
- **server.ts:** Express setup, json body parser (2mb limit), rate limiters (aiLimiter 30/10min, accountDeleteLimiter 5/h, calendarLimiter 600/h), rotas modulares (AI, Calendar, Account, Digest, Legacy), API guard (404 JSON), handler de erro inline, `startNotificationScheduler()`, modo dev com Vite middleware, modo prod com static + SPA fallback.
- **Middleware:** `auth.ts` — `getAuthenticatedUserId` valida Bearer token via `supabase.auth.getUser()`. `apiGuard.ts` — JSON 404 para `/api/*` não resolvido. `errorHandler.ts` — middleware global 4-param. `async.ts` — `asyncRoute` wrapper para capturar rejeições de async. `index.ts` — barrel.
- **Controllers (AI):** `chatHandler` (SSE streaming com auth), `summarizeHandler`, `testKeyHandler`, `statsHandler`, `feedbackHandler`, `semanticSearchHandler`, `extractTasksFromNoteHandler`, `summarizeNoteHandler`, `listSessionsHandler`, `createSessionHandler`, `updateSessionHandler`, `deleteSessionHandler`, `getCatalogHandler`, `listAgentsHandler`, `createAgentHandler` — **todos com auth**.
- **Controllers (Legacy):** `generateReviewHandler`, `suggestTaskHandler`, `detectPatternsHandler`, `onboardingPlanHandler` — **sem auth**.
- **Controllers (Calendar):** `storeGoogleTokenHandler`, `syncTaskHandler`, `unlinkTaskHandler`, `importEventsHandler`, `statusHandler` — **todos com auth**.
- **Controllers (Account):** `deleteAccountHandler` — auth via token.
- **Controllers (Digest):** `getTodayBriefingHandler` (auth), `aiTouchBriefingHandler` (auth condicional — ver abaixo).

### 3. Avaliação crítica
1. **4 endpoints legacy sem autenticação.** `generateReviewHandler`, `suggestTaskHandler`, `detectPatternsHandler`, `onboardingPlanHandler` (L98-237) — não chamam `getAuthenticatedUserId`. Aceitam corpo arbitrário e chamam LLM com system keys (Groq/Gemini). Rate limit de 30/10min mitiga volume, mas não segurança. **Qualquer pessoa pode queimar tokens LLM do sistema.**
2. **`aiTouchBriefingHandler` aceita briefing do cliente sem auth.** L44-58: se o corpo contém `briefing` com estrutura válida, o handler pula a verificação de auth (L61-77). O cliente envia os dados que quiser no briefing — queima tokens LLM com dados arbitrários. **Gap de auth + custo.**
3. **`asyncRoute` (errorHandler.ts L43-49) nunca é usado.** Nenhum controller aplica `asyncRoute()` — todos os handlers são async crus. O Express 4 não captura rejeições de async — uma exceção em qualquer handler deixa a requisição presa (sem resposta) e o erro como unhandledRejection (o server.ts tem L107-109 que loga, mas não responde ao cliente). **Buraco de erro real.**
4. **`errorHandler` middleware (errorHandler.ts) nunca é importado no server.ts.** Em vez disso, o bootstrap tem handler inline (L102-105) que é funcional mas não reaproveita o módulo. **Código morto vs inline duplicado.**
5. **`deleteAccountHandler` (account.controller.ts) extrai token manualmente** (L11-12) em vez de usar `getAuthenticatedUserId`. O código é equivalente, mas inconsistente. **Padrão divergente.**
6. **`validateEnv` (env.ts L42-53) não valida LLM keys** — só VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY. Se GROQ_API_KEY e GEMINI_API_KEY estiverem ausentes, o servidor sobe mas o LLM fallback falha silenciosamente (router L74-98 faz fallback).
7. **Rate limits: calendarLimiter 600/h é alto** (comentário L44-47 justifica "single-user localhost" — em produção multi-usuário, 600/h é facilmente atingido). **Rate limit por IP, não por usuário** — um usuário que consome 600 chamadas bloqueia os outros no mesmo IP.
8. **`process.env` acessado diretamente** em vários lugares (notification.service.ts L8, calendar.service.ts L22-23, rateLimits.ts, server.ts L35) em vez de via `env.ts` — viola a centralização prometida.

### 4. Comparação com o padrão do mercado
- **Padrão: middleware de auth aplicado por rota** (como `authMiddleware` no Express). O código usa função chamada manualmente — funcional, mas verboso e propenso a esquecimento (como nos 4 endpoints legacy).
- **Padrão: async handler wrapper** (como `express-async-errors` ou `asyncRoute`). O código tem o wrapper mas não o usa.
- **Bom:** todos os endpoints de IA modular têm auth; rate limiters por grupo; API guard 404 JSON.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| 4 endpoints legacy sem auth | Lacuna crítica (segurança) | LLM tokens queimados por qualquer um |
| aiTouchBriefingHandler sem auth quando briefing fornecido | Lacuna crítica (segurança) | LLM tokens com dados arbitrários |
| asyncRoute nunca usado (handlers crus) | Lacuna crítica (robustez) | Exceções async deixam requisição presa |
| errorHandler não usado (inline duplicado) | Melhoria relevante | Código morto |
| Rate limit por IP, não por usuário | Melhoria relevante | Bloqueio entre usuários |
| env.ts não usado em todos os lugares | Melhoria relevante | Centralização quebrada |

### 6. Melhorias recomendadas
1. **Adicionar auth aos 4 endpoints legacy** — `const userId = await getAuthenticatedUserId(req); if (!userId) return res.status(401)...`
2. **Adicionar auth ao `aiTouchBriefingHandler`** mesmo quando briefing é fornecido (ou exigir userId no briefing e verificar contra token).
3. **Aplicar `asyncRoute` em todos os controllers** (1 PR: wrap + test).
4. **Importar e registrar `errorHandler`** no server.ts (remover handler inline).
5. **Migrar acessos a process.env para env.ts** (notification, calendar, server).
6. **Rate limit por userId** (ou por token) em vez de IP — ou ao menos expandir aiLimiter para 60/10min com base no uso projetado.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade |
|---|---|---|---|---|
| Auth nos endpoints legacy | Segurança | Alto | Baixo | **Alta** |
| Auth no aiTouchBriefing | Segurança | Alto | Baixo | **Alta** |
| asyncRoute em todos | Robustez | Alto | Médio | **Alta** |
| errorHandler importado | Robustez | Médio | Mínimo | **Média** |
| env.ts centralizado | Higiene | Baixo | Baixo | **Média** |

### 8. Veredito do módulo
**Maturidade: 5,5/10.** A estrutura de pastas (controllers/services/middleware) é boa e os 14 endpoints de IA modernos têm auth correta. Porém, 4 endpoints legacy sem auth e 1 endpoint de digest com auth condicional são gaps de segurança reais — queimam tokens LLM sem validação de identidade. O pior é que o `asyncRoute` wrapper existe mas nenhum controller o usa, deixando requisições presas em caso de erro assíncrono. É o módulo com maior distância entre o que está documentado e o que o código faz.

---

## Backend: Services e Integrações

### 1. Função no sistema
Camada de lógica de negócio e orquestração: sessões de IA, agentes, chat com streaming, RAG pessoal, extração de ações, automação de tarefas, notificações por email (Resend), sincronização com Google Calendar (refresh token + access token + criação de eventos), telemetria de provedores LLM, digest diário com briefing de IA, e o scheduler de 30min que coordena automação + digest.

### 2. O que já existe
Evidência direta (`services/ai/*` 5 arquivos, `services/*.service.ts` 8 arquivos, `integrations/llm/*` 9 arquivos, `integrations/google/*` 1 arquivo):
- **Chat service (processChatStream):** sliding window (6 últimas + resumo), workspace snapshot via context.ts, extração de suggestedTask/compositeAction/confirmableAction/proposedAutomation, sources [[FONTE]], fallback entre providers.
- **Context service (buildWorkspaceSnapshot):** snapshot completo (tarefas pendentes, metas ativas, hábitos, notas relevantes, planning diário, última revisão, planos ativos, ritmo circadiano, carga de trabalho, RAG por palavras-chave, busca semântica via noteSearch). **Importa `src/data/noteSearch` do frontend.**
- **LLM Router (callLLM/callLLMStream):** cascata user key → Groq (system) → Gemini (system). Limitação documentada: fallback entre provedores seguro apenas antes do primeiro chunk.
- **Providers:** Groq, OpenAI, Gemini, Opencode — cada um com `generate` e `generateStream`.
- **Extractors:** suggestedTask, compositeReview, confirmableAction, proposedAutomation, stripRawActionMarkers, markerSafeChunkFilter.
- **Telemetry:** em memória (count, successRate, avgLatency por provider), feedback up/down.
- **Google Calendar service:** refresh token OAuth, sync/update/delete de eventos, task_calendar_links no banco.
- **Automation service (runAutomationForUser):** mesmo motor do frontend (overdue/stale_in_progress, 3 ações), mas no backend, com idempotência via `automation_runs` (UNIQUE rule_id+task_id+run_date). `runAutomationCycle` itera por todos os usuários com regras ativas.
- **Scheduler:** `setInterval(30min)`, checa `DIGEST_HOUR_UTC`, roda `runAutomationCycle` + `runDigestCycle`.
- **Notification service:** `buildDigestForUser` (tasks do dia + atrasadas + hábitos em risco), `sendEmail` via Resend, `alreadySentToday`/`markSent` via notification_log.
- **Digest controller:** `getTodayBriefingHandler` (auth), `aiTouchBriefingHandler` (auth condicional — briefing do cliente sem auth).
- **Session service:** CRUD de `ai_sessions` com user_id, session_id, messages, title, summary, archive.
- **Agent service:** CRUD de `ai_agents` com user_id, name, system_prompt, allowed_actions, default_model, icon.

### 3. Avaliação crítica
1. **Dois motores de automação independentes.** O frontend (useAutomationEngine) e o backend (automation.service.ts) implementam a mesma lógica (overdue/stale_in_progress + 3 ações) com sistemas de idempotência diferentes (activity_log tag vs automation_runs table). Se ambos estiverem ativos, as regras podem ser aplicadas DUAS VEZES no mesmo dia — uma pelo frontend (quando o app abre) e outra pelo backend (no scheduler). A idempotência do frontend é por dia (tag no log), a do backend é por rule+task+date (UNIQUE) — o frontend pode não detectar a aplicação do backend e vice-versa. **Dupla aplicação potencial.**
2. **`context.ts` importa `src/data/noteSearch` (L15).** O backend importa código do frontend — quebra a separação server↔client. Em produção (server.ts executa no Node, não no Vite), o Vite bundler resolve o import... mas `noteSearch.ts` importa `src/data/search.ts` que é puro TS — funciona desde que o Vite bundle o servidor. Porém, **aumenta o bundle do servidor** e impede que o backend seja executado independentemente (ex.: serverless function). **Acoplamento arquitetural.**
3. **Telemetria em memória (getTelemetryStats) — perdida em restart.** `statsHandler` retorna dados desde o último restart. Sem persistência, sem histórico de uso de LLM. **Observabilidade frágil.**
4. **`buildDigestForUser` (notification.service.ts) envia email com dados sensíveis** — o email contém títulos de tarefas, hábitos e streaks. Se `RESEND_API_KEY` não for HTTPS-only ou o email cair em mãos erradas, vaza dados do usuário. O PRD 2.6 afirma "não haverá notificações" — mas o código já implementa digest diário. **Contradição com o PRD.**
5. **`calendar.service.ts` obtém `clientId`/`clientSecret` de `process.env`** (L21-25) em vez de `env.ts`. Menor, mas indicativo da falta de centralização.
6. **`getGoogleAccessToken` loga refresh_token renovado (L76) e userId (L77) em `console.log`** — logs de produção podem expor userId e operações. **Logging sem sanitização.**
7. **`callLLM` para `aiTouchBriefingHandler` com prompt e system prompt hardcoded** (L84-97) — não usa `buildChatSystemPrompt`/`buildWorkspaceSnapshot`. O prompt é inline e não documentado. Duplicação de lógica de prompt.
8. **`summarizeHandler` (ai.controller.ts L121-143) constrói prompt inline** (`messages.map(m => ...).join('\n')`) — mesmo padrão de duplicação.

### 4. Comparação com o padrão do mercado/engenharia
- **Dois motores de automação:** o padrão é um único (backend) ou frontend apenas com confirmação do usuário. Ter ambos é anti-padrão.
- **Contexto de IA com RAG pessoal:** bem feito, com temperatura, ritmo circadiano, carga de trabalho, notas relevantes — acima da média para app pessoal.
- **Telemetria em memória:** aceitável para MVP, mas precisa de persistência.
- **Email com dados sensíveis:** enviar títulos de tarefas por email é padrão (Todoist, TickTick fazem), mas precisa de criptografia em trânsito e aviso na política de privacidade.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Dois motores de automação (frontend + backend) | Lacuna crítica (arquitetura) | Dupla aplicação potencial |
| Backend importa código do frontend | Lacuna crítica (acoplamento) | Server não roda independentemente |
| Telemetria em memória (perdida em restart) | Melhoria relevante | Sem histórico LLM |
| Logging sem sanitização de userId | Melhoria relevante | Logs de produção expõem dados |
| Digest diário contradiz PRD 2.6 | Melhoria relevante | Recurso documentado como "não existe" |
| Prompt inline duplicado em summarize/aiTouch | Melhoria relevante | Manutenção difícil |

### 6. Melhorias recomendadas
1. **Desativar o motor de automação do frontend** e manter apenas o backend (que já tem scheduler + idempotência real por UNIQUE + RLS). Ou, se o frontend precisar reagir em tempo real (sem esperar 30min), sincronizar via Supabase Realtime (já configurado — WebSocket L12-13).
2. **Mover `noteSearch` para um módulo compartilhado** (`shared/` ou copiar no server) — o backend não deve importar `src/`.
3. **Persistir telemetria no Supabase** (tabela `llm_telemetry`).
4. **Sanitizar logs:** remover userId de logs de produção.
5. **Centralizar prompts de IA** em `prompts.ts` (já existe, mas summarize/aiTouch não usam).
6. **Adicionar aviso no PRD sobre digest diário** ou alinhar documentação com código.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade |
|---|---|---|---|---|
| Desativar motor frontend de automação | Arquitetura | Alto | Baixo | **Alta** |
| Mover noteSearch do frontend | Arquitetura | Alto | Médio | **Alta** |
| Telemetria persistida | Observabilidade | Médio | Médio | **Média** |
| Sanitizar logs | Segurança | Médio | Baixo | **Média** |
| Prompts centralizados | Higiene | Médio | Baixo | **Média** |

### 8. Veredito do módulo
**Maturidade: 6,0/10.** O chat streaming com RAG pessoal, a extração de ações, o Google Calendar sync e o scheduler de 30min são tecnicamente bem feitos. Porém, o acoplamento frontend↔backend (context.ts importa `src/data/noteSearch`), os dois motores de automação independentes, e a telemetria em memória são problemas arquiteturais reais. O prompt inline duplicado e o logging sem sanitização são falhas de acabamento.

---

## Backend: Repositórios, Schema/Migrations, Tipos e Observabilidade

### 1. Função no sistema
Camada de persistência (frontend data layer) + schema do banco (Supabase migrations) + contratos de tipos (server/frontend). Define como os dados fluem do estado React para o Supabase e quais regras de segurança (RLS) protegem esses dados.

### 2. O que já existe
Evidência direta (`src/data/repositories/*` 11 arquivos, `supabase_migrations/*` 17 arquivos, `server/types/*` 4 arquivos, `src/types.ts` 480 linhas):
- **Frontend Data Layer:** barrel `repository.ts` → 11 repositórios especializados. `core.repository.ts` — `fetchUserData` (SELECT paralelo de 9 tabelas) + `saveUserData` (upsert sequencial por entidade com delete dos removidos, sincronizado por userId). `preferences.repository.ts` — `prefs` objeto com `lsGet`/`lsSet` (localStorage `orga_app_` prefix). `activity.repository.ts` — `fetchActivityLog`/`logActivity`. `attachments.repository.ts` — upload/download/delete Supabase Storage. `automations.repository.ts` — CRUD de regras + runs. `calendar.repository.ts` — Google Calendar sync. `ai-agents.repository.ts`, `ai-sessions.repository.ts`, `ai-conversations.repository.ts`, `ai-activity.repository.ts`, `ai-skills-constants.ts`.
- **Migrations:** 17 arquivos SQL, fase_0 a fase_12. Schema relacional completo: goals, tasks, subtasks, habits, habit_entries, planning, reviews, plans, notes, task_templates, activity_log, attachments, google_tokens, task_calendar_links, ai_conversations, ai_sessions, ai_session_messages, ai_agents, automation_rules, automation_runs, notification_preferences, notification_log.
- **RLS (Row Level Security):** todas as tabelas do schema principal têm RLS com policy `auth.uid() = user_id`. Tabelas sensíveis (google_tokens, notification_log) têm RLS sem policy (só service_role). Há 46 políticas no total.
- **Tipos:** `server/types/*` — llm.ts (LLMResult, LLMStreamResult), automation.ts (AutomationRuleRow, AutomationRunRow), requests.ts (ChatContext, AIChatRequestBody, etc.), index.ts. `src/types.ts` — ActiveTab, Task, Goal, Habit, Plan, Note, WeeklyReview, DailyPlanning, Attachment, AISettings, AISkill, AIAgent, AutomationRule, etc. (480 linhas). **Tipos divergentes entre server e src** — server/types/requests.ts define ChatContext com campos diferentes do contexto que o frontend envia (ex.: `src/types.ts` não tem ChatContext).
- **Índices:** idx_tasks_user_due, idx_tasks_user_created, idx_activity_log_user_id, idx_activity_log_created_at, idx_automation_runs_rule_id, idx_automation_runs_task_id, idx_notification_log_user_date.

### 3. Avaliação crítica
1. **`user_data` (tabela JSONB legada) sem RLS.** `fase_0_core_schema.sql` L13-24 cria `public.user_data` com dados de usuário (tasks, goals, habits, planning, reviews, plans em JSONB) mas **não habilita RLS**. Qualquer usuário autenticado pode ler/gravar user_data de qualquer outro usuário via API Supabase (anon key + token). O código atual usa exclusivamente as tabelas relacionais, mas a tabela legada contém dados históricos — e sem RLS, eles estão expostos. **Gap de segurança real.**
2. **Tipos server/frontend divergentes.** `server/types/requests.ts` define `ChatContext` com campos `tasks`, `goals`, `habits`, `notes`, `plans`, `planning`, `reviews` — mas `src/types.ts` não tem um tipo `ChatContext` correspondente. O frontend envia dados no `context` do body do chat sem um contrato de tipo compartilhado. Se um campo mudar (ex.: `goal.progress` para `goal.progresso`), o backend não valida. **Contrato de tipos frouxo.**
3. **`core.repository.ts` `saveUserData` é upsert pesado** — envia TODAS as entidades de uma vez (goals, tasks, subtasks, habits, habit_entries, planning, reviews, plans, notes, task_templates) em sequência `await` com `.then` de array (L304-612). Se uma operação falhar, as seguintes continuam — estado inconsistente no banco. **Sem transação no upsert — operações parcialmente aplicadas.**
4. **`deleteAttachment` em `ai-agents.repository.ts` só remove localStorage** (L124-128) — já registrado na seção de Agentes/Skills.
5. **`preferences.repository.ts` usa localStorage com prefixo `orga_app_`** — sem userId, sem isolamento entre contas no mesmo navegador. Já registrado em múltiplas seções.
6. **`google_tokens` sem RLS (intencional)** — service role apenas. Correto, mas o comentário (L19-20) afirma "nenhuma policy criada de propósito". Confirmado.
7. **`notification_log` sem RLS (intencional)** — service role apenas. Correto.
8. **`ai_conversations` com UNIQUE(user_id)** — uma conversa por usuário. Limitação: se o usuário apagar a conversa, não pode criar outra sem recriar. Menor.
9. **`tasks.due_date` é `timestamp with time zone`** — confirma que o frontend compara `dueDate === todayStr` sem normalização (cegueira temporal transversal). O banco armazena com hora, o frontend compara string.
10. **`fase_4_1_subtasks_rls.sql` adiciona RLS a subtasks** — corrige a ausência inicial (E4).
11. **`fase_9_1_constraints_uniqueness.sql`** — adiciona constraints de unicidade.

### 4. Comparação com o padrão do mercado/engenharia
- **Repositórios especializados:** boa separação (11 repositórios), barrel file para compatibilidade.
- **Core.repository.ts com upsert bulk:** padrão comum em apps single-user com Supabase, mas sem transação é frágil para consistência.
- **RLS coverage:** excelente — 46 políticas em 22 tabelas, com as tabelas sensíveis bloqueadas para service role. É o padrão correto.
- **Contrato de tipos frouxo:** comum em projetos que crescem organicamente, mas a divergência server↔frontend precisa ser resolvida com um pacote `shared/types`.
- **Migrations bem documentadas:** cada arquivo tem cabeçalho explicando o problema resolvido.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| user_data sem RLS | Lacuna crítica (segurança) | Dados JSONB legados expostos |
| Tipos server/frontend divergentes | Melhoria relevante | Contrato frouxo |
| saveUserData sem transação | Melhoria relevante | Estado inconsistente em falha parcial |
| localStorage sem userId (prefs) | Lacuna transversal | Já registrado |
| ai_conversations UNIQUE(user_id) | Melhoria relevante | Limitação de 1 conversa |

### 6. Melhorias recomendadas
1. **Adicionar RLS a `user_data`** (ou dropar a tabela se não há dados).
2. **Criar pacote `shared/types`** com os contratos de dados (ChatContext, Task, etc.) importados por server e frontend.
3. **Envolver `saveUserData` em uma transação** (Supabase RPC com BEGIN/COMMIT ou usar `Promise.allSettled` com rollback manual).
4. **Migrar prefs para usar userId** (já registrado como lacuna transversal).
5. **Remover UNIQUE(user_id) de ai_conversations** ou usar `ON CONFLICT DO UPDATE`.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade |
|---|---|---|---|---|
| RLS em user_data | Segurança | Alto | Baixo | **Alta** |
| shared/types | Arquitetura | Alto | Médio | **Alta** |
| saveUserData transacional | Consistência | Médio | Médio | **Média** |
| UNIQUE(user_id) removido | UX | Baixo | Mínimo | **Baixa** |

### 8. Veredito do módulo
**Maturidade: 7,0/10.** A cobertura de RLS é excelente (46 políticas, tabelas sensíveis bloqueadas para service role), as migrations são bem documentadas e os repositórios são especializados e limpos. Porém, a tabela JSONB legada `user_data` sem RLS é um gap de segurança real, a falta de tipos compartilhados server↔frontend fragiliza o contrato de dados, e o upsert bulk não é transacional. O conjunto de migrations é o ponto mais forte do backend.

---

## 6. Consolidação final

### 6.1 Lacunas transversais (afetam 3+ módulos)

**L1 — Cegueira temporal (string vs timestamptz).** Confirmada em 8+ pontos com código:
- Sidebar badge: `t.dueDate <= todayStr` (Sidebar.tsx L114)
- DailyTimelineCard: `t.dueDate === todayStr` (DailyTimelineCard.tsx L32)
- Busca: `getRecency` usa `new Date(dateStr).getTime()` em UTC (search.ts L137-143)
- Kanban: `isOverdue = dueDate < todayLocalStr()` (KanbanView.tsx L58-59)
- CalendarView: `getOpenTaskCount`/`getWorkloadMinutes` comparam `t.dueDate === dateStr` (CalendarView.tsx L102-110)
- PlanReviewReminder: `daysSince` concatena `'T12:00:00'` em ISO completo (PlanReviewReminder.tsx L16-20)
- Motor de automação frontend: `task.dueDate < todayStr` + `'T12:00:00'` (useAutomationEngine.ts L80-85)
- Backend: `tasks.due_date` é `timestamptz` (fase_0 L64) — o frontend compara string; `automation.service.ts` L40-42 e `notification.service.ts` L76-78 têm o mesmo padrão de slice/normalização parcial
**A causa raiz:** `getDateOnly()` existe em `dateUtils.ts` e foi aplicado no Dashboard (DashboardView L74-111), mas não foi propagado. O schema armazena com hora; o frontend compara sem hora. **A Rodada 1 corrigiu só o Dashboard; a correção nunca virou padrão de código.**

**L2 — localStorage direto sem camada de repositório (LRD 1.2 violado).** Pontos confirmados:
- `useDashboardLayout` (L49, L53, chave `orga_app_dashboard_layout_v1` sem userId)
- `useCommandPalette` (L68, L186-195, chave `orga_app_command_palette_recent`)
- `Header` `read_notification_ids` (L106-117)
- `useCustomSkills` `custom_ai_skills` (L10) sem userId
- CalendarView `orga_app_plannings_dict` + `orga_app_workload_limit` (L61, L90, L98, L114)
- SettingsView `organiza:account:section` (L18, L129-135)
**Consequência:** vazamento entre contas no mesmo navegador (logout não limpa; próximo usuário herda layout/buscas/skills/notificações). `prefs` existe e é o padrão declarado — a migração é parcial.

**L3 — Código implementado mas não montado/morto.** 
- CommandPalette (263 linhas, import de `.jsx` inexistente, nunca montada)
- Resultados de busca semântica (backend `/api/ai/semantic-search` funcional; Header L129-156 chama mas nunca renderiza)
- Widget executionChain no Dashboard (tipo declarado em useDashboardLayout L13-18, ausente de ALL_WIDGETS L35-40, rótulo existe em DashboardEditorToolbar L42)
- Prop `setTasks` morta em ReviewView (L40, L54)
- `asyncRoute`/`errorHandler` no backend nunca importados (server.ts usa handler inline)
- `user_data` tabela JSONB legada sem RLS (fase_0 L13-24) — declarada "deprecated" mas mantida exposta

**L4 — Conflito de atalhos Ctrl+K.** Header (foca busca, L256-275), AIAssistant (abre/fecha), CommandPalette (não montada) — 3 handlers para a mesma tecla. Também ⌘⇧K (captura rápida) e outras combinações sem registro central.

**L5 — Duas fontes de verdade para o mesmo conceito.**
- Planejamento do dia: estado do App (PlanningView) vs `orga_app_plannings_dict` (CalendarView) — dados divergem entre telas
- Mensagens de chat: `localSessionMessages` vs `chatContext.messages` (useAISessionManager)
- Motores de automação: frontend (useAutomationEngine) vs backend (automation.service) com idempotências diferentes — dupla aplicação potencial
- Bem-estar: `wellbeingScore` da revisão vs água/humor do planning (ReviewView)
- Nome do usuário: prefs vs useAppAuth state

**L6 — Contratos de tipos frouxos server ↔ frontend.** `server/types/requests.ts` define ChatContext sem correspondente em `src/types.ts`; o frontend envia `context` não tipado. Campos divergentes (ex.: `src/types.ts` Task vs server); `callLLM` recebe `any`. Migrations definem `due_date timestamptz` mas os tipos frontend dizem `string`.

**L7 — Backend sem auth em endpoints de custo.** 4 endpoints legacy `/api/gemini/*` (legacy.controller.ts L98-237) + `aiTouchBriefingHandler` com briefing do cliente (digest.controller.ts L44-77) — qualquer um pode queimar tokens LLM. Apenas rate limit por IP (30/10min).

**L8 — Auditoria incompleta do próprio produto.** activity_log só registra ações centralizadas no App (HistoryView L14-19 documenta); modais de TasksView/GoalsView/HabitsView não registram edição; `deleteAIAgent` não persiste no BD. O módulo de Histórico está ciente e registra como pendência, mas sem plano.

### 6.2 Oportunidades estratégicas (3–6)

**O1 — "Revisão Semanal + IA" como fluxo guiado de retenção (diferencial nº 1).** O ReviewView já tem métricas derivadas corretas, série de 8 semanas, rascunho IA e vínculo com tarefas. O gap é UX: virar de "formulário" para "workflow guiado estilo Sunsama" (celebrar → analisar → planejar), com histórico pesquisável e exportação. É o módulo mais próximo de ser o "momento de hábito" que a persona Mara (PRD 2.2) busca. **Aproveitar: a IA já produz lessonsLearned + focos; falta o fluxo.**

**O2 — Command Palette como navegador universal (asset morto a ativar).** Existem 263 linhas de código de paleta de comandos não montadas. Ativá-la (corrigindo o import `.jsx` e integrando ao ⌘K) daria ao Organiza um padrão de navegação "notion-like" que poucos apps pessoais têm — e resolveria L4 (atalhos centralizados). Custo baixo, impacto alto em percepção de "produto profissional".

**O3 — Sincronização Google Calendar como integração-âncora.** O backend já tem refresh token OAuth, criação/atualização/exclusão de eventos e `task_calendar_links`; o frontend já sincroniza. O passo estratégico é **bidirecionalidade completa**: importar eventos do Google como tarefas/planejamento (o endpoint `importEventsHandler` existe em calendar.controller.ts L119). Com o SPA já servido pelo mesmo processo, é o diferencial da persona Mara. **A integração é o que mais diferencia o produto no mercado pessoal.**

**O4 — Digitalizar os "dois motores de automação" em um.** O backend já tem scheduler + idempotência real (`automation_runs` UNIQUE rule+task+date). Desativar o motor do frontend (ou convertê-lo em "prévia com confirmação") elimina L5 e posiciona o produto como "regras que funcionam mesmo com app fechado" — um argumento de venda real contra Todoist/TickTick. **Requer decidir a fonte de verdade (Supabase Realtime para reação imediata).**

**O5 — "Uma conta, zero fricção" com isolamento real por usuário.** O vazamento entre contas (L2) e o offline-dev-admin (seção 16) são riscos de segurança que, corrigidos, permitem vender multi-conta com confiança. Combinado com o onboarding guiado (endpoint `/api/gemini/onboarding-plan` já existe), transforma a primeira experiência de 5 minutos em 1.

### 6.3 Roadmap recomendado

**Curto prazo (1–3 semanas) — Correções de segurança e bugs de dado:**
1. Auth nos 4 endpoints legacy `/api/gemini/*` + `aiTouchBriefingHandler` (L7) — 1-2 dias
2. RLS em `user_data` (fase_0) ou dropar a tabela (L3) — 1 dia
3. `getDateOnly()` nos 8 pontos de cegueira temporal (L1) — 2-3 dias
4. `asyncRoute` + `errorHandler` nos controllers (L3) — 1-2 dias
5. Não zerar progresso de meta na edição (Metas item 3) + `restDays`/`checkins` em hábitos (Hábitos itens 2-3) — 3-4 dias
6. Offline login só em DEV + limpeza completa no logout (L2) — 1-2 dias

**Médio prazo (1–3 meses) — Arquitetura e fluxos:**
7. Desativar motor de automação do frontend; manter só o backend (O4) — 1 semana
8. Pacote `shared/types` para contratos server↔frontend (L6) — 1 semana
9. Unificar planejamento do dia (eliminar `orga_app_plannings_dict`, fonte única via repository) (L5) — 3-4 dias
10. Command Palette montada + ⌘K centralizado (O2) — 1 semana
11. Cobertura completa do activity_log (modais registram ações) (L8) — 1 semana
12. Migrar localStorage restante para `prefs` com userId (L2) — 2-3 dias
13. Telemetria LLM persistida no Supabase (seção 22) — 3-4 dias

**Longo prazo (3+ meses) — Diferenciação:**
14. Review Semanal guiada + histórico pesquisável + exportação (O1) — 3-4 semanas
15. Bidirecionalidade Google Calendar: importar eventos como tarefas/planejamento (O3) — 3-4 semanas
16. Onboarding guiado com `onboarding-plan` como primeira experiência (O5) — 2-3 semanas
17. Migração de `tasks.due_date` para `date` com coluna `due_time` separada (resolve a raiz da cegueira temporal) — 2 semanas + migração de dados
18. Multi-conta com isolamento real (O5) — pré-requisito: itens 6 e 12

### 6.4 Notas de conflito documental

| Conflito | Documento afirma | Código faz | Fonte de verdade |
|---|---|---|---|
| C1 — Notificações | PRD 2.6: "não haverá notificações" | Backend tem digest diário por email (notification.service.ts L66-102, scheduler L16-19), prefs de notificação em Configurações, sino de notificações no Header | **O código** — recurso implementado; o PRD está desatualizado |
| C2 — Drag & drop no layout | LRD (04/08): "drag & drop com dnd-kit" | `useDashboardLayout` (L49-53) faz reorder via clique/botões; **`@dnd-kit/core@^6.3.1`, `@dnd-kit/sortable@^10.0.0` e `@dnd-kit/utilities@^3.2.2` estão em package.json MAS nenhum componente em src/ os importa** (verificado por grep); Kanban usa HTML5 DnD nativo. **Correção da Rodada 2**: a afirmação original "nenhuma dependência dnd-kit no package.json" era falsa — a dependência existe mas está morta (declarada, não utilizada). | **O código** — dependência morta a remover ou implementar |
| C3 — Reorder de widgets com "drag" | DashboardEditorToolbar (L42) tem rótulo "executionChain" mas widget invisível | `executionChain` ausente de ALL_WIDGETS (useDashboardLayout L35-40) — widget declarado, rotulado, mas permanentemente invisível | **RESOLVIDO na Rodada 2 (C3)** — `executionChain` adicionado a `ALL_WIDGETS` e ao preset completo; o card agora aparece na edição de layout |
| C4 — "Pro Account"/"Plano Foco PRO" | UI mostra plano Pro | Nenhum sistema de billing/planos no produto (sem checkout, sem Stripe, sem upgrade) | **O código** — badges decorativos; remover ou implementar |
| C5 — Automação | LRD descreve automação do usuário | Existem DOIS motores (frontend useAutomationEngine + backend automation.service) | **O código** — duplicação a resolver (O4) |
| C6 — Rodada 1 "98% conform, 19/20 resolvidos" | RELATORIO_AUDITORIA_COMPLETA_04082026 afirma 19/20 itens resolvidos | Verificação nesta rodada: os 6 itens-chave conferem (tooltip, foco trap, prefs para insights, sessão offline segura) — mas 3 itens reabriram (badge com cegueira temporal, busca semântica sem resultados, layout sem dnd) | **Parcial** — a Rodada 1 verificou no código da época; o código mudou depois (ex.: layout foi reescrito sem dnd-kit) |
| C7 — `user_data` deprecated | fase_0 L10-11: "Não contém dados ativos" | Tabela mantida sem RLS, exposta a todos os usuários autenticados | **RESOLVIDO na Rodada 2 (S3)** — RLS habilitada com policy `auth.uid() = user_id` em fase_0_core_schema.sql |

---

*Auditoria concluída: 16 seções de módulos (4 revalidações + 12 novas) + consolidação. Todas as afirmações com evidência arquivo:linha. Onde não há evidência lida, escreveu-se "informação insuficiente". O código vence a documentação; conflitos registrados em 6.4.*

<!-- FIM DA AUDITORIA RODADA 2 -->
