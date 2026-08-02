# PRD — Organiza (Hub de Produtividade Pessoal)

> Product Requirements Document. Documento irmão: `Organiza_LRD.md` (requisitos
> técnicos + blueprint de reconstrução). Onde o LRD descreve o que o sistema
> faz por dentro, este documento descreve porque o produto existe e para onde
> vai — construído a partir do código analisado e dos documentos internos do
> próprio projeto (`doc/TASK_Produtividade.md`, `doc/plano_implementacao_fase5.md`).

---

### 2.1 Visão e proposta de valor

Organiza existe para uma pessoa que já usa (ou já tentou usar) várias
ferramentas de produtividade separadas — uma para tarefas, outra para
hábitos, um caderno de notas à parte, uma planilha para metas — e sente o
custo de manter tudo sincronizado manualmente. A proposta central é que
**tarefas, metas, hábitos, planejamento diário e revisão semanal não são
módulos isolados, mas faces do mesmo dado**: concluir uma tarefa ligada a
uma meta move o progresso dessa meta sozinho; marcar um foco da revisão
semanal como "ligado a uma tarefa" significa que concluir essa tarefa no
Dashboard fecha o loop da revisão também.

A diferença face a simplesmente usar um LLM genérico é que o assistente de
IA do Organiza nunca responde no vazio — cada pergunta ("O que devo
priorizar hoje?") é respondida com um snapshot real do workspace do
utilizador (tarefas pendentes, metas ativas, streaks de hábitos), não com
conselhos genéricos de produtividade. A diferença face a uma ferramenta de
mercado como Notion, Asana ou ClickUp é o foco deliberado em uso individual:
sem permissões, sem convites, sem hierarquia — e por isso mais rápido de
configurar e mais barato de operar (a app corre com um plano gratuito de
Supabase e a camada gratuita da Groq para a maioria dos utilizadores).

### 2.2 Personas

**Mara, 34, gestora de projetos freelancer.**
Trabalha para 3 clientes em paralelo, cada um com prazos e prioridades
próprias. Já tentou o Notion mas achou a curva de configuração alta demais
para uso pessoal; hoje mistura Google Calendar, um bloco de notas físico e
lembretes soltos no telemóvel. O que mais valoriza no Organiza é a revisão
semanal automática — sem ela, perde noção de quanto realmente avançou numa
semana cheia de context-switching entre clientes — e a sincronização
automática de tarefas com o Google Calendar, que elimina o passo manual de
copiar prazos para o calendário.

**Tiago, 27, engenheiro de software em transição de carreira.**
Está a estudar para uma certificação enquanto mantém o emprego atual, e quer
tratar os estudos como um projeto com metas mensuráveis, não como uma lista
de tarefas soltas. Usa metas com milestones para marcar módulos do curso, e
liga tarefas de estudo diretamente a essas metas para ver o progresso subir
sem ter de atualizar uma percentagem manualmente. É o tipo de utilizador que
mais usa o Kanban para visualizar o que está "em andamento" versus "adiado"
quando o trabalho principal consome o dia.

**Beatriz, 41, a reconstruir uma rotina de saúde depois de um período
sedentário.**
O foco dela é hábitos, não tarefas — quer ver o streak subir e não quebrar.
Usa o heatmap de consistência mais do que qualquer outro ecrã, porque ver
18 semanas de histórico de um olhar só é o que a mantém motivada a não
falhar um dia. O hábito "correr 3x por semana" está configurado como
`weekly` com meta de 3 dias, não `daily`, porque para ela o que importa é o
total da semana, não o dia isolado.

### 2.3 Jornadas de utilizador principais

**Jornada 1 — Mara fecha a semana (Revisão Semanal)**
1. Sexta à tarde, Mara abre o Organiza e vai a "Revisão Semanal".
2. O sistema já mostra, sem ela digitar nada, quantas tarefas concluiu e
   quantas ficaram pendentes nesta semana (Segunda a hoje) — calculado ao
   vivo a partir das tarefas reais, não de um formulário separado.
3. Ela clica em "Gerar rascunho com IA" e recebe um parágrafo de
   aprendizados e 3 sugestões de prioridade para a próxima semana, com base
   nas suas tarefas/metas/hábitos reais.
4. Edita o texto sugerido, liga uma das prioridades a uma tarefa real já
   criada para a segunda-feira seguinte, define o score de bem-estar da
   semana e grava.
5. **Ponto de tropeço observado no código**: se Mara já tinha gravado uma
   revisão nesta mesma semana (por exemplo, editou de manhã e volta à tarde),
   o sistema atualiza o registo existente em vez de criar um duplicado — sem
   isso, o histórico de revisões acumularia ruído a cada edição.

**Jornada 2 — Tiago liga estudo a uma meta (Metas + Tarefas)**
1. Tiago cria a meta "Certificação AWS" com 4 milestones (um por domínio do
   exame) e período "médio prazo".
2. Ao longo das semanas, cria tarefas de estudo e liga cada uma à meta via
   o campo "Meta" no formulário de tarefa.
3. Cada vez que conclui uma tarefa de estudo, a percentagem de progresso da
   meta sobe sozinha — é a média entre milestones marcados e tarefas
   concluídas, então marcar um milestone manualmente e concluir tarefas
   ligadas contam em conjunto, sem ele ter de calcular nada.
4. **Ponto de tropeço observado no código**: se Tiago apagar uma tarefa
   ligada à meta por engano, a meta não perde histórico algum — só o
   `goalId` daquela tarefa específica é desfeito, e o progresso recalcula
   com as tarefas restantes.

**Jornada 3 — Beatriz não quebra o streak (Hábitos)**
1. Beatriz marca "corrida" como concluída às 3as, 5as e sábados.
2. Ao final de uma semana em que só correu 2 vezes (meta semanal = 3), o
   streak zera — mas ela só percebe isso ao abrir a app na segunda seguinte,
   não recebe nenhuma notificação proativa (não existe sistema de
   notificações push/email no código analisado).
3. **Ponto de tropeço identificado**: a ausência de lembretes proativos é a
   maior fricção desta jornada — o produto depende inteiramente de Beatriz
   lembrar-se de abrir a app, o que é precisamente o tipo de hábito frágil
   que ela está a tentar construir.

### 2.4 Funcionalidades priorizadas

| Funcionalidade | Problema que resolve | Prioridade | Estado atual |
|---|---|---|---|
| CRUD de tarefas com subtarefas e recorrência | Base indispensável de qualquer app de produtividade | P0 | Existe |
| Metas com progresso derivado de milestones/tarefas | Elimina atualização manual de percentagem de progresso | P0 | Existe |
| Hábitos com streak diário/semanal e heatmap | Motivação visual para consistência de longo prazo | P0 | Existe |
| Planejamento diário com prioridades ligadas a tarefas | Fecha o loop entre "o que planeei" e "o que existe de facto" | P0 | Existe |
| Revisão semanal com estatísticas automáticas | Reduz o atrito de olhar para trás sem ferramenta dedicada | P0 | Existe |
| Autenticação (email/senha + Google) | Pré-requisito de qualquer produto com dados pessoais na nuvem | P0 | Existe |
| Sincronização automática com Google Calendar | Elimina cópia manual de prazos para o calendário que a pessoa já usa | P1 | Existe |
| Assistente de IA com contexto real do workspace | Diferenciador face a apps de produtividade sem IA, ou com IA "cega" ao dado do utilizador | P1 | Existe |
| Kanban sobre as mesmas tarefas | Visualização alternativa sem duplicar dado | P1 | Existe |
| Notas ligadas a tarefas/metas | Captura de contexto que não cabe num título de tarefa | P1 | Existe |
| Anexos em tarefas/notas/metas | Cobre casos de uso onde um ficheiro (recibo, print, PDF) é o artefacto relevante | P1 | Existe |
| Busca global unificada | Reduz tempo perdido a navegar entre módulos para encontrar algo | P1 | Existe |
| Histórico/auditoria de ações | Transparência sobre "o que mudou e quando" sem exigir esforço extra do utilizador | P2 | Existe |
| Motor de automação simples (regras sobre atraso) | Reduz a carga cognitiva de vigiar tarefas atrasadas manualmente | P2 | Existe |
| Templates de tarefa | Reduz fricção de recriar tarefas recorrentes com o mesmo formato | P2 | Existe |
| Exportação/importação de backup (JSON/CSV) | Portabilidade de dados; mitiga o medo de "ficar preso" à ferramenta | P2 | Existe |
| Planos de longo prazo (separados de metas) | Cobre horizontes de planejamento mais amplos e menos mensuráveis do que uma meta | P2 | Existe |
| Notificações proativas (lembretes, streak em risco) | Reduz dependência de o utilizador lembrar-se de abrir a app | P1 | **Não existe** |
| Multi-utilizador / permissões / colaboração | Casos de uso em equipa (comentários, aprovações, papéis) | Won't (decisão de negócio) | Não existe |
| Formulários de intake tipo "pedidos/incidentes" | Padrão de equipa, não de uso individual | Won't (decisão de negócio) | Não existe |

### 2.5 Métricas de sucesso

Evitando métricas de vaidade (número de tarefas criadas, por exemplo, que
só mede uso, não valor), as métricas mais próximas do comportamento real
que o produto quer gerar são:

- **Taxa de fecho de revisão semanal**: proporção de semanas em que o
  utilizador efetivamente grava uma `WeeklyReview`, sobre o total de semanas
  em que teve pelo menos uma tarefa ativa. Mede se o hábito de "fechar a
  semana" está a pegar, não só se a funcionalidade existe.
- **Streaks de hábito que sobrevivem além de 3 semanas**: proporção de
  hábitos cujo `streak` alguma vez ultrapassou 21 (número tradicionalmente
  associado à formação de hábito), sobre o total de hábitos criados. Mede
  se a app está a ajudar a formar rotina, não só a registar histórico.
  n
- **Proporção de tarefas concluídas que estavam ligadas a uma meta ou a um
  foco de planejamento/revisão** (`goalId` preenchido, ou referenciadas por
  um `PriorityItem.taskId`): mede se o utilizador está a usar o sistema como
  um todo interligado, ou só como uma lista de tarefas solta — que é
  precisamente a distinção de valor que o produto promete.
- **Tempo entre criação de uma tarefa atrasada e resolução (conclusão ou
  reagendamento)**, com e sem regra de automação ativa: mede se o motor de
  automação está de facto a reduzir o tempo de tarefas esquecidas, não só a
  mudar prioridades sem efeito prático.
- **Taxa de utilizadores que configuram pelo menos uma regra de automação
  ou pelo menos um template de tarefa**: proxy de "o utilizador investiu em
  personalizar o sistema", correlacionado historicamente com retenção em
  produtos de produtividade.

Métricas explicitamente evitadas por não refletirem valor real: número
total de tarefas criadas (incentiva criar tarefas triviais), número de
mensagens trocadas com o assistente de IA (mais mensagens não é
necessariamente melhor produto), dias consecutivos de login (mede
compulsão de abrir a app, não resultado).

### 2.6 Fora de escopo

- **Multi-utilizador real** (permissões granulares, papéis, hierarquia de
  aprovação): decisão de negócio já registada duas vezes nos documentos
  internos do projeto — o modelo de dados (RLS por `user_id`) e a interface
  inteira assumem uma pessoa por conta.
- **Colaboração** (comentários, menções, atribuição de tarefas a outra
  pessoa): depende de multi-utilizador, portanto fora de escopo pela mesma
  razão.
- **Integração com autenticação corporativa** (SSO, SAML, diretórios
  corporativos): não aplicável a um produto de uso pessoal.
- **Formulários de intake tipo "abrir chamado/incidente"**: padrão de
  ferramentas de equipa (service desk), sem sentido para um único
  utilizador a gerir a própria vida.
- **Notificações push/email proativas**: identificadas como a maior lacuna
  de produto neste PRD (ver Jornada 3 e tabela de priorização), mas
  deliberadamente fora do que o código atual implementa — nenhum mecanismo
  de notificação assíncrona (push, email, cron) existe no pacote analisado.
- **Suporte a mais do que um provedor de calendário**: só Google Calendar é
  suportado; iCal, Outlook Calendar ou CalDAV genérico não são cobertos.

Manter este limite evita que o Organiza tente competir diretamente com
ferramentas de equipa (Asana, ClickUp, Monday) na frente errada — o valor
do produto está em ser rápido e pessoal, não em escalar para organizações.

### 2.7 Roadmap de evolução

Sequência coerente com os riscos identificados no LRD e com a lacuna de
produto identificada na jornada de Beatriz:

1. **Fechar lacunas de dados conhecidas** (pré-requisito para qualquer
   evolução nova): criar a migration em falta de `attachments.linked_goal_id`
   e formalizar o schema SQL das tabelas hoje só inferidas do código
   (`goals`, `tasks`, `subtasks`, `habits`, `planning`, `reviews`, `plans`,
   `notes`, `task_templates`) — sem isto, qualquer ambiente novo (staging,
   ambiente de outro developer) corre o risco de divergir silenciosamente do
   schema real de produção.
2. **Notificações proativas** (maior gap de produto identificado): começar
   pelo caso mais simples e mensurável — aviso de streak em risco de quebrar
   perto do fim do dia, e resumo diário/semanal por email. Não exige
   infraestrutura nova de grande porte (pode reaproveitar o backend Express
   já existente com um scheduler simples), e ataca diretamente a fricção
   identificada na Jornada 3.
3. **Fechar o gap do provider "Anthropic"** no LLM router (hoje listado na
   interface mas sem implementação real no backend) — ou implementar, ou
   remover a opção da UI para não confundir o utilizador com uma escolha
   que não tem efeito.
4. **Testes automatizados mínimos** sobre as regras de negócio puras já
   isoladas em ficheiros próprios (`goalSync.ts`, `cascade.ts`,
   `priorityUtils.ts`, `calculateStreak` em `App.tsx`) — são as funções mais
   fáceis de cobrir (sem efeitos colaterais) e as que mais determinam se o
   produto "faz a conta certa" aos olhos do utilizador.
5. **Suporte a mais provedores de calendário** (iCal/Outlook), só depois de
   validado que a sincronização com Google Calendar está estável em uso
   real — replicar a mesma arquitetura de `task_calendar_links` por
   provedor.
6. **Reavaliar multi-utilizador como oferta separada** (não substituir o
   modo pessoal): só se houver sinal de procura por uso em equipa pequena,
   e como um produto/plano à parte, para não comprometer a simplicidade que
   é a proposta de valor central do modo individual.
