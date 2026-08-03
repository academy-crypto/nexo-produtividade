# Organiza — Hub de Produtividade Pessoal
## Análise de Produto, Arquitetura e UX + Plano de Melhorias

**Base da análise:** `Organiza_LRD.md`, `Organiza_PRD.md` e o schema SQL real (`sql.md`).
**Premissa aceite:** produto **single-user por decisão de negócio** — nenhuma melhoria abaixo exige multi-utilizador, colaboração ou SSO.
**Data:** Julho 2026 · **Perspetiva:** Product Manager sénior + Solution Architect + UX Analyst

---

## 1. Sumário executivo (para abrir a reunião)

O Organiza está num estado invulgarmente bom para uma app pessoal: **18 de 20 funcionalidades priorizadas no PRD já existem em código**, incluindo as quatro que sustentam a proposta de valor (tarefas ↔ metas ↔ hábitos interligados, revisão semanal com estatísticas automáticas, IA com snapshot real do workspace e sincronização com o Google Calendar). O produto não tem um problema de *funcionalidade*; tem três problemas de outra natureza:

1. **Falta o mecanismo que fecha o ciclo de valor: notificações proativas.** É a única P1 do PRD marcada como "Não existe" e é o ponto de tropeço explícito da Jornada 3 (Beatriz). Hoje o produto só funciona se o utilizador se lembrar de abrir a app — exatamente a fragilidade que promete resolver. Sem isto, a métrica-chave "taxa de fecho de revisão semanal" fica dependente de disciplina humana.
2. **A camada de dados tem dívida silenciosa.** Coexistem uma tabela legada `user_data` (JSONB monolítico) e o modelo relacional atual; faltam migrations formais para as tabelas centrais; não há constraints de unicidade a proteger regras de negócio que hoje só vivem no cliente (uma revisão por semana, um planeamento por dia); `subtasks` não tem `user_id` para RLS; `tasks` tem duas colunas de recorrência (`recurring` jsonb e `recurrence` text). Nada disto se vê na demo — e tudo isto trava a evolução e cria risco real de perda ou divergência de dados.
3. **Há promessas visíveis na interface sem efeito real.** O provider "Anthropic" aparece nas Configurações e não faz nada; falhas de sincronização com o Calendar são silenciosas; a IA não deixa rasto de que usou o contexto do utilizador. São exatamente os pontos onde uma demo a stakeholders pode ser questionada em direto.

**Mensagem para stakeholders:** *o produto está construído; a próxima fase é torná-lo confiável (dados), proativo (notificações) e demonstrável (evidência de que a IA e a automação realmente atuam).* Três fases, ~10 a 12 semanas de trabalho focado, sem alargar o âmbito.

**Riscos críticos a decidir hoje:** (R1) tabela legada `user_data` vs. relacional; (R2) ausência de constraints de unicidade em `reviews`/`planning`; (R3) debounce único de 1,5 s que perde alterações de **todos** os módulos numa falha de rede; (R4) zero testes automatizados sobre as regras que produzem os números que o utilizador vê.

---

## 2. Diagnóstico por eixo de atenção

### 2.1 Revisão semanal — o ativo estratégico com o pior enquadramento

É a funcionalidade que o PRD elege como diferenciador da persona Mara e a base da métrica de sucesso nº1. Mas o desenho atual limita-a:

| # | Observação (fonte) | Consequência |
|---|---|---|
| A1 | A semana é sempre Seg–Dom calculada a partir de `new Date()` no render e **não é editável** (RN08, RF29) | Se a Mara não fechar a semana à sexta e voltar na terça seguinte, a semana anterior é inacessível — perde-se o registo e a métrica de fecho degrada-se estruturalmente. É o bug de produto mais consequente do sistema. |
| A2 | As estatísticas filtram **estritamente por `dueDate`** dentro da semana (RF29) | Tarefas concluídas na semana mas com prazo fora dela não contam; tarefas sem `dueDate` nunca contam. A revisão mostra um retrato incompleto do esforço real, minando a confiança no número. Falta um campo `completedAt`. |
| A3 | Não há **comparação entre semanas** nem série histórica | A revisão informa mas não gera insight ("melhoraste 20% face à semana passada"). É a peça que transformaria a revisão de formulário em espelho de progresso. |
| A4 | O `focusNextWeek` liga-se a tarefas (RF33) mas **nada verifica depois** se esses focos foram cumpridos | O loop prometido no PRD ("fechar o loop da revisão") abre mas nunca fecha visivelmente. A revisão seguinte devia começar por: "dos 3 focos que definiste, cumpriste 2". |
| A5 | Não existe entrada para a revisão fora do menu lateral | Depende de intenção deliberada do utilizador numa sexta-feira. Um cartão no Dashboard ("A tua semana fecha em 2 dias — 12 tarefas concluídas") captaria a intenção onde ela ocorre. |

### 2.2 Tarefas, metas e hábitos interligados — o motor funciona, a ligação é invisível

A mecânica existe e está bem isolada (`goalSync.ts`, `cascade.ts`), o que é excelente engenharia. As lacunas são de **visibilidade e simetria**:

- **B1 — A média aritmética simples entre milestones e tarefas (RN01) é opaca.** Uma meta com 4 milestones e 40 tarefas trata cada fonte como 50% do progresso. O utilizador vê uma percentagem sem explicação e, quando não bate com a sua intuição, deixa de confiar nela. Falta um *tooltip* de decomposição ("60% = média de 50% milestones + 70% tarefas").
- **B2 — A ligação é unidirecional na UI.** A tarefa aponta para a meta, mas a vista de Metas não permite criar uma tarefa a partir da meta. A jornada natural do Tiago ("estou a olhar para o módulo 3, quero uma tarefa de estudo") não é suportada.
- **B3 — Milestones só podem ser criados no momento da criação da meta** (RF16), a partir de texto multilinha. Uma meta de médio/longo prazo *vai* mudar de milestones — esta é uma restrição arbitrária que força recriar a meta e perder histórico.
- **B4 — Os hábitos estão órfãos do modelo.** Task→Goal, Note→Goal, Plan→Goal, Attachment→Goal existem; **Habit→Goal não existe**. É a maior assimetria conceptual do produto: a Beatriz não consegue ligar "correr 3x/semana" a uma meta de saúde, apesar de o produto se vender como "faces do mesmo dado". Um único campo opcional `goalId` em `Habit` fecharia a promessa central do PRD.
- **B5 — Não há retroação do estado da meta para as tarefas.** Concluir/arquivar uma meta deixa tarefas ligadas ativas e sem sinalização.

### 2.3 IA com contexto do workspace — diferenciador subaproveitado

- **C1 — A conversa não é persistida** (RF46: histórico só da sessão). Cada abertura do assistente recomeça do zero; o produto que promete "IA que conhece o teu workspace" esquece a conversa de ontem. É contraintuitivo e barato de resolver (uma tabela análoga a `notes`).
- **C2 — A IA aconselha mas não age.** Responde "devias priorizar X" e o utilizador tem de ir criar/alterar a tarefa à mão. Uma ação sugerida com um botão ("criar esta tarefa", "elevar prioridade") é o salto de valor mais visível — e mantém-se dentro do âmbito, porque só usa entidades que já existem.
- **C3 — O snapshot é truncado silenciosamente** (até 15 tarefas, 10 metas, 10 hábitos, 8 notas/planos/anexos/templates). Com um workspace real, a IA responde com base numa amostra e o utilizador acredita que viu tudo. Precisa, no mínimo, de seleção inteligente (o mais relevante em vez dos primeiros N) e de indicação de âmbito.
- **C4 — O provider `anthropic` está listado no tipo `LLMProvider` e na UI mas não é implementado em `callLLM`.** Escolhê-lo é silenciosamente ignorado. Risco de credibilidade em demo. Decisão binária: implementar ou remover do seletor.
- **C5 — Não há indicação de qual provider respondeu, nem de custo/limite.** Com cascata Groq→Gemini, o utilizador não sabe o que gerou a resposta, e o rate limit de 30 pedidos/10 min por IP falha sem explicação útil.
- **C6 — O cache de padrões de hábitos vive em `localStorage` com TTL de 24 h** (RF23): trocar de dispositivo ou limpar o browser recomeça tudo; e não há invalidação quando os dados mudam.

### 2.4 Automação — motor correto, âmbito estreito

- **D1 — O único gatilho é "tarefa atrasada há N dias"** (RF40, RN06). Não cobre streak em risco, meta sem tarefas ativas, revisão semanal não feita, prazo a aproximar-se. O motor está bem construído; falta-lhe vocabulário.
- **D2 — O motor corre no cliente**, num `useEffect` de `App.tsx`. Se o utilizador não abrir a app, a automação não corre — o que anula o propósito de automatizar a vigilância. Precisa de migrar para o backend Express (que já existe) com um agendador simples, exatamente como o PRD sugere para as notificações. **Nota: é o mesmo problema, com a mesma solução — trate-se como um único investimento.**
- **D3 — A idempotência diária é verificada por *parsing* de texto no `activity_log`** (`details` a começar por `automação "{nome}"` — RN07). Elegante mas frágil: renomear a regra reativa-a; um campo dedicado (`rule_id` + data) resolveria de forma determinística.
- **D4 — Não há pré-visualização nem registo do efeito.** O utilizador cria uma regra e não sabe a quantas tarefas se aplicaria. Um "esta regra afetaria 4 tarefas hoje" tornaria a funcionalidade compreensível — e demonstrável.

### 2.5 Notificações — a lacuna nº1 do produto (confirmada pelo próprio PRD)

Nada existe: nem push, nem email, nem cron (secção 2.6 do PRD). Existem preferências guardadas em `localStorage` (`alertaTarefasCriticas`, `sequenciaHabitos`, `lembreteHidratacao`) — ou seja, **a UI já promete alertas que o sistema não consegue enviar**. É simultaneamente uma lacuna de produto e uma inconsistência de interface.

Sequência mínima defensável, na ordem de esforço crescente:
1. **Digest por email** (diário e/ou semanal) a partir do Express + agendador — reutiliza o `buildWorkspaceSnapshot` que já existe.
2. **Aviso de streak em risco** ao fim do dia — o caso da Beatriz, o mais mensurável.
3. **Convite para a revisão semanal** à sexta-feira — ataca diretamente a métrica de sucesso nº1.
4. **Web Push / PWA** — só depois, porque exige service worker e gestão de permissões.

### 2.6 Riscos de arquitetura e dados (a parte que ninguém vê na demo)

| # | Risco | Evidência | Gravidade |
|---|---|---|---|
| E1 | **Tabela legada `user_data` (JSONB com tasks/goals/habits/planning/reviews/plans) coexiste com as tabelas relacionais** que a substituíram | `sql.md` | **Crítico** — duas fontes de verdade possíveis; risco de leitura/escrita divergente e de restauro de dados obsoletos. Decidir e desativar formalmente. |
| E2 | **Sem constraint `UNIQUE` em `reviews (user_id, period_start, period_end)` nem em `planning (user_id, entry_date)`** — as regras RN08 e RN11 são garantidas apenas pelo cliente | `sql.md` vs. RN08/RN11 | **Crítico** — duas abas abertas ou um retry de rede produzem duplicados que corrompem o histórico de revisões, o ativo mais valioso do produto. |
| E3 | **`RN11`/`RF24` apagam ativamente planeamentos de outras datas** para manter uma linha por utilizador | RF24 ("A-04 fix") | **Crítico** — é **destruição deliberada de histórico diário**. Sem histórico de planeamento não há análise de padrões, comparação de semanas nem contexto rico para a IA. Deve passar a acumular um registo por dia. |
| E4 | **`subtasks` não tem `user_id`** e depende do FK para `tasks` | `sql.md` | Alto — impede uma política RLS direta por `auth.uid()`; inconsistente com RNF01, que afirma que *todas* as tabelas têm RLS por `user_id`. |
| E5 | **FKs sem `ON DELETE` explícito** (`subtasks→tasks`, `notes→tasks/goals`, `attachments→*`, `tasks→goals`) | `sql.md` | Alto — a integridade depende de o cliente desligar tudo na ordem correta (`cascade.ts`). Um caminho não coberto resulta em erro de FK visível ao utilizador ou em órfãos. |
| E6 | **Debounce único de 1,5 s para 8 coleções** | RNF05 + risco em 1.10 | Alto — uma falha de rede perde alterações pendentes de *todos* os módulos, sem indicador de estado de gravação para o utilizador. Falta *dirty state* visível e retry. |
| E7 | **Zero testes automatizados e zero CI** | LRD 1.2 e 1.10 | Alto — as funções que produzem os números que o utilizador vê (`computeGoalProgress`, `calculateStreak`, `cascade`, recorrência) não têm rede de segurança. São funções puras: é o teste mais barato que existe. |
| E8 | **Migrations em falta**: `fase_0_core_schema.sql` e `fase_6_3_attachments_goal.sql` | LRD 1.10 / 3.1 | Alto — qualquer ambiente novo (staging, outro developer) divergirá silenciosamente de produção. O `sql.md` fornecido é o insumo para fechar isto quase de imediato. |
| E9 | **`tasks` tem `recurring` (jsonb) e `recurrence` (text)** — duas representações do mesmo conceito | `sql.md` | Médio — ambiguidade de escrita/leitura; candidato a bug futuro. |
| E10 | **`toISOString().split('T')[0]` persiste em vários pontos** apesar da correção documentada | RNF08 / 1.10 | Médio — "hoje" errado perto da meia-noite em fusos negativos; afeta streaks e planeamento (i.e., corrompe precisamente os dados de consistência). |
| E11 | **`habits.history` é um array JSONB sem limite** | `sql.md` | Médio — cresce indefinidamente; a marcação de um dia reescreve o array completo. Funciona a 1 ano, incomoda a 5. |
| E12 | **Nenhum índice declarado** além das PKs | `sql.md` | Médio — irrelevante hoje, previsível depois; índices em `(user_id, due_date)`, `(user_id, created_at)` e `activity_log (user_id, created_at)`. |
| E13 | **`activity_log` sem paginação na UI e sem retenção** | 1.10 | Baixo/Médio — cresce sem limite e o utilizador nunca acede a nada além das 100 entradas mais recentes. |
| E14 | **Falhas de sincronização do Calendar são silenciosas** (RF50) | RF50 | Médio — decisão correta para não bloquear a ação, mas errada em não deixar sinal: o utilizador acredita que o prazo está no calendário quando pode não estar. Precisa de um indicador de estado de sincronização por tarefa. |
| E15 | **Sem observabilidade**: nenhum logging estruturado, métricas ou *error tracking* | ausente no LRD | Médio — as métricas de sucesso do PRD (§2.5) **não são mensuráveis hoje**. Não se pode apresentar progresso sobre o que não se mede. |

### 2.7 UX transversal

- **F1 — Confirmações inconsistentes**: `window.confirm()` nativo para apagar tarefa/meta/nota/hábito vs. `ConfirmDialog` para conta (RN10). O nativo é feio, não estilizável e não funciona bem em mobile.
- **F2 — Não existe *undo*** em nenhuma ação destrutiva. Num produto pessoal de uso rápido, um *toast* "Desfazer" durante 5 s substitui com vantagem metade dos diálogos de confirmação.
- **F3 — Sem indicador de gravação/estado offline**, apesar do debounce de 1,5 s. O utilizador não sabe se o que escreveu ficou guardado.
- **F4 — Busca global limitada a 4 resultados por grupo, em memória, sem "ver todos"** (RF47). Silenciosamente incompleta.
- **F5 — Sem atalhos de teclado nem captura rápida global.** O Dashboard tem captura rápida de tarefa, mas depende de navegar até lá; a persona Mara ("context-switching constante") beneficiaria de um atalho universal.
- **F6 — Sem estados vazios orientadores nem onboarding.** O reset repõe *mocks* (RF45), o que confunde dados de demonstração com dados reais.
- **F7 — Acessibilidade não abordada** em nenhum ponto do LRD: o Kanban é drag-and-drop puro (sem alternativa por teclado), e não há menção a contraste, foco visível ou ARIA.
- **F8 — A hidratação e o humor são capturados mas nunca analisados.** Dados recolhidos sem retorno de valor são atrito puro — ou entram no heatmap/insights, ou saem.

---

## 3. Classificação das melhorias

### 3.1 Quick wins (≤ 1 semana cada, risco baixo, efeito imediato)

| ID | Melhoria | Porque é quick win |
|---|---|---|
| Q1 | Resolver o provider "Anthropic": remover do seletor (ou implementar) | Uma linha de UI; elimina promessa falsa antes de qualquer demo |
| Q2 | Criar `fase_0_core_schema.sql` e `fase_6_3_attachments_goal.sql` a partir do `sql.md` | O DDL real já existe no ficheiro fornecido; é transcrição e validação |
| Q3 | Adicionar `UNIQUE` em `reviews (user_id, period_start, period_end)` e `planning (user_id, entry_date)` | Duas migrations curtas; blindam duas regras de negócio centrais |
| Q4 | Campo `goalId` opcional em `Habit` + seletor no formulário | Fecha a maior assimetria do modelo com esforço mínimo; **excelente para demo** |
| Q5 | Tooltip de decomposição do progresso da meta ("50% milestones + 70% tarefas") | Só apresentação de um cálculo que já existe; ganho grande de confiança |
| Q6 | Indicador de estado de gravação ("A guardar…" / "Guardado") | Torna o debounce visível e a app confiável |
| Q7 | Substituir `window.confirm()` pelo `ConfirmDialog` já existente | Componente já construído; consistência imediata |
| Q8 | Editar milestones após a criação da meta | Remove uma restrição arbitrária de alto atrito |
| Q9 | Testes unitários de `computeGoalProgress`, `calculateStreak`, `cascade.ts`, `priorityUtils` | Funções puras, sem efeitos colaterais; a maior redução de risco por hora investida |
| Q10 | Normalizar todas as datas para data local (eliminar `toISOString().split('T')[0]`) | Correção mecânica de um bug latente de streaks |
| Q11 | Botão "criar tarefa" a partir da vista de Metas | Reutiliza o modal existente; completa a jornada do Tiago |
| Q12 | Cartão no Dashboard "a tua semana fecha em X dias" com contagem ao vivo | Reutiliza estatísticas já calculadas; empurra a métrica nº1 |

### 3.2 Melhorias estruturais (2–6 semanas cada)

| ID | Melhoria | Natureza |
|---|---|---|
| S1 | **Motor de agendamento no backend** (Express + scheduler) para notificações **e** automação | Infraestrutura fundacional — desbloqueia S2, S3, D1, D2 |
| S2 | **Notificações por email**: digest diário/semanal, streak em risco, convite à revisão semanal | Fecha a lacuna nº1 do PRD |
| S3 | **Alargar o vocabulário da automação**: streak em risco, prazo a aproximar-se, meta parada, revisão pendente | Transforma a automação de nicho em coluna vertebral |
| S4 | **Revisão semanal navegável no tempo** + `completedAt` nas tarefas + comparação entre semanas + verificação dos focos da semana anterior | Converte o diferenciador em ativo de retenção |
| S5 | **Preservar histórico de planeamento diário** (um registo por dia, fim da eliminação de RF24) | Corrige perda de dados e alimenta insights e IA |
| S6 | **Aposentar a tabela `user_data`** com plano de migração e verificação documentados | Elimina o risco E1 de forma definitiva |
| S7 | **IA acionável + conversa persistida + snapshot com seleção relevante** | Materializa o diferenciador declarado |
| S8 | **Camada de métricas/observabilidade** que instrumente as 5 métricas do PRD §2.5 | Sem isto, não há gestão de produto baseada em evidência |
| S9 | **Endurecimento do schema**: `user_id` em `subtasks` + RLS, `ON DELETE` explícito, índices, unificar `recurring`/`recurrence`, retenção do `activity_log` | Dívida técnica que só cresce |
| S10 | **CI mínima** (`tsc --noEmit` + testes + build a cada push) | Torna Q9 duradouro em vez de pontual |
| S11 | **Estado de sincronização visível do Google Calendar** por tarefa (sincronizado / pendente / falhou + reenviar) | Transforma silêncio em confiança |
| S12 | **Acessibilidade e mobile**: alternativa por teclado no Kanban, foco visível, contraste, revisão de toque | Requisito de qualidade, hoje totalmente ausente |
| S13 | **Undo em ações destrutivas** (toast de 5 s) | Reduz medo, acelera uso; substitui confirmações |

### 3.3 Riscos críticos (decidir e mitigar antes de qualquer nova funcionalidade)

1. **E1 — Duas fontes de verdade possíveis** (`user_data` JSONB vs. relacional).
2. **E2 — Duplicação de revisões e planeamentos** por falta de constraints de unicidade na base de dados.
3. **E3 — Eliminação deliberada do histórico de planeamento diário** (RF24/RN11).
4. **E6 — Debounce único**: uma falha de rede perde alterações de todos os módulos, silenciosamente.
5. **E7 — Zero testes e zero CI** sobre as regras que produzem os números do utilizador.
6. **E8 — Migrations centrais em falta**: qualquer ambiente novo divergirá de produção.
7. **E15 — Métricas de sucesso do PRD não são mensuráveis** com a instrumentação atual.

### 3.4 Oportunidades para demo / apresentação

Ordenadas por impacto narrativo:

1. **O loop completo em 90 segundos:** criar tarefa ligada a meta → concluir → ver a percentagem da meta subir sozinha → aparecer no histórico → aparecer nas estatísticas da revisão semanal. É a prova visual da tese "faces do mesmo dado" e já funciona hoje.
2. **Rascunho de revisão semanal por IA** com dados reais no ecrã — o momento "uau" mais forte do produto (e o que Notion/Asana não fazem assim).
3. **Habit → Goal (Q4)** demonstrado ao vivo: "agora *todos* os módulos ligam à mesma meta." Fecha a promessa central com uma mudança pequena.
4. **Notificação de streak em risco (S2)** — mesmo em versão simples por email, é a resposta direta à Jornada 3 e mostra que a equipa ouve o utilizador.
5. **Pré-visualização de regra de automação (D4)** — "esta regra afetaria 4 tarefas hoje": torna tangível uma funcionalidade que hoje é abstrata.
6. **Sincronização com Google Calendar** em ecrã partilhado com o calendário real: integração credível e imediatamente compreensível.
7. **Heatmap de 18 semanas** — o visual mais forte da aplicação; usar como imagem de capa.
8. **Exportação JSON/CSV** — resposta pronta à pergunta inevitável "e os meus dados?".

**Não mostrar / preparar resposta antes:** seletor de provider "Anthropic" (Q1); apagar itens com `window.confirm()` nativo; qualquer pergunta sobre testes ou CI; navegação para semanas anteriores na revisão. Ter uma resposta preparada para "isto escala para a minha equipa?" → **é uma decisão de negócio deliberada**, com a reavaliação já prevista no roadmap do PRD como oferta separada.

---

## 4. Top 10 melhorias prioritárias

Pontuação 1–5. **Score = (Impacto negócio + Impacto utilizador + Redução de risco) − Esforço.**

| # | Melhoria | Neg. | Util. | Risco↓ | Esforço | Score | Categoria |
|---|---|---|---|---|---|---|---|
| 1 | **Notificações proativas por email** (digest, streak em risco, convite à revisão) — S1+S2 | 5 | 5 | 3 | 4 | **9** | Estrutural |
| 2 | **Integridade de dados na BD**: constraints de unicidade + migrations centrais (Q2+Q3+E8) | 4 | 3 | 5 | 1 | **11** | Risco crítico |
| 3 | **Preservar histórico de planeamento diário** (fim da eliminação de RF24) — S5 | 4 | 4 | 5 | 2 | **11** | Risco crítico |
| 4 | **Revisão semanal navegável + `completedAt` + comparação entre semanas** — S4 | 5 | 5 | 2 | 3 | **9** | Estrutural |
| 5 | **Testes unitários das regras puras + CI mínima** — Q9+S10 | 3 | 2 | 5 | 2 | **8** | Risco crítico |
| 6 | **Habit → Goal + interligação bidirecional Meta↔Tarefa** — Q4+Q11 | 4 | 4 | 1 | 1 | **8** | Quick win / Demo |
| 7 | **Aposentar `user_data` e endurecer o schema** (RLS em `subtasks`, `ON DELETE`, índices) — S6+S9 | 3 | 2 | 5 | 3 | **7** | Risco crítico |
| 8 | **IA acionável + conversa persistida + snapshot relevante** — S7 | 5 | 4 | 1 | 3 | **7** | Estrutural / Demo |
| 9 | **Confiança na gravação**: indicador de estado, retry, undo, `ConfirmDialog` consistente — Q6+Q7+S13+E6 | 3 | 5 | 4 | 2 | **10** | Quick win + Estrutural |
| 10 | **Instrumentação das 5 métricas do PRD §2.5** — S8 | 5 | 1 | 3 | 2 | **7** | Estrutural |

*Fora do Top 10 mas de execução imediata (custo quase nulo):* Q1 (Anthropic), Q5 (tooltip de progresso), Q8 (editar milestones), Q10 (datas locais), Q12 (cartão de revisão no Dashboard), D4 (pré-visualização de automação), S11 (estado de sincronização do Calendar).

---

## 5. Roadmap em 3 fases

### Fase 1 — Fundação de confiança (semanas 1–4) · *"os dados estão certos e não se perdem"*
- Migrations formais: `fase_0_core_schema.sql` + `fase_6_3_attachments_goal.sql` (Q2)
- Constraints `UNIQUE` em `reviews` e `planning` (Q3)
- Fim da eliminação do histórico de planeamento diário (S5)
- Decisão e aposentação documentada de `user_data` (S6)
- Testes unitários das 4 regras puras + CI mínima (Q9, S10)
- Normalização de datas locais (Q10)
- Indicador de gravação + `ConfirmDialog` consistente (Q6, Q7)
- Remover o provider "Anthropic" do seletor (Q1)

**Critério de saída:** um ambiente novo pode ser criado a partir das migrations e produz o mesmo schema de produção; CI verde; nenhuma escrita apaga histórico.
**Mensagem para stakeholders:** *"tornámos a base auditável e testada."*

### Fase 2 — Proatividade e loop fechado (semanas 5–9) · *"o produto trabalha quando não estás a olhar"*
- Agendador no backend Express (S1)
- Notificações por email: digest diário/semanal, streak em risco, convite à revisão (S2)
- Migração do motor de automação para o backend + novos gatilhos + `rule_id` de idempotência (S3, D2, D3)
- Revisão semanal navegável no tempo, `completedAt`, comparação entre semanas, verificação dos focos anteriores (S4)
- `Habit → Goal` e criação de tarefa a partir da meta (Q4, Q11)
- Tooltip de decomposição do progresso + edição de milestones (Q5, Q8)
- Cartão de revisão semanal no Dashboard (Q12) + pré-visualização de regras (D4)

**Critério de saída:** o utilizador recebe pelo menos um sinal proativo útil por semana sem abrir a app; a taxa de fecho de revisão semanal é medida e mostra tendência.
**Mensagem para stakeholders:** *"fechámos a lacuna nº1 identificada no nosso próprio PRD."*

### Fase 3 — Inteligência e polimento (semanas 10–14) · *"o produto pensa contigo e está pronto a mostrar"*
- IA acionável (sugestões executáveis), conversa persistida, snapshot com seleção relevante (S7)
- Instrumentação completa das métricas do PRD §2.5 + observabilidade e *error tracking* (S8, E15)
- Endurecimento do schema: RLS em `subtasks`, `ON DELETE`, índices, unificar recorrência, retenção do `activity_log` (S9)
- Estado de sincronização visível do Google Calendar (S11)
- Acessibilidade, mobile e alternativa por teclado no Kanban (S12); undo (S13)
- Paginação do histórico e "ver todos" na busca global (E13, F4)
- Dar utilidade a humor/hidratação ou removê-los (F8)

**Critério de saída:** demo a stakeholders sem pontos cegos conhecidos; métricas de sucesso reportáveis num dashboard.
**Mensagem para stakeholders:** *"passámos de funcionalidades para resultados mensuráveis."*

**Só depois (backlog explícito do PRD, não desta análise):** outros provedores de calendário (iCal/Outlook) após validação do Google; reavaliação de multi-utilizador como oferta separada, apenas com sinal de procura.

---

## 6. Tabela consolidada: problema | impacto | solução | prioridade | esforço

Prioridade: **P0** = fazer já (risco ou valor bloqueante) · **P1** = próxima fase · **P2** = desejável.
Esforço: **XS** ≤1 dia · **S** ≤1 semana · **M** 1–3 semanas · **L** >3 semanas.

| ID | Problema | Impacto | Solução sugerida | Prior. | Esf. |
|---|---|---|---|---|---|
| E2 | Sem `UNIQUE` em `reviews`/`planning`; regras RN08/RN11 só no cliente | Duplicação silenciosa que corrompe o histórico de revisões | Migrations com constraints de unicidade + `upsert` no repositório | P0 | XS |
| E8 | Migrations centrais em falta (`fase_0_core_schema`, `fase_6_3`) | Ambientes novos divergem de produção sem aviso | Transcrever e validar o DDL a partir do `sql.md` fornecido | P0 | S |
| E3 | Gravar planeamento apaga os dias anteriores (RF24/RN11) | Perda deliberada de histórico; impede insights e IA rica | Um registo por dia; `upsert` por `(user_id, entry_date)`; sem `delete` | P0 | S |
| E1 | Tabela legada `user_data` coexiste com o modelo relacional | Duas fontes de verdade possíveis; risco de restauro de dados obsoletos | Confirmar desuso, exportar, renomear para `_deprecated`, remover após período de guarda | P0 | S |
| E7 | Zero testes automatizados e sem CI | Regressões nos números que o utilizador vê passam sem deteção | Testes unitários de `computeGoalProgress`/`calculateStreak`/`cascade`/`priorityUtils` + CI com `tsc`, testes e build | P0 | S |
| C4 | Provider "Anthropic" na UI sem implementação | Perda de credibilidade em demo; escolha sem efeito | Remover do seletor (ou implementar em `callLLM`) | P0 | XS |
| E6 | Debounce único de 1,5 s para 8 coleções, sem sinal ao utilizador | Falha de rede perde alterações de todos os módulos, em silêncio | Indicador "a guardar/guardado/erro" + retry com *backoff* + aviso antes de sair | P0 | S |
| E10 | `toISOString()` em vários pontos apesar da correção documentada | "Hoje" errado perto da meia-noite; corrompe streaks | Utilitário único de data local usado em todo o código | P0 | XS |
| A1 | Revisão semanal fixa na semana corrente, não navegável | Uma semana perdida é irrecuperável; degrada a métrica nº1 | Seletor de semana + criar/editar revisões passadas | P1 | M |
| A2 | Estatísticas filtram por `dueDate`, não por conclusão | Números incompletos; erosão da confiança | Adicionar `completedAt` à tarefa e passar a filtrar por ele | P1 | S |
| PRD | Sem notificações proativas (única P1 "Não existe") | O produto só funciona se o utilizador se lembrar de abrir a app | Agendador no backend Express + email: digest, streak em risco, convite à revisão | P1 | L |
| D2 | Automação corre no cliente | Não corre quando a app está fechada — anula o propósito | Migrar o motor para o backend, partilhando o agendador | P1 | M |
| D1 | Único gatilho: tarefa atrasada | Automação de nicho, pouco usada | Novos gatilhos: streak em risco, prazo próximo, meta parada, revisão pendente | P1 | M |
| B4 | `Habit` não liga a `Goal` (todas as outras entidades ligam) | Quebra a promessa central "faces do mesmo dado" | Campo `goalId` opcional em `Habit` + seletor + contribuição para o progresso | P1 | S |
| A4 | Focos da próxima semana nunca são verificados | O loop da revisão abre e nunca fecha | Secção "os teus focos da semana passada" com estado de cumprimento | P1 | S |
| A3 | Sem comparação entre semanas | Revisão informa mas não gera insight | Delta face à semana anterior + série de 8 semanas | P1 | M |
| C1 | Conversa de IA não é persistida | Contradiz o posicionamento "IA que conhece o teu workspace" | Tabela de conversas com RLS por `user_id` | P1 | S |
| C2 | IA aconselha mas não age | Valor por unidade de esforço do utilizador é baixo | Ações sugeridas executáveis com um clique (criar tarefa, mudar prioridade) | P1 | M |
| C3 | Snapshot truncado silenciosamente (15/10/10/8) | Respostas baseadas em amostra apresentadas como completas | Seleção por relevância + indicação de âmbito na resposta | P1 | S |
| E15 | Métricas do PRD §2.5 não são mensuráveis | Impossível reportar progresso com evidência | Camada de eventos + consultas de métricas + dashboard interno | P1 | M |
| B1 | Progresso da meta (média simples) é opaco | Utilizador desconfia do número | Tooltip com a decomposição do cálculo | P1 | XS |
| B3 | Milestones só editáveis na criação | Restrição arbitrária; força recriar metas | Permitir adicionar/remover/renomear milestones em qualquer momento | P1 | XS |
| B2 | Ligação Meta↔Tarefa unidirecional na UI | Jornada natural do Tiago não suportada | Botão "criar tarefa" na vista de Metas, com meta pré-preenchida | P1 | XS |
| D4 | Regras de automação sem pré-visualização nem registo | Funcionalidade abstrata e subutilizada | "Esta regra afetaria N tarefas hoje" + registo de aplicações | P1 | S |
| F1/F2 | `window.confirm()` nativo e ausência de undo | Fricção e medo em ações irreversíveis | `ConfirmDialog` em todo o lado + toast de "Desfazer" (5 s) | P1 | S |
| E14/S11 | Falhas de sincronização do Calendar totalmente silenciosas | Utilizador acredita que o prazo está no calendário | Estado por tarefa (sincronizado/pendente/falhou) + reenviar | P1 | S |
| E4/E5 | `subtasks` sem `user_id`; FKs sem `ON DELETE` | RLS incompleta face ao RNF01; risco de órfãos e erros de FK | Adicionar `user_id` + política RLS; `ON DELETE` explícito em todos os FKs | P1 | S |
| A5/Q12 | Nenhum ponto de entrada para a revisão fora do menu | Depende de intenção deliberada numa sexta-feira | Cartão no Dashboard com contagem ao vivo da semana | P2 | XS |
| C6 | Cache de padrões de hábitos em `localStorage` (24 h) | Não acompanha dispositivos; não invalida com dados novos | Mover o cache para a BD com invalidação por alteração de dados | P2 | S |
| E9 | `recurring` (jsonb) e `recurrence` (text) coexistem | Ambiguidade e bugs futuros | Escolher uma representação e migrar | P2 | S |
| E11 | `habits.history` é um array JSONB sem limite | Cresce indefinidamente; reescrita total por marcação | Tabela `habit_entries` (`habit_id`, `date`) com índice | P2 | M |
| E12 | Nenhum índice além das PKs | Degradação previsível de desempenho | Índices em `(user_id, due_date)`, `(user_id, created_at)`, `activity_log` | P2 | XS |
| E13/F4 | Histórico sem paginação; busca limitada a 4 por grupo | Dados existentes inacessíveis | Paginação/"carregar mais" e "ver todos" na busca | P2 | S |
| F3/F5 | Sem estado offline nem atalhos de teclado | Atrito na captura rápida (persona Mara) | Atalho global de captura + indicador de conectividade | P2 | S |
| F6 | Sem onboarding; reset repõe *mocks* | Confusão entre dados de demonstração e reais | Estados vazios orientadores; reset limpo com opção explícita de dados de exemplo | P2 | S |
| F7/S12 | Acessibilidade não abordada; Kanban só com rato | Exclui utilizadores; risco de qualidade | Alternativa por teclado, foco visível, contraste, ARIA | P2 | M |
| F8 | Humor e hidratação recolhidos e nunca usados | Recolha de dados sem retorno é atrito puro | Incluir em insights/heatmap ou remover | P2 | S |
| B5 | Concluir/arquivar meta não sinaliza tarefas ligadas | Tarefas órfãs continuam a competir por atenção | Ao fechar uma meta, propor ação sobre as tarefas ligadas em aberto | P2 | S |
| C5 | Provider da resposta e limites de IA invisíveis | Erros de rate limit sem explicação útil | Mostrar provider usado e mensagem clara de limite atingido | P2 | XS |

---

## 7. O que destacar na apresentação (guião sugerido, ~15 min)

1. **Abertura (2 min) — a tese.** "Tarefas, metas e hábitos não são módulos; são faces do mesmo dado." Demonstrar o loop completo ao vivo (secção 3.4, item 1).
2. **Diferenciador (3 min) — IA com contexto real.** Gerar o rascunho da revisão semanal com dados reais no ecrã. Frase-chave: *"não é um chatbot com conselhos genéricos; é o teu workspace a responder."*
3. **Maturidade (2 min) — o que já está feito.** 18 de 20 funcionalidades priorizadas implementadas, RLS por utilizador, segredos isolados no backend, rate limiting, exportação de dados. Mostrar o heatmap e a sincronização com o Google Calendar.
4. **Honestidade (3 min) — a lacuna que identificámos.** As notificações proativas: mostrar a Jornada 3 (Beatriz) como evidência de que a lacuna foi encontrada por análise de utilizador e não por acidente. **Assumir uma lacuna conhecida com um plano constrói mais confiança do que uma apresentação sem falhas.**
5. **Plano (3 min) — o roadmap de 3 fases** com uma mensagem por fase: base auditável → proatividade → resultados mensuráveis.
6. **Fecho (2 min) — como saberemos que funcionou.** As 5 métricas do PRD §2.5, com nota de que a Fase 3 as torna mensuráveis. Reafirmar o **single-user como escolha estratégica**: rápido de configurar, barato de operar (plano gratuito de Supabase + camada gratuita da Groq), sem a complexidade que trava as ferramentas de equipa.

**Três perguntas prováveis, com resposta pronta:**
- *"Porque não é multi-utilizador?"* → Decisão de negócio registada duas vezes nos documentos internos; a simplicidade é a proposta de valor. Reavaliação prevista como oferta separada, apenas com sinal de procura.
- *"Isto é fiável?"* → A Fase 1 existe exatamente para isso: migrations formais, constraints na base de dados, testes das regras de cálculo e CI. Ser transparente quanto a serem trabalho da próxima fase.
- *"Onde está o custo?"* → Camadas gratuitas de Supabase e Groq com cascata para Gemini; o custo marginal por utilizador é próximo de zero até haver escala.

---

## 8. Decisões que precisam de dono (não são técnicas)

1. **A tabela `user_data` está realmente em desuso?** É o único risco crítico que não se resolve sem confirmação humana.
2. **"Anthropic": implementar ou remover?** Recomendação: remover agora, reavaliar depois.
3. **Notificações por email ou Web Push primeiro?** Recomendação: email — menor esforço, sem service worker, funciona quando a app está fechada.
4. **Humor e hidratação: usar ou remover?** Recolher dados sem devolver valor é atrito.
5. **O reset deve continuar a repor dados de demonstração?** Recomendação: separar "limpar tudo" de "carregar dados de exemplo".
6. **Qual é o alvo da métrica nº1 (taxa de fecho de revisão semanal)?** Sem alvo, a Fase 2 não tem critério de sucesso.

---

*Análise baseada exclusivamente nos documentos fornecidos (LRD, PRD e schema SQL). Nenhuma funcionalidade fora do âmbito declarado do produto foi proposta; multi-utilizador, colaboração, SSO e formulários de intake permanecem fora de escopo por decisão de negócio.*
