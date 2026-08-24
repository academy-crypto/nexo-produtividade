# Organiza Hub — Auditoria de Produto & UX (Rodada 2)
**Escopo desta rodada:** Metas · Hábitos · Calendário · Revisão Semanal · Notas · Histórico/Auditoria · Automação · Configurações/Conta
**Fontes de verdade usadas (apenas as fornecidas):** `Organiza_LRD.md`, `Organiza_PRD.md`, `AutomationView.tsx`, `SettingsView.tsx`, `AccountSettingsTab.tsx`, `AccountOverview.tsx`
**Data:** 28/07/2026

---

## Nota metodológica — o código está à frente da documentação (confirmado)

O utilizador suspeitava disto e os ficheiros confirmam. Divergências **provadas** entre o código entregue e o LRD/PRD:

| Evidência no código | O que LRD/PRD dizem | Classificação |
|---|---|---|
| `NotificationPreferences` (email, emailEnabled, dailyDigest, streakRiskAlert, weeklyReviewReminder), persistido em BD, comentado como "Fase 11.2 … o backend usa isto pra decidir quem recebe o digest diário" (`AccountSettingsTab.tsx`) | PRD 2.4 e 2.6: notificações proativas = **"Não existe"**, "nenhum mecanismo de notificação assíncrona (push, email, cron) existe" | **Documentação obsoleta.** O maior gap declarado do PRD já foi (parcialmente) fechado |
| `AutomationTriggerType` com `'overdue'` **e** `'stale_in_progress'` + pré-visualização de impacto ("D4") | LRD RF40/RN06: automação só sobre tarefas atrasadas (`dueDate < hoje`) | **Documentação obsoleta** |
| `import { todayLocalStr } from '../data/dateUtils'` | LRD RNF08/1.10: risco de fuso por `toISOString()` espalhado, correção "parcial" | **Risco parcialmente mitigado**, existe utilitário canónico |
| Lista de provedores de IA na UI: `integrated, groq, openai, gemini` — **sem Anthropic** | LRD 1.10 + PRD 2.7 item 3: "Anthropic listado na UI sem implementação" | **Risco resolvido na UI** (confirmar se o tipo `LLMProvider` ainda expõe `'anthropic'`) |
| "Carregar Dados de Exemplo" e "Limpar Tudo" como ações distintas ("F6"), `ConfirmDialog` com `typeToConfirm="LIMPAR"` | LRD RF45/RN10: um único reset que repõe mocks; `typeToConfirm` só para exclusão de conta | **Documentação obsoleta** |
| `AccountOverview` liga para Histórico com texto "com filtros por tipo" | LRD 3.6: `HistoryView` = lista cronológica simples, sem filtros | **Provável funcionalidade nova não documentada** |
| Selo **"Plano Foco PRO"** hard-coded em dois lugares | Nenhuma menção a planos, billing ou tiers em LRD/PRD | **Incoerência interna** (UI promete um conceito que o produto não tem) |

**Consequência de produto, não de documentação:** o LRD deixou de ser a fonte de verdade que ele próprio declara ser ("o código é a fonte de verdade", 1.10). Um LRD desatualizado é um risco real — foi exatamente o que aconteceu com a Fase 3 (documentos internos marcavam Kanban/Automação/Histórico como pendentes quando já existiam). **Recomendação transversal #1: introduzir "documentation as part of Definition of Done" por fase.**

**Limite honesto desta rodada:** para Metas, Hábitos, Calendário, Revisão Semanal, Notas e Histórico **não recebi o código** (`GoalsView.tsx`, `HabitsView.tsx`, `HabitHeatmap.tsx`, `CalendarView.tsx`, `ReviewView.tsx`, `NotesView.tsx`, `HistoryView.tsx`, `App.tsx`, `repository.ts`, `types.ts`). Analiso-os pelo LRD/PRD e sinalizo com `⚠️ possivelmente desatualizado` tudo o que, pelo padrão das 4 telas que vi, tem alta probabilidade de já ter evoluído. Onde falta base, digo **informação insuficiente**.

---

## Metas

### 1. Função no produto
É o topo da hierarquia de intenção do produto e o principal mecanismo de interligação que sustenta a proposta de valor ("tarefas, metas, hábitos… são faces do mesmo dado"). Metas absorvem esforço de baixo (tarefas via `goalId`), dão contexto lateral (notas via `linkedGoalId`, planos via `goalId`, anexos via `linkedGoalId`) e produzem o único número agregado que o utilizador vê como "estou a avançar?" (`progress`). É a persona Tiago inteira (PRD 2.2).

### 2. O que já existe
- CRUD de meta: título, descrição, categoria (5 valores fixos), `timeFrame` (short/medium/long), `targetDate`, `milestones[]` (RF16).
- Milestones criados **apenas no momento da criação da meta**, a partir de texto multilinha, um por linha (RF16 — explícito no LRD).
- Toggle individual de milestone com recálculo imediato de progresso (RF18).
- Progresso derivado automático: recalculado sempre que `tasks` muda, para qualquer meta com ≥1 tarefa ligada (RF17), pela regra RN01 (média aritmética simples entre %milestones e %tarefas).
- Cascata segura: apagar meta **desliga** `goalId` em tasks/plans e `linkedGoalId` em notes; nunca apaga em cascata (RF19/RN02).
- Anexos e notas ligados visíveis inline no card (LRD 3.6).
- Metas aparecem no Dashboard (até 3 em destaque), no snapshot de IA (até 10 metas) e na busca global.

### 3. Avaliação crítica
**Onde está forte:** o progresso derivado é genuinamente bom — resolve a dor real de "atualizar percentagem à mão" e está isolado numa função pura (`goalSync.ts`), testável e auditável. A política de cascata (desligar, nunca apagar) é uma decisão madura, melhor do que muitas ferramentas de mercado, que apagam ou orfanizam silenciosamente.

**Fragilidades sérias:**
1. **Milestones são imutáveis após a criação (RF16).** Isto é uma fricção grande, não um detalhe: uma meta de médio/longo prazo cujo plano *não pode ser reescrito* contradiz a natureza de uma meta de médio/longo prazo. Numa auditoria de UX é o ponto de fricção nº1 do módulo — o utilizador é forçado a apagar e recriar a meta, o que (por RN02) desliga todas as tarefas ligadas e destrói o progresso acumulado.
2. **A fórmula RN01 é matematicamente arbitrária e pode enganar.** Média simples entre milestones e tarefas significa que 1 milestone marcado de 2 (50%) e 1 tarefa concluída de 40 (2,5%) resulta em ~26% de progresso. O utilizador vê um número que não corresponde a esforço nem a resultado. Não há ponderação, nem escolha explícita de fonte de verdade, nem indicação na UI de *como* os 26% foram calculados.
3. **`Goal` não tem `status`.** Nenhum campo de ciclo de vida no tipo (`types.ts`): não existe meta pausada, arquivada, abandonada ou concluída-explicitamente. Comparar com `Plan`, que **tem** `PlanStatus: active|completed|archived`. É uma incoerência interna direta: o objeto de menor importância estratégica tem ciclo de vida, o de maior não tem. Consequência prática: a lista de metas só cresce, e metas mortas contaminam o Dashboard e o snapshot da IA para sempre.
4. **Progresso é um escalar sem história.** Não existe nenhum registo temporal de progresso (o `activity_log` só registra created/completed/status_changed/deleted, e `goal` não emite eventos de progresso). Logo é impossível responder à pergunta mais valiosa sobre uma meta: *"estou a avançar rápido o suficiente para o `targetDate`?"*. O dado para isso existe (progresso + data-alvo) mas nunca é confrontado.
5. **`targetDate` é um campo morto.** Não aparece no Calendário (RF27 mostra só tarefas), não gera alerta, não entra na automação, não gera lembrete. A meta tem prazo mas o sistema não faz nada com ele.
6. **RN01 refere "mantém o valor manual anterior"** — implicando progresso manual — mas nenhum RF descreve UI para definir progresso manualmente. Ou é um caminho de código morto, ou é uma funcionalidade não documentada. **Incoerência a resolver.**

**Integração:** boa para baixo (tasks/notes/plans/attachments), **inexistente para hábitos** (o modelo de dados declara `Habit` como "independente") e **inexistente para a Revisão Semanal** (a revisão calcula estatísticas de tarefas, não de metas). Isto trava a promessa central do produto: o loop fecha entre tarefa↔meta, mas não entre meta↔ritual de revisão.

### 4. Comparação com o mercado
- **vs ClickUp Goals:** abaixo da média. ClickUp suporta *targets* tipados (número, moeda, verdadeiro/falso, tarefa) com rollup automático. Organiza só tem binário (milestone feito/não feito) e contagem de tarefas — não consegue expressar "poupar 5.000€" ou "correr 200 km", que é metade dos casos de uso reais de metas pessoais.
- **vs Notion (relations + rollups):** abaixo da média em flexibilidade, **acima da média em custo de configuração** — no Organiza o rollup é automático e zero-setup, no Notion é trabalho de configuração manual. Esta é uma vantagem real e deliberada, alinhada com a persona Mara.
- **vs Todoist/TickTick:** acima da média (não têm metas estratégicas de verdade).
- **vs Sunsama/Motion:** ausente lá, presente aqui — não é comparável.
- **Veredito de mercado:** o *mecanismo* (progresso derivado zero-config) está acima da média; a *expressividade* (tipos de meta, hierarquia, ciclo de vida) e a *analítica* (tendência, ritmo, risco de prazo) estão abaixo da média.

### 5. Funcionalidades ausentes ou fracas
| Gap | Por que importa |
|---|---|
| Editar/adicionar/remover milestones após criação | **Lacuna crítica.** Sem isto, metas de longo prazo são inutilizáveis sem destruir dados |
| `Goal.status` (ativa/pausada/concluída/arquivada) | Metas mortas poluem Dashboard, busca e contexto da IA indefinidamente |
| Metas quantitativas (valor atual/alvo/unidade) | Cobre metas de saúde/finanças, que são 2 das 5 categorias do próprio produto |
| Histórico/tendência de progresso | Permite a única análise que gera decisão: "vou chegar a tempo?" |
| Uso de `targetDate` (Calendário, alerta, digest) | Campo pedido ao utilizador e ignorado pelo sistema = quebra de contrato implícito |
| Transparência da fórmula de progresso na UI | Sem isto, o número parece errado e destrói confiança |
| Sub-metas / hierarquia | Melhoria relevante; hoje "Certificação AWS" e "Estudar" ficam no mesmo nível plano |
| Ligação meta↔hábito | O hábito é o mecanismo diário de execução de metas de saúde/estudo; hoje não conversam |
| Metas na Revisão Semanal | O ritual de revisão é onde uma meta deveria ser confrontada, e não é |

### 6. Melhorias recomendadas
1. **Edição completa de milestones** (add/rename/remove/reordenar) no modal de edição da meta, com `position` para ordenação estável.
2. **Adicionar `status` a `Goal`** (`active|paused|completed|archived`) + filtro na view + exclusão de metas não-`active` do Dashboard e do `buildWorkspaceSnapshot` — isto melhora imediatamente a qualidade das respostas do assistente de IA, sem tocar na IA.
3. **Modo de progresso explícito por meta**: `progressMode: 'auto_mixed' | 'milestones' | 'tasks' | 'manual' | 'numeric'`. Mantém RN01 como default (`auto_mixed`, retrocompatível) e resolve de uma vez a incoerência do "valor manual" e o problema da média enganosa.
4. **Metas numéricas**: `targetValue`, `currentValue`, `unit`. Progresso = currentValue/targetValue. Desbloqueia Finanças e Saúde.
5. **Tooltip/linha de explicação do progresso** no card: *"52% = média de 3/4 milestones (75%) e 8/28 tarefas (29%)"*. Custo quase zero, ganho de confiança grande.
6. **Snapshot diário de progresso** (tabela `goal_progress_snapshots`: goal_id, date, progress) escrita pelo mesmo cron que já envia o digest (Fase 11.2). Habilita sparkline de tendência e **"ritmo vs prazo"**: com progresso e `targetDate` já dá para calcular se a meta está on-track — é a feature de maior valor percebido por menor esforço deste módulo, depois de existir snapshot.
7. **Bloco "Metas" na Revisão Semanal**: progresso ganho na semana por meta, calculado dos snapshots.
8. **`targetDate` no Calendário** como marcador de dia e no digest diário quando faltarem ≤7 dias.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Editar milestones após criação | Correção de incoerência interna | Alto | Baixo | **Alto impacto / baixo esforço** | RF16 força apagar+recriar meta, o que destrói vínculos por RN02 |
| Explicar cálculo do progresso na UI | Correção de incoerência interna | Médio-alto | Muito baixo | **Alto impacto / baixo esforço** | O número da RN01 é contraintuitivo; explicá-lo custa uma linha de texto |
| `Goal.status` + filtro | Paridade competitiva | Alto | Baixo | **Alto impacto / baixo esforço** | Plan já tem status; Goal não. Limpa Dashboard, busca e contexto de IA |
| `progressMode` explícito | Correção de incoerência interna | Alto | Médio | **Alto impacto / alto esforço** | Resolve fórmula arbitrária + "progresso manual" fantasma da RN01 |
| Metas numéricas | Padrão de mercado | Alto | Médio | **Alto impacto / alto esforço** | Sem isto, Finanças e Saúde não são exprimíveis como meta |
| Snapshot + tendência + on-track | Oportunidade de diferenciação | Alto | Médio | **Alto impacto / alto esforço** | Nenhum concorrente pessoal barato faz "risco de prazo" bem; o cron já existe |
| `targetDate` no Calendário/digest | Paridade competitiva | Médio | Baixo | **Alto impacto / baixo esforço** | Campo já recolhido e hoje inerte |
| Bloco de Metas na Revisão | Oportunidade de diferenciação | Médio-alto | Médio | **Alto impacto / alto esforço** | Fecha o loop estratégico que o PRD promete |
| Sub-metas | Melhoria relevante | Médio | Alto | **Baixo impacto / alto esforço** | Valioso, mas não é o que bloqueia hoje |
| Ligação meta↔hábito | Diferencial estratégico | Médio-alto | Médio | **Alto impacto / alto esforço** | Ver secção Hábitos — é o gap de arquitetura mais interessante do produto |

### 8. Veredito do módulo
**Maturidade: 6,5/10.** O motor está certo e é melhor que o do mercado no custo de configuração; o modelo de dados é que está pobre. Três defeitos pequenos (milestones imutáveis, ausência de `status`, fórmula opaca) fazem o módulo parecer menos maduro do que realmente é. Corrigi-los é trabalho de dias, não de meses, e eleva o módulo para ~8.

---

## Hábitos

### 1. Função no produto
É o módulo de retenção. Formalmente é o único que dá razão para abrir a app **todos os dias** (tarefas podem esperar; um streak não). A persona Beatriz (PRD 2.2) existe só para este módulo e o próprio PRD elege "streaks que sobrevivem além de 3 semanas" (2.5) como métrica de sucesso primária — logo, este módulo é onde o produto declara que se mede.

### 2. O que já existe
- CRUD com título, categoria, `frequency: daily|weekly`, `weeklyTarget` (RF20).
- Marcação por data com recálculo de streak (RF21), com duas regras distintas e bem especificadas: RN04 (diário, tolerante ao "ainda não marquei hoje") e RN05 (semanal, por semanas válidas Seg–Dom).
- Heatmap de consistência de 18 semanas / 126 dias, em colunas semanais Seg–Dom (RF22, `HabitHeatmap.tsx`).
- Grade semanal Seg–Dom com toggle por dia na `HabitsView` (LRD 3.6).
- Marcação de hábitos **também** dentro do Calendário no dia selecionado (RF28) e no Dashboard (progresso de hábitos de hoje).
- Análise de padrões por IA no Dashboard, com cache de 24h em `localStorage` (RF23) e prompt dedicado que recebe as últimas 30 datas por hábito (LRD 3.5).
- ⚠️ **Novo, não documentado:** `streakRiskAlert` por email existe nas preferências (`AccountSettingsTab.tsx`, Fase 11.2) — "Avisa quando um hábito diário com sequência ativa ainda não foi feito hoje". Isto **resolve diretamente o "Ponto de tropeço" da Jornada 3 do PRD**, que o PRD declara como não resolvido.

### 3. Avaliação crítica
**Onde está forte:** a distinção `daily` vs `weekly` com `weeklyTarget` é mais correta conceptualmente do que o que muitas apps fazem (contar "3x/semana" como falha diária). A regra RN04 de tolerar o dia corrente ainda não marcado é uma decisão de UX empática e acertada. O heatmap de 18 semanas é a escolha certa de horizonte para uso pessoal. A análise de padrões por IA com histórico real de datas é um diferencial genuíno face a TickTick/Habitica.

**Fragilidades sérias:**
1. **Bug de rótulo confirmado no código:** `AccountOverview.tsx` calcula `bestStreak = habits.reduce((max, h) => Math.max(max, h.streak || 0), 0)` e apresenta-o como **"Melhor sequência ativa"** — que é o máximo dos streaks *correntes*, não o recorde histórico. O utilizador que teve 40 dias e quebrou vê "3 dias" onde espera ver 40. O recorde histórico **não é persistido em lado nenhum** (`Habit` não tem `bestStreak`), e não é recuperável de forma fiável sem recomputar todo o `history`. **Perda de dado motivacional — e o dado motivacional É o produto neste módulo.**
2. **Só existe binário.** `history: string[]` de datas. Não há quantidade por dia (8 copos de água, 30 min de leitura, 5 km), nem valor-alvo, nem anotação por check-in. Ironia interna: o Planejamento Diário tem `waterIntake: number` (0–10) hard-coded como campo especial, precisamente porque o módulo de Hábitos não sabe representar um hábito quantitativo. **É uma incoerência arquitetural clara** — um hábito específico foi promovido a campo do modelo por limitação do módulo genérico.
3. **`Habit` não tem `status`** (mesmo defeito de `Goal`): não há arquivar, pausar, nem "férias"/skip day. Um hábito abandonado fica para sempre a puxar o "progresso de hábitos de hoje" do Dashboard para baixo — o que, num módulo cuja função é motivar, é um antipadrão de retenção.
4. **Sem `skip`/dia de descanso legítimo.** RN04 trata ausência como falha absoluta. Para "correr" com plano de descanso, o modelo diário é sempre punitivo — daí o LRD ter de empurrar o utilizador para `weekly` (como no PRD com a Beatriz). Funciona, mas é um workaround.
5. **Crescimento de `history` como jsonb ilimitado.** Cada hábito acumula uma string por dia para sempre num único campo jsonb reescrito a cada toggle, e todo o `saveUserData` passa pelo **mesmo debounce único de 1,5 s partilhado por 8 coleções** (LRD 1.10). A 3 anos são ~1.100 entradas por hábito; com 10 hábitos, cada marcação de um checkbox reescreve o conjunto todo. Risco de performance e de perda de escrita conhecido e não mitigado.
6. **Sem ligação a metas ou a tarefas.** O modelo de dados diz explicitamente "independente". Num produto cuja tese é "tudo é face do mesmo dado", os hábitos são a **ilha** do sistema. Nem entram nas estatísticas da Revisão Semanal (RF29 filtra só tarefas), nem contribuem para o progresso de metas, nem aparecem no Calendário como carga.
7. **Falta a decisão de UX mais importante do módulo: onde se marca um hábito.** Hoje é possível marcar em três lugares (HabitsView, CalendarView, Dashboard). Três superfícies para o mesmo gesto sem uma canónica é sinal de arquitetura funcional difusa — e triplica a probabilidade de bug de fuso (`toISOString()` em `HabitsView.tsx` está explicitamente listado no LRD 1.10).

### 4. Comparação com o mercado
- **vs TickTick Habits:** abaixo da média. TickTick tem hábitos quantitativos, lembretes por hora, secções (manhã/tarde/noite), notas por check-in, arquivamento e recorde histórico de streak. Organiza tem melhor visualização (heatmap 18 semanas) e melhor inteligência (análise de padrões por IA).
- **vs Streaks / Habitica:** abaixo da média em ritual (sem lembretes locais, sem gamificação), na média em visualização.
- **vs Notion/ClickUp:** acima da média — habit tracking neles é sempre uma base de dados improvisada sem cálculo de streak nativo.
- **vs apps com IA contextual:** **acima da média.** A análise de padrões com histórico real de 30 datas por hábito, cacheada 24h, é algo que quase nenhuma app de hábitos faz. É o ativo mais defensável do módulo — e está escondido no Dashboard, não no módulo de Hábitos.
- **Síntese:** visualização e inteligência acima da média; modelo de dados e ritual diário abaixo da média.

### 5. Funcionalidades ausentes ou fracas
- `bestStreak` histórico persistido (**lacuna crítica** — dado motivacional central, hoje incorretamente apresentado).
- Hábitos quantitativos com alvo por dia (**lacuna crítica** — já contornado por hack no Planejamento).
- `status` (arquivar/pausar) e skip/dia de descanso (**lacuna crítica** de retenção).
- Lembretes por horário do dia (parcialmente coberto pelo novo `streakRiskAlert` por email; sem hora configurável nem push).
- Ligação hábito↔meta (**diferencial estratégico**).
- Hábitos nas estatísticas da Revisão Semanal (**melhoria relevante**).
- Nota/observação por check-in (otimização opcional, mas é o input que faria a análise de IA saltar de "padrões temporais" para "causas").
- Recolha de `history` em tabela própria (`habit_checkins`) em vez de jsonb (risco técnico).
- Análise de padrões por IA exposta dentro da própria HabitsView (hoje só no Dashboard).

### 6. Melhorias recomendadas
1. **Corrigir o rótulo e persistir o recorde**: adicionar `bestStreak` a `Habit`, atualizado em `toggleHabitForDate` (`bestStreak = max(bestStreak, streak)`), com backfill único recomputando do `history`. Mostrar em `AccountOverview` como "Melhor sequência de sempre" e o atual como "Sequência ativa".
2. **`targetPerDay` + `unit` + `checkins: {date, value}`**: generaliza o hábito quantitativo e **permite migrar o `waterIntake` do Planejamento para um hábito real**, eliminando a incoerência arquitetural.
3. **`status: active|paused|archived`** + exclusão de não-`active` do cálculo do Dashboard e do snapshot da IA.
4. **`restDays: number[]`** (dias da semana que não contam como falha) para hábitos `daily` — resolve o caso "correr" sem forçar migração para `weekly`.
5. **Centralizar a data "hoje" em `todayLocalStr()`** (que já existe em `data/dateUtils.ts`, confirmado no `AutomationView.tsx`) em `HabitsView`, `CalendarView` e `App.tsx`. Fecha o risco de fuso do LRD 1.10 no módulo onde ele é mais caro: um toggle na data errada quebra um streak real.
6. **Migrar `history` para tabela `habit_checkins`** (habit_id, date, value) com índice único (habit_id, date) — retira o hábito do debounce partilhado e torna a marcação idempotente e atómica.
7. **Trazer o insight de IA para a HabitsView**, por hábito, junto ao heatmap — é onde o utilizador está quando se pergunta "porque é que falho às quartas?".
8. **Expor `streakRiskAlert` no próprio módulo de Hábitos** (hoje só descoberto em Configurações → Notificações). A funcionalidade que salva o streak está escondida do ecrã do streak.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| `bestStreak` persistido + rótulo correto | Correção de incoerência interna | Alto | Baixo | **Alto impacto / baixo esforço** | Bug confirmado em `AccountOverview.tsx`; destrói o dado motivacional central |
| `status` (arquivar/pausar) | Padrão de mercado | Alto | Baixo | **Alto impacto / baixo esforço** | Hábito morto sabota o próprio Dashboard que devia motivar |
| `todayLocalStr()` em todo o módulo | Correção de incoerência interna | Alto | Baixo | **Alto impacto / baixo esforço** | Utilitário já existe; risco documentado no LRD 1.10 |
| Expor alerta de streak dentro de Hábitos | Melhoria relevante | Médio | Muito baixo | **Alto impacto / baixo esforço** | Feature nova (Fase 11.2) invisível onde importa |
| Hábitos quantitativos (`value`/`unit`) | Padrão de mercado | Alto | Médio-alto | **Alto impacto / alto esforço** | Remove o hack do `waterIntake` e desbloqueia Saúde/Estudos |
| `restDays` | Paridade competitiva | Médio | Baixo | **Alto impacto / baixo esforço** | Elimina punição injusta em hábitos com descanso planeado |
| `habit_checkins` em tabela própria | Correção de risco técnico | Médio | Médio | **Alto impacto / alto esforço** | jsonb crescente + debounce partilhado = perda de escrita a prazo |
| Insight de IA na HabitsView | Oportunidade de diferenciação | Médio-alto | Baixo | **Alto impacto / baixo esforço** | Ativo mais defensável do módulo está no ecrã errado |
| Hábito ↔ Meta | Diferencial estratégico | Alto | Alto | **Alto impacto / alto esforço** | Retira os hábitos do isolamento e cumpre a tese do produto |
| Nota por check-in | Otimização opcional | Baixo-médio | Baixo | **Baixo impacto / baixo esforço** | Melhora qualidade da análise de IA, sem valor isolado |

### 8. Veredito do módulo
**Maturidade: 6/10.** Melhor motor de streak e melhor visualização do que o esforço investido sugere, mas com um bug de dado motivacional confirmado no código, um modelo de dados binário que já forçou um hack noutro módulo, e zero integração com metas. É o módulo com maior *retorno por linha corrigida* de todo o produto.

---

## Calendário

### 1. Função no produto
Deveria ser o plano temporal do sistema — onde tarefas, prazos de metas, hábitos e planejamento diário se cruzam num único eixo. Hoje é, na prática, um **visualizador mensal de tarefas com edição embutida de planejamento diário e marcação de hábitos** (RF27, RF28). É também o ponto de contacto com o mundo real via Google Calendar (RF48–RF50), embora essa integração viva no backend, não neste módulo.

### 2. O que já existe
- Vista **mensal** com navegação de mês (LRD 3.6).
- Até **2 tarefas por célula de dia** + indicador de **workload** por dia (RF27).
- Painel lateral do dia selecionado com tarefas/hábitos/planejamento daquele dia (LRD 3.6).
- Edição do planejamento diário e marcação de hábitos sem sair da view (RF28).
- Sincronização automática one-way de tarefas com `dueDate` → eventos **de dia inteiro** no Google Calendar primário; PATCH ao mudar data, DELETE ao apagar; vínculo persistido em `task_calendar_links` (RF48, RF49, RN13); falhas silenciosas por design (RF50).

### 3. Avaliação crítica
**Onde está forte:** o design da sincronização é tecnicamente correto e melhor do que o típico — o backend decide POST vs PATCH consultando `task_calendar_links` (RN13), tratando 404 como "apagado manualmente no Google, recriar". Isso evita a duplicação de eventos que assola integrações caseiras. E a decisão de embutir planejamento+hábitos no dia selecionado (RF28) é boa UX: transforma o calendário num ponto de entrada de trabalho, não só de leitura.

**Fragilidades sérias:**
1. **Só existe vista mensal.** Sem vista de semana nem de dia. Para uma app de produtividade pessoal, a semana é a unidade de trabalho dominante (é a unidade que o próprio produto usa em Revisão Semanal, streaks semanais e heatmap!). **Incoerência interna:** todo o resto do produto pensa em semanas Seg–Dom; o Calendário só pensa em meses.
2. **Não existe tempo.** `Task.dueDate` é uma string de data e a sincronização cria explicitamente eventos **sem horário** (`start.date`/`end.date`, RF48). Não há hora, não há duração, não há estimativa. Consequência: **time blocking é estruturalmente impossível** — e time blocking é a categoria inteira onde Sunsama, Motion e Morgen competem.
3. **O `workload` por dia é indefendível sem duração.** Se não há estimativa de esforço, "carga do dia" só pode ser contagem de tarefas (ou soma de prioridades). Mostrar "carga" a partir de contagem induz decisões erradas: 5 tarefas triviais parecem mais pesadas do que 1 tarefa de 6 horas. **Informação insuficiente** sobre a fórmula exata (não recebi `CalendarView.tsx`), mas o modelo de dados não permite nenhuma fórmula credível.
4. **Sincronização é one-way.** O Google Calendar recebe, nunca informa. O calendário do Organiza é, portanto, **cego às reuniões reais do utilizador** — que é exatamente a informação que decide se um dia tem espaço. Um calendário de produtividade que não vê os compromissos do utilizador dá conselhos errados, e o assistente de IA (que responde "o que devo priorizar hoje?") herda essa cegueira.
5. **"2 tarefas por célula" é um limite arbitrário e opaco** se não houver affordance de "+3 mais" (não documentado). Numa auditoria de UX isto é ocultação de informação sem sinal.
6. **Sem drag-and-drop para reagendar.** O Kanban tem drag-and-drop (RF15), o Calendário não é documentado como tendo. Arrastar uma tarefa de dia para dia é o gesto mais esperado num calendário — e a ausência é uma **inconsistência de interação** dentro do próprio produto.
7. **`targetDate` de metas, `Plan` e revisões não aparecem** no Calendário. Só tarefas e hábitos. Metade da intenção do produto é invisível no eixo do tempo.

### 4. Comparação com o mercado
- **vs Sunsama / Motion / Morgen:** **muito abaixo da média** — e não por falta de polimento, mas por ausência de modelo temporal (hora, duração, sincronização bidirecional). Estas ferramentas *são* o calendário; aqui o calendário é uma vista secundária.
- **vs Google Calendar:** não comparável como calendário; a integração one-way é o mínimo viável e está bem implementada tecnicamente.
- **vs TickTick (vista de calendário + duração de tarefa):** abaixo da média.
- **vs Notion Calendar:** abaixo da média (sem vistas de semana/dia, sem bidirecional).
- **vs ClickUp Calendar view:** abaixo da média.
- **Único ponto na média ou acima:** a edição de planejamento diário e marcação de hábitos dentro do dia selecionado — isso é uma boa ideia que quase nenhuma das referências faz.

### 5. Funcionalidades ausentes ou fracas
- **Vista de semana** (lacuna crítica; contradiz a semana Seg–Dom que rege o resto do produto).
- **Hora e duração/estimativa na tarefa** (lacuna crítica; sem isto, calendário, workload e IA são todos cegos).
- **Sincronização bidirecional / importação de eventos do Google** (lacuna crítica para a credibilidade do módulo e da IA).
- Drag-and-drop para reagendar (melhoria relevante, alta expectativa de utilizador).
- Marcadores de `targetDate` de metas e de planos (melhoria relevante).
- Indicador "+N mais" nas células com >2 tarefas (otimização, mas de honestidade de informação).
- Time blocking / auto-agendamento por prioridade (diferencial estratégico, dependente de duração).
- Feed iCal exportável e outros provedores (PRD 2.6 já o coloca fora de escopo, e o PRD 2.7 item 5 já o sequencia corretamente — concordo com a decisão de esperar).

### 6. Melhorias recomendadas
1. **Vista de semana Seg–Dom** reutilizando o mesmo componente de célula e a função `getWeekBounds` já usada na Revisão (RN08). Reaproveitamento alto, coerência conceptual imediata.
2. **`Task.dueTime?` + `Task.estimateMinutes?`** (ambos opcionais, retrocompatíveis). Isto é a pedra angular: destrava workload real, time blocking, eventos com hora no Google e conselhos de IA com noção de capacidade.
3. **Workload baseado em `estimateMinutes` somado**, com fallback explícito para contagem quando não há estimativa — e **rotular o fallback na UI** ("carga estimada por nº de tarefas") para não fingir precisão.
4. **Importação read-only de eventos do Google** para o dia/semana (busy blocks), mesmo sem edição. Esforço moderado (a autenticação, `refresh_token` e rate limiting já existem em `google_tokens`/`calendarLimiter`) e efeito grande: o calendário e a IA passam a ver a realidade.
5. **Drag-and-drop de tarefa entre dias** → altera `dueDate` → dispara o sync existente. Consistência com o Kanban.
6. **Marcadores de meta (`targetDate`) e de plano no calendário**, distinguidos visualmente de tarefas.
7. **Afordância "+N mais"** por célula.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Vista de semana | Padrão de mercado + coerência interna | Alto | Médio | **Alto impacto / alto esforço** | Todo o produto raciocina em semanas Seg–Dom; só o calendário não |
| `dueTime` + `estimateMinutes` | Padrão de mercado | Muito alto | Médio | **Alto impacto / alto esforço** | Pré-requisito de workload real, time blocking e IA com noção de capacidade |
| Drag-and-drop para reagendar | Paridade competitiva | Médio-alto | Baixo | **Alto impacto / baixo esforço** | Gesto esperado; a infraestrutura de sync já reage a mudança de `dueDate` |
| "+N mais" na célula | Correção de incoerência interna | Médio | Muito baixo | **Alto impacto / baixo esforço** | Hoje esconde informação sem avisar |
| Import read-only de eventos Google | Paridade competitiva | Alto | Médio-alto | **Alto impacto / alto esforço** | Sem isto o módulo e o assistente aconselham sobre um dia que não existe |
| Workload rotulado honestamente | Correção de incoerência interna | Médio | Muito baixo | **Alto impacto / baixo esforço** | Métrica atual não é defensável sem duração |
| Metas/planos no calendário | Melhoria relevante | Médio | Baixo | **Alto impacto / baixo esforço** | `targetDate` já existe e é hoje inerte |
| Time blocking automático | Diferencial estratégico | Alto | Muito alto | **Alto impacto / alto esforço** | Só depois de hora+duração+eventos reais; é o caminho para competir com Motion |

### 8. Veredito do módulo
**Maturidade: 4,5/10 — o módulo mais fraco desta rodada.** A implementação existente é correta e a integração com Google é tecnicamente bem-feita, mas o módulo é bidimensional (dia, não hora) num domínio que é sobre tempo. Não recomendo tentar competir com Motion/Sunsama; recomendo **tornar o Calendário honesto e completo dentro da tese do produto** (semana, hora opcional, eventos reais visíveis) antes de qualquer ambição de auto-agendamento.

---

## Revisão Semanal

### 1. Função no produto
É o **ritual** do produto e a sua métrica de sucesso nº1 declarada ("taxa de fecho de revisão semanal", PRD 2.5). É também o momento em que o produto entrega o seu argumento mais forte face a um LLM genérico: estatísticas reais + rascunho de IA sobre dado real + focos da próxima semana ligados a tarefas que existem de facto.

### 2. O que já existe
- Estatísticas automáticas da semana corrente (Seg–Dom) — concluídas/pendentes — calculadas ao vivo das tarefas reais, sem formulário paralelo (RF29).
- Rascunho por IA: parágrafo de aprendizados + 3 prioridades, a partir de tarefas/metas/hábitos (RF32, prompt integral no LRD 3.5).
- Até 3 `focusNextWeek` como `PriorityItem` (texto livre **ou** ligado a uma tarefa real) — o mesmo modelo do Planejamento Diário (RF33, RN09).
- `wellbeingScore` (1–5).
- Idempotência por semana: gravar duas vezes na mesma semana **atualiza** em vez de duplicar (RF30, RN08).
- Limites elevados para 15 `completedHighlights` e 15 `pendingItems` (RF31 — correção já feita, o limite era 4/3).
- Histórico de revisões listado, com botão "Nova Revisão".

### 3. Avaliação crítica
**Onde está forte:** a arquitetura funcional é a melhor do produto. Estatísticas derivadas do dado real (não de auto-relato), idempotência por semana, e `PriorityItem` reutilizado entre Planejamento e Revisão — isto é reutilização conceptual limpa e é *exatamente* a promessa do PRD a funcionar.

**Fragilidades sérias:**
1. **A semana não é editável e é sempre a semana corrente (RN08, RF29).** Isto quebra o caso de uso mais comum de todos: **fazer a revisão da semana passada na segunda-feira de manhã.** Quem abre a app na segunda para fechar a semana anterior recebe estatísticas de uma semana com ~0 tarefas e não tem forma de corrigir. Também impede recuperar uma semana esquecida. É a **lacuna crítica nº1 do módulo** e trabalha diretamente contra a métrica de sucesso nº1 do PRD.
2. **As estatísticas filtram por `dueDate`, não por data de conclusão (RF29).** Isto está estruturalmente errado como medida de "o que fiz esta semana": uma tarefa vencida em março e concluída hoje **não conta**; uma tarefa com prazo sexta e concluída no mês passado conta como desta semana. A causa raiz é que **`Task` não tem `completedAt`** (confirmado em `types.ts`, LRD 3.3). Sem esse campo, nenhuma analítica de produtividade do produto pode ser correta — nem aqui, nem no Dashboard, nem no digest da Fase 11.2.
3. **A revisão só fala de tarefas.** Nem metas (progresso ganho na semana), nem hábitos (dias cumpridos, streaks mantidos/quebrados), nem planejamento diário (quantos dias tiveram plano; humor médio; aderência às 3 prioridades diárias). O prompt de IA **recebe** metas e hábitos (LRD 3.5), mas a UI não mostra nada disso ao utilizador — logo o utilizador não pode verificar nem corrigir o que a IA afirma. Assimetria má: a IA sabe mais do que o ecrã mostra.
4. **O loop não fecha para a frente.** `focusNextWeek` liga-se a tarefas existentes, mas não há ação para **criar** a tarefa a partir do foco, nem para carregar esses focos automaticamente no Planejamento Diário de segunda-feira. O PRD promete que "concluir essa tarefa no Dashboard fecha o loop da revisão" — o retorno funciona, o *envio* não.
5. **`wellbeingScore` não é tendência.** Recolher 1–5 semanalmente e nunca mostrar a série temporal é desperdiçar o único dado subjetivo longitudinal do produto. O gráfico de bem-estar vs tarefas concluídas seria um dos ecrãs mais interessantes do sistema, e o dado já está gravado.
6. **Sem lembrete** — parcialmente resolvido: `weeklyReviewReminder` já existe nas preferências de notificação (`AccountSettingsTab.tsx`, Fase 11.2). ⚠️ **LRD/PRD desatualizados neste ponto.** Falta informação sobre dia/hora configuráveis.
7. **`reviews.period_start/period_end` + `content` jsonb** sem unicidade em BD: a idempotência da RN08 é imposta **no cliente** (`ReviewView.tsx`). Duas sessões abertas gravam duas revisões da mesma semana. O DDL inferido (LRD 3.3) não tem `unique (user_id, period_start, period_end)`. **Risco técnico concreto.**

### 4. Comparação com o mercado
- **vs Sunsama (weekly review/planning nativo):** **na média ou ligeiramente acima** no cálculo automático, abaixo na fluidez (Sunsama arrasta pendentes para a semana seguinte de forma nativa; aqui não há carry-over).
- **vs Reflect / Roam (weekly notes):** **acima da média** — lá a revisão é uma página em branco; aqui é dado real + rascunho de IA.
- **vs ClickUp/Notion dashboards:** acima da média em ritual e opinião, abaixo em analítica visual (nenhum gráfico).
- **vs Todoist/TickTick:** acima da média (Todoist tem apenas relatório de produtividade/karma, sem ritual de reflexão).
- **Síntese: é o módulo em que o Organiza está mais próximo de ser melhor do que o mercado** — e as duas correções que faltam (semana selecionável, `completedAt`) são pequenas em esforço.

### 5. Funcionalidades ausentes ou fracas
- **Selecionar a semana a revisar** (crítica).
- **`Task.completedAt` e estatísticas baseadas nele** (crítica; contamina Dashboard e digest também).
- Unicidade em BD por (user_id, período) (crítica, risco de duplicado).
- Blocos de Metas / Hábitos / Aderência do Planejamento na revisão (melhoria relevante alta).
- Carry-over: mover pendentes da semana para a próxima; criar tarefa a partir de um foco (melhoria relevante).
- Tendência de `wellbeingScore` e de tarefas concluídas por semana (diferencial de retenção, dado já existe).
- Comparação semana vs semana anterior ("+12% concluídas") (melhoria relevante).
- Revisão mensal/trimestral, alinhada com `timeFrame` das metas (diferencial estratégico).
- Exportar/partilhar a revisão (PDF/markdown) (otimização opcional).

### 6. Melhorias recomendadas
1. **Seletor de semana** (padrão "semana corrente"; permitir semanas anteriores e um estado explícito "semana ainda a decorrer"). Recalcular estatísticas conforme a semana escolhida. Manter RN30 (upsert por par de datas) — que já suporta isto sem alteração.
2. **Adicionar `completedAt` a `Task`**, preenchido em `toggleTaskStatus`, e mudar o filtro de RF29 para *"concluídas cuja `completedAt` cai na semana"* + *"pendentes cuja `dueDate` cai na semana"*. Backfill: para tarefas já concluídas, usar `updatedAt` como aproximação declarada.
3. **`unique (user_id, period_start, period_end)`** na tabela `reviews` (e formalizar o DDL, que o LRD 1.10 já sinaliza como inexistente).
4. **Três blocos novos de estatística**: Metas (progresso ganho, dos snapshots propostos em Metas), Hábitos (dias cumpridos/meta, streaks mantidos e quebrados), Planejamento (dias com plano preenchido, % de prioridades diárias concluídas, humor dominante). Assim a UI mostra o mesmo universo que a IA já recebe.
5. **Carry-over com um clique**: "mover N pendentes para a próxima semana" (reagenda `dueDate`) e "criar tarefa" a partir de um `focusNextWeek` de texto livre — fecha o loop no sentido que hoje falta.
6. **Sparkline de 12 semanas** de concluídas e de `wellbeingScore` no topo da revisão. Custo baixo, é dado já gravado, e é o que faz o utilizador voltar às sextas.
7. **Semear o Planejamento Diário de segunda** com os `focusNextWeek` da última revisão.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Seletor de semana | Correção de incoerência interna | Muito alto | Baixo | **Alto impacto / baixo esforço** | Impossível hoje revisar a semana passada na 2ª feira; ataca a métrica nº1 do PRD |
| `Task.completedAt` + filtro correto | Correção de incoerência interna | Muito alto | Médio | **Alto impacto / alto esforço** | Sem isto nenhuma estatística do produto é verdadeira |
| Unicidade em BD por período | Correção de risco técnico | Médio-alto | Muito baixo | **Alto impacto / baixo esforço** | RN08 é imposta só no cliente |
| Blocos de Metas/Hábitos/Planejamento | Paridade + coerência | Alto | Médio | **Alto impacto / alto esforço** | A IA já vê estes dados; o utilizador não |
| Carry-over + criar tarefa a partir do foco | Padrão de mercado (Sunsama) | Alto | Baixo | **Alto impacto / baixo esforço** | O loop só funciona num sentido hoje |
| Sparklines de 12 semanas | Oportunidade de diferenciação | Médio-alto | Baixo | **Alto impacto / baixo esforço** | Dado já gravado e nunca mostrado |
| Semear planejamento de 2ª com focos | Diferencial estratégico | Médio-alto | Baixo | **Alto impacto / baixo esforço** | Materializa literalmente a tese "faces do mesmo dado" |
| Comparação com semana anterior | Melhoria relevante | Médio | Baixo | **Baixo impacto / baixo esforço** | Bom, mas depende de `completedAt` para ser honesto |
| Revisão mensal/trimestral | Diferencial estratégico | Médio | Alto | **Baixo impacto / alto esforço** | Faz sentido só depois de a semanal ter aderência medida |
| Exportar revisão | Otimização opcional | Baixo | Baixo | **Baixo impacto / baixo esforço** | Uso pessoal raramente partilha |

### 8. Veredito do módulo
**Maturidade: 6,5/10 com o teto mais alto do produto.** Conceptualmente é o melhor módulo e o mais diferenciado face ao mercado; funcionalmente tem duas falhas que o tornam parcialmente não-utilizável (semana fixa) e parcialmente não-verdadeiro (`dueDate` como proxy de conclusão). Corrigidas essas duas, este módulo passa a ~8,5 e torna-se o argumento de venda do produto.

---

## Notas

### 1. Função no produto
Camada de captura de contexto que não cabe num título de tarefa (PRD 2.4). Funciona como anexo textual a tarefas e metas, e como repositório solto de pensamento. Não é (e não pretende ser) um segundo cérebro tipo Obsidian/Reflect.

### 2. O que já existe
- CRUD com título, conteúdo, `linkedTaskId?`, `linkedGoalId?`, anexos (RF34).
- Busca local dentro da view + inclusão na busca global (RF47, até 4 resultados por grupo, filtro em memória por título/conteúdo).
- Notas visíveis inline em Tarefas (só ao editar tarefa existente, RF13) e em Metas.
- Desvinculação segura: apagar tarefa limpa `linkedTaskId`; apagar meta limpa `linkedGoalId` (RN02).
- Apagar nota pergunta o destino dos anexos ligados (RF35).
- Notas recentes no Dashboard (4 itens) e no snapshot da IA (8 itens).
- Contador "Notas criadas" em `AccountOverview` (confirmado no código).

### 3. Avaliação crítica
**Onde está forte:** a ligação bidirecionalmente segura a tarefa e meta é o que dá razão de existir ao módulo, e a política de anexos/desvinculação é consistente com o resto do sistema. Como "campo de descrição expandido e reutilizável", cumpre.

**Fragilidades sérias:**
1. **Conteúdo é texto simples.** `content: string` e nenhum RF menciona formatação, markdown renderizado, checklists, títulos ou blocos. Para notas de reunião, planeamento de estudo ou log de decisões — os casos reais das 3 personas — texto puro é abaixo do aceitável em 2026. Nem markdown *renderizado em leitura* (esforço mínimo, ganho grande) existe.
2. **Sem tags e sem pastas.** A única classificação possível é o vínculo a uma tarefa/meta. Uma nota que não pertence a nenhuma tarefa nem meta é **inencontrável exceto por busca literal**. Note-se que Notas é o único módulo de conteúdo do produto **sem `Category`** — Task, Goal, Habit e TaskTemplate têm; Plan tem `PlanCategory`; Note não tem nada. **Incoerência interna clara e barata de corrigir.**
3. **Vínculo é 0-ou-1 por tipo, e só para 2 tipos.** Não é possível ligar uma nota a duas tarefas, nem a um plano, nem a um hábito, nem a uma revisão semanal. Não há backlinks nem menções. Como "camada de contexto do sistema", o alcance é metade do sistema.
4. **Busca é em memória, sobre o que já está carregado, limitada a 4 por grupo (RF47).** Para tarefas isto é aceitável; para notas — o único tipo de conteúdo cujo *corpo* é longo — é insuficiente: não há ranking por relevância, não há realce do trecho encontrado, não há paginação, não há busca full-text no Postgres. À medida que as notas crescem, é o primeiro lugar do produto onde a busca deixa de ser útil.
5. **Zero IA num módulo feito de texto**, num produto que tem um LLM router pronto com 4 endpoints. Não há resumir, não há extrair tarefas de uma nota, não há sugerir a que meta a nota pertence. É a **oportunidade de diferenciação mais óbvia e mais barata de todo o produto**: a infraestrutura está construída e está a ser usada em Tarefas, Dashboard e Revisão — mas não onde há texto.
6. **Sem versões, sem histórico de edição.** O `activity_log` registra created/deleted em notas, mas não edições (nem diffs). Sobrescrever acidentalmente uma nota longa é perda definitiva.
7. **Sem daily notes / captura rápida dedicada.** O Dashboard tem captura rápida de *tarefa*; não há captura rápida de nota. E o Planejamento Diário tem `quickNotes` como campo próprio — **outra vez o padrão do `waterIntake`**: um módulo genérico fraco levou a que se criasse um campo especial noutro módulo. `DailyPlanning.quickNotes` é, conceptualmente, uma nota diária que não é uma `Note`.

### 4. Comparação com o mercado
- **vs Notion / Anytype:** muito abaixo da média (blocos, bases de dados, relações, templates, vistas). Comparação parcialmente injusta e o produto acerta em não competir aqui — mas a ausência de *markdown* não é uma escolha de posicionamento, é uma lacuna.
- **vs Reflect:** abaixo da média nos dois pilares de Reflect — backlinks e IA sobre as notas. O segundo pilar (IA) está ao alcance imediato do Organiza.
- **vs Obsidian:** não comparável (local-first, plugins).
- **vs Todoist/TickTick notas em tarefas:** **na média** — o Organiza é melhor por as notas serem entidades reutilizáveis e por poderem ligar-se a metas.
- **vs ClickUp Docs:** abaixo da média.
- **Síntese:** como "notas ligadas ao trabalho", está na média; como "camada de conhecimento", está abaixo. E não usa o ativo que já tem (IA).

### 5. Funcionalidades ausentes ou fracas
- **Markdown (mínimo: renderizado em leitura + toolbar básica)** — lacuna crítica de expectativa.
- **`Category` e/ou tags em `Note`** — lacuna crítica de organização; incoerência com todos os outros módulos.
- Busca full-text no servidor com realce de trecho — melhoria relevante (e cresce em importância com o volume).
- Múltiplos vínculos e vínculo a `Plan` — melhoria relevante.
- IA sobre a nota: resumir, extrair tarefas, sugerir vínculo — **diferencial estratégico de baixo esforço**.
- Histórico de edições / versões — melhoria relevante (proteção contra perda).
- Unificar `DailyPlanning.quickNotes` com uma nota diária real — correção de incoerência interna.
- Fixar/favoritar notas, ordenação por atualização — otimização opcional.

### 6. Melhorias recomendadas
1. **Renderizar markdown em modo leitura** e manter textarea simples em edição. Uma biblioteca, zero mudança de schema, salto grande de perceção de qualidade.
2. **Adicionar `category: Category` a `Note`** (com as mesmas 5 categorias do resto do sistema) e filtro na view. Corrige a incoerência e torna as notas navegáveis sem busca.
3. **"Extrair tarefas desta nota" e "Resumir"** via `callLLM` — reaproveitando o padrão dos endpoints existentes (`/api/gemini/suggest-task` já sabe devolver JSON com categoria/prioridade; extrair uma lista de títulos é o mesmo padrão). As tarefas criadas nascem já com `linkedTaskId` de volta para a nota. **Este é o item de maior alavancagem do módulo.**
4. **Busca full-text no Postgres** (`tsvector` sobre title+content) exposta na busca global, com realce do trecho, e paginação para o grupo de notas.
5. **Permitir vincular nota a `Plan`** e admitir múltiplos vínculos (tabela de junção `note_links`), preservando os campos atuais por retrocompatibilidade.
6. **Salvar versão anterior a cada gravação com debounce** (últimas 5), reaproveitando o `activity_log` ou uma tabela `note_revisions`.
7. **Converter `quickNotes` do Planejamento numa nota do dia real** (`Note` com `category` e vínculo à data) — remove a duplicação conceptual e faz o conteúdo diário aparecer na busca global, que hoje não o vê.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Markdown renderizado em leitura | Padrão de mercado | Alto | Baixo | **Alto impacto / baixo esforço** | Texto puro é abaixo do mínimo esperado; sem mudança de schema |
| `category` em `Note` + filtro | Correção de incoerência interna | Alto | Baixo | **Alto impacto / baixo esforço** | Único módulo de conteúdo sem classificação |
| IA: extrair tarefas / resumir nota | Oportunidade de diferenciação | Alto | Baixo-médio | **Alto impacto / baixo esforço** | Infra de LLM já existe e não é usada onde há texto |
| Busca full-text + realce | Paridade competitiva | Médio-alto | Médio | **Alto impacto / alto esforço** | Busca em memória, 4 por grupo, degrada com o volume |
| Versões da nota | Melhoria relevante | Médio | Médio | **Baixo impacto / alto esforço** | Protege contra perda, mas evento raro |
| Múltiplos vínculos + vínculo a Plan | Melhoria relevante | Médio | Médio | **Baixo impacto / alto esforço** | Aumenta alcance da camada de contexto |
| Unificar `quickNotes` com nota do dia | Correção de incoerência interna | Médio | Médio | **Alto impacto / alto esforço** | Elimina duplicação conceptual e torna o conteúdo pesquisável |
| Fixar/ordenar notas | Otimização opcional | Baixo | Muito baixo | **Baixo impacto / baixo esforço** | Conforto |

### 8. Veredito do módulo
**Maturidade: 4,5/10.** Cumpre o mínimo prometido no PRD ("captura de contexto que não cabe num título de tarefa") e nada mais. Não recomendo transformá-lo em Notion — recomendo três correções cirúrgicas (markdown, categoria, IA sobre a nota) que custam pouco e mudam a perceção de qualidade de todo o produto, porque notas são o módulo em que o utilizador escreve com as próprias mãos.

---

## Histórico / Auditoria

### 1. Função no produto
Transparência sobre "o que mudou e quando", sem esforço extra do utilizador (PRD 2.4, P2). Além disso — e isto é o mais importante e provavelmente não intencional — o `activity_log` é **infraestrutura funcional do motor de automação**: a idempotência diária das regras (RN07/RF41) é derivada da leitura do próprio histórico.

### 2. O que já existe
- Registo de `created`, `completed`, `status_changed`, `deleted` sobre `task|goal|habit|note|plan` (RF39).
- **Snapshot do título** no momento da ação, para o registo permanecer legível após a entidade ser apagada (RF39) — boa decisão de design.
- Escrita otimista no cliente + fire-and-forget no Supabase: falha de rede não bloqueia a ação principal (RF39, RNF06).
- `fetchActivityLog(userId, limit = 100)`.
- Lista cronológica com ícone/cor por ação e tempo relativo ("agora mesmo", "há Xmin", "há Xh", "há Xd") (LRD 3.6).
- ⚠️ **Filtros por tipo** — sugeridos pelo texto do próprio código (`AccountOverview.tsx`: "Toda a atividade da tua conta, **com filtros por tipo**"), mas ausentes do LRD 3.6. Provável funcionalidade nova; **informação insuficiente** para avaliar profundidade.
- Atalho dedicado a partir da Visão Geral da conta (confirmado no código).

### 3. Avaliação crítica
**Onde está forte:** o snapshot do título é a decisão certa e muitas implementações de audit log falham nisto. Fire-and-forget é a escolha certa para uso pessoal. E o `entityId` sem FK real (deliberado, LRD 1.8) é coerente com querer registar o que já não existe.

**Fragilidades sérias:**
1. **Só 4 ações e nenhuma edição de campo.** Renomear uma tarefa, mudar a data-limite, mudar prioridade, editar uma meta, alterar milestones — **nada disto é registado**. Isto é grave por dois motivos: (a) esvazia a promessa de "o que mudou e quando", já que o que muda mais são precisamente prazos e prioridades; (b) o histórico **não regista mudanças feitas pela automação quando o efeito é `raise_priority`**… exceto por um detalhe frágil: a RN07 diz que a guarda de idempotência procura entradas `status_changed` cujo `details` comece por `automação "{nome}"`. Ou seja, `raise_priority` é registado como `status_changed` para caber no esquema. **Estamos a registar uma coisa como outra por falta de vocabulário de ações.**
2. **A idempotência da automação depende de *parsing de string* de um campo de texto livre.** Se o utilizador renomear uma regra, a guarda deixa de reconhecer as aplicações anteriores. Se um nome de regra contiver caracteres que interfiram com o `startsWith`, comportamento imprevisível. Combinado com a escrita ser **fire-and-forget** (pode falhar silenciosamente), a consequência é concreta: **se a gravação do log falhar, a regra pode reaplicar-se à mesma tarefa** — a idempotência prometida pela RN07 é probabilística, não garantida. **Este é o risco técnico mais sério desta rodada.**
3. **Sem paginação** (LRD 1.10 já o admite): 100 entradas é ~2 semanas de uso ativo. Depois disso, o histórico mente por omissão sem dizer que está truncado.
4. **Sem undo / restaurar.** Um log de auditoria que sabe exatamente o que foi apagado, e quando, e com que título — e não oferece desfazer — é valor deixado na mesa. Especialmente porque as exclusões usam `window.confirm()` simples na maioria dos módulos (RN10) e o produto **não tem lixeira**.
5. **Sem navegação para a entidade.** Nada indica que clicar numa entrada leve à tarefa/meta correspondente. Um log que não é ponto de partida de ação é só um extrato.
6. **Sem retenção nem exportação.** A tabela cresce para sempre e **não está incluída no backup JSON** (RF42 lista tasks/goals/habits/planning/reviews/plans/notes/templates — sem `activityLog`, `attachments` nem `automationRules`). Ver secção de Configurações: isto afeta a alegação de portabilidade RNF09.

### 4. Comparação com o mercado
- **vs Notion (histórico de página + restaurar versões):** abaixo da média — Notion restaura, o Organiza só narra.
- **vs ClickUp (activity feed por tarefa, com diff de campos):** abaixo da média — falta o diff e falta o contexto local (histórico *dentro* da tarefa, não só global).
- **vs Todoist (Atividade + "Completed tasks" + desfazer):** abaixo da média, sobretudo por não haver desfazer.
- **vs TickTick/Sunsama:** na média (nenhum dos dois faz auditoria a sério).
- **Enquadramento honesto:** para uso individual, ninguém escolhe uma app por causa do log de auditoria. Este módulo **não deve ser prioridade de features**, mas **deve ser prioridade de fiabilidade**, porque a automação depende dele. É um módulo de infraestrutura disfarçado de módulo de utilizador.

### 5. Funcionalidades ausentes ou fracas
- **Registar `updated` com diff de campos** (lacuna crítica para o propósito declarado).
- **Vocabulário de ações próprio** (`priority_raised`, `automation_applied`, `updated`) em vez de reaproveitar `status_changed` (correção de incoerência interna).
- **Idempotência da automação em tabela própria** (`automation_runs`: rule_id, task_id, date, único) em vez de parsing de string (correção de risco técnico — **prioridade máxima do módulo**).
- Paginação / scroll infinito (lacuna crítica de utilidade).
- Undo / restaurar item apagado (diferencial + rede de segurança).
- Navegação da entrada para a entidade (melhoria relevante).
- Histórico por entidade, dentro da tarefa/meta (melhoria relevante).
- Inclusão no backup e política de retenção (melhoria relevante).
- Filtros por tipo/ação/período — ⚠️ possivelmente já existe; confirmar.

### 6. Melhorias recomendadas
1. **Criar `automation_runs`** com índice único `(rule_id, task_id, run_date)` e passar a RN07 a depender dela. Deixa o `activity_log` ser apenas narrativo (o que deve ser) e torna a idempotência garantida em vez de inferida. Desacopla dois módulos que hoje estão soldados por uma string.
2. **Adicionar `updated` + `changes` (jsonb com campo/antes/depois)** ao log, no mínimo para `dueDate`, `priority`, `status`, `title` de tarefas e para metas/milestones.
3. **Ações tipadas** (`priority_raised`, `automation_applied`) e migração dos registos existentes por leitura do prefixo `details` — uma vez só, e nunca mais depender disso em runtime.
4. **Paginação** ("carregar mais 100", `createdAt < cursor`) e indicação explícita de truncamento.
5. **Undo para exclusões**: gravar payload serializado da entidade apagada em `activity_log.details` (ou tabela `deleted_items` com retenção de 30 dias) e oferecer "Restaurar" na entrada. Alto valor percebido, esforço médio, e reforça a política já madura de "nunca apagar em cascata" (RN02).
6. **Clicar na entrada → abrir a entidade** (quando ainda existir), com estado vazio explícito quando já não existir.
7. **Incluir `activityLog`, `automationRules` e o índice de anexos no backup JSON** — ver Configurações.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| `automation_runs` (idempotência real) | Correção de risco técnico | Alto | Baixo-médio | **Alto impacto / baixo esforço** | RN07 depende de parsing de string + escrita fire-and-forget; pode reaplicar regras |
| Paginação | Correção de incoerência interna | Médio-alto | Baixo | **Alto impacto / baixo esforço** | Limite de 100 já reconhecido no LRD 1.10; hoje trunca sem avisar |
| Ações tipadas | Correção de incoerência interna | Médio | Baixo | **Alto impacto / baixo esforço** | `raise_priority` gravado como `status_changed` é dado errado |
| Registar `updated` com diff | Padrão de mercado | Alto | Médio | **Alto impacto / alto esforço** | Sem isto o módulo não cumpre o que o PRD lhe atribui |
| Undo / restaurar | Oportunidade de diferenciação | Alto | Médio-alto | **Alto impacto / alto esforço** | Não há lixeira e as exclusões usam confirm simples |
| Clicar → abrir entidade | Melhoria relevante | Médio | Baixo | **Alto impacto / baixo esforço** | Transforma extrato em ponto de partida |
| Histórico dentro da entidade | Paridade competitiva | Médio | Médio | **Baixo impacto / alto esforço** | Útil, mas o global cobre o essencial no uso pessoal |
| Retenção + inclusão no backup | Melhoria relevante | Médio | Baixo | **Alto impacto / baixo esforço** | RNF09 promete portabilidade que hoje é parcial |

### 8. Veredito do módulo
**Maturidade: 5/10.** Como funcionalidade de utilizador é suficiente para uso pessoal e não merece grande investimento. Como **infraestrutura da automação, está subdimensionado e é a fonte do risco técnico mais concreto que encontrei nesta rodada.** Tratar como componente de fiabilidade, não como feature.

---

## Automação

### 1. Função no produto
Reduzir a carga cognitiva de vigiar tarefas atrasadas manualmente (PRD 2.4, P2), e servir de proxy de retenção — o PRD elege "taxa de utilizadores que configuram ≥1 regra ou ≥1 template" (2.5) como sinal de investimento no sistema. É também o único módulo onde o produto age **sem** o utilizador pedir.

### 2. O que já existe
Do LRD:
- CRUD de regras com `name`, `enabled`, `triggerDays`, `actionType`, `actionValue`; motor num `useEffect` de `App.tsx` (RF40).
- Elegibilidade: tarefas não concluídas, `dueDate` anterior a hoje, atraso ≥ `triggerDays`; `raise_priority` sobe um nível e é no-op em `critical`; `set_status` é no-op se igual ao atual; múltiplas regras calculadas antes de um único `setTasks` para evitar closures desatualizadas (RN06).
- Idempotência diária derivada do `activity_log` persistido, sobrevivendo a reload (RF41/RN07).

**Confirmado no código, além do LRD (`AutomationView.tsx`):**
- **Segundo gatilho: `stale_in_progress`** — "Presa em Em Andamento há N dias", calculado sobre `createdAt`.
- **Pré-visualização de impacto ("D4")**: *"Esta regra afetaria N tarefas atrasadas hoje"*, recalculada ao vivo conforme o gatilho e os dias escolhidos.
- Descrição da regra em linguagem natural (`describeRule`): *"Se a tarefa atrasar 2 dias → elevar a prioridade"*.
- Toggle enabled/disabled por regra, com opacidade reduzida quando desativada; estado vazio com ícone e chamada à ação.
- Uso de `todayLocalStr()` (data local canónica).
- IDs estáveis em todos os elementos (`automation-rule-name`, `automation-rule-save-btn`, …) — sinal de preparação para testes E2E, que o LRD 1.10 declara inexistentes.

### 3. Avaliação crítica
**Onde está forte — e é preciso dizê-lo:** a **pré-visualização de impacto antes de criar a regra** é uma decisão de UX melhor do que a de vários produtos maiores. É exatamente o que falta em automações de ClickUp e em Zapier: saber *antes* quantos itens a regra vai atingir. Combinada com a descrição em linguagem natural, este é o único módulo desta rodada onde o Organiza está **acima da média de mercado em UX**. Vale proteger e ampliar este padrão.

**Fragilidades sérias:**
1. **O motor corre no cliente, dentro de um `useEffect` do `App.tsx`.** Consequência direta: **as automações só existem quando a app está aberta.** Uma tarefa atrasada 5 dias só é escalada quando o utilizador abre a app — momento em que ele *já está a ver* a tarefa e a automação deixou de ter propósito. É uma **contradição funcional no coração do módulo**: automação é, por definição, o que acontece quando não estamos lá. Nota importante: a Fase 11.2 provou que **já existe um scheduler no backend** (o digest diário por email). O obstáculo de infraestrutura desapareceu.
2. **`stale_in_progress` mede a coisa errada.** O cálculo usa `createdAt` como base ("dias desde a criação"), não a data em que a tarefa *entrou* em `in_progress` — que não é registada em nenhum campo. Uma tarefa criada há 30 dias e movida para "Em Andamento" hoje aparece imediatamente como "presa há 30 dias". **É um falso positivo estrutural.** O `activity_log` tem `status_changed`, logo o dado necessário existe, mas não é usado (e o log não é fiável para isto, por ser fire-and-forget e sem paginação). O `describeRule` promete "ficar Em Andamento há N dias sem concluir" — a UI diz uma coisa e o cálculo faz outra.
3. **Só 2 ações, e falta a única que resolve o problema.** `raise_priority` e `set_status`. Para uma tarefa atrasada, a ação naturalmente esperada é **reagendar** (`dueDate = hoje` ou +N dias). Sem ela, a automação **muda como a tarefa aparece, mas nunca resolve o atraso** — a métrica que o próprio PRD 2.5 quer medir ("tempo entre criação de tarefa atrasada e resolução, com e sem regra de automação") é estruturalmente impossível de melhorar com as ações disponíveis, porque nenhuma delas conclui nem reagenda nada.
4. **Sem condições/filtros.** Uma regra aplica-se a **todas** as tarefas. Não é possível "só na categoria Trabalho", "só prioridade high+", "só tarefas ligadas a esta meta", "exceto recorrentes". Para tarefas recorrentes isto é perigoso: uma regra de `set_status` pode mexer em ocorrências geradas automaticamente por RN03.
5. **Sem log de execução visível.** O utilizador não tem onde ver "esta regra correu 12 vezes esta semana, nestas tarefas". Como o registo vive misturado no `activity_log` com `details` em texto livre (ver Histórico), a automação é uma caixa opaca depois de criada — o que, num sistema que age sozinho sobre os dados do utilizador, é o principal gerador de desconfiança.
6. **Sem edição de regra.** O código só oferece criar, ativar/desativar e apagar. Ajustar `triggerDays` de 2 para 3 exige recriar — e (por causa da idempotência baseada no *nome* da regra, RN07) recriar com nome diferente **reinicia silenciosamente o histórico de idempotência**. Duas fragilidades a multiplicarem-se.
7. **Sem `updatedAt`/desfazer da ação automática.** Se uma regra mudou 14 tarefas para "Adiado" indevidamente, não há reversão em lote.

### 4. Comparação com o mercado
- **vs ClickUp Automations:** abaixo da média em profundidade (ClickUp tem gatilhos por evento, condições, dezenas de ações, log de execução), **acima da média em clareza** (pré-visualização de impacto e descrição em linguagem natural). ClickUp é notoriamente confuso aqui; o Organiza é mais compreensível.
- **vs Todoist (filtros salvos):** modelo diferente — Todoist não muta dados, só filtra. O Organiza faz mais.
- **vs Motion (auto-agendamento):** ausente. Motion resolve o atraso reagendando automaticamente; o Organiza sinaliza-o. **É aqui que está o gap de valor.**
- **vs Notion database automations:** abaixo da média (Notion tem gatilhos por mudança de propriedade e ações de criação de páginas), mas o Notion também corre no servidor — a diferença arquitetural é o que mais separa os dois.
- **vs Zapier/Make:** fora de escopo, corretamente.
- **Síntese: acima da média em UX de configuração, abaixo da média em capacidade e (criticamente) em execução — porque não corre quando o utilizador não está.**

### 5. Funcionalidades ausentes ou fracas
- **Execução no servidor** (lacuna crítica; contradição funcional; o scheduler já existe desde a Fase 11.2).
- **Ação "reagendar tarefa"** (lacuna crítica; é a única ação que resolve o problema que o módulo diz resolver).
- **`statusChangedAt` para `stale_in_progress` ser verdadeiro** (correção de incoerência interna; hoje é falso positivo estrutural).
- **Editar regra** (lacuna crítica de UX, agravada pela idempotência dependente do nome).
- **Condições/filtros** (categoria, prioridade, meta, excluir recorrentes) (melhoria relevante alta).
- **Log de execução por regra + contador "aplicada N vezes"** (melhoria relevante; base de confiança).
- Ações adicionais: mudar categoria, adicionar à revisão/planejamento, notificar por email (agora possível), criar subtarefa de desbloqueio (melhoria relevante).
- Gatilhos além de atraso: meta sem tarefas ativas há N dias; hábito com streak em risco; tarefa de alta prioridade sem `dueDate` (diferencial estratégico — leva a automação para além das tarefas).
- Desfazer em lote a última execução de uma regra (otimização de segurança).
- Templates de regra prontos ("Escalar esquecidas", "Adiar o que passou de 7 dias") (otimização com bom retorno de adoção — ataca diretamente a métrica de retenção do PRD 2.5).

### 6. Melhorias recomendadas
1. **Mover o motor para o backend**, no mesmo scheduler do digest diário: corre uma vez por dia por utilizador com preferências ativas, aplica as regras, escreve em `automation_runs` (ver Histórico) e — bónus natural — inclui no digest diário *"3 tarefas foram escaladas hoje pela regra X"*. Mantém o `useEffect` do cliente apenas como reação imediata a mudanças na sessão corrente (otimista), com o servidor como fonte de verdade. **Esta é a melhoria nº1 do módulo e desbloqueia todas as outras.**
2. **Adicionar `reschedule` como `actionType`** (`actionValue` = +N dias ou "hoje"), respeitando `todayLocalStr()`. Passa o módulo de sinalizador a resolvedor e torna a métrica de sucesso do PRD 2.5 mensurável.
3. **Adicionar `statusChangedAt` a `Task`** (atualizado em `updateTaskStatus`/`toggleTaskStatus`) e basear `stale_in_progress` nele. Alinha o cálculo com o texto que o `describeRule` já promete ao utilizador.
4. **Editar regra**, com `id` estável e a idempotência a referenciar `rule_id` (não o nome) — depende de `automation_runs`.
5. **Condições opcionais** (categoria ∈, prioridade ≥, `goalId` =, excluir `recurrence !== 'none'`), estendendo a **pré-visualização de impacto já existente** para refletir as condições. O padrão de UX bom que já existe torna esta adição natural em vez de intimidante.
6. **Painel por regra**: "aplicada N vezes nos últimos 30 dias", últimas 10 tarefas afetadas, com link.
7. **3 templates de regra** oferecidos no estado vazio (que hoje diz apenas "Nenhuma regra ainda. Cria a primeira") — reduz a barreira de "não sei o que automatizar", que é a verdadeira razão pela qual regras não são criadas.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Motor no backend (scheduler existente) | Correção de incoerência interna | Muito alto | Médio | **Alto impacto / alto esforço** | Hoje a automação só corre com a app aberta — contradiz a própria definição |
| Ação `reschedule` | Padrão de mercado | Muito alto | Baixo | **Alto impacto / baixo esforço** | Única ação que resolve o atraso; torna a métrica do PRD 2.5 mensurável |
| `statusChangedAt` para `stale_in_progress` | Correção de incoerência interna | Alto | Baixo | **Alto impacto / baixo esforço** | `createdAt` gera falso positivo; a UI já promete outra semântica |
| Editar regra | Padrão de mercado | Alto | Baixo | **Alto impacto / baixo esforço** | Recriar regra reinicia a idempotência baseada em nome |
| Templates de regra no estado vazio | Oportunidade de diferenciação | Médio-alto | Muito baixo | **Alto impacto / baixo esforço** | Ataca diretamente a métrica de retenção do PRD 2.5 |
| Condições/filtros | Paridade competitiva | Alto | Médio | **Alto impacto / alto esforço** | Regra global é grosseira e arriscada com recorrentes |
| Log de execução por regra | Paridade competitiva | Médio-alto | Médio | **Alto impacto / alto esforço** | Sistema que age sozinho precisa de ser auditável para ser confiado |
| Gatilhos de meta/hábito | Diferencial estratégico | Alto | Alto | **Alto impacto / alto esforço** | Levaria automação para além de tarefas — território que quase ninguém ocupa no segmento pessoal |
| Desfazer execução em lote | Otimização opcional | Médio | Médio | **Baixo impacto / alto esforço** | Rede de segurança; menos urgente com pré-visualização já existente |

### 8. Veredito do módulo
**Maturidade: 6,5/10 — o módulo mais bem desenhado e mais mal posicionado.** A UX de configuração (pré-visualização de impacto + descrição em linguagem natural) está acima do mercado; a execução está no lugar errado (cliente) e as ações não resolvem o problema (nunca reagendam). Duas mudanças — servidor + `reschedule` — transformam-no de curiosidade em razão de retenção.

---

## Configurações / Conta

### 1. Função no produto
Superfície de controlo: identidade, preferências, provedor de IA, portabilidade de dados, notificações, segurança e saída. É o módulo que sustenta duas promessas explícitas do produto: RNF09 (portabilidade / "não ficas preso") e RF07 (direito à eliminação).

### 2. O que já existe (confirmado no código — este é o módulo com mais evidência)
`SettingsView.tsx` — duas abas pill: "Visão Geral" e "Configurações".

**Visão Geral (`AccountOverview.tsx`):** avatar com iniciais derivadas do nome (fallback "UP"), nome/email, selo "Plano Foco PRO", 3 estatísticas (tarefas concluídas, "Melhor sequência ativa", notas criadas) e atalho para o histórico completo ("com filtros por tipo").

**Configurações (`AccountSettingsTab.tsx`), 2 colunas:**
- *Perfil*: nome + email de contato, com feedback "Perfil Atualizado!" temporizado (2,5 s).
- *Preferências de Produtividade*: 3 toggles persistidos em `prefs`/localStorage — alertas de tarefas críticas, sequência de hábitos, lembrete de hidratação. O comentário do código é explícito e honesto: *"antes eram só decorativas (defaultChecked fixo, sem persistência). Agora vivem no mesmo prefs/localStorage que nome e email."*
- *Trocar Senha*: nova + confirmação, olho de mostrar/ocultar, mínimo 6 caracteres (RN12), validação de coincidência, e um bom microcopy para quem entrou com Google.
- *Backup e Portabilidade*: exportar JSON, exportar CSV (ambos com nome de ficheiro datado), importar por **textarea de JSON colado**.
- *Inteligência Artificial*: 4 provedores em cartões-radio com descrição (`integrated`, `groq`, `openai`, `gemini` — **Anthropic removido**), campo de chave com mostrar/ocultar apenas quando não é `integrated`, aviso "a chave fica salva localmente e é enviada apenas para o provedor escolhido", botão com feedback "Salvo!".
- *Notificações por Email (Fase 11.2, novo)*: email de envio, ativar envio, resumo diário, alerta de sequência em risco, lembrete de revisão semanal, botão de gravar com feedback — **persistido em BD**, consumido por um scheduler de backend.
- *Zona de Risco*: "Carregar Dados de Exemplo" **e** "Limpar Tudo" como ações distintas (comentário "F6" explica que antes era um botão só), Sair da Conta, Excluir Conta Permanentemente.
- 4 `ConfirmDialog` (nenhum `window.confirm`), com `typeToConfirm="LIMPAR"` e `typeToConfirm="EXCLUIR"`, mensagens claras sobre o que é e não é afetado, e estado de loading no botão de exclusão.

### 3. Avaliação crítica
**Onde está forte:** é o módulo mais maduro desta rodada e nota-se. Diálogos de confirmação tipados por digitação para as duas ações destrutivas, separação explícita entre "carregar exemplo" e "limpar tudo", microcopy que diz **o que não é afetado** ("Não afeta login, nome ou email"), campos sensíveis com mostrar/ocultar, feedback temporizado em cada gravação, e a honestidade de ter convertido toggles decorativos em toggles persistidos. Este é trabalho de produto de qualidade.

**Fragilidades sérias:**
1. **"Plano Foco PRO" é uma promessa sem produto por trás.** Hard-coded em `AccountOverview.tsx` e novamente em `AccountSettingsTab.tsx`, sem qualquer conceito de plano, billing ou tier em LRD/PRD. Ou remover, ou passar a `plan: 'free' | 'pro'` com significado real. **Incoerência interna com risco de expectativa** (o utilizador que vê "PRO" pode pensar que paga por algo).
2. **Três sistemas de notificação a coexistir e a contradizerem-se.** (a) `alertaCriticas`, `sequenciaHabitos`, `lembreteHidratacao` em localStorage; (b) `notifStreakRisk`, `notifDailyDigest`, `notifWeeklyReminder` em BD; (c) o texto de `sequenciaHabitos` diz "**Enviar mensagens** de encorajamento para sequências ativas" — que é literalmente o que `notifStreakRisk` faz agora, por email e a sério. **Dois toggles sobrepostos, com backends diferentes, e o antigo é provavelmente decorativo.** O utilizador que desliga o antigo e continua a receber email conclui, corretamente, que as configurações não funcionam. **É a pior incoerência de todo o produto do ponto de vista de confiança**, precisamente porque é fácil de detetar pelo utilizador.
3. **Dois (talvez três) conceitos de "email".** O email de auth do Supabase (fonte de verdade do login), o `userEmail` do perfil (guardado em `prefs`/localStorage, editável, decorativo) e o `notifEmail` das notificações. Um utilizador que edita "Email de Contato" e clica em "Salvar Perfil" recebe "Perfil Atualizado!" — mas **não mudou o email de login nem o de notificações**. Feedback de sucesso para uma ação que não fez o que o utilizador acha que fez.
4. **Sem verificação do `notifEmail`.** Ativar envio para um endereço arbitrário não verificado é, no mínimo, um vetor de spam involuntário e um risco de fuga de conteúdo pessoal (o digest inclui títulos de tarefas). **Risco de segurança/privacidade real** num módulo novo.
5. **Chave de API do utilizador em localStorage.** O aviso é honesto ("fica salva localmente"), mas localStorage é legível por qualquer XSS e a chave é enviada ao próprio backend a cada chamada. Para uso pessoal é um compromisso aceitável — desde que declarado com mais precisão do que "salva localmente".
6. **Importar por textarea colado é assimétrico e frágil.** Exportar produz um **ficheiro**; importar exige **colar o conteúdo do ficheiro** numa textarea de 3 linhas. Para um backup completo (que pode ter centenas de KB) isto é mau UX e propício a truncamento. E é **substituição total, sem pré-visualização nem merge** ("Importar e Sobrescrever Dados") — uma ação destrutiva que, ao contrário de "Limpar Tudo", **não tem `ConfirmDialog` nem `typeToConfirm`**. Inconsistência de padrão de segurança dentro do mesmo ecrã.
7. **O backup não é completo — logo RNF09 é parcialmente falsa.** RF42 lista tasks/goals/habits/planning/reviews/plans/notes/templates + nome/email. **Ficam de fora: anexos (ficheiros e metadados), `activity_log`, `automation_rules`, preferências de notificação e `task_calendar_links`.** Um utilizador que exporta, apaga a conta e reimporta perde regras de automação, histórico e todos os ficheiros. A promessa "não ficas preso à ferramenta" precisa ser reformulada ou o backup precisa crescer.
8. **Sem fuso horário no perfil.** Isto passou de detalhe a requisito com a Fase 11.2: um digest "diário" e um alerta de "streak em risco perto do fim do dia" **exigem** saber o fim do dia do utilizador. Combinado com os `toISOString()` remanescentes (LRD 1.10), é o próximo bug de produção provável — e é um bug que chega ao utilizador *por email*, na hora errada.
9. **Sem controlo de tema e sem idioma nas Configurações.** O dark mode vive só no Header (LRD 3.6). O utilizador procura preferências onde estão as preferências.
10. **Sem gestão de sessões/dispositivos, sem 2FA, sem confirmação de senha antiga ao trocar senha.** `changePassword` só exige a sessão ativa. Para uso pessoal é defensável; vale ser uma decisão registada, não uma omissão.

### 4. Comparação com o mercado
- **vs Todoist/TickTick (Configurações):** **na média ou acima** em segurança de ações destrutivas (typeToConfirm é melhor do que a maioria), **abaixo** em preferências básicas (fuso horário, primeiro dia da semana, tema, idioma, sons) e em gestão de conta (sessões ativas, alterar email).
- **vs Notion/ClickUp:** abaixo da média (mas comparação injusta — muito do peso deles é equipas/permissões, explicitamente fora de escopo aqui).
- **vs Sunsama:** abaixo da média em preferências de ritual (hora de planeamento, hora de shutdown, fuso) — que são exatamente as que faltam para o digest funcionar bem.
- **Portabilidade (export JSON+CSV, import, apagar conta a sério com remoção dos ficheiros do Storage):** **acima da média.** Muitas apps de produtividade não permitem eliminação real de conta nem exportação completa. Isto é uma vantagem — vale corrigir as lacunas (anexos, automação) para poder ser afirmada com honestidade.
- **UX de destruição de dados (2 níveis de reset + typeToConfirm + microcopy do que não é afetado):** **acima da média.**

### 5. Funcionalidades ausentes ou fracas
- Unificar/eliminar os toggles legados de produtividade vs as notificações reais (**lacuna crítica de confiança**).
- Clarificar o modelo de email: auth vs contacto vs notificação (**lacuna crítica de clareza**).
- Verificação do email de notificação (**lacuna crítica de privacidade**).
- Fuso horário (e primeiro dia da semana) no perfil (**lacuna crítica**, agora que existe envio agendado).
- Backup completo: anexos + regras + histórico + preferências (**lacuna crítica** para sustentar RNF09).
- Importar por seletor de ficheiro + pré-visualização ("vai substituir 42 tarefas, 8 metas…") + `ConfirmDialog` (melhoria relevante alta; é a ação destrutiva menos protegida do ecrã).
- Remover ou implementar "Plano Foco PRO" (correção de incoerência interna).
- Tema e idioma nas Configurações (melhoria relevante).
- Sessões ativas / revogar sessões; confirmação de senha antiga; 2FA (melhoria relevante, decisão consciente a registar).
- Hora preferida do digest e do alerta de streak (melhoria relevante — hoje presumivelmente fixa).
- Exportação agendada por email (otimização opcional, mas trivial dado o cron existente).

### 6. Melhorias recomendadas
1. **Consolidar notificações num só bloco.** Remover ou remapear os 3 toggles de localStorage: "Sequência de Hábitos" → passa a ser o mesmo campo que `streakRiskAlert`; "Alertas de Tarefas Críticas" → passa a ser opção do digest diário; "Lembrete de Hidratação" → fica como preferência de UI in-app (e o texto deve dizer isso, "na barra superior", como já diz). Um único bloco "Notificações" com destino (in-app / email) por linha.
2. **Modelo de email explícito**: mostrar o email de login como **read-only** com etiqueta "Login (Google/Supabase)", e renomear o campo editável para "Email para contacto e notificações" — usando **um** campo, com verificação por código. Elimina os três conceitos e a promessa falsa de "Perfil Atualizado!".
3. **`timezone` (e `weekStartsOn`) no perfil**, gravado em BD, usado pelo scheduler e por `dateUtils`. Pré-requisito de correção do digest e do alerta de streak.
4. **Backup v2**: incluir `automationRules`, `notificationPreferences`, `activityLog` (com limite) e um **manifest de anexos** com URLs assinadas (ou um ZIP gerado no backend). Versionar o formato (`schemaVersion`) para a importação poder validar em vez de apenas tentar.
5. **Importação por ficheiro + pré-visualização + `ConfirmDialog` com `typeToConfirm="IMPORTAR"`.** Alinha a ação mais destrutiva do ecrã com o padrão de segurança que o próprio ecrã já usa duas vezes.
6. **Decidir "Plano Foco PRO"**: remover (recomendado agora) ou tornar real. Não deixar como texto decorativo.
7. **Verificar `notifEmail`** por código de 6 dígitos antes de permitir `emailEnabled = true`.
8. **Mover o toggle de tema para Configurações** (mantendo o atalho no Header) e considerar "Sistema/Claro/Escuro".
9. **Precisar o aviso da chave de IA**: "guardada neste navegador (localStorage), enviada ao nosso servidor apenas para encaminhar o pedido ao provedor escolhido, nunca armazenada no servidor."

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Consolidar toggles de notificação | Correção de incoerência interna | Muito alto | Baixo | **Alto impacto / baixo esforço** | Dois toggles sobrepostos com backends diferentes; destrói confiança nas Configurações |
| Modelo de email claro (login read-only + 1 campo) | Correção de incoerência interna | Alto | Baixo | **Alto impacto / baixo esforço** | "Perfil Atualizado!" para uma alteração que não altera o login |
| Verificação do email de notificação | Correção de risco de privacidade | Alto | Baixo-médio | **Alto impacto / baixo esforço** | Digest com títulos de tarefas para endereço não verificado |
| `timezone` + `weekStartsOn` | Padrão de mercado | Alto | Baixo | **Alto impacto / baixo esforço** | Envio agendado sem fuso erra a hora e o "fim do dia" |
| Import por ficheiro + preview + ConfirmDialog | Correção de incoerência interna | Alto | Baixo | **Alto impacto / baixo esforço** | Ação mais destrutiva do ecrã é a menos protegida |
| Remover/implementar "Plano Foco PRO" | Correção de incoerência interna | Médio | Muito baixo | **Alto impacto / baixo esforço** | Promete um tier que não existe |
| Backup v2 (anexos, regras, prefs, versão) | Correção de incoerência interna | Alto | Médio | **Alto impacto / alto esforço** | RNF09 promete portabilidade que hoje é parcial |
| Tema/idioma nas Configurações | Paridade competitiva | Médio | Baixo | **Alto impacto / baixo esforço** | Preferências devem viver nas preferências |
| Hora do digest configurável | Melhoria relevante | Médio | Baixo | **Alto impacto / baixo esforço** | Depende de timezone; define se o email é útil ou ruído |
| Sessões ativas / 2FA / senha antiga | Melhoria relevante | Médio | Alto | **Baixo impacto / alto esforço** | Uso pessoal tolera; registar como decisão |
| Exportação agendada por email | Otimização opcional | Baixo-médio | Baixo | **Baixo impacto / baixo esforço** | Cron já existe; conforto |

### 8. Veredito do módulo
**Maturidade: 7,5/10 — o mais maduro desta rodada.** Segurança de ações destrutivas e portabilidade estão acima do mercado; o que o atrasa não é falta de features, é **entropia de configuração**: preferências legadas em localStorage a coexistir com preferências reais em BD, três noções de email e um selo "PRO" fictício. É trabalho de limpeza, não de construção — e dá um dos melhores retornos por hora do backlog inteiro.

---

# Lacunas transversais

**1. Não existe `completedAt` nem `statusChangedAt` em nenhuma entidade.**
Consequência em cadeia: a Revisão Semanal mede a semana errada (filtra por `dueDate`, RF29); o gatilho `stale_in_progress` da automação usa `createdAt` e gera falsos positivos; o digest diário da Fase 11.2 não pode dizer "concluíste 7 tarefas hoje"; o Histórico não sabe quando algo mudou de estado (só que mudou); e nenhuma métrica do PRD 2.5 é calculável com honestidade. **É a lacuna de dados com maior efeito multiplicador do produto — dois campos.**

**2. Falta ciclo de vida (`status`) nas entidades de longo prazo.** `Plan` tem `active|completed|archived`. `Goal`, `Habit` e `Note` não têm nada. Resultado: listas que só crescem, Dashboard contaminado por itens mortos, e — o mais caro — `buildWorkspaceSnapshot` a alimentar o assistente de IA com metas abandonadas e hábitos desistidos, degradando silenciosamente a qualidade da resposta que é o principal diferenciador declarado do produto.

**3. Regras de negócio críticas correm no cliente.** Streaks (`calculateStreak` em `App.tsx`), progresso de metas (`useEffect([tasks])`), motor de automação (`useEffect`), idempotência da automação (por leitura do log) e unicidade da revisão semanal (RN08/RF30, imposta em `ReviewView.tsx`, sem constraint em BD). Isto significa: (a) nada acontece com a app fechada; (b) duas abas abertas podem divergir ou duplicar; (c) a integridade depende do render. Agora que existe scheduler no backend (Fase 11.2), esta é a mudança arquitetural de maior retorno.

**4. Persistência monolítica com debounce único de 1,5 s.** Uma escrita cobre 8 coleções (LRD 1.10). Marcar um hábito reescreve tarefas, metas e notas; uma falha de rede perde tudo o que estava pendente em todos os módulos; e coleções que crescem indefinidamente em jsonb (`habits.history`) tornam cada escrita mais cara. É simultaneamente um risco de perda de dados e um teto de escala.

**5. Duplicação conceptual por módulos genéricos fracos.** Duas ocorrências do mesmo padrão: `DailyPlanning.waterIntake` existe porque Hábitos não suporta quantidade; `DailyPlanning.quickNotes` existe porque Notas não é uma camada de captura de primeira classe. Sempre que um módulo genérico é fraco, nasce um campo especial noutro módulo — e esses campos ficam fora da busca global, da analítica e da IA.

**6. Ausência total de desfazer e de lixeira.** Exclusões por `window.confirm()` em Tarefas/Metas/Hábitos/Notas/Planos (RN10), sem restauração, num sistema que **tem** um audit log com o título e o momento de cada exclusão. A rede de segurança está a 80% construída e nunca foi ligada.

**7. Taxonomia inconsistente e pobre.** `Category` (5 valores) vs `PlanCategory` (6 valores, deliberadamente separado) vs Notas sem categoria nenhuma. Nenhum sistema de tags livres em todo o produto. À medida que o volume cresce, a única forma de encontrar algo é a busca — que é em memória e limitada a 4 resultados por grupo (RF47).

**8. Documentação a divergir do código, por fases.** Confirmado em 6 pontos independentes (ver nota metodológica). O LRD declara-se fonte de verdade e já não é. Sem DoD que inclua atualização documental, cada nova fase aumenta a dívida — e este próprio tipo de auditoria fica progressivamente menos fiável.

**9. Zero testes automatizados sobre as regras que definem a confiança no produto.** `computeGoalProgress`, `calculateStreak`, motor de automação e `getWeekBounds` são funções puras (ou quase) que decidem os números que o utilizador vê. O PRD 2.7 item 4 já reconhece isto. Os IDs estáveis vistos no `AutomationView.tsx` sugerem que já há preparação para E2E — vale capitalizar.

**10. Fuso horário sem dono.** `todayLocalStr()` existe, mas o LRD 1.10 lista `toISOString()` remanescente em `App.tsx`, `repository.ts`, `CalendarView.tsx` e `HabitsView.tsx`, e não há campo de fuso no perfil. Com o envio agendado da Fase 11.2, um erro de fuso deixou de ser um detalhe silencioso e passou a ser um email na hora errada.

---

# Oportunidades estratégicas

**1. Ser o melhor produto do mundo no "loop fechado pessoal".**
Ninguém no segmento faz isto: Todoist/TickTick não têm metas nem revisão a sério; Notion/ClickUp têm tudo mas exigem construção manual; Sunsama/Motion dominam o dia mas não o trimestre. O Organiza tem já **as ligações certas modeladas** (task→goal, note→goal, plan→goal, PriorityItem→task). O que falta é fechar os arcos que ainda faltam — **hábito→meta**, **meta→revisão**, **revisão→planejamento da semana seguinte** — e mostrar o loop explicitamente na UI. Isto não é uma feature; é a tese do produto a tornar-se visível. Custo: médio. Defensabilidade: alta, porque é arquitetural e não copiável por uma sprint de um concorrente.

**2. Passar de IA reativa a IA proativa — a infraestrutura acabou de nascer.**
Hoje: um chat que responde com snapshot real (bom, mas o utilizador tem de perguntar). Com o scheduler da Fase 11.2, o Organiza pode entregar **um briefing matinal escrito pela IA sobre dados reais**: as 3 coisas que importam hoje, a meta que perdeu ritmo, o streak em risco, a revisão em atraso. Sunsama faz planeamento diário mas não escreve o insight; Motion agenda mas não reflete; um ChatGPT genérico não conhece o dado. **É a diferenciação com maior alavancagem por esforço de todo o produto — e 80% da infraestrutura (LLM router com cascata + cron + preferências de email + `buildWorkspaceSnapshot`) já está construída.**

**3. Analítica pessoal longitudinal — dado já recolhido e nunca mostrado.**
`wellbeingScore` semanal, `mood` diário, `waterIntake`, streaks, 18 semanas de heatmap, progresso de metas, log de atividade. Nenhum destes é apresentado como série temporal. Um ecrã "Tendências" com bem-estar vs tarefas concluídas vs consistência de hábitos ao longo de 12 semanas seria, provavelmente, **o ecrã mais partilhável do produto** — e não requer nenhum dado novo além dos snapshots de progresso de meta. Nenhum concorrente do segmento cruza bem-estar subjetivo com execução objetiva.

**4. Automação que resolve, não que sinaliza.**
Com `reschedule` no servidor e gatilhos de meta/hábito, o Organiza passa a ter algo raro no segmento pessoal: um sistema que **cuida do backlog quando o utilizador falha**. É a tradução realista e barata da promessa do Motion, sem construir um motor de auto-agendamento. E a UX de configuração já está acima do mercado (pré-visualização de impacto) — é uma base para ampliar, não para reconstruir.

**5. Portabilidade e privacidade como posicionamento explícito.**
Export JSON + CSV, importação, eliminação real de conta com remoção de ficheiros, chave de IA própria, RLS por utilizador, custo operacional em free tier. Fechando o backup v2 (anexos + regras), isto pode ser afirmado em marketing: *"os teus dados saem inteiros quando quiseres, e podes usar a tua própria chave de IA."* É credível, verificável e a maioria dos concorrentes não o pode dizer.

**6. Onboarding pelos dados de exemplo — ativo subaproveitado.**
"Carregar Dados de Exemplo" já existe (e agora está corretamente separado de "Limpar Tudo"). Está enterrado na Zona de Risco das Configurações, a vermelho. O mesmo mecanismo, oferecido no primeiro login como "ver o Organiza com dados de demonstração", ataca diretamente a objeção que o PRD atribui à Mara ("achou a curva de configuração do Notion alta demais"). Custo: quase zero. Já está construído.

---

# Roadmap recomendado

## Curto prazo (0–6 semanas) — "verdade, coerência e o que já está pago"
Objetivo: eliminar dados errados, promessas falsas e funcionalidades construídas que estão invisíveis. Quase tudo aqui é **alto impacto / baixo esforço**.

1. **`Task.completedAt` + `Task.statusChangedAt`**, e corrigir: filtro da Revisão Semanal (RF29) e gatilho `stale_in_progress`. *Destrava toda a analítica do produto.*
2. **Seletor de semana na Revisão Semanal** — permite finalmente revisar a semana passada na segunda-feira. *Ataca a métrica de sucesso nº1 do PRD.*
3. **Consolidar as Configurações de notificação** (remover/remapear os 3 toggles legados de localStorage) + **modelo de email claro** (login read-only, um campo de contacto/notificação verificado) + **remover "Plano Foco PRO"**.
4. **`timezone` + `weekStartsOn` no perfil**, e usá-los no scheduler da Fase 11.2 e em `dateUtils`. Substituir `toISOString()` remanescente por `todayLocalStr()` em `HabitsView`, `CalendarView`, `App.tsx`, `repository.ts`.
5. **`bestStreak` persistido em `Habit`** + corrigir o rótulo de `AccountOverview` ("Sequência ativa" vs "Melhor de sempre").
6. **`status` em `Goal` e `Habit`** (active/paused/archived) + excluir não-ativos do Dashboard e de `buildWorkspaceSnapshot`.
7. **Editar milestones após a criação da meta**; **tooltip de explicação do progresso**.
8. **Ação `reschedule` na automação** + **editar regra** + **3 templates de regra no estado vazio**.
9. **`automation_runs`** com unicidade `(rule_id, task_id, run_date)` — acaba com a idempotência por parsing de string.
10. **Paginação no Histórico**; **ações tipadas** (`priority_raised`, `automation_applied`).
11. **Markdown renderizado em leitura + `category` nas Notas.**
12. **Importar backup por ficheiro, com pré-visualização e `ConfirmDialog`**; **`unique (user_id, period_start, period_end)` em `reviews`.**
13. **Onboarding com dados de exemplo** no primeiro login (reaproveitar o que já existe).
14. **Testes unitários** de `computeGoalProgress`, `calculateStreak`, motor de automação e `getWeekBounds` — as 4 funções que decidem os números que o utilizador vê. E **atualizar LRD/PRD como parte do DoD desta rodada.**

## Médio prazo (6 semanas – 6 meses) — "o produto passa a agir e a mostrar"
1. **Mover o motor de automação para o backend**, no scheduler existente; incluir no digest diário o que a automação fez. *Resolve a contradição funcional central do módulo.*
2. **Briefing matinal por IA** (email + card no Dashboard) sobre o snapshot real: 3 prioridades, meta em risco, streak em risco, revisão em atraso. Reaproveita LLM router + cron + preferências já existentes.
3. **Hora e duração opcionais na tarefa (`dueTime`, `estimateMinutes`)** + **vista de semana no Calendário** + **workload honesto** + **drag-and-drop para reagendar**.
4. **Importação read-only de eventos do Google Calendar** (busy blocks) — o calendário e a IA passam a ver o dia real.
5. **Snapshots diários de progresso de meta** + **"on-track vs prazo"** + **blocos de Metas/Hábitos/Planejamento na Revisão Semanal** + **carry-over de pendentes** + **semear o planejamento de segunda com os focos da revisão**. *É o loop fechado a tornar-se visível.*
6. **Hábitos quantitativos** (`value`/`unit`/`targetPerDay`) e **`restDays`**; migrar `waterIntake` para hábito real; migrar `history` para `habit_checkins`.
7. **IA nas Notas**: resumir e extrair tarefas (criando-as já ligadas de volta à nota).
8. **Undo/restaurar** exclusões a partir do Histórico (retenção 30 dias).
9. **Backup v2** (anexos, regras, preferências, `schemaVersion`) — permite afirmar RNF09 sem asterisco.
10. **Condições/filtros na automação**, estendendo a pré-visualização de impacto já existente.
11. **Quebrar a persistência monolítica**: escrita por coleção, saindo do debounce único partilhado.
12. **Formalizar as migrations em falta** (`fase_0_core_schema.sql`, `fase_6_3_attachments_goal.sql`) — PRD 2.7 item 1, ainda em aberto e pré-requisito de qualquer ambiente novo.

## Longo prazo (6–18 meses) — "diferenciação defensável"
1. **Ecrã "Tendências"**: bem-estar × execução × consistência ao longo de 12+ semanas. O ecrã mais partilhável do produto, sobre dado já recolhido.
2. **Metas quantitativas e sub-metas**, com rollup — desbloqueia Finanças e Saúde como categorias de meta a sério.
3. **Automação para além das tarefas**: gatilhos de meta estagnada, streak em risco, tarefa de alta prioridade sem prazo; ações de notificação e de criação de tarefa. Território praticamente vazio no segmento pessoal.
4. **Revisões mensais e trimestrais** alinhadas com `TimeFrame` das metas, com o mesmo motor de estatística da semanal.
5. **Time blocking assistido** (sugerir blocos com base em duração, prioridade e espaço real no calendário) — só depois de hora, duração e eventos reais existirem. É o caminho realista para tocar o território do Motion, sem competir de frente.
6. **Camada de notas mais rica**: múltiplos vínculos, backlinks, notas diárias unificadas com o planejamento, full-text search no Postgres.
7. **Segundo provedor de calendário** (iCal/Outlook), replicando `task_calendar_links` por provedor — exatamente como o PRD 2.7 item 5 já sequencia, e só depois de o Google estar estável em uso real.
8. **Reavaliar multi-utilizador como oferta separada** — manter a decisão do PRD 2.6 e só reabrir com sinal de procura real. A simplicidade do modo individual é o ativo; diluí-la seria o pior erro estratégico disponível.

---

## Síntese executiva

| Módulo | Maturidade | Diagnóstico de uma linha |
|---|---|---|
| Metas | 6,5/10 | Motor acima do mercado, modelo de dados pobre; 3 correções pequenas valem 1,5 pontos |
| Hábitos | 6,0/10 | Melhor visualização e IA do que o esperado; bug de recorde confirmado e modelo binário |
| Calendário | 4,5/10 | Mais fraco da rodada: bidimensional (dia, não hora) e cego às reuniões reais |
| Revisão Semanal | 6,5/10 | Maior teto do produto; semana fixa e `dueDate` como proxy travam-no |
| Notas | 4,5/10 | Cumpre o mínimo e nada mais; markdown + categoria + IA custam pouco e mudam a perceção |
| Histórico/Auditoria | 5,0/10 | Suficiente como feature, subdimensionado como infraestrutura da automação |
| Automação | 6,5/10 | Melhor UX de configuração da rodada, no lugar de execução errado (cliente) |
| Configurações/Conta | 7,5/10 | O mais maduro; travado por entropia de configuração, não por falta de features |

**As três coisas que eu faria primeiro, se só pudesse fazer três:**
1. `completedAt`/`statusChangedAt` + seletor de semana na Revisão — porque tornam verdadeiros os números de todo o produto.
2. Limpar a entropia das Configurações (notificações duplicadas, emails ambíguos, "PRO" fictício) — porque é a incoerência que o utilizador deteta sozinho e que lhe ensina a não confiar nas configurações.
3. Mover a automação para o backend com ação `reschedule` — porque o scheduler já existe e é o que transforma "regras que correm quando abro a app" em automação a sério.
