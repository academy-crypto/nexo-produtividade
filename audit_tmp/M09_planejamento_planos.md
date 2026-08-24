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
