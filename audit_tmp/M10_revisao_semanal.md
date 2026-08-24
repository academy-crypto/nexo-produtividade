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
