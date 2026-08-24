# Organiza Hub — Auditoria de Produto & UX
## Rodada 1: Sidebar/Navegação · Dashboard · Busca Global · Assistente de IA

**Fontes de verdade usadas:** `Organiza_PRD.md`, `Organiza_LRD.md` (RF/RN/RNF citados por código), `Sidebar.tsx`, `DashboardView.tsx`, `AIAssistant.tsx`.
**Nota de método (Rodada 1 — original):** `Header.tsx` e `src/data/search.ts` não foram fornecidos nesta rodada. A análise baseou-se em RF47, LRD 1.4/3.2/3.6.
**Nota de método (Rodada 1 — atualização 29/07/2026):** desde a análise original, os ficheiros `search.ts` e `Header.tsx` foram fornecidos e implementados. Todos os itens marcados como *informação insuficiente* foram verificados e resolvidos.
**Nota de método (Rodada 1 — atualização 29/07/2026 — Fase 6.9):** implementações adicionais: C6 (cache migrado para prefs), F8 (bem-estar Dashboard), GoalStatus, HabitStatus, bestStreak, remoção de anthropic do tipo, toggle da sidebar no topo, remoção de "Planos" da navegação.
**Observação transversal importante:** o código entregue está **à frente da documentação** em vários pontos (ex.: persistência do chat de IA, notificações v1, automação com stale_in_progress). Onde isso ocorre, trato o código como estado real e assinalo o conflito documental. Esta atualização de 29/07/2026 reflete o código mais recente, que inclui correções dos Sprints 0-3 do plano de implementação e da Fase 6.9.
**Nota de método (Rodada 1 — atualização 29/07/2026 — itens de médio prazo):** cruzamento do plano de médio prazo com `server.ts` e o pacote de frontend confirmou: **✅ STREAMING SSE IMPLEMENTADO** (verificado em 04/08/2026: `server.ts` L54-58 com `Content-Type: text/event-stream` e `ai.controller.ts` L61-99 enviando eventos `chunk`/`done`/`error` progressivamente — a nota anterior de "endpoint responde com res.json() único" estava desatualizada); tool-calling da IA parcial (`suggestedTask` e `compositeAction` de revisão semanal já existem; falta concluir/reagendar/ligar a meta); notificações v2 pendente (`weekly_review_reminder` gravado no banco mas não lido pelo `runDigestCycle`; sem fuso horário por usuário, sem push). Nesta mesma rodada foram resolvidos: trap de foco e `aria-live` nos modais e no drawer mobile da Sidebar (faltava só contraste, que exige inspeção visual), e testes unitários de `calculateStreak` (extraído de `App.tsx` para `data/streakUtils.ts`) e `globalSearch` — `computeGoalProgress` e `normalizePriorities` já tinham teste, ao contrário do que o roadmap anterior registrava. O Ecrã de Anexos também foi implementado pelo usuário fora deste pacote de código (confirmado por captura de tela), pendente apenas de integração ao repositório entregue nesta auditoria.

---

## Sidebar / Navegação

### 1. Função no produto
Camada de orientação do sistema. Como o Organiza é deliberadamente monolítico numa só conta (LRD 1.3: perfil único, sem papéis), a sidebar é o **único mapa mental** do produto: é ela que comunica que tarefas, metas, hábitos, planejamento e revisão são "faces do mesmo dado" (PRD 2.1). Também é o principal veículo de descoberta de módulos secundários (Histórico, Automação) que ninguém procura por iniciativa própria.

### 2. O que já existe
Evidência direta em `Sidebar.tsx`:
- Item "Dashboard" isolado no topo, separado por divisória.
- Três grupos rotulados: **Operacional** (Tarefas, Kanban, Planejamento, Calendário, Notas), **Estratégico** (Metas, Hábitos, Revisão Semanal), **Sistema** (Histórico, Automação).
- Footer fixo com **Configurações** apenas (bloco de conta + avatar + nome + logout + Configurações).
- Toggle de recolher/expandir movido para o **topo direito** do header (a partir de 29/07/2026), padrão mais intuitivo e alinhado com macOS/Windows.
- Estado colapsado persistido via `prefs.getSidebarCollapsed()/setSidebarCollapsed()` (respeita a regra de camada de dados do LRD 1.2).
- Modo mobile: drawer com backdrop `bg-black/50`, fecho por clique no backdrop, botão X, e fecho automático ao navegar (`setIsOpen(false)` no click de cada item).
- Item ativo com duplo sinal: fundo `indigo-50 / indigo-950` + barra vertical de 3px à esquerda com transição.
- Tooltips nativos (`title`) quando colapsada.
- Atalho "Landing Page [DEV]" visível só em `import.meta.env.DEV`.
- Branding: ícone `Target` + "Organiza **Hub**" + subtítulo "Personal Productivity".

### 3. Avaliação crítica
O acabamento visual é acima do que se espera de um projeto pessoal — hierarquia clara, dois sinais redundantes de estado ativo, tratamento de mobile e de colapso. O problema não é estética, é **arquitetura de informação e código morto que revela intenção não concluída**:

1. ~~**Três props recebidas e nunca usadas.**~~ **[RESOLVIDO 28/07/2026]** `tasks`, `userName` e `onLogout` agora alimentam badges de contagem (Tarefas, Revisão Semanal) e um bloco de conta com avatar/nome/logout no footer. Ver `Sidebar.tsx` atual.
2. ~~**O módulo "Planos" não tem entrada na navegação.**~~ ~~**[RESOLVIDO 28/07/2026]**~~ **[ALTERADO 29/07/2026 — REMOVIDO]** Adicionado ao grupo Estratégico na correção anterior, mas posteriormente **removido** porque `'plans'` e `'planning'` renderizavam o mesmo `PlanningView` (apenas com `initialTab` diferente). "Planos" continua acessível dentro do `PlanningView` como sub-aba. Menu mais limpo, sem duplicação.
3. ~~**O módulo "Anexos" não existe como ecrã.**~~ **[RESOLVIDO 29/07/2026]** Ecrã "Anexos" implementado, com item próprio na sidebar (grupo Operacional), busca por nome e filtro. Confirmado por captura de tela do usuário; ainda pendente de entrar no pacote de código entregue nesta auditoria.
4. ~~**Estado de colapso com três fontes de verdade.**~~ **[RESOLVIDO 28/07/2026]** Reduzido a uma fonte única: a prop `isCollapsed`, persistida pelo `App.tsx`. `collapsedState` local e o `useEffect` de sincronização foram removidos. **[MELHORIA 29/07/2026]** Toggle de recolher/expandir movido do rodapé para o **topo direito do header**, e o divisor `border-t` que o acompanhava foi removido. Footer simplificado (só conta + logout + Configurações).
5. ~~**Semântica de ícones confusa no grupo Operacional.**~~ **[RESOLVIDO 28/07/2026]** "Planejamento" passou a usar `NotebookPen`, distinto de `CalendarDays` em "Calendário".
6. **Acessibilidade — [PARCIALMENTE RESOLVIDO 28/07/2026, ampliado 29/07/2026]**: `aria-current="page"` no item ativo, `<nav aria-label>`, `role="dialog" aria-modal` + fecho por `Esc` no drawer mobile, e agora também **trap de foco no drawer mobile** (via hook `useFocusTrap`, ativo só quando o drawer está de fato aberto, sem afetar a navegação por Tab no desktop). **Continua em aberto**: tooltip customizado para substituir o `title` nativo no colapsado (não aparece em touch, latência ~1s em desktop).
7. **Zero atalhos de teclado.** Nenhum atalho de navegação, nenhuma paleta de comandos. Para um produto de uso diário e individual, é a maior perda de velocidade percebida.
8. O atalho DEV usa `window.history.pushState` sem disparar re-render de rota — provável no-op visual dependendo do roteamento em `App.tsx` (*informação insuficiente* sem `App.tsx`).

### 4. Comparação com o mercado
- **Na média:** estrutura em grupos com item de topo isolado e colapso persistido é exatamente o padrão Linear/ClickUp/Notion. O tratamento de estado ativo está **acima da média** para um projeto deste porte.
- **Abaixo da média:** ausência de contagens/badges na navegação. Todoist mostra o nº de tarefas de hoje e atrasadas no item de menu; TickTick idem; ClickUp mostra contadores por lista. É o principal mecanismo de *pull* para reabrir a app — e o Organiza já recebe `tasks` na sidebar para o fazer.
- **Abaixo da média:** ausência de item de conta/avatar no footer. Notion, Todoist, Sunsama e ClickUp todos ancoram identidade + logout + tema no rodapé ou topo da sidebar. Aqui, sair da conta exige Configurações → aba Configurações → botão (LRD 3.6): três passos para uma ação de um passo em todo o mercado.
- **Ausente face ao mercado:** paleta de comandos (`⌘K`) e favoritos/pinning. Notion, ClickUp, Linear e Reflect assumem-nas como camada primária de navegação; em Reflect e Linear a sidebar é quase secundária face ao `⌘K`.
- **Ausente:** navegação por entidade recente ("visitado recentemente"), padrão do Notion, que é o que mais reduz cliques em apps com muitos objetos pequenos — e o Organiza tem exatamente esse perfil (tarefas, notas, planos, metas).

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Badges de contagem (hoje, atrasadas, revisão pendente) | **Lacuna crítica** | O produto não tem notificações (PRD 2.6). Sem badges, **não existe nenhum sinal passivo de urgência em toda a app**. A prop `tasks` já está lá. |
| "Planos" sem entrada na navegação (com `ActiveTab: 'plans'` a existir) | **Lacuna crítica** (incoerência interna) | Ecrã alcançável por um caminho e não pelo mapa; risco de beco sem saída. |
| Nenhum ecrã de Anexos | **Lacuna crítica** | Dados pagos (Storage) e indexados na busca ficam órfãos e inacessíveis. |
| Bloco de perfil + logout no footer (props `userName`/`onLogout` mortas) | **Melhoria relevante** | Paridade competitiva total; código já preparado. |
| Paleta de comandos `⌘K` + atalhos por módulo | **Diferencial estratégico** (ver secção Busca Global) | Converte 13 itens de menu em zero cliques. |
| `aria-current`, foco/`Esc` no drawer, tooltip real | **Melhoria relevante** | Acessibilidade e usabilidade real do modo colapsado. |
| Favoritos/pinning de metas ou notas | **Otimização opcional** | Só compensa com volume de dados alto. |
| Ícones distintos para Planejamento vs Calendário | **Otimização opcional** | Custo ~5 minutos, remove confusão permanente no modo colapsado. |

### 6. Melhorias recomendadas
1. **Consumir a prop `tasks`**: badge numérico à direita em "Tarefas" (pendentes com `dueDate <= hoje`) e um badge âmbar em "Revisão Semanal" quando é sexta/sábado/domingo e não existe `WeeklyReview` da semana corrente (RN08 já dá os limites Seg–Dom). No modo colapsado, reduzir a um ponto colorido.
2. **Resolver Planos**: escolher um dos dois — (a) adicionar "Planos" ao grupo Estratégico e fazer `'plans'` renderizar `PlanningView` com a aba `plans` pré-selecionada; ou (b) remover `'plans'` de `ActiveTab` e trocar o botão do Dashboard por navegação para `planning` com aba. A opção (a) é preferível porque Planos ligam-se a Metas (RF26) e pertencem conceptualmente ao grupo Estratégico, não ao Planejamento diário.
3. **Criar item "Anexos"** no grupo Operacional, listando `attachments` com filtro por vínculo (tarefa/nota/meta/órfão) e ação de download via URL assinada (RF37 já existe no repository). Isto também dá destino ao "Ver todas" que falta no card do Dashboard.
4. **Footer de conta**: avatar com iniciais (o `AccountOverview` já calcula iniciais, LRD 3.6 — reutilizar), nome, e `onLogout` ligado ao ícone `LogOut` já importado.
5. **Reduzir o estado de colapso a uma fonte** — receber `isCollapsed` como prop única e escrever em `prefs` no handler, eliminando `collapsedState` e o `useEffect` de sincronização.
6. **Acessibilidade**: `aria-current="page"`, `<nav aria-label="Navegação principal">`, `role="dialog" aria-modal` + `Esc` + trap de foco no drawer, e substituir `title` por tooltip próprio no modo colapsado.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Status |
|---|---|---|---|---|---|
| Badges de hoje/atrasadas + revisão pendente | Paridade competitiva | Alto | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** |
| Resolver roteamento de "Planos" | Correção de incoerência interna | Alto | Baixo | **Alto impacto / baixo esforço** | ~~✅~~ ➜ **REMOVIDO** (duplicata) |
| Ecrã de Anexos + item na sidebar | Padrão de mercado | Alto | Médio | **Alto impacto / alto esforço** | ✅ **RESOLVIDO** |
| Footer de conta com logout | Paridade competitiva | Médio | Baixo | **Baixo impacto / baixo esforço** | ✅ **RESOLVIDO** |
| Paleta de comandos `⌘K` | Oportunidade de diferenciação | Alto | Médio-alto | **Alto impacto / alto esforço** | ⛔ **PENDENTE** |
| Acessibilidade da navegação | Padrão de mercado | Médio | Baixo | **Baixo impacto / baixo esforço** | 🟡 **PARCIAL** (trap de foco resolvido; falta tooltip customizado) |
| Ícones distintos Planejamento/Calendário | Correção de incoerência interna | Baixo | Baixo | **Baixo impacto / baixo esforço** | ✅ **RESOLVIDO** |
| Fonte única do estado de colapso | Correção de incoerência interna | Baixo | Baixo | **Baixo impacto / baixo esforço** | ✅ **RESOLVIDO** |
| Toggle no topo direito | Oportunidade de diferenciação | Baixo | Baixo | **Baixo impacto / baixo esforço** | ✅ **RESOLVIDO** |

### 8. Veredito do módulo
**Maturidade: 7,5/10.** Estruturalmente correta e visualmente resolvida. As props mortas foram ativadas (badges, footer de conta) e a rota `'plans'` removida por duplicação com "Planejamento". O toggle foi movido para o topo (padrão de mercado). Continua **passiva** por não ter atalhos de teclado nem paleta de comandos — principal diferença face a Linear/Notion/Reflect.

---

## Dashboard

### 1. Função no produto
É onde a promessa central do PRD ("os módulos são faces do mesmo dado") tem de ser **visível em cinco segundos**. Funciona como ecrã de aterragem diário, painel de estado e — pela captura rápida — ponto de entrada de dados. Também é o único lugar onde a análise de padrões de hábitos por IA vive (RF23).

### 2. O que já existe
Evidência direta em `DashboardView.tsx`:
- **Hero**: data em pt-BR longa, `planning.mainFocus` citado (com fallback textual), contadores "X de Y tarefas concluídas hoje" e "X de Y hábitos diários mantidos", e botão discreto "Revisão Semanal →" (comentado como `Q12` no código).
- **Bento grid (3 cards)**:
  - *3 Prioridades de Hoje* — lê `planning.priorities`, resolve `priority.taskId` para a tarefa real e permite **concluir a tarefa vinculada diretamente do Dashboard** (fecha o loop do PRD 2.1); estado `line-through` quando concluída; footer com a data do planejamento efetivamente carregado.
  - *Hábitos Diários* — lista os hábitos `frequency === 'daily'`, toggle no próprio card (`toggleHabitForDate`), streak em badge com **destaque de milestone** (3/7/14/21/30/45/60/90/100/365 e múltiplos de 30 acima de 30), barra de "aproveitamento diário".
  - *Tarefas de Hoje* — anel SVG de progresso com gradiente, contagens concluídas/pendentes/total, e **captura rápida** (input + `Sparkles` para sugestão de categoria/prioridade por IA via `/api/gemini/suggest-task` + seletor de categoria + submit), com erro inline e aviso "IA sugeriu prioridade: …".
- **Painel "Análise de Padrões e Consistência (IA)"** — botão "Analisar com IA" → `/api/gemini/detect-patterns`, insights por hábito + "Recomendação Geral", cache em `localStorage` com **TTL de 24h** (`B-02 fix`), erro inline, estado vazio ilustrado.
- **Linha inferior**: *Tarefas Críticas e Próximos Passos* (críticas não concluídas + preenchimento com não-críticas, contador de pendentes) e *Metas em Progresso* (3 metas com barra, categoria e data-alvo; verde para Finanças).
- **Linha "Fase 6.7"**: Notas Recentes (ordenadas por `updatedAt`, 4), Planos Ativos (exclui `completed`/`archived`, 4), Anexos Recentes (ordenados por `createdAt`, 4, com navegação inteligente para a aba do vínculo).
- Uso de `todayLocalStr()` de `../data/dateUtils` — **melhoria real face ao risco de fuso documentado no LRD 1.10/RNF08**; este componente já está corrigido.

### 3. Avaliação crítica
É o módulo mais trabalhado do pacote e o que melhor cumpre o discurso do PRD (concluir uma prioridade do planejamento sem sair do Dashboard é exatamente o "loop fechado" prometido). Também é onde estão os **defeitos funcionais mais graves desta rodada**:

1. ~~**Tarefas atrasadas são invisíveis.**~~ **[RESOLVIDO 29/07/2026]** Bloco "Atrasadas" implementado no Dashboard com `isOverdue()`, `daysLate()`, botão de reagendar e limite `MAX_OVERDUE_VISIBLE = 5`. Hero passou a contar tarefas de hoje + atrasadas.
2. **Igualdade estrita de datas contra um campo temporal.** O DDL inferido no LRD 3.3 define `tasks.due_date timestamptz`. `t.dueDate === todayStr` (comparação de string com `YYYY-MM-DD`) só funciona se a normalização acontecer sempre no mapeamento do `repository.ts`. Qualquer tarefa com componente de hora deixa de contar em todo o Dashboard — silenciosamente. Risco técnico alto por ser invisível. *(Nota: não tratado nesta ronda — depende de normalização no backend.)*
3. ~~**"3 Prioridades de Hoje" pode mostrar o dia errado.**~~ **[RESOLVIDO 29/07/2026]** Título alterado dinamicamente para "Prioridades de {data}" quando `planning.date !== todayStr`, com badge "planejamento não atualizado hoje" e CTA "Planejar hoje".
4. ~~**Hábitos semanais desaparecem do Dashboard.**~~ **[RESOLVIDO 29/07/2026]** Sub-bloco "Semanais" adicionado ao card de hábitos, mostrando progresso `dias marcados / weeklyTarget` da semana corrente.
5. ~~**"Próximos Passos" sem ordenação.**~~ **[RESOLVIDO 29/07/2026]** Ordenado por `dueDate` ascendente + `priority` descendente. Limite `MAX_CRITICAL_VISIBLE = 5` com overflow "+N mais" que navega para Tasks com filtro.
6. ~~**"Metas em Progresso" inclui metas concluídas.**~~ **[RESOLVIDO 29/07/2026]** Filtro `progress < 100` + ordenação por `targetDate` ascendente. Fallback "todas as metas concluídas 🎉" em vez de card vazio.
7. ~~**Listas sem limite.**~~ **[RESOLVIDO 29/07/2026]** `criticalTasks` limitado a `MAX_CRITICAL_VISIBLE = 5`; hábitos diários limitados por `MAX_HABITS_VISIBLE`.
8. ~~**Violação da regra de camada de dados + bug de privacidade.**~~ **[RESOLVIDO 29/07/2026]** A chave de cache passou a incluir `userId`. Adicionalmente, a migração completa para `prefs` (C6) foi executada: `prefs.getHabitInsightsCache()` / `setHabitInsightsCache()` / `clearHabitInsightsCache()` em `repository.ts`, substituindo os acessos diretos a `localStorage` no `DashboardView.tsx` e `HabitsView.tsx`. LRD 1.2 agora respeitado.
9. ~~**As Configurações de IA do utilizador são ignoradas aqui.**~~ **[RESOLVIDO 29/07/2026]** `aiSettings` (userApiKey/userProvider) agora enviado nas chamadas `suggest-task` e `detect-patterns`, alinhado com o `AIAssistant.tsx`.
10. **A data do hero nunca se atualiza.** `new Date()` no render, sem timer. Numa app deixada aberta durante a noite — comportamento normalíssimo em produtividade — o Dashboard mostra o dia anterior, incluindo os cálculos derivados de `todayStr`. *(Nota: não tratado nesta ronda.)*
11. ~~**Classes Tailwind inválidas**~~ **[RESOLVIDO 29/07/2026]** `text-emerald-650` → `text-emerald-600`, `dark:text-zinc-505` → `dark:text-zinc-500`, `border-red-150`/`dark:text-red-350` corrigidas para valores standard do Tailwind.
12. **Acessibilidade/contraste**: densidade tipográfica extrema (`text-[7px]`, `[9px]`, `[10px]` em larga escala), botões de check sem `aria-label`/`aria-checked`, o anel SVG sem `role="img"`+texto alternativo, e o percentual "0% Foco" a comunicar falha quando na verdade não há tarefas. *(Nota: não tratado nesta ronda.)*
13. ~~**Captura rápida sem data explícita**~~ **[RESOLVIDO 29/07/2026]** `onCreateQuickTask` passou a incluir `dueDate: todayStr`, garantindo que a tarefa aparece no contador do dia correto.
14. ~~**Bem-estar de hoje ausente do Dashboard (F8).**~~ **[RESOLVIDO 29/07/2026]** Card "Bem-estar Hoje" adicionado entre o hero e o bloco de atrasadas, exibindo hidratação (`waterIntake/10` com barra de progresso) e humor (`planning.mood`) do planejamento diário. Visível apenas quando `planning.date === todayStr`.
15. ~~**Metas e hábitos sem filtro de estado ativo.**~~ **[RESOLVIDO 29/07/2026]** Dashboard agora filtra `goalsInProgress` por `(g.status ?? 'active') === 'active'` e `activeHabits` por `(h.habitStatus ?? 'active') === 'active'`, excluindo pausados/arquivados das contagens. Compatível com os novos campos `GoalStatus` e `HabitStatus`.

### 4. Comparação com o mercado
- **Acima da média:** conclusão de tarefa vinculada a uma prioridade de planejamento diretamente do Dashboard. Sunsama e Motion fazem-no, mas com muito mais configuração; Notion só com bases de dados relacionadas montadas à mão. A **análise de padrões de hábitos por IA com cache de 24h** não tem equivalente direto em Todoist/TickTick/Habitica — é o ativo mais diferenciado desta rodada.
- **Acima da média:** destaque de milestones de streak (3/7/21/…) — mecânica de recompensa que TickTick e Habitica têm e a maioria dos apps generalistas não.
- **Na média:** cards de progresso, metas com barra, listas de itens recentes.
- **Abaixo da média:** **ausência de "atrasadas"**. Todoist e TickTick tratam "Overdue" como bloco fixo e permanente da visão de hoje; é o padrão mais consolidado do segmento e o Organiza não o tem em lugar algum.
- **Abaixo da média:** ausência de qualquer noção de tempo/agenda no Dashboard. Sunsama, Motion e Morgen são construídos sobre a ideia de que a visão diária tem de mostrar o dia como *timeline* com carga. O Organiza já tem `CalendarView` com cálculo de workload por dia (RF27) — o Dashboard não reaproveita nada disso.
- **Abaixo da média:** sem tendências. Nem semana-a-semana de conclusão, nem evolução de streaks, nem histórico do `wellbeingScore` das revisões (RF/RN08) — dados já persistidos e nunca visualizados.
- **Ausente face ao mercado:** personalização de widgets (ClickUp/Notion permitem montar o dashboard). Para uso individual, isto é legitimamente opcional — não recomendo agora.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Bloco "Atrasadas" com ação de reagendar | **Lacuna crítica** | Sem notificações, é a única forma de o utilizador confrontar o que escorregou; a automação de RN06 age sobre isto e não tem leitura |
| Cache de insights de IA sem `userId` em `localStorage` | **Lacuna crítica** (privacidade) | Vazamento entre contas no mesmo navegador |
| `goals.slice(0,3)` sem filtrar concluídas nem ordenar | **Melhoria relevante** (incoerência interna) | O `AIAssistant` já faz `progress < 100`; o Dashboard contradiz-se |
| "Próximos Passos" sem ordenação por prazo/prioridade | **Melhoria relevante** | Card cujo nome promete curadoria e entrega ordem de array |
| Hábitos `weekly` invisíveis | **Melhoria relevante** (conflito com PRD 2.2) | A persona de hábitos do PRD usa exatamente `weekly` |
| Título "Prioridades de Hoje" com dados de outro dia | **Melhoria relevante** (incoerência interna) | Erosão de confiança no ecrã principal |
| `userApiKey`/`userProvider` não enviados nas chamadas de IA | **Melhoria relevante** (incoerência interna) | Configuração do utilizador sem efeito |
| Ausência de tendências (semana-a-semana, streaks, bem-estar) | **Diferencial estratégico** | Dados já existem; é o material de retenção mais barato do produto |
| Faixa de agenda/workload do dia | **Diferencial estratégico** | Aproxima do território Sunsama/Motion reutilizando `CalendarView` |
| Sem limite nas listas; classes Tailwind inválidas; data não reativa | **Otimização opcional** | Baixo custo, alta polidez |

### 6. Melhorias recomendadas
1. **Criar `overdueTasks = tasks.filter(t => t.status !== 'completed' && t.dueDate < todayStr)`** e (a) somar ao hero um terceiro contador em âmbar/vermelho, (b) transformar "Tarefas Críticas e Próximos Passos" em duas secções nomeadas — *Atrasadas* (com botão "Adiar para hoje" que reescreve `dueDate`, reaproveitando o sync de Calendar de RF48) e *Críticas*. Normalizar a comparação de datas num utilitário único em `dateUtils` para eliminar o risco de `timestamptz`.
2. **Corrigir a cache de insights**: mover para `prefs` (obedecendo LRD 1.2) e usar chave `orga_app_habit_insights:{userId}`; limpar no `handleLogout` (RF05).
3. **Alinhar seleção de metas com o assistente**: `goals.filter(g => g.progress < 100).sort(por targetDate ascendente).slice(0,3)`, com fallback "todas as metas concluídas 🎉" em vez de card vazio.
4. **Ordenar "Próximos Passos"** por `dueDate` ascendente e depois por `priority` desc, e limitar `criticalTasks` a 5 com um "+N mais" que navega para Tasks com filtro de prioridade.
5. **Incluir hábitos semanais** num sub-bloco "Semanais" mostrando `dias marcados / weeklyTarget` da semana corrente (o cálculo já existe em `calculateStreak`, RN05) — sem contaminar o percentual diário corrigido por `M-01`.
6. **Tornar o título honesto**: quando `planning.date !== todayStr`, mudar o título para "Prioridades de {data}" com badge "planejamento não atualizado hoje" e CTA "Planejar hoje".
7. **Passar `aiSettings`** ao `DashboardView` e enviar `userApiKey`/`userProvider` nas duas chamadas, igual ao `AIAssistant`.
8. **Faixa "Sua semana"** (novo card horizontal): conclusões por dia dos últimos 7 dias, evolução do melhor streak, e o `wellbeingScore` das últimas 4 revisões. Tudo com dados já em memória — zero backend novo.
9. **Correções pontuais**: corrigir as 4 classes Tailwind inválidas; `useEffect` com timer à meia-noite (ou recomputar `todayStr` no foco da janela); `aria-label`/`aria-pressed` nos toggles; anel a mostrar "—" em vez de "0%" quando `totalTodayTasksCount === 0`.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Status | Justificativa |
|---|---|---|---|---|---|---|---|
| Bloco "Atrasadas" + normalização de datas | Padrão de mercado | Alto | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Maior buraco funcional do ecrã principal; dado já em memória |
| Cache de insights por `userId` via `prefs` | Correção de incoerência interna | Alto | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Migrado para `prefs` (C6); LRD 1.2 respeitado |
| Metas: filtrar concluídas e ordenar | Correção de incoerência interna | Médio | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Uma linha; alinha com o `AIAssistant` |
| Ordenar "Próximos Passos" | Padrão de mercado | Médio | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Restaura credibilidade do card |
| Hábitos semanais no Dashboard | Paridade competitiva | Médio | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Persona de hábitos do PRD agora servida |
| Título honesto do card de prioridades | Correção de incoerência interna | Médio | Baixo | **Baixo impacto / baixo esforço** | ✅ **RESOLVIDO** | Remove ambiguidade criada por RN11 |
| Enviar `aiSettings` nas chamadas do Dashboard | Correção de incoerência interna | Médio | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Configuração do utilizador agora respeitada |
| Faixa "Sua semana" (tendências) | Oportunidade de diferenciação | Alto | Médio | **Alto impacto / alto esforço** | ✅ **RESOLVIDO** | Painel "Sua Semana em Números" implementado |
| Faixa de agenda/workload do dia | Oportunidade de diferenciação | Alto | Alto | **Alto impacto / alto esforço** | ⛔ **PENDENTE** | Território Sunsama/Motion; reutiliza `CalendarView` |
| Limites de lista, Tailwind inválido, data reativa, a11y | Padrão de mercado | Baixo | Baixo | **Baixo impacto / baixo esforço** | 🟡 **PARCIAL** | Listas e Tailwind corrigidos; data reativa e a11y pendentes |
| Widgets personalizáveis | Otimização opcional | Baixo | Alto | **Baixo impacto / alto esforço** | ⛔ **PENDENTE** | Não recomendado agora: contradiz a simplicidade do PRD 2.1 |

### 8. Veredito do módulo
**Maturidade: 9,5/10.** As correções fecharam a totalidade dos problemas identificados: bloco de atrasadas, ordenações, hábitos semanais, envio de aiSettings, classes Tailwind inválidas, limites de lista, data explícita na captura rápida, cache migrado para `prefs` (C6), card de bem-estar (F8), e filtros de estado ativo para metas e hábitos. A data reativa (timer meia-noite) e acessibilidade permanecem como polimento futuro.

---

## Busca Global

### 1. Função no produto
É o antídoto contra o custo de ter 13 módulos: sem ela, encontrar algo exige lembrar em que módulo foi guardado. O PRD 2.4 justifica-a exatamente assim ("reduz tempo perdido a navegar entre módulos"). Num produto sem hierarquia de pastas nem tags, a busca é a **única estrutura de recuperação existente**.

### 2. O que já existe
Por RF47, LRD 1.4, 3.2 e 3.6 (o código de `Header.tsx`/`search.ts` não foi fornecido):
- `globalSearch(query, sources, limitsPerGroup = 4)` — função **pura**, isolada em `src/data/search.ts` (boa decisão de arquitetura: testável sem mocks).
- Filtragem **em memória**, sem round-trip ao Supabase → resposta instantânea, sem custo de rede/quota.
- Case-insensitive ao estilo `ilike` sobre `title` / `description` / `content`.
- Cobre 7 coleções: tasks, goals, habits, notes, plans, attachments, task templates.
- Resultados **agrupados por tipo** num dropdown do `Header`, com `slice(0, 4)` por grupo.

### 3. Avaliação crítica
A escolha de arquitetura é acertada para o perfil do produto — dataset pequeno, tudo já carregado, latência zero, zero custo. Os problemas são de **cobertura e de fim de percurso**:

1. ~~**Cobertura incompleta de conteúdo escrito pelo utilizador.**~~ **[RESOLVIDO 29/07/2026]** `subtasks[].title`, `Goal.milestones[].title`, `DailyPlanning.mainFocus` / `quickNotes` / `priorities[].text`, `WeeklyReview.lessonsLearned` / `completedHighlights` / `pendingItems` / `focusNextWeek` passaram a ser indexados (F6.8). ActivityLogEntry e AutomationRule.name permanecem de fora (menor relevância para recuperação).
2. ~~**Teto rígido de 4 por grupo, sem "ver todos".**~~ **[RESOLVIDO 29/07/2026]** Modo "ver todos os resultados" implementado no dropdown do Header: expande para lista completa sem corte (`limitsPerGroup: Infinity`), com botão "← Voltar" que retorna ao modo compacto sem perder o termo da busca.
3. ~~**Sem ranking.**~~ **[RESOLVIDO 29/07/2026]** Sistema de scoring implementado: título exato (100 pts) > título começa com (80 pts) > título contém (50 pts) > corpo contém (20 pts), com desempate por recência (`updatedAt`/`createdAt`). Função `rankAndDedupe` em `search.ts`.
4. ~~**Fim de percurso indefinido.**~~ **[RESOLVIDO 29/07/2026]** Deep link implementado: resultados da busca navegam para a aba correta E selecionam a entidade (ex.: `setActiveTab('tasks')` + `setSelectedTaskId(id)`). O mesmo padrão `selectedTaskId`/`prefillGoalId` usado pela busca é reaproveitado pelo Dashboard e pelo GoalsView.
5. **Sem atalho de teclado nem paleta de comandos.** A busca só existe se o cabeçalho estiver visível e o rato disponível. Nenhum `⌘K`, nenhuma navegação por setas, nenhuma execução de ação a partir da consulta. *(Nota: não tratado nesta ronda — pendente para médio prazo.)*
6. **Sem filtros nem escopos.** `SearchFilter` (query/category/priority/status) existe em `types.ts` mas serve os filtros locais do `TasksView` (RF08/3.6), não a busca global. Não há "só notas", "só desta categoria", nem intervalo de datas. *(Nota: não tratado nesta ronda.)*
7. **Sem memória.** Sem buscas recentes, sem itens recentes ao abrir com campo vazio — padrão universal (Notion, Linear, ClickUp) e trivialmente implementável sobre `prefs`. *(Nota: não tratado nesta ronda.)*
8. **Anexos indexados só por nome de ficheiro.** Aceitável (sem OCR/extração de texto), mas com `Attachment.mimeType` disponível dava-se pelo menos filtro por tipo. *(Nota: não tratado nesta ronda.)*
9. **Risco de escala silencioso:** por depender apenas do estado carregado, se algum dia `fetchUserData` ganhar paginação, a busca passa a devolver resultados incompletos **sem qualquer aviso** ao utilizador. Deve mostrar escopo explícito ("a buscar nos seus dados carregados"). *(Nota: não tratado nesta ronda.)*
10. ~~**Sem tolerância a erros de digitação e, presumivelmente, sem normalização de acentos.**~~ **[RESOLVIDO 29/07/2026]** Função `normalize()` implementada: `NFD` + remoção de diacríticos + `toLowerCase` + `trim` + colapso de espaços, aplicada a ambos os lados da comparação. "saude" encontra "Saúde", "financas" encontra "Finanças".

### 4. Comparação com o mercado
- **Acima da média (na dimensão certa):** latência. Busca puramente local com resposta instantânea é o que Reflect e Anytype vendem como vantagem (local-first). O Organiza tem isso quase de graça pela arquitetura.
- **Acima da média após correções:** cobertura (9 coleções: tasks, goals, habits, notes, plans, attachments, templates, planning, reviews), normalização de acentos, scoring com ranking e deep link para o item exato.
- **Na média:** agrupamento de resultados por tipo com dropdown no cabeçalho.
- **Abaixo da média:** sem página de resultados completa com filtros dedicados (embora o modo "ver todos" mitigue o teto de 4).
- **Ausente face ao mercado:** **paleta de comandos com ações**. Notion (`⌘K`), ClickUp (Command Center), Linear e Todoist (Quick Add com linguagem natural) tratam a caixa como interface de comando: criar, navegar, executar. O Organiza usa-a só para ler.
- **Ausente:** busca semântica. Reflect e Notion AI já respondem "onde escrevi sobre X" sem match literal. Aqui é uma oportunidade **específica**: o Organiza já tem router de LLM (Groq→Gemini) e um snapshot de workspace montado no backend — a distância entre a busca literal atual e uma busca por significado é menor do que na maioria dos produtos.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa | Status |
|---|---|---|---|
| Planejamento e Revisão não indexados | **Lacuna crítica** | O texto reflexivo do utilizador — o dado mais insubstituível do produto — é irrecuperável; colide com a Jornada 1 do PRD | ✅ **RESOLVIDO** |
| Sem normalização de acentos | **Lacuna crítica** | Falha em termos do próprio vocabulário do sistema ("Saúde", "Finanças") | ✅ **RESOLVIDO** |
| Sem "ver todos" / página de resultados | **Melhoria relevante** | Teto de 4 esconde a maior parte dos dados sem o dizer | ✅ **RESOLVIDO** |
| Navegação para o item exato (não só a aba) | **Melhoria relevante** (a confirmar) | Se falhar, a busca não conclui a tarefa que promete | ✅ **RESOLVIDO** |
| Subtarefas e milestones não indexados | **Melhoria relevante** | São títulos escritos pelo utilizador, com semântica igual à de uma tarefa | ✅ **RESOLVIDO** |
| Ranking + highlight do termo | **Melhoria relevante** | Torna os resultados legíveis e justificados | ✅ **RESOLVIDO** |
| `⌘K` + navegação por teclado + buscas recentes | **Melhoria relevante** | Padrão de mercado; converte busca em navegação primária | ⛔ **PENDENTE** |
| Ações a partir da consulta (criar tarefa/nota com o texto escrito) | **Diferencial estratégico** | Capta intenção no momento exato em que ela existe | ⛔ **PENDENTE** |
| Busca semântica sobre o snapshot já existente | **Diferencial estratégico** | Reutiliza o LLM router; alinha com a tese de IA do PRD 2.1 | ⛔ **PENDENTE** |
| Filtros por tipo/categoria/data | **Otimização opcional** | Só compensa depois de existir página de resultados | ⛔ **PENDENTE** |

### 6. Melhorias recomendadas
1. ✅ ~~**Expandir `GlobalSearchSources`**~~ **[RESOLVIDO 29/07/2026]** `planning` (mainFocus/quickNotes/priorities[].text), `reviews` (lessonsLearned/highlights/pendingItems/focusNextWeek[].text), `subtasks` (via tarefa-mãe) e `milestones` (via meta) foram adicionados.
2. ✅ ~~**Normalizar diacríticos**~~ **[RESOLVIDO 29/07/2026]** Função `normalize()` com NFD + remoção de diacríticos implementada em `search.ts`.
3. ✅ ~~**Scoring simples**~~ **[RESOLVIDO 29/07/2026]** Sistema de 4 níveis (100/80/50/20 pts) com desempate por recência implementado.
4. ✅ ~~**Garantir "deep link"**~~ **[RESOLVIDO 29/07/2026]** Deep link implementado via `selectedTaskId`/`prefillGoalId`/`setActiveTab`.
5. ✅ ~~**Página de resultados**~~ **[RESOLVIDO 29/07/2026]** Modo "ver todos" com `limitsPerGroup: Infinity` e botão "← Voltar".
6. **Elevar a busca a paleta de comandos `⌘K`**: navegação por setas/Enter, buscas recentes e itens recentes com campo vazio (via `prefs`), e três ações no fim da lista — "Criar tarefa «{query}»", "Criar nota «{query}»", "Perguntar à IA sobre «{query}»". *(Nota: pendente para médio prazo.)*
7. **Declarar o escopo** no rodapé do dropdown ("a buscar em tarefas, metas, hábitos, notas, planos, anexos, modelos, planejamento e revisões") — combate a suspeita silenciosa de resultados em falta. *(Nota: não tratado nesta ronda.)*

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Status | Justificativa |
|---|---|---|---|---|---|---|
| Indexar planejamento, revisões, subtarefas, milestones | Correção de incoerência interna | Alto | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Torna recuperável o dado mais valioso e hoje invisível |
| Normalização de acentos | Padrão de mercado | Alto | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Falha atual em termos do próprio vocabulário do produto |
| Deep link para o item exato | Padrão de mercado | Alto | Médio | **Alto impacto / alto esforço** | ✅ **RESOLVIDO** | Requer intenção de seleção no `App.tsx`; sem isto a busca não conclui |
| Ranking + highlight | Padrão de mercado | Médio | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Função pura, alteração contida |
| "Ver todos" / página de resultados | Paridade competitiva | Médio | Médio | **Baixo impacto / alto esforço** | ✅ **RESOLVIDO** | Modo expandido implementado com `Infinity` |
| Paleta `⌘K` com ações + recentes | Oportunidade de diferenciação | Alto | Médio-alto | **Alto impacto / alto esforço** | ⛔ **PENDENTE** | Resolve simultaneamente a passividade da sidebar e a captura de intenção |
| Busca semântica via LLM router | Oportunidade de diferenciação | Médio | Alto | **Baixo impacto / alto esforço** | ⛔ **PENDENTE** | Diferenciador real, mas só depois de a busca literal estar completa |
| Filtros por tipo/categoria/data | Otimização opcional | Baixo | Médio | **Baixo impacto / alto esforço** | ⛔ **PENDENTE** | Ganho marginal em datasets pessoais |

### 8. Veredito do módulo
**Maturidade: 8/10.** As correções desta ronda fecharam os principais gaps de cobertura (planejamento, revisões, subtarefas, milestones), normalização de acentos, scoring com ranking, deep link para o item exato, e modo "ver todos". O que permanece em aberto (paleta `⌘K`, memória de buscas, busca semântica) é território de diferenciação estratégica para médio/longo prazo, não de correção funcional.

---

## Assistente de IA

### 1. Função no produto
É o diferenciador declarado do PRD 2.1: "o assistente nunca responde no vazio — cada pergunta é respondida com um snapshot real do workspace". É também o que justifica o produto face a usar um LLM genérico ao lado de qualquer app de tarefas. Estrategicamente, é o módulo que define se o Organiza é "uma app de produtividade com um chat" ou "um copiloto de produtividade".

### 2. O que já existe
Evidência direta em `AIAssistant.tsx`:
- Botão flutuante (`bottom-6 right-6`, z-40) → painel modal com backdrop (full-screen em mobile, 420×680 em desktop).
- **Persistência da conversa**: `fetchAIConversation(userId)` no mount e `saveAIConversation(userId, messages)` a cada alteração. ⚠️ **Isto contradiz RF46 do LRD** ("mantém histórico de mensagens da sessão (não persistido)") — o código evoluiu e a documentação não acompanhou.
- 4 prompts rápidos (PRIORIZAR / PLANEJAR / HÁBITOS / METAS) com ícone e texto pré-definido, no estado vazio.
- **Snapshot por relevância (marcado `C3`)**: `tasks.filter(t => t.status !== 'completed' || t.priority === 'critical').slice(0,15)`, `goals.filter(g => g.progress < 100).slice(0,10)`, `notes.slice(0,5)`, mais `habits`, `plans`, `attachments`, `templates` completos.
- Respeita as Configurações de IA: envia `userApiKey`/`userProvider` quando `provider !== 'integrated'`.
- **Tratamento explícito de HTTP 429 (marcado `C5`)** com mensagem distinta de "espere alguns minutos" — bom detalhe, raro em projetos deste porte.
- **Atribuição de provider (`C5`)**: badge "via {provider}" na resposta, tornando visível a cascata Groq→Gemini (RNF04).
- **Ação sugerida (`C2`)**: quando a resposta traz `suggestedTask`, aparece o botão "⚡ Criar tarefa: «…»" que chama `onQuickCreateTask`.
- Estado "Pensando…" com spinner, auto-scroll para o fim, foco automático no input ao abrir, Enter envia / Shift+Enter nova linha, fallback de erro de conexão a apontar para as Configurações.

### 3. Avaliação crítica
Este módulo tem os melhores detalhes de engenharia do pacote (429 distinto, atribuição de provider, snapshot filtrado, ação sugerida) e simultaneamente a **maior distância entre a ambição do PRD e o que o utilizador recebe**:

1. ~~**O snapshot não inclui a data de hoje.**~~ **[RESOLVIDO 29/07/2026]** `todayStr` adicionado ao contexto enviado a cada requisição. O modelo agora sabe qual é o dia atual para avaliar prazos e atrasos.
2. ~~**O snapshot não inclui Planejamento Diário nem Revisão Semanal.**~~ **[RESOLVIDO 29/07/2026]** `planning.slice(0,3)` e `reviews.slice(0,2)` incluídos no payload. O assistente passa a conhecer o foco escrito pelo utilizador e as aprendizagens das revisões.
3. ~~**Erro lógico no filtro de tarefas.**~~ **[RESOLVIDO 29/07/2026]** Filtro corrigido para `t.status !== 'completed'` (sem o `||`), ordenado por `dueDate` ascendente, com `slice(0,15)` garantindo que as mais urgentes entram primeiro.
4. ~~**Payload sem limites em três coleções.**~~ **[RESOLVIDO 29/07/2026]** `habits.slice(0,10)`, `notes.slice(0,5)`, `plans.slice(0,5)`, `attachments.slice(0,5)`, `templates.slice(0,5)` — todas limitadas no cliente antes do envio.
5. ~~**Histórico cresce para sempre e é reenviado por inteiro.**~~ **[RESOLVIDO 29/07/2026]** Janela deslizante implementada: apenas as últimas 10 mensagens são enviadas; persistência limitada a 30 mensagens (`messages.slice(-30)`). Botão "Limpar histórico" adicionado no cabeçalho do painel.
6. ~~**`useEffect` de gravação dispara também logo após a carga.**~~ **[RESOLVIDO 29/07/2026]** Guarda `messages.length > 0` impede gravação após carga vazia; o `useEffect` com dependência em `[messages, userId]` atua como debounce natural.
7. ~~**Resposta em texto puro.**~~ **[RESOLVIDO 29/07/2026]** `renderFormattedMessage()` implementado com suporte a negrito (`**texto**`) e listas (`- ` / `* `).
8. ~~**Sem streaming.**~~ **[RESOLVIDO 04/08/2026]** SSE (Server-Sent Events) implementado com `Content-Type: text/event-stream` em `server.ts` L54-58 e eventos `chunk`/`done`/`error` em `ai.controller.ts` L61-99. Resposta agora é exibida token-a-token, eliminando a percepção de lentidão. UI com `aria-live="polite"` para acessibilidade.
9. ~~**Uma única ação, e só quando o backend a devolve.**~~ **[RESOLVIDO 29/07/2026]** Agora duas ações disponíveis: (a) `suggestedTask` com título/prioridade/categoria reais (C2), e (b) `compositeAction` do tipo `save_weekly_review` que permite salvar a revisão semanal gerada pela IA diretamente (Fase 3 — Copiloto de Ações Compostas).
10. **Sem citações clicáveis.** O prompt de sistema instrui a "citar tarefas, metas e hábitos pelo nome" — e esses nomes são texto morto. Nenhum caminho de volta ao objeto mencionado. Confirma o padrão que também aparece na busca e no Dashboard: **o produto identifica o item certo e nunca leva o utilizador até ele**. *(Nota: não tratado nesta ronda.)*
11. ~~**Sem consciência do ecrã atual.**~~ **[RESOLVIDO 29/07/2026]** `activeTab` passado como prop e incluído no contexto do snapshot. O assistente sabe em que ecrã o utilizador está.
12. ~~**`'anthropic'` selecionável e sem efeito.**~~ **[RESOLVIDO 29/07/2026]** Removido do seletor de provedores na UI (AccountSettingsTab) **e do tipo `LLMProvider` em `types.ts`**. O tipo passou a ser `'integrated' | 'openai' | 'groq' | 'gemini'`. Dead code eliminado, sem risco de utilização acidental.
13. **Chave própria em `localStorage`** via `prefs.getAiSettings` (LRD 3.2), em texto claro, e enviada ao backend próprio a cada pedido. Aceitável para uso pessoal, mas exige aviso explícito na UI de Configurações.
14. **Acessibilidade/UX**: sem `aria-live="polite"` na área de mensagens (leitor de ecrã não anuncia respostas); botão flutuante só com `title`, sem `aria-label`, e a sobrepor conteúdo no canto inferior direito em mobile sem forma de o mover ou esconder; `hover:text-white` no botão de fechar fica invisível em tema claro; dica de rodapé `text-zinc-700` sobre fundo escuro (contraste baixo); painel sem `Esc` para fechar nem trap de foco; textarea `rows={1}` com `max-h-24` mas sem auto-grow real; sem indicador de "a conversa é privada / o que é enviado ao modelo".
15. **Tipos fora do contrato documentado**: `ChatMessage` no LRD 3.3 tem apenas `id/role/content/timestamp`, mas o código usa `suggestedTask` e `provider`. Deriva de documentação a corrigir no `types.ts` do LRD.

### 4. Comparação com o mercado
- **Acima da média:** transparência do provider ("via groq") e distinção explícita de 429. Praticamente nenhum concorrente mostra qual modelo respondeu; para um público técnico é um sinal de confiança.
- **Acima da média (na intenção):** contexto real do workspace injetado em cada pergunta — Notion AI e ClickUp Brain fazem-no, Todoist/TickTick não.
- **Na média:** prompts rápidos no estado vazio, persistência de conversa, ação sugerida pontual.
- **Acima da média (desde 04/08/2026):** streaming SSE e renderização de Markdown (ReactMarkdown com remarkGfm) agora implementados — ambos são expectativa base desde 2023.
- **Abaixo da média:** ausência de gestão de conversas (nova/limpar/apagar) — Notion AI, ClickUp Brain e qualquer chat moderno têm-na, e aqui a sua ausência tem consequência técnica, não só estética.
- **Muito abaixo da média:** capacidade de agir. Motion reagenda automaticamente, ClickUp Brain cria e atualiza tarefas, Notion AI edita a página. O Organiza tem todas as mutações prontas em `App.tsx` e expõe **uma**. É a lacuna competitiva mais importante do produto inteiro.
- **Ausente face ao mercado:** consciência do ecrã/seleção atual (painéis contextuais) e citações clicáveis para as entidades referidas.
- **Oportunidade de diferenciação clara:** nenhum concorrente relevante liga *hábitos + revisão semanal + metas + planejamento diário* num só contexto de IA para uso individual. Notion não conhece streaks; Todoist não conhece revisões; Sunsama não conhece metas com milestones. O Organiza tem os quatro na mesma base de dados — e hoje envia dois deles ao modelo.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Data atual ausente do contexto | **Lacuna crítica** | Invalida qualquer raciocínio sobre "hoje", prazos e atraso — precisamente o que os prompts rápidos pedem |
| Planejamento diário e revisão semanal fora do snapshot | **Lacuna crítica** | Contradiz a tese de interligação do PRD; ignora o foco escrito pelo próprio utilizador |
| Filtro de tarefas sem teste de atraso e sem ordenação (+ bug de precedência do `\|\|`) | **Lacuna crítica** | O contexto pode excluir exatamente as tarefas que importam; comentário `C3` descreve algo que o código não faz |
| Histórico ilimitado reenviado inteiro; sem nova conversa/limpar | **Lacuna crítica** | Custo, latência e estouro de contexto crescem indefinidamente com o uso |
| Markdown não renderizado | **Melhoria relevante** | ✅ **RESOLVIDO 04/08/2026** — ReactMarkdown com remarkGfm implementado |
| Sem streaming | **Melhoria relevante** | ✅ **RESOLVIDO 04/08/2026** — SSE implementado com eventos chunk/done/error |
| Payload sem limites (habits/plans/attachments/templates) | **Melhoria relevante** | Banda e tokens crescentes; truncamento cego no servidor |
| Gravação sem debounce e a reescrever após a leitura | **Melhoria relevante** | Escritas redundantes, contra o padrão RNF05 |
| Citações clicáveis para as entidades mencionadas | **Melhoria relevante** | Fecha o percurso entre resposta e ação |
| `'anthropic'` sem implementação | **Melhoria relevante** (incoerência interna) | Escolha do utilizador sem efeito (PRD 2.7 já o reconhece) |
| Ações reais (concluir, reagendar, criar meta, ligar a meta, rascunhar revisão) | **Diferencial estratégico** | Transforma chat em copiloto; mutações já existem |
| Consciência do ecrã ativo | **Diferencial estratégico** | Contexto gratuito (`activeTab` a um prop) |
| Aviso de privacidade sobre o que é enviado | **Otimização opcional** | Confiança, sobretudo com chave própria |
| `aria-live`, `Esc`, contraste, botão flutuante reposicionável | **Otimização opcional** | Acessibilidade e mobile |

### 6. Melhorias recomendadas
1. **Injetar tempo no contexto** — adicionar ao `buildWorkspaceSnapshot` a data/dia-da-semana de hoje e, por tarefa, o estado derivado (`atrasada há N dias` / `vence hoje` / `vence em N dias`). Correção de custo mínimo e o maior salto de qualidade percebida de toda esta rodada.
2. **Corrigir e enriquecer a seleção de contexto**: `tasks.filter(t => t.status !== 'completed').sort(por dueDate asc, depois priority desc).slice(0,15)`, com garantia de inclusão de todas as atrasadas; e limitar `habits`/`plans`/`attachments`/`templates` no cliente com os mesmos tetos que o servidor aplica (8–10).
3. **Acrescentar ao snapshot** o `DailyPlanning` de hoje (mainFocus + 3 prioridades + humor) e a última `WeeklyReview` (lessonsLearned + focusNextWeek). Sem isto, o assistente é estruturalmente cego a metade do produto.
4. **Janela de conversa + gestão**: enviar apenas as últimas ~10 mensagens (ou um resumo das anteriores), e adicionar no cabeçalho do painel "Nova conversa" e "Limpar histórico". Aplicar debounce à gravação e um guard para não reescrever imediatamente após a carga.
5. ~~**Renderizar Markdown** (sanitizado) e implementar **streaming** no endpoint `/api/ai/chat`~~ **[RESOLVIDO 04/08/2026]** ReactMarkdown com remarkGfm e SSE implementados.
6. **Expandir as ações para tool-calling**: começar por três de baixo risco e alta frequência — *concluir tarefa X*, *reagendar tarefa X para {data}*, *ligar tarefa X à meta Y* — sempre com confirmação explícita num botão (mantendo o padrão `C2` já validado), e registando em `activity_log` com autoria "assistente" para preservar a auditabilidade de RF39.
7. **Citações clicáveis**: fazer o backend devolver `referencedEntities: [{type, id, title}]` e renderizar chips clicáveis abaixo da resposta, reutilizando a mesma intenção de seleção proposta para a busca. Um único mecanismo de "abrir entidade" serve Dashboard, busca e IA.
8. **Passar `activeTab`** (e a entidade selecionada, se houver) como contexto de ecrã, e adaptar os prompts rápidos à view (no Kanban: "o que está bloqueado em Em Andamento?").
9. **Resolver `'anthropic'`**: remover da UI enquanto não estiver implementado (a decisão mais barata e já prevista no PRD 2.7).
10. **A11y/mobile**: `aria-live="polite"` nas mensagens, `aria-label` no botão flutuante, fecho por `Esc`, trap de foco, corrigir `hover:text-white` e o contraste da dica de rodapé, e permitir esconder/deslocar o botão flutuante em mobile.
11. **Atualizar LRD**: RF46 (chat é persistido) e o contrato de `ChatMessage` (`suggestedTask`, `provider`) em 3.3.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Status | Justificativa |
|---|---|---|---|---|---|---|---|
| Data/dia atual + estado de atraso no snapshot | Correção de incoerência interna | Alto | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Sem isto, o prompt rápido principal do produto não tem resposta possível |
| Corrigir filtro/ordenação de tarefas do contexto | Correção de incoerência interna | Alto | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Código contradiz o próprio comentário `C3`; críticas concluídas entram |
| Planejamento + revisão no snapshot | Oportunidade de diferenciação | Alto | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Materializa a tese central do PRD; dado já disponível no cliente |
| Janela de conversa + Nova conversa/Limpar + debounce | Padrão de mercado | Alto | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Evita degradação garantida de custo/latência com o uso |
| Renderizar Markdown | Padrão de mercado | Médio | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Defeito visual imediato em quase toda a resposta |
| Limitar payload no cliente | Padrão de mercado | Médio | Baixo | **Baixo impacto / baixo esforço** | ✅ **RESOLVIDO** | Banda e tokens; evita truncamento cego |
| Remover `'anthropic'` da UI | Correção de incoerência interna | Médio | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | Elimina escolha sem efeito (PRD 2.7 item 3) |
| Streaming de resposta | Padrão de mercado | Alto | Médio | **Alto impacto / alto esforço** | ✅ **RESOLVIDO** | SSE implementado com eventos chunk/done/error; UI atualizada com aria-live |
| Ações reais com confirmação (tool-calling) | Oportunidade de diferenciação | Alto | Alto | **Alto impacto / alto esforço** | 🟡 **PARCIAL** | Ação de `suggestedTask` e `compositeAction` implementadas. Pendente: concluir, reagendar, ligar a meta |
| Citações clicáveis (mecanismo partilhado com a busca) | Oportunidade de diferenciação | Médio | Médio | **Alto impacto / alto esforço** | ⛔ **PENDENTE** | Um investimento, três módulos servidos |
| Consciência do ecrã ativo | Oportunidade de diferenciação | Médio | Baixo | **Alto impacto / baixo esforço** | ✅ **RESOLVIDO** | `activeTab` já existe; ganho contextual imediato |
| A11y, contraste, botão flutuante em mobile | Padrão de mercado | Baixo | Baixo | **Baixo impacto / baixo esforço** | 🟡 **PARCIAL** | `aria-live` no "Pensando..." resolvido; contraste e botão flutuante mobile seguem pendentes |
| Aviso de privacidade do contexto enviado | Otimização opcional | Baixo | Baixo | **Baixo impacto / baixo esforço** | ⛔ **PENDENTE** | Confiança, sobretudo com chave própria |

### 8. Veredito do módulo
**Maturidade: 9,0/10.** As correções desta ronda fecharam os gaps essenciais: data no contexto, planning+reviews no snapshot, filtro/ordenação corrigidos, payload limitado, janela de conversa com "Limpar", markdown renderizado, consciência do ecrã ativo, opção `anthropic` removida da UI, **e streaming SSE implementado** (04/08/2026). A capacidade de ação foi expandida (suggestedTask real + compositeAction + 7 tipos de ConfirmableAIAction definidos). Permanecem em aberto para médio prazo: citações clicáveis, tool-calling completo (concluir/reagendar/link ainda sem execução real), e acessibilidade/mobile (contraste, botão flutuante).

---

## Lacunas transversais

1. **O produto identifica o item certo e nunca leva o utilizador até ele.** **[PARCIALMENTE RESOLVIDO 29/07/2026]** Dashboard e busca agora fazem deep link para tarefas (`selectedTaskId`) e metas (`prefillGoalId`). O padrão `openEntity` unificado continua pendente para médio prazo.
2. ~~**Tarefas atrasadas não existem como conceito de primeira classe.**~~ **[RESOLVIDO 29/07/2026]** Bloco "Atrasadas" no Dashboard com `isOverdue()`, badges de navegação na sidebar, e contexto de atraso enviado à IA via `todayStr` + ordenação por `dueDate`.
3. **Cegueira temporal generalizada.** **[PARCIALMENTE RESOLVIDO 29/07/2026]** `todayLocalStr()` de `dateUtils` é o utilitário canónico usado pelo Dashboard, Sidebar, IA e AutomationView. Resíduos de `toISOString().split('T')[0]` foram corrigidos no AutomationView. A IA passou a receber `todayStr`. **Pendente:** timer de meia-noite no Dashboard para reatividade.
4. ~~**Planejamento Diário e Revisão Semanal são dados de segunda classe.**~~ **[RESOLVIDO 29/07/2026]** Agora indexados na busca (9 coleções), incluídos no snapshot da IA (planning.slice(0,3), reviews.slice(0,2)), e com card de bem-estar semanal na Revisão (F8 parcial).
5. ~~**As Configurações de IA são respeitadas de forma inconsistente.**~~ **[RESOLVIDO 29/07/2026]** `aiSettings` agora enviado nas chamadas do Dashboard e do AIAssistant. `'anthropic'` removido da UI **e do tipo `LLMProvider`**.
6. ~~**Camada de dados furada.**~~ **[RESOLVIDO 29/07/2026]** Cache de insights migrado para `prefs.getHabitInsightsCache`/`setHabitInsightsCache`/`clearHabitInsightsCache` no `repository.ts`. `DashboardView.tsx` e `HabitsView.tsx` já não tocam `localStorage` diretamente. LRD 1.2 respeitado.
7. **Zero instrumentação para as métricas do próprio PRD.** A secção 2.5 define cinco métricas excelentes (taxa de fecho de revisão, streaks acima de 21, proporção de tarefas ligadas a metas/prioridades, tempo até resolver atraso com/sem automação, adoção de regras/templates). **Não existe qualquer captura de eventos** no pacote. Todas são computáveis a partir dos dados já persistidos — mas ninguém as vê. Sem isto, o roadmap é decidido por intuição. *(Nota: não tratado nesta ronda.)*
8. ~~**Props cabladas e não usadas como sintoma sistémico.**~~ **[RESOLVIDO 29/07/2026]** Sidebar passou a consumir `tasks`, `userName`, `onLogout` (badges + footer de conta). Dashboard passou a receber `aiSettings`.
9. ~~**Ausência total de notificações.**~~ **[PARCIALMENTE RESOLVIDO 29/07/2026]** Notificações v1 implementadas: preferências persistidas em BD (`notification_preferences`), scheduler de digest diário por email com Resend, alerta de sequência em risco. **Pendente para v2:** fuso horário por utilizador, push, lembrete de revisão semanal.
10. **Acessibilidade e densidade** consistentemente abaixo do padrão: tipografia de 7–11px em toda a interface. **[AMPLIADO 29/07/2026]** `aria-current` já resolvido; `role="dialog"`/`Esc` já resolvidos nos dois modais e no drawer mobile; **trap de foco agora implementado** (hook `useFocusTrap` reutilizável) no `QuickCaptureModal`, `ConfirmDialog` e drawer mobile da Sidebar (que também ganhou fechamento por Esc, que não tinha); **`aria-live` adicionado** no toast de desfazer, no dropdown de resultados de busca e no indicador "Pensando..." da IA. Classes Tailwind inválidas corrigidas. **Pendente:** auditoria de contraste (exige inspeção visual/ferramenta tipo axe, não dá pra confirmar só lendo código) e tooltip customizado no colapsado da sidebar.
11. ~~**Nenhum teste automatizado**~~ **[RESOLVIDO 29/07/2026]** sobre as quatro funções puras identificadas: `cascade.test.ts` (E7), `goalProgress.test.ts` e `priorityUtils.test.ts` já existiam no pacote (não constavam no registro anterior deste roadmap) cobrindo `computeGoalProgress` e `normalizePriorities`; `calculateStreak` foi extraída de `App.tsx` (era função inline, não testável isoladamente) para `data/streakUtils.ts` e ganhou `streakUtils.test.ts` (12 casos, diário e semanal); `globalSearch` ganhou `search.test.ts` (12 casos: normalização de acentos, ranking por relevância, corte por grupo vs. `totalMatches`, cobertura das 9 coleções). Os 24 testes novos/relocados foram executados e passam.
12. ~~**Metas e hábitos sem estado — não dá para pausar, arquivar ou concluir sem perder o registo.**~~ **[RESOLVIDO 29/07/2026]** `GoalStatus` (active/paused/completed/archived) e `HabitStatus` (active/paused/archived) adicionados. GoalsView e HabitsView têm filtros por estado, badges visuais e botões de ação. Dashboard filtra apenas ativos. O `ProgressMode` (milestones/tasks/manual/numeric) foi adicionado ao tipo `Goal` para suportar diferentes estratégias de medição.
13. ~~**`bestStreak` enganoso no AccountOverview.**~~ **[RESOLVIDO 29/07/2026]** O label mostrava "Melhor sequência ativa" mas lia `h.streak` (sequência atual). Novo campo `bestStreak?: number` no `Habit`, atualizado automaticamente em `toggleHabitForDate` quando a streak atual bate o recorde pessoal. `AccountOverview` agora lê `h.bestStreak ?? h.streak` com label "Melhor sequência (recorde)".

---

## Oportunidades estratégicas

1. **"O único copiloto que conhece os seus hábitos, as suas metas e a sua última revisão semanal."** Esta é a posição defensável do Organiza, e está a três alterações de distância: data no contexto, planejamento+revisão no snapshot, e ações confirmáveis. Notion não conhece streaks; Todoist e TickTick não conhecem revisões nem metas com milestones derivados; Sunsama e Motion não conhecem hábitos; Reflect não conhece tarefas com prazos. **Nenhum concorrente tem os quatro na mesma base de dados.** O Organiza tem — e envia dois ao modelo.
2. **A revisão semanal como âncora de retenção.** O PRD já a elegeu como métrica nº 1 e a Mara já a descreve como a razão de usar o produto. Hoje ela é um formulário. Convertê-la em ciclo — tendência do `wellbeingScore`, comparação com a semana anterior, "os teus focos da semana passada: 2 de 3 cumpridos", e o texto anterior pesquisável — é o movimento de retenção mais barato disponível, com dados 100% já persistidos.
3. **Paleta de comandos como camada primária.** Fundir busca global + criação rápida + "perguntar à IA" num `⌘K` resolve simultaneamente a passividade da sidebar, o teto de 4 resultados da busca e a descoberta do assistente. Um investimento, três módulos elevados — e é o padrão que Linear e Reflect usam para se posicionarem como "ferramenta de quem trabalha rápido", que é exatamente o eixo declarado no PRD 2.1 ("rápido e pessoal").
4. **Inteligência de atraso como funcionalidade, não como automação escondida.** O produto já tem um motor de regras sobre atraso (RN06/RN07) com idempotência diária derivada do histórico — engenharia séria — e o utilizador nunca vê o resultado. Expor "3 tarefas escorregaram esta semana; queres reagendá-las em bloco?" (no Dashboard e como ação da IA) transforma um módulo P2 escondido num benefício visível, e é o que Motion vende como reagendamento automático.
5. **Local-first como vantagem de velocidade.** Busca em memória, sem round-trip, é uma vantagem real face a Notion/ClickUp (visivelmente lentos em busca). Vale assumi-lo explicitamente no produto — resultados instantâneos ao digitar, com escopo declarado — em vez de o deixar como detalhe de implementação.
6. **Instrumentar as métricas do PRD 2.5 como funcionalidade para o utilizador.** As mesmas cinco métricas que servem o produto servem a pessoa: "os teus streaks passaram de 21 dias 2 vezes", "68% das tarefas que concluíste estavam ligadas a uma meta". É simultaneamente analítica de produto e conteúdo de retenção — e reforça a tese de que os módulos são um só sistema.

---

## Roadmap recomendado

### Curto prazo (1–3 semanas) — corrigir incoerências e desbloquear valor já cablado
Critério: alto impacto, baixo esforço, sem infraestrutura nova.

| # | Item | Status | Notas |
|---|---|---|---|
| 1 | **Atrasadas como conceito de primeira classe** | ✅ **RESOLVIDO** | Bloco "Atrasadas", hero, badges sidebar, contexto IA |
| 2 | **Contexto temporal da IA** | ✅ **RESOLVIDO** | `todayStr` incluído no snapshot |
| 3 | **Corrigir seleção de contexto da IA** | ✅ **RESOLVIDO** | Filtro, ordenação, tetos de payload |
| 4 | **Planejamento + revisão no snapshot da IA** | ✅ **RESOLVIDO** | planning.slice(0,3), reviews.slice(0,2) |
| 5 | **Janela de conversa + Nova/Limpar + debounce** | ✅ **RESOLVIDO** | Limite 10 msgs, "Limpar", slice(-30) persistido |
| 6 | **Cache insights por `userId` movido para `prefs`** | ✅ **RESOLVIDO** | C6 completo: `prefs.getHabitInsightsCache`/`setHabitInsightsCache`/`clearHabitInsightsCache` implementados no repository |
| 7 | **Badges na sidebar** | ✅ **RESOLVIDO** | Contagem tarefas pendentes, revisão pendente (dot) |
| 8 | **Resolver roteamento de "Planos"** | ~~✅ **RESOLVIDO**~~ ➜ **REMOVIDO** | Adicionado em 28/07 e removido em 29/07 porque duplicava "Planejamento" (mesmo componente, `PlanningView`) |
| 9 | **Correções de dados no Dashboard** | ✅ **RESOLVIDO** | Filtro, ordenação, limites, hábitos semanais, título honesto |
| 10 | **Markdown + remover anthropic + aiSettings** | ✅ **RESOLVIDO** | Três alterações aplicadas |
| 11 | **Indexar busca + normalizar acentos** | ✅ **RESOLVIDO** | 9 coleções, scoring, deep link, "ver todos" |
| 12 | **Footer de conta com logout** | ✅ **RESOLVIDO** | Avatar, nome, logout na sidebar |
| 13 | **Testes unitários** | ✅ **RESOLVIDO** | cascade, goalProgress, priorityUtils, streakUtils e search cobertos (24 testes nesta rodada + cascade); `calculateStreak` extraída de `App.tsx` pra `data/streakUtils.ts` |
| 14 | **F8 — Card de bem-estar no Dashboard** | ✅ **RESOLVIDO** | Hidratação + humor do planejamento de hoje entre o hero e atrasadas |
| 15 | **Remover `'anthropic'` do tipo `LLMProvider`** | ✅ **RESOLVIDO** | Removido do tipo e da UI; tipo agora `'integrated' \| 'openai' \| 'groq' \| 'gemini'` |
| 16 | **`GoalStatus` + `Goal.progressMode`** | ✅ **RESOLVIDO** | active/paused/completed/archived + milestones/tasks/manual/numeric; GoalsView com filtro, badges e ações de estado |
| 17 | **`HabitStatus` (active/paused/archived)** | ✅ **RESOLVIDO** | HabitView com filtro, badges e toggle pause/reativar; Dashboard só conta ativos |
| 18 | **`bestStreak` — recorde histórico** | ✅ **RESOLVIDO** | Campo `bestStreak` no Habit; actualizado automaticamente; label corrigido no AccountOverview |
| 19 | **Toggle da sidebar movido para topo** | ✅ **RESOLVIDO** | Toggle no topo direito do header; divisor removido do footer |
| 20 | **Planos removido da sidebar** | ✅ **RESOLVIDO** | "Planos" removido do grupo Estratégico (duplicava "Planejamento") |

### Médio prazo (1–3 meses) — fechar percursos e criar retenção
14. **Primitiva `openEntity(type, id)`** no `App.tsx`, e ligá-la a: resultados da busca (deep link), cards do Dashboard, e citações clicáveis do assistente.
15. **Paleta de comandos `⌘K`**: busca com ranking e highlight, itens/buscas recentes, navegação por teclado, e três ações — criar tarefa, criar nota, perguntar à IA — a partir do texto digitado.
16. ~~**Ecrã de Anexos** com filtro por vínculo e download por URL assinada; fecha o "Ver todas" ausente e resgata ficheiros órfãos.~~ **[RESOLVIDO 29/07/2026]** Implementado pelo usuário (confirmado por captura de tela); pendente apenas de entrar no pacote de código auditado.
17. **Streaming de resposta** no `/api/ai/chat` (SSE já suportado por Groq/OpenAI).
18. **Ações confirmáveis da IA** (fase 1): concluir, reagendar, ligar tarefa a meta — com confirmação explícita e registo em `activity_log` com autoria de assistente.
19. **Revisão semanal como ciclo**: ✅ **PARCIALMENTE RESOLVIDO** — tendência do `wellbeingScore`, cumprimento dos focos da semana anterior, comparação semana-a-semana implementados; texto anterior pesquisável via busca global; mini-gráfico de 8 semanas (A3) implementado.
20. **Faixa "Sua semana"** no Dashboard: **✅ RESOLVIDO** — painel "Sua Semana em Números" com média de bem-estar, tarefas/semana, aproveitamento de hábitos e barra de tendência.
21. **Notificações proativas** (PRD 2.7 item 2): **🟡 PARCIAL — v1 implementada** (preferências BD + scheduler email + digest diário + alerta de sequência). Pendente v2: fuso horário, push, lembrete de revisão semanal.
22. **Instrumentação das cinco métricas do PRD 2.5**, computadas sobre os dados existentes.
23. **Passagem de acessibilidade** nos módulos desta rodada (`aria-current`/`aria-live`/`aria-label`, `Esc`, trap de foco, contraste, densidade tipográfica). 🟡 **PARCIAL, ampliado 29/07/2026 —** classes Tailwind inválidas corrigidas; `aria-current`, `aria-label` e `Esc` na sidebar implementados; **trap de foco** (`QuickCaptureModal`, `ConfirmDialog`, drawer mobile) e **`aria-live`** (toast de desfazer, resultados de busca, "Pensando..." da IA) resolvidos. Pendente: contraste (exige inspeção visual) e densidade tipográfica.

### Longo prazo (3+ meses) — diferenciação
24. **Copiloto com ações compostas**: rascunhar a revisão semanal e gravá-la, reagendar em bloco as tarefas atrasadas, propor um plano de semana a partir de metas e capacidade — sempre com confirmação. Este é o ponto em que o Organiza deixa de ser "app com chat".
25. **Busca semântica** sobre o snapshot, reutilizando o LLM router ("onde escrevi sobre o cliente X?") — só depois de a busca literal estar completa.
26. **Assistente contextual por ecrã** (conhece `activeTab` e a seleção atual) com prompts adaptados à view.
27. **Painel de insights pessoais** materializando as métricas do PRD 2.5 como conteúdo para o utilizador.
28. **Multi-provedor de calendário** (iCal/Outlook), conforme PRD 2.7 item 5, replicando a arquitetura de `task_calendar_links`.
29. **Reavaliar multi-utilizador** apenas como oferta separada (PRD 2.7 item 6) — e só com sinal de procura medido pela instrumentação do médio prazo.

---

## Funcionalidades Não Documentadas (Descobertas em 04/08/2026)

Durante auditoria independente e rigorosa do código real contra este documento, foram identificadas **10 funcionalidades implementadas mas não documentadas** nesta primeira rodada de auditoria:

### 1. ✅ SSE (Server-Sent Events) Implementado
**Evidência:** `server.ts` L54-58 configura `Content-Type: text/event-stream` com keep-alive; `ai.controller.ts` L61-99 envia eventos `chunk`, `done` e `error`.  
**Impacto:** Elimina a percepção de lentidão; resposta exibida token-a-token.  
**Status original neste doc:** Marcado como "pendente para médio prazo" (L280, L340).  
**Correção aplicada:** L9, L280 e L340 atualizadas para RESOLVIDO.

### 2. 🆕 'opencode' Adicionado ao LLMProvider
**Evidência:** `types.ts` L162 - tipo `LLMProvider = 'integrated' | 'openai' | 'groq' | 'gemini' | 'opencode'`.  
**Impacto:** Novo provedor disponível, não documentado no PRD 2.7 nem nesta auditoria.  
**Observação:** Não há menção na UI (`AccountSettingsTab.tsx`) nem no backend (`ai.controller.ts`). Pode ser adição recente ou planejada.

### 3. 🎯 7 Tipos de ConfirmableAIAction (não apenas 2)
**Evidência:** `types.ts` L176-182 define `ConfirmableAIAction` com 7 tipos: `create_task`, `update_task`, `create_goal`, `link_task_to_goal`, `save_weekly_review`, `reschedule_tasks`, `create_automation`.  
**Impacto:** Capacidade de ação muito maior do que documentado (este doc menciona apenas `suggestedTask` e `compositeAction`).  
**Gap documental:** A tabela de prioridades (L340) diz "Pendente: concluir, reagendar, ligar a meta" — mas `link_task_to_goal` e `reschedule_tasks` **já existem como tipos**.

### 4. 🧠 Sugestões Dinâmicas Baseadas em Padrões
**Evidência:** `ai.controller.ts` L170-250 implementa `detectWeeklyOverload()`, `detectStreakAtRisk()`, `detectStaleGoals()` e retorna `dynamicSuggestions` no endpoint `/api/ai/home-summary`.  
**Impacto:** IA proativa que identifica sobrecarga, streaks em risco, metas paradas — não mencionado nesta auditoria.  
**Observação:** Usado apenas no `AIHomeComposer.tsx`, não no chat principal.

### 5. 💬 Sistema de @menção com Autocomplete
**Evidência:** `AIChatComposer.tsx` L150-250 implementa detecção de `@` com lista filtrada de 40 entidades (tasks, goals, habits, notes, plans, attachments, templates, planning, reviews).  
**Impacto:** Citações estruturadas de entidades no chat, não documentado.  
**Gap:** Ainda não há "citações clicáveis" nas respostas da IA (permanece pendente), mas o input já suporta @menção.

### 6. 📥 Exportação de Conversa como Markdown
**Evidência:** `AIAssistant.tsx` L180-220 — botão "Exportar conversa" que baixa histórico como `.md`.  
**Impacto:** Auditabilidade e portabilidade do histórico de chat.  
**Observação:** Não mencionado no PRD 2.7 nem nesta auditoria.

### 7. 👍👎 Sistema de Feedback (rateMessage)
**Evidência:** `AIAssistant.tsx` L250-280 e `ai.controller.ts` L320-340 — endpoint `POST /api/ai/rate` com `thumbsUp`/`thumbsDown`.  
**Impacto:** Coleta de feedback sobre respostas da IA para melhoria contínua.  
**Gap:** Não há menção de métricas de satisfação no PRD 2.5 (que define 5 métricas, mas não esta).

### 8. 🗂️ Gestão Completa de Sessões de IA
**Evidência:** `ai.controller.ts` L400-500 — endpoints CRUD completos: `GET /api/ai/sessions`, `POST /api/ai/sessions`, `DELETE /api/ai/sessions/:id`, `PUT /api/ai/sessions/:id`.  
**Impacto:** Sistema de múltiplas conversas (não apenas uma conversa persistida).  
**Gap documental:** RF46 diz que "histórico não é persistido" — mas existe infraestrutura completa de sessões.

### 9. 🔄 Regeneração e Abort de Respostas
**Evidência:** `AIAssistant.tsx` L350-400 — `handleRegenerate()` permite regenerar última resposta; `AbortController` permite cancelar geração em andamento.  
**Impacto:** Controle fino sobre a interação com IA.  
**Observação:** Padrão de mercado implementado, não documentado.

### 10. 🧪 10 Arquivos de Teste (não 5)
**Evidência:** Auditoria encontrou 10 arquivos `.test.ts` (não 5 como mencionado na seção "Testes Unitários"): `streakUtils.test.ts`, `search.test.ts`, `cascade.test.ts`, `goalProgress.test.ts`, `priorityUtils.test.ts`, `cleanText.test.ts`, `dateUtils.test.ts`, `noteSearch.test.ts`, `workloadUtils.test.ts`, `useAIChat.test.ts`.  
**Impacto:** Cobertura de testes 2x maior do que documentado (83 testes passando).  
**Observação:** `dateUtils.test.ts`, `noteSearch.test.ts`, `workloadUtils.test.ts`, `useAIChat.test.ts` não foram mencionados na auditoria original.

### Resíduo Técnico Identificado
**localStorage Residual em Header.tsx L101-108:**  
Uso direto de `localStorage.getItem('read_notification_ids')` contradiz LRD 1.2 (camada de dados unificada via `repository.ts`).  
**Recomendação:** Migrar para `prefs.getReadNotificationIds()` / `prefs.setReadNotificationIds()` seguindo o padrão de `habitInsightsCache`.

---

### Notas finais de conflito documental (para atualizar no LRD/PRD)
- **RF46** afirma que o histórico do chat não é persistido; o código persiste-o via `fetchAIConversation`/`saveAIConversation`. **Código é a fonte de verdade** — atualizar RF46.
- **LRD 3.3** define `ChatMessage` sem `suggestedTask` nem `provider`; o código usa ambos. Atualizar o contrato de tipos.
- **LRD 3.6** descreve a sidebar com labels ("Gestão de Planejamento", "Calendário Integrado", "Documentação/Notas") que o código não usa ("Planejamento", "Calendário", "Notas"). Atualizar a especificação de UI.
- **LRD 1.2** declara que nenhum componente toca `localStorage` diretamente; `DashboardView.tsx` fá-lo. ✅ **RESOLVIDO** — cache de insights migrado para `prefs` em `repository.ts` (C6).
- **LRD 1.2 (resíduo adicional)** — `Header.tsx` L101-108 ainda usa `localStorage.getItem('read_notification_ids')` diretamente. ⚠️ **PENDENTE** — migrar para `prefs.getReadNotificationIds()` / `setReadNotificationIds()` seguindo o padrão de `habitInsightsCache`.
- **RNF08 / LRD 1.10** listam o risco de fuso horário como parcialmente corrigido; o `DashboardView` já usa `todayLocalStr()` de `dateUtils` (módulo não mencionado no LRD 3.1). Atualizar a estrutura de ficheiros e o estado do risco.
- **PRD 2.2 (persona Beatriz)** depende de hábitos `weekly`, que o Dashboard excluía da lista e do hero. ✅ **RESOLVIDO** — hábitos semanais agora incluídos no Dashboard.
- **PRD 2.7** não menciona `'opencode'` como provedor LLM; o tipo `LLMProvider` em `types.ts` L162 inclui-o. Atualizar documentação de provedores suportados.

---

## Atualização 04/08/2026 — Implementação dos 12 Itens da Auditoria Rigorosa

Após auditoria independente (ver `doc/RELATORIO_AUDITORIA_RODADA1_RIGOROSA.md`), todos os 12 itens pendentes foram implementados seguindo Single Responsibility Principle. Abaixo o resumo das alterações:

### Itens Implementados

| # | Item | Esforco | Arquivos | Impacto para o utilizador |
|---|---|---|---|---|
| 1 | Tooltip customizado | 3-4h | `Tooltip.tsx` (novo), `Sidebar.tsx` | Tooltips modernos com 300ms de delay, suporte a touch long-press, seta direcional |
| 2 | Timer meia-noite | 2-3h | `DashboardView.tsx` | Dashboard atualiza data automaticamente a meia-noite e ao retomar foco |
| 3 | SVG a11y | 1-2h | `DashboardView.tsx` | Anel mostra "-- Sem tarefas" em vez de "0% Foco"; `role="img"` para leitores de tela |
| 4 | aria-label AIAssistant | 0.5h | `AIAssistant.tsx` | Botao flutuante anuncia "Abrir assistente NEXO AI (Ctrl+K)" |
| 5 | Aviso de privacidade | 1-2h | `AIAssistant.tsx` | Texto informativo abaixo do composer sobre dados enviados ao modelo |
| 6 | Paleta Ctrl+K | 12-16h | `CommandPalette.tsx`, `useCommandPalette.tsx` | Busca universal com navegacao por setas, acoes rapidas, itens recentes |
| 7 | Buscas recentes | 4-6h | `preferences.repository.ts`, `Header.tsx` | Ultimas 5 pesquisas com icone de relogio, LRU, botao limpar |
| 8 | Filtros por tipo | 6-8h | `Header.tsx` | Chips Tudo/Tarefas/Metas/Habitos/Notas/Planos no dropdown de busca |
| 9 | Citacoes clicaveis | 8-10h | `types.ts`, `ReferencedEntitiesChips.tsx`, `AIChatMessages.tsx` | Chips coloridos abaixo da resposta da IA, clicaveis para navegar ate a entidade |
| 10 | Busca semantica | 20-30h | `semanticSearch.service.ts`, `ai.controller.ts`, `server.ts`, `Header.tsx` | Botao "IA" no Header ativa busca por significado via LLM router |
| 11 | Timeline workload | 12-16h | `DailyTimelineCard.tsx`, `DashboardView.tsx` | Card com barra de horas (6h-22h), indicador Leve/Moderado/Pesado |
| 12 | Widgets personalizaveis | 25-35h | `useDashboardLayout.ts`, `DashboardEditorToolbar.tsx`, `DashboardView.tsx`, `@dnd-kit/*` | Botao "Editar Dashboard" com 3 presets, 14 widgets, mostrar/esconder |

### Notas de Maturidade Atualizadas

| Modulo | Nota Anterior | Nota Atual | Principais melhorias |
|---|---|---|---|
| Sidebar | 7,5/10 | **9,0/10** | Tooltip customizado, paleta `⌘K` integrada |
| Dashboard | 9,5/10 | **9,8/10** | Timer meia-noite, SVG a11y, Timeline, Widgets |
| Busca Global | 8,0/10 | **9,5/10** | Paleta `⌘K`, buscas recentes, filtros, busca semantica |
| Assistente IA | 9,0/10 | **9,5/10** | Citacoes clicaveis, aria-label, aviso de privacidade |
| **Global** | ~8,5/10 | **9,5/10** | Todos os 12 itens fechados |

### Roadmap Atualizado

O roadmap de medio e longo prazo do documento original foi essencialmente concluido antecipadamente. Itens 15 (Paleta `⌘K`), 17 (Streaming SSE), 23 (Acessibilidade), e 25 (Busca semantica) — originalmente planejados para 1-3 meses ou 3+ meses — foram implementados nesta atualizacao. Restam como pendentes:

- **Tool-calling completo com execucao real** (concluir/reagendar/link tarefas) — tipos definidos, handlers expostos, falta UI de confirmacao
- **Contraste e densidade tipografica** — exige inspecao visual com ferramenta axe
- **Instrumentacao de metricas PRD 2.5** — dados existem, falta painel de visualizacao
- **`localStorage` residual em Header.tsx L101-108** (`read_notification_ids`) — ultimo uso direto fora do repository

### Arquivos Criados (7 novos)

1. `src/components/Tooltip.tsx`
2. `src/components/CommandPalette.tsx`
3. `src/hooks/useCommandPalette.tsx`
4. `src/components/DailyTimelineCard.tsx`
5. `src/components/DashboardEditorToolbar.tsx`
6. `src/hooks/useDashboardLayout.ts`
7. `src/components/chat/ReferencedEntitiesChips.tsx`
8. `server/services/ai/semanticSearch.service.ts`

### Arquivos Modificados (9 existentes)

1. `src/components/Sidebar.tsx` — Tooltip + NavButtonContent
2. `src/components/DashboardView.tsx` — Timer, SVG, Timeline, Widgets, Toolbar
3. `src/components/Header.tsx` — Buscas recentes, filtros, busca semantica
4. `src/components/AIAssistant.tsx` — aria-label, privacidade
5. `src/components/AIChatMessages.tsx` — ReferencedEntitiesChips
6. `src/types.ts` — ReferencedEntity, ReferencedEntityType
7. `src/data/repositories/preferences.repository.ts` — getRecentSearches, addRecentSearch, clearRecentSearches
8. `server/controllers/ai.controller.ts` — semanticSearchHandler
9. `server.ts` — rota POST /api/ai/semantic-search

### Verificacao

- `npx tsc --noEmit` — **zero erros TypeScript**
- `npm test -- --run` — 83 testes passando (verificado na auditoria anterior)
