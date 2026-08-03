# PRD + LRD — Evolução da Área de IA do Organiza Hub

## 1. Visão do produto

O Organiza Hub já possui um assistente de IA integrado ao produto, com chat, memória persistida, streaming SSE, automações, ações confirmáveis e integração com múltiplos provedores de LLM, além de contexto real do workspace construído a partir de tarefas, metas, hábitos, notas, planos, anexos, revisões e histórico.[cite:19] O sistema atual opera sobre React + Vite + TypeScript no frontend, Express 4 em `server.ts` e Supabase para dados, autenticação e storage.[cite:19]

A próxima evolução é transformar o módulo de IA numa experiência de produto de primeira classe, inspirada no padrão de interação do ClickUp: quando o utilizador clicar em **Assistente IA** no menu principal do app, deve abrir uma experiência própria de IA com **sidebar secundária dedicada**, área central de prompt, histórico, modos de uso, atalhos e fluxos guiados, sem destruir a navegação principal já existente no produto.[cite:19][cite:18][cite:16]

O objetivo não é apenas “embelezar” a IA. O objetivo é elevar o NEXO AI de um hub funcional para uma camada operacional central, com melhor navegação, maior descobribilidade, mais velocidade para executar fluxos e uma arquitetura preparada para multi-ações, agentes e experiências proativas.[cite:19][cite:18]

## 2. Problema a resolver

Hoje, a IA do Organiza Hub já tem capacidades fortes, incluindo consulta contextual, criação com prévia, mutações confirmáveis, automação proposta por IA, digest diário e integrações como Google Calendar e múltiplos providers.[cite:19] No entanto, o próprio relatório do sistema identifica que a IA ainda não é a tela principal, que o backend extrai no máximo uma ação por resposta, que ainda não há agentes multi-passo e que a experiência atual continua mais próxima de um “tab funcional” do que de um espaço de trabalho dedicado.[cite:19]

Essa limitação afeta três frentes. Primeiro, a **percepção de valor**: a IA parece um recurso dentro do app, em vez de parecer uma camada central de produtividade.[cite:19] Segundo, a **usabilidade**: utilizadores não conseguem navegar entre contextos de IA, histórico, agentes, skills e modos de execução com a fluidez que a referência visual propõe.[cite:18] Terceiro, a **escalabilidade do produto**: sem uma área dedicada, fica mais difícil encaixar agentes, memória navegável, templates, automações inteligentes, sessões e experiências proativas sem poluir a navegação principal.[cite:19][cite:16]

## 3. Objetivos do produto

### Objetivos principais

- Criar uma **experiência dedicada de Assistente IA** dentro do Organiza Hub, aberta a partir do item “Assistente IA” do menu principal.[cite:19]
- Implementar uma **sidebar secundária própria da IA**, semelhante à lógica da referência, contendo modos, skills, agentes, histórico/sessões e atalhos de trabalho.[cite:18][cite:16]
- Reorganizar a homepage da IA para um formato centrado em composer, tabs, modelos, ações rápidas e cards contextuais.[cite:18][cite:16]
- Preservar os princípios já existentes de segurança operacional: **nenhuma ação destrutiva ou mutação relevante sem confirmação explícita** e suporte a undo/auditoria.[cite:19]
- Preparar a base técnica e de UX para evolução futura em direção a múltiplas ações por resposta, agentes multi-passo e automações mais ricas.[cite:19]

### Objetivos secundários

- Aumentar uso do assistente por sessão.
- Tornar o histórico e a memória mais navegáveis.
- Reduzir fricção entre “consultar”, “criar”, “executar” e “automatizar”.
- Melhorar a percepção premium/enterprise do módulo de IA.[cite:16]

## 4. Fora de escopo inicial

- Remover ou substituir a sidebar principal do Organiza Hub; ela continua como navegação primária do app.[cite:19]
- Executar ações autónomas irreversíveis sem confirmação humana; isso contraria o princípio atual do produto.[cite:19]
- Reescrever toda a arquitetura backend de providers ou substituir Supabase/Express nesta fase.[cite:19]
- Implementar já um sistema completo de agentes autónomos com scheduler e tool-use generalizado; a fase atual deve deixar a base pronta para isso, mas não precisa entregar a visão final completa.[cite:19]

## 5. Perfis de utilizador

### 5.1 Utilizador individual focado em execução
Quer entrar na IA, dar um comando como “reagenda minhas tarefas vencidas para amanhã”, ver prévia, confirmar rapidamente e continuar o trabalho sem alternar entre muitas telas.[cite:19]

### 5.2 Utilizador estratégico
Quer usar a IA para revisão semanal, identificar padrões, gerar metas guiadas e transformar insights em tarefas, automações e mudanças reais no sistema.[cite:19]

### 5.3 Utilizador avançado / power user
Quer alternar modelos, usar BYO key, abrir sessões anteriores, explorar skills/agentes e ter uma interface de IA mais próxima de uma workstation dedicada.[cite:19][cite:18]

## 6. Experiência desejada

Quando o utilizador clicar em **Assistente IA** na sidebar principal, a área de conteúdo do app deve mudar para o **workspace de IA**. Dentro desse workspace, aparece uma **sidebar secundária específica da IA**, visualmente inspirada nas referências analisadas: item principal “Pergunte ou crie”, secções para Skills, Conexões, Superagentes, Meus agentes, Atividade e conversas recentes, além de indicadores de uso/créditos ou telemetria equivalente.[cite:18][cite:16]

Na área principal, o utilizador deve encontrar um cabeçalho leve, marca da IA/NEXO, tabs de modo como “Faça uma pergunta” e “Agentes”, um composer central com seletor de modelo, botão de microfone, acesso a skills e um conjunto de atalhos rápidos logo abaixo.[cite:18] O comportamento geral deve aproximar-se do ClickUp em estrutura de interação, mas manter identidade própria do Organiza Hub, da NEXO AI e da linguagem visual dark premium definida no design system.[cite:16]

## 7. Requisitos funcionais (PRD)

### 7.1 Navegação e layout

1. O item **Assistente IA** na sidebar principal deve abrir uma rota ou vista dedicada de IA dentro do app.[cite:19]
2. A vista dedicada de IA deve conter duas camadas de navegação: sidebar principal do produto + sidebar interna da IA.[cite:19][cite:18]
3. A sidebar interna da IA deve suportar colapso/expansão e estado ativo por secção.[cite:18]
4. A vista deve funcionar em desktop e adaptar-se em tablet/mobile com drawer ou overlay.[cite:16]

### 7.2 Sidebar interna da IA

A sidebar interna da IA deve incluir, no MVP ampliado:

- Pergunte ou crie
- Skills
- Conexões
- Superagentes
- Criar agente
- Todos os agentes
- Meus agentes
- Atividade
- Chats recentes / sessões recentes
- Rodapé com métricas de uso, plano ou estado do modelo, conforme aplicável.[cite:18]

### 7.3 Home da IA

1. Deve existir uma home principal com composer central, semelhante ao design final aprovado.[cite:18]
2. O composer deve permitir texto livre, Enter para enviar, Shift+Enter para nova linha e acesso a ações rápidas.[cite:18]
3. Deve haver tabs de modo, inicialmente ao menos:
   - Faça uma pergunta
   - Agentes[cite:18]
4. Deve existir seletor de modelo/provider reutilizando a infraestrutura já existente de `ModelSelector` e das configurações de IA.[cite:19]
5. Os atalhos rápidos devem abrir fluxos já existentes, como revisão semanal, meta guiada, padrões, conversa e operações comuns.[cite:19]

### 7.4 Chat e sessões

1. O chat deve continuar com streaming SSE, memória persistida, regeneração, feedback e transparência de provider/modelo.[cite:19]
2. A experiência de chat deve ser reestruturada para suportar **sessões navegáveis** na sidebar da IA, em vez de depender apenas da conversa corrente.[cite:19]
3. Cada sessão deve guardar título, timestamp, provider/modelo e resumo curto automático.[cite:19]
4. O utilizador deve poder retomar uma sessão, renomear e arquivar futuramente; arquivar pode ficar para fase 2.[cite:19]

### 7.5 Ações e execução

1. O sistema deve preservar o fluxo atual de ações confirmáveis e undo para criar/mutar objetos do workspace.[cite:19]
2. A UI deve tornar mais claras as diferenças entre:
   - resposta informativa,
   - sugestão com prévia,
   - ação confirmável,
   - automação proposta.[cite:19]
3. O sistema deve preparar a base para **múltiplas ações por resposta**, mesmo que a primeira versão entregue só suporte 1 ação executável + lista de intenções estruturadas.[cite:19]
4. Deve haver um painel ou drawer de confirmação mais robusto para ações em lote.[cite:19]

### 7.6 Skills, agentes e fluxos guiados

1. Skills devem funcionar como modos/guias reutilizáveis para tarefas frequentes, como revisão semanal, detectar padrões, meta guiada, resumir contexto, planejar dia e criar automação.[cite:19][cite:18]
2. Agentes devem começar como objetos configuráveis, mesmo que inicialmente sejam apenas presets de prompt + contexto + permissões.[cite:18][cite:19]
3. O utilizador deve conseguir distinguir claramente “conversar com IA” de “executar um agente”.[cite:18]

### 7.7 Observabilidade e confiança

1. Devem permanecer visíveis os conceitos já existentes de confirmação humana, auditoria e rastreabilidade.[cite:19]
2. A área da IA deve expor acesso fácil ao histórico de ações, feedback, provider utilizado e estado de execução.[cite:19]
3. A solução deve reforçar a confiança operacional do utilizador, especialmente em ações que alteram tarefas, metas, hábitos e automações.[cite:19]

## 8. User stories prioritárias

### Epic A — Entrada no workspace de IA
- Como utilizador, quero clicar em “Assistente IA” e abrir um workspace próprio de IA, para sentir que estou a entrar num espaço dedicado e mais poderoso.[cite:19][cite:18]
- Como utilizador, quero continuar vendo a sidebar principal do app, para não perder o contexto global do Organiza Hub.[cite:19]

### Epic B — Navegação da IA
- Como utilizador, quero uma sidebar interna com histórico, skills e agentes, para alternar rapidamente entre modos de trabalho.[cite:18]
- Como utilizador, quero voltar a conversas recentes, para continuar tarefas interrompidas.[cite:19]

### Epic C — Composer e ação
- Como utilizador, quero um composer central premium e claro, para escrever pedidos, escolher modelo e disparar ações rápidas.[cite:18][cite:16]
- Como utilizador, quero saber quando a IA está apenas sugerindo e quando está prestes a executar algo, para manter controlo.[cite:19]

### Epic D — Evolução operacional
- Como utilizador avançado, quero uma base para agentes e skills reutilizáveis, para escalar meu uso da IA no app.[cite:19][cite:18]

## 9. Métricas de sucesso

### Métricas de adoção
- Taxa de clique em “Assistente IA”.
- Percentual de utilizadores que iniciam uma conversa/sessão após abrir a área de IA.
- Sessões de IA por utilizador ativo semanal.

### Métricas de eficiência
- Tempo até primeira ação útil a partir da entrada na área de IA.
- Taxa de uso de atalhos rápidos.
- Taxa de confirmação de ações sugeridas.

### Métricas de confiança
- Taxa de undo após ações confirmadas.[cite:19]
- Taxa de feedback positivo/negativo por resposta.[cite:19]
- Percentual de sessões com ação concluída sem erro.

### Métricas de evolução de produto
- Uso de skills.
- Uso de agentes/presets.
- Percentual de sessões retomadas via histórico.

## 10. Arquitetura alvo (LRD)

### 10.1 Princípios técnicos

A solução deve reutilizar a base já existente do sistema: `AIChatProvider`, `useAIChat`, `AIHubView`, `AIChatMessages`, `ModelSelector`, repositório Supabase e o backend com `POST /api/ai/chat`, `buildWorkspaceSnapshot`, extractores de ação e endpoints Gemini já existentes.[cite:19] A evolução deve isolar melhor as responsabilidades entre experiência visual, orquestração de sessão, execução de ações e catálogos de skills/agentes, reduzindo acoplamento na UI atual.[cite:19]

### 10.2 Componentes propostos

#### Frontend
- `AssistantWorkspacePage`
  - container principal da área de IA
  - monta layout com sidebar principal existente + sidebar interna da IA + conteúdo central
- `AssistantSidebar`
  - navegação interna de IA
  - sessões recentes
  - links para skills, agentes e atividade
- `AssistantHome`
  - home inicial com branding, composer, tabs, atalhos
- `AssistantChatView`
  - chat completo da sessão atual
- `AssistantSessionList`
  - lista de sessões recentes e fixadas
- `AssistantSkillLauncher`
  - galeria/atalhos de skills
- `AssistantAgentView`
  - área para presets/agentes
- `ActionReviewDrawer`
  - revisão/confirmacão de ações simples ou em lote
- `AssistantTelemetryPanel`
  - provider, modelo, fontes/contexto, status de execução, auditoria

#### Hooks/estado
- `useAssistantWorkspaceState`
  - controla secção ativa da sidebar interna, sessão selecionada, modo atual e estado de layout
- `useAssistantSessions`
  - CRUD de sessões, resumos, títulos, pin/recent
- `useAssistantCatalog`
  - skills, agentes, conexões
- `useActionReview`
  - pipeline de prévia → confirmação → execução → undo

#### Backend/API
- Reutilizar `POST /api/ai/chat`, mas evoluir payload/response para suportar `sessionId`, `mode`, `skillId`, `agentId` e `intentList`.[cite:19]
- Criar endpoints dedicados para:
  - `GET /api/ai/sessions`
  - `POST /api/ai/sessions`
  - `PATCH /api/ai/sessions/:id`
  - `GET /api/ai/catalog`
  - `POST /api/ai/agents`
  - `GET /api/ai/activity`
- Evoluir o contrato `done` da stream para permitir múltiplas intenções estruturadas, sem quebrar compatibilidade com a ação principal atual.[cite:19]

### 10.3 Modelo de dados proposto

#### `ai_sessions`
- `id`
- `user_id`
- `title`
- `summary`
- `mode` (`ask`, `agent`, `skill`)
- `provider`
- `model`
- `last_message_at`
- `archived_at` (nullable)
- `created_at`
- `updated_at`

#### `ai_session_messages`
- `id`
- `session_id`
- `role`
- `content`
- `structured_payload` (jsonb)
- `provider`
- `model`
- `created_at`

#### `ai_skills`
- `id`
- `slug`
- `name`
- `description`
- `icon`
- `system_prompt`
- `default_context_scope`
- `enabled`

#### `ai_agents`
- `id`
- `user_id`
- `name`
- `description`
- `goal`
- `system_prompt`
- `allowed_actions` (jsonb)
- `default_model`
- `status`
- `created_at`
- `updated_at`

#### `ai_activity_log`
- `id`
- `user_id`
- `session_id`
- `message_id`
- `activity_type`
- `entity_type`
- `entity_id`
- `details` (jsonb)
- `created_at`

Este modelo estende a persistência atual de conversa e atividade para suportar navegação de sessões, catálogo e auditoria mais explícita, sem abandonar a lógica já existente de histórico e undo.[cite:19]

## 11. Fluxos principais

### 11.1 Abrir Assistente IA
1. Utilizador clica em “Assistente IA” na sidebar principal.[cite:19]
2. App navega para `assistant` ou `ai-workspace`.
3. Layout carrega sidebar principal + sidebar interna da IA + home central.
4. Sessão mais recente pode ser sugerida; se não existir, mostrar home vazia com atalhos.

### 11.2 Conversa nova
1. Utilizador entra na home da IA.
2. Digita no composer central.
3. Sistema cria ou reusa `sessionId`.
4. Chat inicia stream SSE, renderiza resposta e extrai intenções/ações.[cite:19]
5. Se houver ação, abrir card/drawer de revisão e confirmação.[cite:19]

### 11.3 Abrir skill
1. Utilizador escolhe um skill na sidebar ou nos atalhos.
2. Sistema muda o modo, injeta prompt base/contexto e abre sessão especializada.
3. Composer, placeholder e sugestões rápidas ajustam-se ao skill selecionado.

### 11.4 Executar agente
1. Utilizador abre aba “Agentes”.[cite:18]
2. Seleciona agente/preset.
3. Sistema explica objetivo, permissões e escopo do agente.
4. Utilizador confirma início.
5. Resultado chega como plano, resposta ou ações confirmáveis por etapas.

## 12. Requisitos não funcionais

### UX/UI
- Manter fidelidade ao design dark premium aprovado, com sidebar secundária, composer central, tabs e cards compactos.[cite:18][cite:16]
- Não conflitar visualmente com a sidebar principal do Organiza Hub.
- Garantir leitura confortável, contraste elevado e densidade controlada.[cite:16]

### Performance
- Abertura da área de IA deve ser percebida como instantânea após carregamento do app.
- Sessões recentes devem carregar com skeleton/placeholder rápido.
- Streaming deve manter o comportamento atual de baixa latência.[cite:19]

### Segurança e confiança
- Confirmacão humana explícita antes de mutações relevantes.[cite:19]
- Auditoria de ações e capacidade de undo preservadas.[cite:19]
- BYO key e seleção de provider/modelo devem continuar suportadas.[cite:19]

### Compatibilidade
- Reutilização máxima da stack atual React/Vite/TypeScript + Express + Supabase.[cite:19]
- Adaptação progressiva sem exigir big bang rewrite.

## 13. Roadmap sugerido

### Fase 1 — Estrutura da experiência
- Criar rota/página `AssistantWorkspacePage`.
- Implementar layout com sidebar principal + sidebar interna da IA.
- Migrar a home atual do `AIHubView` para a nova composição visual inspirada nas referências.[cite:19][cite:18]

### Fase 2 — Sessões e navegação
- Introduzir entidades de sessão e lista de conversas recentes.
- Associar conversa atual a `sessionId`.
- Suportar reabertura de sessões.

### Fase 3 — Skills e catálogo
- Estruturar skills como presets reutilizáveis.
- Integrar fluxos existentes: revisão, padrões, meta guiada, resumo, conversa e automação.[cite:19]

### Fase 4 — Ações e revisão robusta
- Melhorar drawer de confirmação.
- Preparar payload para múltiplas intenções por resposta.[cite:19]
- Tornar ações em lote mais visíveis e seguras.[cite:19]

### Fase 5 — Agentes v1
- Introduzir agentes como presets configuráveis com permissões.
- Criar área “Todos os agentes / Meus agentes”.[cite:18]

### Fase 6 — Observabilidade e atividade
- Expor atividade por sessão, provider, execuções, feedback e outcomes.[cite:19]

## 14. Critérios de aceitação do MVP

O MVP pode ser considerado concluído quando:

1. Clicar em **Assistente IA** abre uma área dedicada de IA dentro do app.[cite:19]
2. Essa área mostra sidebar principal + sidebar interna da IA.[cite:18]
3. A home da IA segue o novo layout aprovado com composer central, tabs e atalhos.[cite:18]
4. O chat atual continua funcional com streaming, memória, provider/modelo e ações confirmáveis.[cite:19]
5. O utilizador pode visualizar e reabrir sessões recentes.
6. Skills principais do sistema atual estão acessíveis a partir da nova navegação.[cite:19]
7. Undo, auditoria e confiança operacional permanecem intactos.[cite:19]

## 15. Riscos e mitigação

| Risco | Impacto | Mitigação |
|---|---|---|
| Sidebar dupla ficar pesada ou confusa | Alto | Definir hierarquia clara: sidebar principal = produto; sidebar interna = IA; usar colapso e estados visuais distintos |
| Acoplamento excessivo com a UI atual | Médio | Introduzir camada `AssistantWorkspacePage` e hooks dedicados antes de migrar componentes |
| Crescimento desordenado de skills/agentes | Médio | Criar catálogo estruturado com tipos, permissões e escopos |
| Quebra no fluxo de confirmação/undo | Alto | Manter pipeline atual como núcleo e só encapsular em novo drawer/review layer |
| Sessões sem boa organização | Médio | Adotar título automático, resumo curto e ordenação por atividade |

## 16. Recomendações finais

A melhor decisão de produto é tratar a IA não como mais uma tela, mas como um **workspace especializado** dentro do Organiza Hub, acoplado ao menu principal e com navegação própria.[cite:19][cite:18] Isso respeita o sistema atual, aproveita o investimento técnico já feito e abre espaço real para a próxima etapa do produto: sessões, skills, agentes, multi-ações, automações mais ricas e uma experiência comparável às melhores interfaces modernas de assistentes em apps de produtividade.[cite:19][cite:16][cite:18]

Em termos de implementação, a evolução deve ser incremental. Primeiro, mudar a arquitetura de navegação e a experiência visual; depois, estruturar sessões e catálogo; por fim, evoluir o motor da IA para intenções múltiplas e agentes de execução controlada.[cite:19] Esse caminho reduz risco, preserva as garantias de confiança do sistema atual e maximiza o retorno sobre a base já existente.[cite:19]
