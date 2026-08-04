# Auditoria Consolidada — Módulo Planejamentos e Planos
# Organiza Hub | Análise Definitiva

> **Produto:** Organiza Hub — Hub de Produtividade Pessoal  
> **Módulo analisado:** Planejamento Diário (DailyPlanning) + Planos de Longo Prazo (Plans)  
> **Data:** 04/08/2026  
> **Metodologia:** Consolidação de 3 auditorias independentes  
> **Auditores:** Product Manager Senior + UX Auditor + Competitive Intelligence (Auditoria 1) | Dev Senior Técnico (Auditoria 2) | Dev Senior de Produto (Auditoria 3)  
> **Fontes de verdade:** Código-fonte, tipos TypeScript, migrations SQL, PRD, documentação técnica, benchmarking competitivo  
> **Taxa de convergência entre auditorias:** 85-90%

---

## Sumário Executivo

Este documento consolida **três auditorias independentes** realizadas no mesmo dia sobre o módulo de Planejamentos e Planos do Organiza Hub. As três perspectivas (Product/UX/Mercado, Dev Técnico, Dev Produto) chegaram a **diagnósticos essencialmente idênticos** sobre as lacunas críticas, com profundidades complementares.

### Consenso Absoluto das 3 Auditorias

**Problemas Críticos Identificados por Todas:**
1. ✅ Histórico de planejamento diário existe no banco mas não na UI
2. ✅ Planos é entidade rasa (sem progresso, marcos ou datas reais)
3. ✅ IA vê Planos mas não age sobre eles (assimetria)
4. ✅ Falta vínculo direto Plan → Task
5. ✅ Sem filtros/busca na aba Planos
6. ✅ Dados de bem-estar capturados mas sem insights de retorno
7. ✅ Planejamento Diário e Planos coexistem na mesma view mas não se integram

### Notas de Maturidade (Consenso)

| Componente | Nota Consolidada | Justificativa |
|---|---|---|
| **Planejamento Diário** | **6,5/10** | Fluxo de 3 estados bem executado, captura diferenciada, mas isolado e sem IA contextual |
| **Planos de Longo Prazo** | **3,5-4/10** | CRUD funcional mas sem substância de planejamento (sem datas, progresso, marcos) |
| **Módulo Geral** | **4,5-5/10** | Funcional mas imaturo; gap entre ambição declarada e realidade implementada |


---

## PARTE 1: PLANEJAMENTO DIÁRIO (DailyPlanning)

### 1. Função no Produto

O Planejamento Diário é o módulo de **intenção e foco do dia**. Funciona como:
- **Ritual de abertura do dia:** definição de intenção principal (`mainFocus`)
- **Priorização executiva:** até 3 prioridades inegociáveis (vinculáveis a tarefas reais)
- **Registro de bem-estar:** hidratação (0-10 copos) e humor (6 estados)
- **Ponte estratégia-execução:** conecta planejamento estratégico (Planos/Metas) com execução tática (Tarefas)

É o ponto de entrada para "o que realmente importa hoje" e fecha o loop entre visão de longo prazo e ação imediata.

### 2. O que Já Existe (Análise Consolidada)

#### 2.1 Modelo de Dados

**Tipo `DailyPlanning`:**
```typescript
interface DailyPlanning {
  date: string;              // YYYY-MM-DD
  mainFocus: string;         // Intenção executiva do dia
  priorities: PriorityItem[]; // Até 3, com vinculação opcional a tarefa
  quickNotes: string;        // Anotações rápidas
  waterIntake: number;       // 0-10 copos
  mood: 'productive' | 'focused' | 'balanced' | 'tired' | 'stressed' | 'happy';
}

interface PriorityItem {
  text: string;
  taskId?: string;  // Vinculação a tarefa real
}
```

**Persistência:**
- Tabela: `public.planning`
- Campos: `user_id`, `entry_date`, `content jsonb`
- Constraint: `UNIQUE(user_id, entry_date)` — garante um planejamento por dia
- RLS: ativa, por `user_id`
- Repository: `upsert` por `(user_id, entry_date)` — não sobrescreve dias anteriores


#### 2.2 Interface e Fluxo (3 Estados Visuais)

**Estado 1: Sem planejamento (Onboarding Ativo)**
- Assistente Virtual Organiza com bot animado
- CTA claro: "Iniciar Planejamento Diário"
- Copy motivacional: "Um dia sem intenção clara consome energia em tarefas dispersas"
- Design: card com gradiente, animação de fade-in

**Estado 2: Dashboard Executivo (Modo Leitura)**
- Intenção do dia em destaque (banner com gradiente)
- 3 prioridades com indicadores visuais:
  - Checkbox de status (se vinculada a tarefa)
  - Badge "Concluída" ou "Em andamento"
  - Numeração visual (1/2/3)
- Card de bem-estar (humor + hidratação)
- Notas rápidas em formato citação
- Botão "Ajustar Planejamento" → Estado 3

**Estado 3: Formulário de Edição**
- Campo foco principal (textarea)
- 3 prioridades:
  - Input de texto livre
  - Dropdown para vincular a tarefa (até 50 tarefas pendentes)
  - Ícone de link (🔗)
- Seletor de humor (6 botões com emoji + label + cores contextuais)
- Rastreador de hidratação:
  - 8 copos visuais clicáveis
  - Botões +/- copo
  - Barra de progresso animada
- Campo de notas rápidas (textarea)
- Botão "Salvar Planejamento" com feedback visual (✓ Guardado)

#### 2.3 Integrações Existentes

**Com Dashboard:**
- Widget "3 Prioridades de Hoje" com status de conclusão
- Indicador "stale" se planejamento não for do dia corrente
- Widget bem-estar (hidratação + humor) com link para ajuste

**Com Revisão Semanal:**
- `fetchRecentPlanningEntries` (últimos 14 dias)
- Card "Bem-estar da semana" com:
  - Média de hidratação
  - Humor dominante
  - Dias com hidratação adequada (6/7)

**Com Calendário:**
- `CalendarView` permite editar planejamento de qualquer dia
- Edição inline com mesmos campos
- Dictionary `orga_app_plannings_dict` em localStorage

**Com Busca Global:**
- Pesquisa em `mainFocus`, `quickNotes` e `priorities[].text`
- 9 coleções indexadas (incluindo plannings)

**Com Assistente de IA:**
- Planejamento incluído no snapshot do workspace
- Últimos 3 planejamentos enviados à IA
- IA tem contexto mas não pré-preenche


### 3. Avaliação Crítica Consolidada

#### 3.1 Pontos Fortes (Consenso das 3 Auditorias)

✅ **Arquitetura de 3 estados madura:** O ciclo vazio → convite IA → dashboard executivo → edição é bem pensado e resolve elegantemente o problema do "blank canvas"

✅ **Diferenciação tática:** Rastreador de água e humor aproximam o produto de um "life OS" e não apenas de um gerenciador de tarefas — nenhum concorrente direto (Todoist, TickTick, Notion) tem isto nativamente

✅ **Vinculação inteligente:** Prioridades podem apontar para tarefas reais (`taskId`), criando accountability tangível

✅ **Persistência robusta:** Constraint `UNIQUE(user_id, entry_date)` + upsert garante integridade mesmo com múltiplas abas ou saves concorrentes

✅ **Integração com Calendário:** Permite editar planejamento de qualquer dia passado — mostra maturidade de produto

✅ **UX de primeiro contacto:** Estado vazio com assistente virtual é muito superior a um formulário em branco genérico

#### 3.2 Fragilidades Críticas (Consenso 100%)

**🔴 CRÍTICO 1: Histórico de planejamento inacessível**
- **Problema:** Dados dos últimos 14 dias existem no BD (`fetchRecentPlanningEntries`) mas não há UI para navegar
- **Impacto:** Utilizador investe tempo diariamente mas não pode rever "o que planeei na segunda passada"
- **Evidência:** Todos os 3 auditores identificaram independentemente
- **Severidade:** Dados capturados sem acesso = perda total de valor histórico

**🔴 CRÍTICO 2: Planejamento não herda/sugere a partir de Planos ativos**
- **Problema:** Utilizador define prioridades manualmente todos os dias, sem sugestão automática dos planos de longo prazo já cadastrados
- **Impacto:** Contradiz tese central do PRD: "não são módulos isolados, mas faces do mesmo dado"
- **Exemplo:** Plano "Certificação AWS" ativo → planejamento diário não sugere "avançar no plano Certificação AWS"
- **Severidade:** Incoerência de produto — promessa não cumprida

**🔴 CRÍTICO 3: Checkbox de prioridade sem efeito real**
- **Problema:** Dashboard mostra checkbox nas prioridades vinculadas a tarefas, mas marcá-las não conclui a tarefa nem registra progresso
- **Impacto:** Utilizador clica esperando ação → nada acontece → sensação de produto inacabado
- **Severidade:** UX quebrada — interação sem feedback é anti-padrão

**🔴 CRÍTICO 4: Assistente virtual do estado vazio é só CTA**
- **Problema:** Clicar em "Iniciar Planejamento Diário" só abre formulário manual vazio — a IA não pré-preenche nada
- **Impacto:** Desperdiça o principal diferenciador do produto (IA com contexto real do workspace)
- **Oportunidade perdida:** "Com base nas suas 2 tarefas atrasadas e no plano 'Certificação AWS' ativo, sugiro este foco para hoje..."
- **Severidade:** Momento mágico desperdiçado — conversão de vazio para preenchido é crítica


#### 3.3 Fragilidades Secundárias

**🟡 Bem-estar sem insights de retorno:**
- Água e humor coletados diariamente mas não geram valor percebido
- Só aparecem fragmentados na Revisão Semanal (média, não tendência)
- Sem gráfico de evolução, sem correlação com produtividade
- Risco: funcionalidades que recolhem dados sem devolver insights são percebidas como atrito

**🟡 Sem templates de dia:**
- Utilizadores com rotinas estruturadas ("toda segunda: revisão financeira") precisam recriar manualmente
- Padrão em apps de journaling (Day One, Reflect)
- Fricção desnecessária para rituais recorrentes

**🟡 Isolamento do módulo Planos:**
- Planejamento diário e Planos coexistem na mesma view (abas) mas não se comunicam
- São dois mundos separados que coexistem por acidente de UI, não por integração

**🟡 Sem time blocking / hora do dia:**
- `mainFocus` é só texto livre
- Não há estrutura "Manhã: deep work / Tarde: reuniões"
- Mercado (Sunsama, Morgen) oferece time blocking com calendário

**🟡 Inconsistência técnica menor:**
- `waterIntake` limitado a 10 no código mas UI desenha 8 copos
- Meta textual diz "8 copos / 2 litros"
- Cosmético mas denuncia falta de revisão fina

### 4. Comparação com o Mercado (Benchmarking Detalhado)

#### 4.1 Matriz Comparativa: Planejamento Diário

| Funcionalidade | Organiza | Sunsama | Motion | TickTick | Todoist | Morgen | Veredito |
|---|---|---|---|---|---|---|---|
| **Foco principal do dia** | ✅ Campo dedicado | ✅ | ✅ Auto-sugerido IA | ✅ Via "Foco" | ❌ | ✅ | **Na média** |
| **3 prioridades inegociáveis** | ✅ Até 3, vínculo a tarefas | ✅ Time blocking | ✅ Top 3 | ❌ Só flag | ❌ | ⚠️ | **Acima da média** |
| **Histórico navegável** | ❌ **BD sim, UI não** | ✅ 30 dias | ⚠️ Calendar | ❌ | ❌ | ⚠️ | **Abaixo média** |
| **Humor/bem-estar tracking** | ✅ 6 estados + água | ❌ | ❌ | ❌ | ❌ | ❌ | **Diferenciador** |
| **Vínculo a tarefas reais** | ✅ Dropdown 50 tarefas | ✅ Drag & drop | ✅ Auto | ⚠️ Filtro | ❌ | ✅ | **Na média** |
| **Insights de tendências** | ❌ **Coleta mas não analisa** | ⚠️ Weekly | ✅ AI insights | ❌ | ❌ | ❌ | **Abaixo média** |
| **Notificação matinal** | ❌ **Lacuna nº1 produto** | ✅ Email | ✅ Push | ⚠️ Reminder | ⚠️ Reminder | ✅ | **Ausente** |
| **Ritual guiado (wizard)** | ⚠️ CTA estático | ✅ 3 passos | ✅ Auto-plan | ❌ | ❌ | ✅ | **Abaixo média** |
| **Pré-preenchimento IA** | ❌ **Oportunidade perdida** | ⚠️ Parcial | ✅ Full auto | ❌ | ❌ | ⚠️ | **Ausente** |
| **Time blocking** | ❌ | ✅ Nativo | ✅ Algorítmico | ❌ | ❌ | ✅ Nativo | **Ausente** |

**Posição Competitiva:**
- **Acima da média:** Estrutura de prioridades vinculadas + tracking de bem-estar integrado
- **Na média:** Formulário de captura, persistência, vinculação a tarefas
- **Abaixo da média:** Histórico inacessível, sem insights, sem notificação, sem IA contextual
- **Ausente:** Time blocking, ritual guiado, pré-preenchimento automático

**Concorrentes mais fortes neste espaço:** Sunsama (ritual matinal + email digest) e Motion (planejamento automático com IA)

