# Relatório de Implementação — Assistente de IA (NEXO AI)
## Organiza Hub — Fases 1 a 6

**Período:** implementação incremental do módulo, da estabilização crítica à diferenciação estratégica.
**Plano de referência:** `doc/PLANO_IMPLEMENTACAO_ASSISTENTE_IA.md`.
**Estado atual:** todas as 6 fases concluídas; typecheck limpo (0 erros); **71 testes unitários passando**.

---

## Resumo executivo

O módulo de IA saiu de um "chat competente mas frágil" para um **assistente diferenciado (NEXO AI)** com:
- estado unificado e reversível, sem perda de histórico;
- amplitude de ação igual à de leitura (tarefas, metas, revisões, hábitos, notas, automação);
- transparência, observabilidade e feedback (confiança como funcionalidade);
- um momento de valor proativo (briefing diário) dentro do produto;
- conhecimento do conteúdo das notas (Q&A com citação de fonte);
- replaneamento de carga de trabalho em lote;
- onboarding que já nasce com marcos intermédios.

---

## FASE 1 — Estabilização crítica

**Objetivo:** parar perda de dados, erro silencioso e aprisionamento do utilizador novo.

| Subfase | Problema resolvido | O que foi feito |
|---|---|---|
| 1.1 | F2 — duas instâncias de `useAIChat` sobrescreviam o histórico (balão vs. painel do Hub) | Criado `AIChatProvider.tsx` (React Context) montado no root; `AIAssistant` e `AIChatPanel` passaram a consumir o mesmo estado via contexto; o hook é invocado uma única vez. |
| 1.2 | F1 — `fetch` sem cancelamento; sair a meio do stream perdia estado | `useAIChat` cria um `AbortController` por `sendMessage` (guardado em `useRef`); botão "Parar" no `AIChatComposer` quando `isLoading`; mensagem marcada como truncada. |
| 1.3 | F3/T7 — closures obsoletas em `AIReviewFlow`/`AIPatternsFlow` (deps `[]` sobre dados do 1.º render) | Guarda de hidratação; geração só depois de `isDataLoaded`; chamadas com dados reais, uma por entrada no fluxo. |
| 1.4 | F4 — chamadas de IA automáticas, sem consentimento nem cache | Geração passou a ser **a pedido** (botão explícito); resultado + `generatedAt` em cache; "gerado há Xh · Atualizar" em vez de regenerar sempre. |
| 1.5 | U2/T8 — wizard trancava o utilizador novo (sem saída, e dependia de feature falível) | `isNewUser` passa a pré-selecionar o wizard, nunca trancá-lo; caminho manual ("Criar minha primeira tarefa manualmente") se a IA falhar. |

**Saída:** nenhuma perda de histórico entre superfícies, nenhuma análise sobre dados vazios, nenhuma chamada sem intenção, ninguém preso no onboarding.

---

## FASE 2 — Coerência interna

**Objetivo:** o módulo deixar de se contradizer consigo mesmo e ganhar identidade.

| Subfase | Problema resolvido | O que foi feito |
|---|---|---|
| 2.1 | U1 — markdown incompleto (cabeçalhos/listas/tabelas a texto cru) | Substituído o renderizador por `react-markdown` + `remark-gfm` (tabelas), mantendo os cards de ação fora do corpo markdown. |
| 2.2 | U5/U13 — datas ISO cruas e taxonomia de erro genérica | Datas formatadas em pt-BR (`formatDatePt`); erros diferenciados (rede vs. chave de IA). |
| 2.3 | F5/T6 — fluxos do Hub ignoravam o provider/chave do utilizador | Os 4 fetches do Hub (`onboarding-plan`, `generate-review`, `detect-patterns`, `suggest-task`) passaram a enviar `userApiKey`/`userProvider`/`userModel`; backend devolve `provider` para o badge `via {provider}`. |
| 2.4 | U8 — limpar histórico sem confirmação | `ConfirmDialog` antes de limpar, no mesmo padrão destrutivo do resto do app. |
| 2.5 | F6 — `QUICK_PROMPTS` duplicado em duas superfícies | Movido para `constants/aiQuickPrompts.ts`; fonte única de verdade. |
| 2.6 | U9/T4 — IA via uma fatia dos dados sem disclosure | Chip "O que a IA vê" (`ContextChip`) na última resposta, com o snapshot enviado (`lastContextSnapshot`). |
| 2.7 | M18 — home do Hub como grade estática de 4 cards | Novo `AIHomeComposer.tsx`: caixa central com placeholder animado (`useCyclingPlaceholder`); os 4 fluxos viraram sugestões; marca renomeada para **NEXO AI** em UI e no `systemPrompt` do backend. |
| 2.8 | M19 — sem seletor de modelo; modelo hardcoded no backend | Backend: novo provider `opencode` (OpenAI-compatible) + parâmetro `model` em cascata por `callLLM`/`callLLMStream` e nas 5 rotas. Frontend: `AISettings.model?`, novo `ModelSelector.tsx`, propagação de `userModel` nos 4 fluxos. |

**Saída:** mesma formatação de data, mesmo comportamento de provider, mesmo padrão de confirmação destrutiva, mesma fonte de prompts, transparência sobre o que foi lido, home reformulada com identidade própria e controlo de modelo.

---

## FASE 3 — Integração entre módulos

**Objetivo:** a "camada de ação" da IA passa a ter a mesma amplitude da "camada de leitura".

| Subfase | Problema resolvido | O que foi feito |
|---|---|---|
| 3.1 | T3/T1 — `activityLog` nunca entrava no contexto | Os últimos 20 registos de atividade passam a ir no payload (`recentActivity`); a IA responde sobre o que ela própria já fez ("o que mudei esta semana?"). |
| 3.2 | U3/U4 — prévia do wizard não editável; `suggestedTask` empobrecido | Prévia do wizard com campos inline editáveis (título/categoria/prazo da meta e de cada tarefa, com remoção); `suggestedTask` com edição rápida antes do clique final. |
| 3.3 | T1 — IA só criava tarefas/metas | Novas ações confirmáveis de hábitos e notas (criar/ajustar hábito, criar nota a partir da conversa), sempre atrás de confirmação explícita. |

**Saída:** a IA age em 5+ módulos (tarefas, metas, revisão, hábitos, notas), com prévias editáveis e memória das suas próprias ações.

---

## FASE 4 — Ações em lote e reversibilidade

**Objetivo:** "resolve isto tudo de uma vez" passa a ser possível, e toda ação deixa de ser definitiva.

| Subfase | Problema resolvido | O que foi feito |
|---|---|---|
| 4.1 | M8/T5 — ações só singulares e sem undo | Backend: regex `REAGENDAR_LOTE`/`CONCLUIR_LOTE` no padrão `[[MARCA ...]]` já usado; instruções no `systemPrompt`. Frontend: card de lote com checkbox por item (desmarcar remove do lote); **undo** via snapshots em memória (`undoSnapshots`) que restauram o estado anterior das ações recentes. |
| 4.2 | U6 — sem copiar/regenerar/retry/timestamps | Botões copiar e regenerar por resposta; retry em mensagens de erro; editar-e-reenviar a última mensagem (substitui, não duplica); timestamps visíveis. |

**Saída:** operações em lote confirmáveis de uma vez; qualquer ação recente reversível; paridade de conversa com o mercado.

---

## FASE 5 — Memória, escopo e apresentação avançada

**Objetivo:** a IA sabe mais, por mais tempo, e aceita direcionamento explícito.

| Subfase | Problema resolvido | O que foi feito |
|---|---|---|
| 5.1 | U7 — janela de 10 mensagens sem sumarização | Endpoint `/api/ai/summarize`; ao ultrapassar N mensagens, as mais antigas são sumarizadas num bloco de contexto (`summarizedContext`) enviado como pseudo-turno; limite de persistência elevado. |
| 5.2 | U10 — `activeTab` não produzia nada; prompts estáticos | Sugestões dinâmicas derivadas de `activeTab` + estado real (atrasadas, hoje, hábitos em risco) — continuação na 6.5 com deteção de sobrecarga; fila discreta de sugestões acima do composer. |
| 5.3 | U11 — sem escopo explícito | `@menção` no composer (autocomplete de tarefas/metas/notas via `mentionEntities` + `parseMentions`), ancorando a entidade no payload independentemente do corte por relevância. |
| 5.4 | U12 — acessibilidade do chat | `aria-live` no streaming; focus trap no modal (`useFocusTrap`); `Esc` fecha; atalho global `Ctrl/Cmd+K`. |

**Saída:** IA que lembra mais, aceita direcionamento, sugere de forma contextual e é utilizável por teclado/leitor de ecrã.

---

## FASE 6 — Diferenciação estratégica

**Objetivo:** sair de "chat competente" para o que nenhum concorrente pessoal oferece de forma acessível.

| Subfase | Entrega | O que foi feito |
|---|---|---|
| 6.1 | M14/E1 — Ponte IA → Automação | Novo marcador `[[PROPOR_AUTOMACAO ...]]` + `extractProposedAutomation` no backend; card de prévia rotulada no chat; confirmação chama `createAutomationRule` (já existente, client-side). **Sem endpoint novo.** |
| 6.2 | T9/E2 — Confiança e observabilidade | Telemetria em memória no servidor (`/api/ai/stats`, `/api/ai/feedback`); botões 👍/👎 por resposta; filtro "🤖 Só ações da IA" no Histórico (`details` com "assistente de IA"); painel de **Transparência & Confiança** no Hub (3 pilares + observabilidade por provider). |
| 6.3 | M15/E3 — Briefing diário proativo | `GET /api/digest/today` reaproveita `buildDigestForUser`; novo `DailyBriefingCard.tsx` no Dashboard (tarefas de hoje, atrasadas, hábitos em risco) com ações confirmáveis; "toque humano" opcional via IA (`POST /api/digest/today/ai-touch`). |
| 6.4 | M16/E4 — Q&A sobre notas | `noteSearch.ts` (recuperação lexical + `extractSources`); secção **NOTAS RELEVANTES** no snapshot com conteúdo; marcador `[[FONTE nota="..."]]`; chips de fonte (📄) nas respostas. |
| 6.5 | M17/E5 — Replaneamento de carga | `workloadUtils.ts` (`getCurrentWeekRange`, `computeWeeklyCapacity`, `detectWeeklyOverload` — puro e testado); instrução de replaneamento no `systemPrompt` (mover menores prioridades p/ próxima semana, nunca críticas); cartão proativo "Semana sobrecarregada" + sugestão "Replanear a semana (N tarefas)". |
| 6.6 | E6 — Onboarding como vantagem | Backend de `/api/gemini/onboarding-plan` pede e devolve `milestones` (3–5, sanitizados); prévia do wizard com textarea editável "Marcos da meta (um por linha)"; `handleCreateGoalWithTasks` cria a meta com `Milestone[]` reais (`progressMode: 'milestones'`). |

**Saída:** valor proativo dentro do produto, ponte real com automação, conhecimento do conteúdo das notas, e onboarding com marcos intermédios desde a primeira meta.

---

## Qualidade

### Typecheck (31/07/2026)
Antes: **5 erros pré-existentes** (fora de escopo, herdados de refactors anteriores). Agora: **0 erros**.

| Erro pré-existente | Causa | Correção |
|---|---|---|
| `App.tsx:551` — `status: string` não atribuível a `TaskStatus` | Inferência alargada de `nextStatus` (ternário) dentro do `setTasks` | Anotação explícita `const nextStatus: TaskStatus` |
| `App.tsx:1244` — `AISettings` não atribuível a `Record<string, unknown>` | Prop `aiSettings` do `DashboardView` tipada como genérico | Prop tipada como `AISettings` (e igual em `DailyBriefingCard`, removendo os casts) |
| `App.tsx:1527` — `setActiveTab` (espera `ActiveTab`) vs. prop `(tab: string)` | `onNavigateTab` do `AIAssistant` com tipo alargado | Prop tipada como `(tab: ActiveTab) => void` |
| `ConfirmDialog.tsx:80` — `RefObject<HTMLElement>` vs. `Ref<HTMLDivElement>` | `useFocusTrap` retornava ref de `HTMLElement` | Hook tornado genérico: `useFocusTrap<T extends HTMLElement = HTMLElement>`; callers usam `<HTMLDivElement>` / `<HTMLFormElement>` |
| `QuickCaptureModal.tsx:79` — idem, `Ref<HTMLFormElement>` | Mesma causa | Mesma correção |

### Testes
**71 testes unitários passando** (8 ficheiros), incluindo:
- `noteSearch.test.ts` (F6.4) — 9 testes de recuperação/fontes
- `workloadUtils.test.ts` (F6.5) — 8 testes de deteção de sobrecarga
- `goalProgress.test.ts` — média de milestones + tarefas ligadas
- Suites existentes de search/useAIChat/dateUtils etc.

### Nota de arquitetura
- `server.ts` não é importável nos testes (inicia o servidor); validações de regex foram verificadas via bundles `esbuild` isolados.
- `src/data/__tests__/search.test.ts` continua a ser um ficheiro stale (referencia módulo removido) — não é coletado pelo vitest, mantido fora de escopo.

---

## O que esperar de novo na prática

1. **Briefing diário proativo** — ao abrir o Dashboard, um card mostra o que vence hoje/está atrasado/hábitos em risco, com botões de ação reais (concluir, reagendar) — a IA entrega valor sem ser convocada.
2. **Respostas com fonte** — perguntar sobre notas traz respostas fundamentadas, com chip 📄 apontando a nota de origem.
3. **Replaneamento de semana** — quando a semana está sobrecarregada, o NEXO propõe (e só aplica após confirmação item a item) mover tarefas de menor prioridade para a próxima semana.
4. **Automação por IA** — o NEXO identifica padrões repetitivos e propõe criar uma regra de automação real (`raise_priority`/overdue), com prévia antes de aplicar.
5. **Confiança mensurável** — 👍/👎 por resposta, estatísticas por provider no Hub, e filtro no Histórico para ver tudo o que a IA já tocou.
6. **Onboarding com marcos** — a primeira meta guiada já vem com 3–5 marcos intermédios editáveis na prévia, transformando o onboarding em vantagem de ativação.
7. **Undo e lote** — ações recentes desfeitas num clique; "reagenda meus atrasos" num único card com checkboxes.
8. **Controlo real de modelo/provider** — escolha respeitada em todos os 4 fluxos (chat, revisão, padrões, onboarding), com badge do provider usado.
