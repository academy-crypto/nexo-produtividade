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
