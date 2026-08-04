# Auditoria de Produto — Módulo: Planejamentos e Planos

> **Produto:** Organiza Hub  
> **Módulo analisado:** Planejamento Diário (DailyPlanning) + Planos de Longo Prazo (Plans)  
> **Data:** 04/08/2026 (atualizado 04/08/2026 com cross-check de 3 auditorias independentes)  
> **Fontes de verdade:** código fonte (`src/types.ts`, `src/components/PlanningView.tsx`, `src/components/PlansViewComponent.tsx`, `src/data/repository.ts`, `src/data/repositories/core.repository.ts`, `supabase_migrations/fase_0_core_schema.sql`), PRD (`doc/Organiza_PRD.md`), e cross-check com 2 auditorias paralelas (Dev Técnico + Dev Produto).
> **Nota de método:** este relatório foi enriquecido com descobertas de uma mega-análise comparativa entre 3 auditorias independentes do mesmo módulo. Itens marcados com `[A2]` ou `[A1]` indicam achados originalmente identificados pelas auditorias complementares e aqui incorporados. Taxa de convergência entre as 3 auditorias: **85-90%** em diagnósticos críticos.

---

## Planejamento Diário (DailyPlanning)

### 1. Função no produto

O Planejamento Diário é o módulo de **intenção e foco do dia**. É onde o utilizador define, todas as manhãs, a sua intenção principal (`mainFocus`), até três prioridades inegociáveis (que podem estar ligadas a tarefas reais), notas rápidas, e regista indicadores de bem-estar (hidratação e humor). É o ponto de entrada para "o que realmente importa hoje" e fecha o loop entre o planejamento estratégico (Planos/Metas) e a execução tática (Tarefas).

### 2. O que já existe

- **Modelo de dados** (`DailyPlanning`): `date` (YYYY-MM-DD), `mainFocus` (texto livre), `priorities` (array de `PriorityItem` com `text` + `taskId?` opcional), `quickNotes`, `waterIntake` (0–10 copos), `mood` (6 estados: productive, focused, balanced, tired, stressed, happy).
- **Persistência relacional**: tabela `public.planning` com `entry_date`, `content jsonb`, constraint `UNIQUE(user_id, entry_date)` — garante um planejamento por dia por utilizador. RLS ativa.
- **Componente principal**: `PlanningView.tsx` → `DailyPlanningSection`, com três estados visuais:
  - **Sem planejamento** (estado vazio): exibe assistente virtual de IA que convida o utilizador a "Iniciar Planejamento Diário" com call-to-action claro.
  - **Dashboard executivo** (modo leitura pós-preenchimento): exibe o foco do dia em destaque com fundo degradê, as 3 prioridades com indicador visual de vinculação a tarefa e checkbox de conclusão, notas rápidas em citação, humor e hidratação.
  - **Modo edição**: formulário completo com campo de foco, 3 prioridades (cada uma com input de texto + select para vincular a tarefa), textarea de notas, seletor de humor (6 botões com emoji + label), e rastreador de água (0–10 com +/- e barra de progresso).
- **Integração com Dashboard**: widget "3 Prioridades de Hoje" que exibe as prioridades com indicador de "plano antigo" se o planejamento não for do dia corrente. Widget de bem-estar (hidratação + humor) com link para ajuste.
- **Integração com Revisão Semanal**: `recentPlanningEntries` (últimos 14 dias de `waterIntake` + `mood`) alimenta o card de bem-estar semanal na `ReviewView`.
- **Integração com Calendário**: `CalendarView` carrega dicionário de plannings do localStorage (`orga_app_plannings_dict`) e permite edição inline do planejamento de qualquer dia a partir do calendário — com mesmos campos (foco, prioridades, notas, água, humor).
- **Integração com Busca Global**: `globalSearch` pesquisa em `mainFocus`, `quickNotes` e `priorities[].text` dos planejamentos.
- **Vinculação a tarefas**: cada `PriorityItem` pode ter um `taskId` que aponta para uma tarefa real, permitindo que o Dashboard exiba o status da tarefa vinculada.

### 3. Avaliação crítica

**Pontos fortes:**
- A arquitetura de três estados visuais (vazio → convite IA, preenchido → dashboard, edição → formulário) é madura e bem pensada. O estado vazio com assistente virtual resolve elegantemente o problema do "blank canvas".
- O rastreador de água e humor são diferenciais táticos que aproximam o produto de um "life OS" e não apenas de um gerenciador de tarefas.
- A integração com o calendário (editar planejamento de qualquer dia) mostra maturidade de produto: o utilizador não perde a capacidade de registrar intenção num dia passado.
- A constraint `UNIQUE(user_id, entry_date)` no banco + upsert no repository garante integridade dos dados mesmo com múltiplas abas ou saves concorrentes.

**Fragilidades:**
1. **Planejamento não "herda" nada dos Planos ou Metas ativos**: o utilizador define prioridades manualmente todos os dias, sem qualquer sugestão automática a partir dos planos de longo prazo que já cadastrou. Se um plano "Certificação AWS" está ativo, o planejamento diário não sugere "Hoje seria bom avançar no plano Certificação AWS".
2. **Sem templates de dia**: utilizadores com rotinas estruturadas (ex.: "toda segunda-feira o foco é revisão financeira") precisam recriar o mesmo planejamento semanalmente.
3. **Prioridades com checkbox sem efeito real**: o Dashboard mostra checkboxes nas prioridades, mas marcá-las não conclui a tarefa vinculada nem registra progresso. É puramente visual — não fecha nenhum loop. `[A2]`
4. **WaterIntake e Mood sem registro histórico visível**: os dados são coletados mas o utilizador não tem um ecrã dedicado para ver tendências. Só aparecem fragmentados na Revisão Semanal (média de hidratação, humor mais frequente) — sem gráfico de evolução. `[A1][A2]`
5. **O assistente virtual do estado vazio é só um CTA**: clicar em "Iniciar Planejamento Diário" só abre o formulário manual. A IA não pré-preenche nada com base no contexto do workspace — perde a oportunidade de ser verdadeiramente contextual (ex.: "Hoje você tem 3 tarefas atrasadas e 1 hábito em risco. Sugiro foco em...").
6. **Planejamento não tem "hora do dia" nem time blocking**: o campo `mainFocus` é só texto. Não há como definir "Manhã: deep work no projeto X / Tarde: reuniões" com estrutura.
7. **Isolamento do módulo Plans**: o utilizador pode ter planos de longo prazo mas o planejamento diário não os referencia — são dois mundos separados que coexistem na mesma view por acidente de UI (abas), não por integração real.
8. **Histórico de planejamentos existe no BD mas não na UI** `[A1][A2]`: a tabela `public.planning` armazena todos os planejamentos diários com `entry_date`, mas o utilizador não tem como navegar pelo histórico de dias anteriores. Só vê o planejamento de hoje (ou o mais recente). O dado existe, a tela não mostra. `[A2]` aponta que o `CalendarView` carrega plannings do localStorage — mas isso é um espelho parcial, não o histórico real do BD.
9. **Inconsistência waterIntake: modelo 0–10 vs UI 8 copos** `[A2]`: `DailyPlanning.waterIntake` vai de 0 a 10 no tipo, mas a UI desenha 8 copos visuais. O utilizador pode registrar 10 copos mas só vê 8 preenchidos — inconsistência que gera confusão.
10. **IA vê Planos mas não age sobre eles (assimetria)** `[A1][A2]`: o assistente de IA recebe o snapshot do workspace que inclui `plans`, mas as ações confirmáveis (`ConfirmableAIAction`) não têm nenhum tipo relacionado a planos (sem `link_task_plan`, `create_plan`, `update_plan_status`). A IA pode mencionar planos no texto, mas não pode executar nenhuma ação sobre eles.
11. **Sem Integração Revisão Semanal → Planejamento Diário** `[A1]`: as prioridades definidas para a próxima semana na Revisão Semanal (`focusNextWeek`) não aparecem como sugestão no planejamento diário dos dias seguintes. O loop é quebrado: o utilizador define o foco da semana na revisão, mas na segunda-feira o planejamento diário está vazio.

### 4. Comparação com o mercado

- **Sunsama**: referência em planejamento diário consciente. Cada dia começa com um ritual guiado: revisão dos objetivos da semana, arrastar tarefas do backlog para o dia, definir tempo estimado. O Organiza tem a intenção mas falta o ritual guiado.
- **TickTick**: tem "Plan My Day" que sugere tarefas com base em prazos e prioridades. O Organiza não sugere nada — o utilizador faz tudo manualmente.
- **Motion**: planejamento diário automático com time blocking algorítmico. Fora do escopo do Organiza (que não tem time blocking real), mas a direção aspiracional é clara: o planejamento deve ser parcialmente automatizado.
- **Todoist**: não tem planejamento diário estruturado; é puramente lista de tarefas. O Organiza está acima neste aspecto.
- **Morgen**: planejamento diário com drag-and-drop de tarefas do backlog para slots de tempo. O Organiza não tem time blocking nem drag-and-drop no planejamento.

**Diagnóstico comparativo:**
- **Acima da média**: estrutura do planejamento diário com foco + prioridades + bem-estar. A maioria das ferramentas de tarefas não tem esta camada de intenção.
- **Na média**: formulário de edição e persistência.
- **Abaixo da média**: ausência de assistência contextual da IA no preenchimento, ausência de templates, falta de time blocking, integração inexistente com planos de longo prazo no mesmo ecrã.

### 5. Funcionalidades ausentes ou fracas

| Gap | Classificação | Porque importa |
|---|---|---|
| Planejamento não herda/sugere a partir de Planos ativos | **Lacuna crítica** (incoerência interna) ✅ Convergência 3/3 | O PRD promete que "tarefas, metas, hábitos, planejamento diário e revisão semanal não são módulos isolados, mas faces do mesmo dado". Planos ativos deveriam influenciar o que aparece no planejamento diário. |
| Histórico de planejamentos existe no BD mas inacessível na UI | **Lacuna crítica** ✅ Convergência 3/3 | `[A1][A2]` A tabela `public.planning` armazena todos os planejamentos com `entry_date`, mas só o dia atual (ou mais recente) é exibido. O utilizador não navega pelo histórico. O `CalendarView` carrega plannings do localStorage — espelho parcial, não o BD real. |
| Checkbox de prioridade não conclui/vincula tarefa | **Lacuna crítica** (UX quebrada) ✅ Convergência 3/3 | `[A2]` O utilizador clica no checkbox da prioridade no Dashboard esperando concluir a tarefa — nada acontece. Gera frustração e sensação de produto inacabado. |
| IA vê Planos mas não age (assimetria ConfirmableAIAction) | **Lacuna crítica** ✅ Convergência 3/3 | `[A1][A2]` O assistente recebe `plans` no snapshot do workspace, mas `ConfirmableAIAction` não inclui ações sobre planos. A IA menciona planos no texto mas não pode executar ações sobre eles. |
| Falta vínculo direto Plan → Task (sem `planId` em Task) | **Lacuna crítica** ✅ Convergência 3/3 | `[A1][A2]` Tarefas podem ligar-se a Metas (`goalId`) mas não a Planos. Um plano sem meta fica sem vínculo com tarefas — não gera ação. |
| IA contextual no preenchimento do planejamento | Oportunidade de diferenciação ✅ Convergência 2/3 | O Organiza tem IA com acesso ao workspace real — não usar isso para pré-preencher o planejamento diário é desperdiçar o principal diferenciador do produto. |
| Visualização de tendências de bem-estar | Melhoria relevante ✅ Convergência 3/3 | `[A1][A2]` Água e humor são coletados diariamente mas não geram insights. Um gráfico simples de 30 dias transformaria coleta passiva em valor percebido. |
| Templates de planejamento diário | Melhoria relevante ✅ Convergência 2/3 | Reduz fricção de repetir o mesmo ritual toda segunda-feira ou todo início de mês. Padrão em apps de journaling como Day One e Reflect. |
| Time blocking / slots de horário no planejamento | Otimização opcional | Relevante para utilizadores que fazem time blocking (Sunsama, Morgen), mas aumenta complexidade. |
| Planejamento semanal (além do diário) | Melhoria relevante ✅ Convergência 2/3 | `[A1]` Entre o diário e os planos de longo prazo, falta a camada semanal: "Esta semana o foco é X". A Revisão Semanal é retrospectiva, não prospectiva. |
| Sugestão automática de prioridades baseada em tarefas atrasadas/urgentes | Melhoria relevante | O sistema sabe quais tarefas estão atrasadas — por que não sugere como prioridades do dia? |
| Ritual guiado de início do dia (wizard) | Melhoria relevante | O estado vazio tem CTA mas não guia. Um wizard de 2-3 passos (revisão do dia anterior → escolher prioridades → definir intenção) aumentaria adoção. |
| Inconsistência waterIntake: modelo 0–10 vs UI 8 copos | **Bug técnico** ✅ Convergência 2/3 | `[A2]` `DailyPlanning.waterIntake` vai de 0 a 10 no tipo, mas a UI desenha 8 copos visuais. O utilizador pode registrar 10 copos mas só vê 8 preenchidos. |
| Integração Revisão Semanal → Planejamento Diário quebrada | **Lacuna crítica** ✅ Convergência 2/3 | `[A1]` As prioridades da próxima semana (`focusNextWeek`) não aparecem como sugestão no planejamento diário. O utilizador define o foco na revisão de sexta, mas segunda-feira o planejamento está vazio. |

### 6. Melhorias recomendadas

1. **Sugestão contextual de prioridades a partir de Planos ativos e tarefas urgentes**: ao abrir o planejamento vazio, a IA analisa planos ativos, tarefas com prazo hoje/atrasadas, e metas com progresso abaixo do esperado, e sugere 3 prioridades. O utilizador confirma ou edita — não começa do zero.

2. **Checkbox de prioridade no Dashboard fecha o loop**: ao marcar uma prioridade vinculada a uma tarefa, concluir a tarefa (com confirmação). Se não vinculada, registrar no histórico que a prioridade foi concluída.

3. **Templates de dia**: permitir salvar um planejamento como template (ex.: "Segunda-feira produtiva" com foco, prioridades típicas e meta de água). Reutilizável com um clique.

4. **Painel de tendências de bem-estar**: gráfico simples (linha) de hidratação e humor nos últimos 30 dias, acessível a partir do planejamento ou da revisão semanal.

5. **Planejamento semanal prospectivo**: antes de cada semana, o utilizador define 1-3 focos para a semana (que aparecem como sugestão no planejamento diário de cada dia).

6. **Pré-preenchimento IA ao entrar no planejamento vazio**: em vez de só um CTA, a IA já mostra: "Com base nas suas 2 tarefas atrasadas e no plano 'Certificação AWS' ativo, sugiro este foco e estas 3 prioridades para hoje. Confirma?"

### 7. Prioridade

| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Sugestão IA contextual de prioridades (Planos + Tarefas urgentes) | Diferencial estratégico | Alto | Médio | **Alto impacto / médio esforço** | Usa infraestrutura de IA já existente; resolve a maior incoerência do módulo |
| Checkbox de prioridade fecha o loop (conclui tarefa vinculada) | Correção de UX quebrada | Alto | Baixo | **Alto impacto / baixo esforço** | Um `onClick` que chama `handleToggleTask` — trivial de implementar, remove frustração visível |
| Templates de planejamento diário | Padrão de mercado | Médio | Baixo-médio | **Médio impacto / baixo esforço** | Reaproveita padrão de `TaskTemplate` já existente |
| Pré-preenchimento IA no estado vazio | Diferencial estratégico | Alto | Médio | **Alto impacto / médio esforço** | Transforma o CTA estático em assistente real; é o "momento mágico" do módulo |
| Painel de tendências de bem-estar | Melhoria relevante | Médio | Médio | **Médio impacto / médio esforço** | Exige novo componente de gráfico + consulta agregada |
| Planejamento semanal prospectivo | Melhoria relevante | Alto | Alto | **Alto impacto / alto esforço** | Novo conceito no modelo de dados; precisa de migração, UI e integração com diário |
| Time blocking / slots de horário | Otimização opcional | Baixo | Alto | **Baixo impacto / alto esforço** | Só compensa se houver demanda validada |

---

## Planos de Longo Prazo (Plans)

### 1. Função no produto

Os Planos são a camada de **planejamento estratégico de horizontes amplos** — diferente das Metas (que têm métricas, progresso quantificável e milestones), os Planos representam visões, projetos de vida ou iniciativas de longo prazo que podem ou não estar ligadas a uma meta específica. Exemplos: "Plano de Transição de Carreira", "Plano Financeiro 2026-2028", "Projeto Casa Nova". O PRD define-os como "horizontes de planejamento mais amplos e menos mensuráveis do que uma meta" (PRD 2.4).

### 2. O que já existe

- **Modelo de dados** (`Plan`): `id`, `title`, `description` (texto livre), `category` (6 opções: Pessoal, Familiar, Profissional, Financeiro, Saúde, Estudos), `duration` (Curto Prazo, Médio Prazo, Longo Prazo), `status` (active, completed, archived), `goalId?` (vinculação opcional a uma meta), `createdAt`.
- **Persistência relacional**: tabela `public.plans` com `id text PK`, `user_id uuid FK`, `title text`, `content jsonb`, timestamps. RLS ativa. Sem constraints adicionais (não há UNIQUE nem índice).
- **Componentes de UI**:
  - `PlansSection` (dentro de `PlanningView.tsx`, acessível pela aba "Planos" no ecrã de Planejamento)
  - `PlansViewComponent.tsx` (componente standalone, renderizado quando `activeTab === 'plans'` no router — redundante com PlansSection?)
- **CRUD completo**: criar, editar (modal com formulário: título, descrição, categoria, prazo, status, vínculo a meta), excluir (com `ConfirmDialog`).
- **Visualização**: grid responsivo de cards (1/2/3 colunas). Cada card mostra: categoria (badge), título, descrição (line-clamp-3), meta vinculada (se houver), duração, status (badge colorido: Em Andamento/Concluído/Arquivado).
- **Integração com Metas**: um Plano pode apontar para uma Meta via `goalId`. Na `GoalsView`, metas mostram "Planos Ligados" (quantos e quais). Ao apagar uma meta, `unlinkPlansFromGoal` remove o `goalId` dos planos vinculados (cascade lógico, sem delete).
- **Integração com Dashboard**: widget "Planos Ativos" (filtra status === 'active', mostra até 4 planos com título, categoria e duração). Clicar leva ao ecrã de Planos.
- **Integração com Busca Global**: pesquisa por título.
- **Integração com Activity Log**: ações sobre planos (create, status_changed, delete) são registradas em `activity_log` com `entityType: 'plan'`.
- **Estado vazio**: ilustração + mensagem "Nenhum plano cadastrado" + CTA "Criar meu primeiro plano".

### 3. Avaliação crítica

**Pontos fortes:**
- A modelagem é enxuta e correta para o propósito declarado no PRD: planos são entidades leves, sem a complexidade de metas.
- A vinculação bidirecional com metas (Plan → Goal e Goal → Plans) funciona corretamente, incluindo cascade de desvinculação.
- Os badges coloridos de status e categoria são visualmente claros.
- O grid responsivo é adequado para o volume típico de planos (poucos, mas importantes).

**Fragilidades:**
1. **Planos não têm datas**: um plano de "Curto Prazo" não tem data de início nem de fim. "Médio Prazo" e "Longo Prazo" são rótulos subjetivos, não calendários. O utilizador não pode definir "Plano Financeiro 2026-2028" com datas reais — é só um texto no campo `duration`.
2. **Planos não têm progresso nem milestones**: ao contrário das Metas (que têm milestones, progressMode, currentValue/targetValue), os Planos são puramente descritivos. Não há como saber se um plano está "25% concluído" ou quais etapas o compõem.
3. **Planos não geram ações**: um plano ativo não influencia o planejamento diário, não sugere tarefas, não aparece no assistente de IA como contexto para priorização. É um objeto passivo que só existe no seu próprio ecrã.
4. **Planos não têm templates**: ao contrário de tarefas (que têm `TaskTemplate`), planos não têm templates. Criar um "Plano de Estudos" ou "Plano Financeiro" começa sempre do zero.
5. **Planos não têm prioridade/ordering**: no grid, planos aparecem na ordem de criação (os mais novos primeiro). Não há como ordenar por importância, arrastar para reordenar, ou fixar um plano no topo.
6. **Redundância de componentes**: `PlansViewComponent.tsx` e `PlansSection` (dentro de `PlanningView.tsx`) implementam a mesma lógica de CRUD e UI com código duplicado. São ~200 linhas essencialmente idênticas. Risco de divergência em correções futuras.
7. **Schema do banco subutilizado**: a tabela `plans` tem coluna `title text` separada + `content jsonb`, mas o código só usa `title` para busca e o resto vai no jsonb. Campos como `category`, `duration`, `status`, `description` e `goalId` estão todos serializados no jsonb — não são colunas estruturadas, o que impede queries como "quantos planos ativos de categoria Saúde existem?" sem varrer o jsonb.
8. **Sem relação com Hábitos ou Notas**: um plano não pode ter notas vinculadas (ao contrário de tarefas e metas) nem hábitos associados.

### 4. Comparação com o mercado

- **Notion**: planos são páginas de base de dados com propriedades customizáveis (datas, status, progresso, relações com outras bases). Muito mais flexível, mas também muito mais complexo de configurar. O Organiza é mais simples — o que é uma vantagem se a simplicidade for bem executada, mas aqui é simplicidade por omissão, não por design.
- **ClickUp**: tem "Goals" (que são as metas do Organiza) com targets mensuráveis, mas também "Docs" para planejamento narrativo. Planos no Organiza estão num limbo: não são narrativos como docs nem mensuráveis como metas.
- **TickTick**: permite criar "Planos" (listas de tarefas com datas) mas são essencialmente projetos com subtarefas. O Organiza está abaixo porque os planos não geram tarefas.
- **Anytype**: objetos com tipos customizáveis e relações. Planos seriam um "Type" com templates. O Organiza poderia aprender com a ideia de templates por tipo de plano.

**Diagnóstico comparativo:**
- **Acima da média**: nada — o módulo é funcionalmente básico mesmo para um produto pessoal.
- **Na média**: CRUD e UI dos cards.
- **Abaixo da média**: ausência de datas, progresso, milestones, templates, influência sobre outros módulos.
- **Ausente em relação ao mercado**: timeline visual, relação com tarefas/hábitos, templates, progresso.

### 5. Funcionalidades ausentes ou fracas

| Gap | Classificação | Porque importa |
|---|---|---|
| Planos sem data de início/fim | **Lacuna crítica** | "Curto/Médio/Longo Prazo" sem datas é uma ilusão de planejamento. O utilizador não sabe quando o plano começa nem quando deve ser revisto. |
| Planos sem milestones/etapas | **Lacuna crítica** | Um plano sem etapas é uma nota com título. Planos existem para serem decompostos em ações — sem milestones, são só desejos escritos. |
| Planos não influenciam o planejamento diário | **Lacuna crítica** (incoerência interna) | Se planos e planejamento diário coexistem na mesma view (abas), o utilizador espera que estejam ligados. Não estão. |
| Código duplicado (PlansViewComponent vs PlansSection) | Correção de incoerência interna | Duas implementações idênticas do mesmo CRUD. Risco de bug divergente, custo de manutenção dobrado. |
| Planos sem templates | Melhoria relevante | Mesmo argumento dos templates de tarefa: reduz fricção para planos recorrentes (ex.: "Plano de Estudos para Certificação", "Plano de Viagem"). |
| Planos sem ordenação/prioridade | Melhoria relevante | Com mais de 5 planos, a ordem de criação não reflete importância. |
| Planos sem notas vinculadas | Melhoria relevante | Notas já podem ligar-se a tarefas e metas — por que não a planos? |
| Planos sem visualização de progresso | Melhoria relevante | Mesmo sem milestones numéricos, um indicador visual "Em andamento / 60% concluído" daria noção de avanço. |
| Planos sem lembretes de revisão | Otimização opcional | "Revisar este plano a cada 3 meses" — útil para planos de longo prazo que tendem a ser esquecidos. |

### 6. Melhorias recomendadas

1. **Adicionar datas de início e fim ao modelo de Plan**: `startDate` e `targetDate` (opcionais). Transformar `duration` de string fixa para derivado das datas (se ambas preenchidas). Permite ordenar por deadline e mostrar planos que estão perto do fim.

2. **Adicionar milestones/etapas aos Planos**: reutilizar a mesma estrutura de `Milestone` das Metas (`{ id, title, completed }`). Planos ganham substância sem complexidade nova — o utilizador já conhece o padrão das metas.

3. **Sugestão de tarefas a partir de Planos**: no planejamento diário ou na criação de tarefa, o sistema sugere "Esta tarefa está relacionada a algum plano ativo?" com autocomplete — similar ao campo "Meta" no formulário de tarefa.

4. **Vincular Planos a tarefas diretamente**: adicionar `planId?` no modelo `Task`, permitindo que tarefas contribuam para o progresso do plano (se o plano tiver milestones, concluir tarefas ligadas a milestones avança o plano).

5. **Eliminar código duplicado**: unificar `PlansSection` e `PlansViewComponent` num único componente `PlansView` usado em ambos os contextos (dentro do PlanningView e standalone no router).

6. **Templates de Planos**: reutilizar o padrão de `TaskTemplate` — permitir salvar um plano como template com título, descrição, categoria e milestones pré-definidos.

7. **Ordenação e filtros no grid de Planos**: adicionar ordenação por data de criação, deadline, ou status + filtro por categoria e status.

### 7. Prioridade

| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Adicionar datas (startDate/targetDate) | Padrão de mercado | Alto | Baixo | **Alto impacto / baixo esforço** | 2 novas colunas no jsonb ou colunas dedicadas; sem quebrar existente |
| Unificar código duplicado (PlansSection + PlansViewComponent) | Correção de incoerência interna | Médio | Médio | **Médio impacto / médio esforço** | Refatoração segura mas trabalhosa; reduz dívida técnica |
| Adicionar milestones a Planos | Paridade com Metas | Alto | Médio | **Alto impacto / médio esforço** | Reaproveita estrutura de Milestone das Metas; consistência interna |
| Vincular tarefas a Planos (planId) | Diferencial estratégico | Alto | Médio-alto | **Alto impacto / alto esforço** | Nova coluna em tasks + UI + cascade; fecha o loop plano→ação |
| Sugestão de Planos no planejamento diário | Correção de incoerência interna | Alto | Médio | **Alto impacto / médio esforço** | Usa IA existente + Planos no contexto; resolve a separação artificial |
| Templates de Planos | Padrão de mercado | Médio | Baixo-médio | **Médio impacto / baixo esforço** | Reaproveita TaskTemplate; esforço principalmente de UI |
| Ordenação e filtros no grid | Melhoria relevante | Baixo | Baixo | **Baixo impacto / baixo esforço** | UI apenas; sem mudança de modelo |
| Notas vinculadas a Planos | Melhoria relevante | Médio | Médio | **Médio impacto / médio esforço** | Nova FK + UI + cascade |
| Lembretes de revisão de Planos | Otimização opcional | Baixo | Alto | **Baixo impacto / alto esforço** | Depende de sistema de notificações (ausente) |

---

### 8. Veredito do módulo

**Nota de maturidade do Planejamento Diário: 6.5/10**

O módulo tem uma base sólida — o ciclo de três estados (vazio → dashboard → edição) é maduro, a integração com calendário é um diferencial real, e o rastreador de bem-estar mostra ambição de produto além do "to-do list". Perde pontos por não usar a IA para pré-preencher (o que seria o grande diferencial face ao mercado), por checkboxes que não fecham loop com tarefas, e por estar completamente isolado dos Planos — quando o PRD promete exatamente o contrário.

**Nota de maturidade dos Planos: 3.5/10**

O módulo está no estágio MVP mínimo: CRUD funcional, visualmente agradável, mas sem substância de planejamento. Planos sem datas, sem milestones, sem influência sobre outros módulos, e com código duplicado. É o módulo mais subdesenvolvido do produto considerando a importância estratégica que tem (está no nome da aba, no PRD e na visão de "hub de produtividade completa"). O gap entre a ambição declarada ("Planeje seu futuro em diferentes áreas da vida") e a realidade implementada (cards de texto com badges) é o maior do produto.

---

## Lacunas transversais

1. **A grande muralha entre Planejamento Diário e Planos**: os dois módulos coexistem na mesma view (abas) mas são completamente isolados. Planos não geram prioridades diárias; prioridades diárias não se vinculam a planos. Isso contradiz diretamente a tese central do PRD: "tarefas, metas, hábitos, planejamento diário e revisão semanal não são módulos isolados, mas faces do mesmo dado".

2. **Código duplicado entre componentes (PlansViewComponent ↔ PlansSection)**: ~200 linhas de lógica essencialmente idêntica em dois ficheiros diferentes. Risco de divergência em manutenção futura. Padrão que pode existir em outros módulos também.

3. **Modelo de dados dos Planos é jsonb-dependente**: campos que deveriam ser colunas estruturadas (category, duration, status, goalId) estão todos dentro do `content jsonb`. Isso impede queries SQL eficientes e mantém o padrão antigo de "joga tudo no jsonb" que as migrations relacionais tentaram resolver para outros módulos.

4. **Falta de time blocking / dimensão temporal no planejamento**: nem o Planejamento Diário nem os Planos têm noção de hora do dia ou slots de tempo. O Calendário existe no produto — o planejamento deveria "conversar" com ele.

5. **Templates existem para tarefas mas não para planejamento nem planos**: o padrão de templates é inconsistente dentro do produto. Se tarefas têm templates, por que planejamentos e planos não têm?

---

## Oportunidades estratégicas

1. **Planejamento diário assistido por IA com contexto real do workspace**: este é o Santo Graal do Organiza e está parcialmente implementado (a IA já tem acesso ao snapshot do workspace). Transformar o estado vazio do planejamento de "clique para começar" para "aqui está o seu plano sugerido para hoje com base em tudo o que sei sobre si" seria o maior diferenciador face a qualquer concorrente. Nenhum concorrente (Sunsama, TickTick, Todoist) tem IA que conhece metas + planos + hábitos + tarefas do utilizador num só contexto e pode sugerir prioridades diárias com essa profundidade.

2. **Workflow completo: Plano → Meta → Tarefa → Planejamento Diário → Revisão Semanal**: se um Plano gera Metas, Metas geram Tarefas, Tarefas aparecem no Planejamento Diário, e o progresso é revisto na Revisão Semanal — o Organiza torna-se um sistema de execução estratégica pessoal completo. Hoje, Metas e Tarefas estão ligadas; Planos e Planejamento Diário estão fora desse fluxo. Fechar esse circuito seria um diferencial de produto que nenhuma ferramenta pessoal oferece de forma integrada.

3. **Templates por domínio de vida**: "Plano de Carreira", "Plano Financeiro Anual", "Plano de Saúde", "Plano de Estudos" — templates com milestones típicos, categorias pré-definidas e sugestões de metas vinculadas. Reduziria a fricção de adoção e educaria o utilizador sobre como usar o módulo.

4. **Notificação matinal com sugestão de planejamento** `[A1]`: o sistema sabe que o utilizador não planejou o dia ainda (estado vazio). Uma notificação push/email às 7h com "Bom dia! Suas 3 prioridades sugeridas para hoje: ..." converteria o planejamento diário de tarefa pró-ativa (lembrar de abrir a app) para reativa (a app lembra você). Alinha-se com a lacuna nº1 do produto (ausência de notificações proativas) e é um padrão do Sunsama/Morgen.

5. **Correlação IA: bem-estar × produtividade** `[A1]`: cruzar dados de humor/hidratação com taxa de conclusão de tarefas para gerar insights como "Nos dias em que você bebe 6+ copos de água, conclui 40% mais tarefas". Nenhum concorrente faz isso — seria um diferenciador perceptível em 1 semana de uso.

6. **Heatmap de consistência de planejamento** `[A1]`: similar ao heatmap de hábitos (18 semanas), mostrar quantos dias o utilizador manteve o ritual de planejamento diário. Reforça o hábito de planejar — mesma mecânica que funciona para hábitos, aplicada ao planejamento.

7. **Modo "Refletir no final do dia"** `[A1]`: ao final do dia, a IA pergunta "O que você faria diferente amanhã?" e regista a resposta como nota rápida no planejamento do dia seguinte. Fecha o ciclo diário de forma leve, sem a carga cognitiva da revisão semanal. Inspirado no Reflect.app.

---

## Roadmap recomendado

### Curto prazo (1-3 sprints)

1. **Checkbox de prioridade fecha o loop** — concluir tarefa vinculada ao marcar prioridade no Dashboard (correção de UX quebrada, alto impacto / baixo esforço).
2. **Adicionar `startDate` e `targetDate` ao modelo Plan** — datas opcionais que tornam o planejamento temporalmente ancorado (alto impacto / baixo esforço).
3. **Unificar `PlansSection` e `PlansViewComponent`** — eliminar duplicação de código (médio impacto / médio esforço, evita bugs futuros).
4. **Sugestão de Planos no planejamento diário** — ao abrir planejamento vazio, a IA lista planos ativos como contexto e sugere prioridades relacionadas (alto impacto / médio esforço, usa IA existente).

### Médio prazo (3-6 sprints)

5. **Adicionar milestones aos Planos** — reutilizar estrutura de Milestone das Metas (alto impacto / médio esforço).
6. **Pré-preenchimento IA completo no planejamento diário** — IA sugere foco + 3 prioridades + meta de água baseada em todo o workspace (alto impacto / médio esforço).
7. **Templates de Planejamento Diário e de Planos** — reutilizar padrão de TaskTemplate (médio impacto / baixo esforço).
8. **Painel de tendências de bem-estar** — gráfico de hidratação e humor (médio impacto / médio esforço).
9. **Vincular tarefas a Planos** — `planId` em Task, permitindo que tarefas contribuam para progresso do plano (alto impacto / alto esforço).

### Longo prazo (6+ sprints)

10. **Planejamento semanal prospectivo** — camada entre diário e planos de longo prazo (alto impacto / alto esforço).
11. **Workflow completo Plano→Meta→Tarefa→Planejamento→Revisão** — fechar o circuito estratégico do produto (diferencial estratégico, alto impacto / alto esforço).
12. **Time blocking com integração ao calendário** — arrastar prioridades do planejamento para slots de hora e sincronizar com Google Calendar (otimização opcional, só se houver demanda validada).
13. **Lembretes de revisão de Planos** — notificações para revisitar planos de longo prazo periodicamente (depende do sistema de notificações).