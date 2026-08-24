# Plano de Implementação — Módulo: Planejamentos e Planos

> **Base:** Auditoria `doc/AUDITORIA_MODULO_PLANEJAMENTOS_E_PLANOS.md`  
> **Data:** 04/08/2026  
> **Ordem:** cada fase mostra o antes/depois visível para o utilizador

---

## 🔴 FASE 1 — Curto Prazo (P0 — Crítico, 1-3 sprints)

### 1.1 Checkbox de prioridade fecha o loop com tarefa vinculada

**Problema:** O utilizador clica no checkbox da prioridade no Dashboard esperando concluir a tarefa — nada acontece.

**O que o utilizador verá de novo:**

| Antes | Depois |
|---|---|
| Clica no checkbox da prioridade → nada acontece | Clica no checkbox → confirmação "Concluir tarefa 'X'?" → tarefa concluída com badge verde e riscada |
| Prioridade sem tarefa vinculada: checkbox inútil | Prioridade sem tarefa: checkbox conclui a prioridade no histórico (registro visual de "feito") |
| Sem feedback visual de conclusão | Checkbox preenchido com check verde + animação de conclusão |

**Arquivos alterados:** `src/components/DashboardView.tsx`, `src/components/PlanningView.tsx` (DailyPlanningSection)

---

### 1.2 Adicionar datas (startDate / targetDate) aos Planos

**Problema:** Planos têm rótulos subjetivos "Curto/Médio/Longo Prazo" sem datas reais.

**O que o utilizador verá de novo:**

| Antes | Depois |
|---|---|
| Card do plano mostra só "Médio Prazo" | Card mostra data: "Jan 2026 → Dez 2028" ou "Até 15/12/2026" |
| Não sabe quando o plano vence | Badge âmbar "Faltam 45 dias" quando deadline se aproxima |
| Sem noção de duração real | Barra de progresso temporal: "60% do período decorrido" |
| Filtro só por status | Novo filtro: "Planos com deadline este mês" / "Planos atrasados" |

**Arquivos alterados:** `src/types.ts` (Plan interface), `src/components/PlanningView.tsx` (PlansSection), `src/components/PlansViewComponent.tsx`, `src/data/repositories/core.repository.ts`

---

### 1.3 Unificar código duplicado (PlansSection + PlansViewComponent)

**Problema:** Dois componentes com ~200 linhas idênticas de CRUD de planos.

**O que o utilizador verá de novo:**

| Antes | Depois |
|---|---|
| Nenhuma diferença visível (é refatoração interna) | Comportamento idêntico, mas correções futuras aplicam-se em ambos os contextos (aba Planos + ecrã standalone) |
| Risco de comportamentos divergentes | Consistência garantida: mesma UI, mesmas validações, mesmos bugs corrigidos |

**Arquivos alterados:** `src/components/PlanningView.tsx` (extrair PlansSection), `src/components/PlansViewComponent.tsx` (remover), `src/components/AppRouter.tsx` (apontar para componente unificado)

---

### 1.4 Sugestão de Planos no planejamento diário

**Problema:** Planejamento diário não referencia planos ativos — o utilizador planeja o dia sem contexto estratégico.

**O que o utilizador verá de novo:**

| Antes | Depois |
|---|---|
| Estado vazio: "Olá! Notei que ainda não definiste..." | Estado vazio: "Olá! Você tem 2 planos ativos. Sugiro focar em 'Certificação AWS' hoje. Quer que eu sugira prioridades?" |
| Sem menção a planos no formulário | No formulário de edição, seção "Dos seus planos ativos" com chips clicáveis dos planos que podem inspirar prioridades |
| Prioridades 100% manuais | Botão "Gerar prioridades com IA" que analisa planos + tarefas urgentes + metas e sugere 3 prioridades |

**Arquivos alterados:** `src/components/PlanningView.tsx` (DailyPlanningSection), `src/services/aiService.ts` (novo endpoint de sugestão)

---

## 🟡 FASE 2 — Médio Prazo (P1 — Alto Impacto, 3-6 sprints)

### 2.1 Adicionar milestones aos Planos

**Problema:** Planos são texto puro, sem etapas ou progresso mensurável.

**O que o utilizador verá de novo:**

| Antes | Depois |
|---|---|
| Card do plano: título + descrição + badges | Card expandido: lista de milestones com checkboxes (ex.: "1. Estudar domínio 1 ✅", "2. Fazer simulado ⬜") |
| Progresso = 0% sempre | Barra de progresso: "3/7 milestones concluídos (43%)" |
| Plano é estático | Ao concluir uma tarefa vinculada a um milestone, o milestone é marcado automaticamente |

**Arquivos alterados:** `src/types.ts` (Plan + milestones), `src/components/PlanningView.tsx`, `src/data/repositories/core.repository.ts`

---

### 2.2 Pré-preenchimento IA no planejamento diário

**Problema:** O assistente virtual do estado vazio é só um CTA, não sugere nada.

**O que o utilizador verá de novo:**

| Antes | Depois |
|---|---|
| Estado vazio: botão "Iniciar Planejamento Diário" | A IA já preencheu: foco sugerido + 3 prioridades + meta de água. O utilizador vê o formulário pré-preenchido e pode ajustar ou confirmar. |
| Sem contexto do workspace | Sugestões baseadas em: tarefas atrasadas, planos ativos, metas com deadline próximo, hábitos em risco |
| Confirmação manual de cada campo | Botão "Aceitar planejamento sugerido" que preenche tudo de uma vez |

**Arquivos alterados:** `src/components/PlanningView.tsx` (DailyPlanningSection), `src/services/aiService.ts`

---

### 2.3 Templates de Planejamento Diário e de Planos

**Problema:** Rituals repetitivos (toda segunda-feira, todo início de mês) são recriados manualmente.

**O que o utilizador verá de novo:**

| Antes | Depois |
|---|---|
| Planejamento diário: começa sempre vazio | Botão "Usar template" com lista de templates salvos: "Segunda produtiva", "Dia de deep work", "Sexta de fechamento" |
| Planos: começa sempre vazio | Ao criar plano, opção "A partir de template": "Plano de Estudos", "Plano Financeiro Anual", "Plano de Viagem" |
| Sem reutilização | Templates incluem milestones pré-definidos, categoria e duração sugerida |

**Arquivos alterados:** `src/types.ts` (PlanningTemplate, PlanTemplate), `src/components/PlanningView.tsx`, `src/components/PlansView.tsx`

---

### 2.4 Painel de tendências de bem-estar

**Problema:** Dados de água e humor são coletados mas inacessíveis.

**O que o utilizador verá de novo:**

| Antes | Depois |
|---|---|
| Água e humor visíveis só no planejamento de hoje | Nova aba "Tendências" no ecrã de Planejamento: gráfico de linha de hidratação (30 dias) + gráfico de barras de humor |
| Sem insights | Insights automáticos: "Este mês você bebeu em média 5 copos/dia. Nos dias com 8+, seu humor foi 'produtivo' 80% das vezes" |
| Dados fragmentados na Revisão Semanal | Heatmap de humor: calendário colorido mostrando padrões (ex.: segundas tendem a ser 'focused', sextas 'tired') |

**Arquivos alterados:** `src/components/PlanningView.tsx` (nova aba), `src/components/WellbeingTrends.tsx` (novo), `src/data/repository.ts` (fetch aggregated)

---

### 2.5 Vincular tarefas a Planos (planId em Task)

**Problema:** Tarefas ligam-se a Metas mas não a Planos — gap na cadeia de execução.

**O que o utilizador verá de novo:**

| Antes | Depois |
|---|---|
| Formulário de tarefa: campo "Meta" (goalId) | Novo campo "Plano" (planId) com autocomplete dos planos ativos |
| Dashboard: tarefas sem contexto de plano | Tarefa mostra badge do plano: "📋 Certificação AWS" |
| Plano sem noção de progresso real | Progresso do plano atualizado automaticamente quando tarefas vinculadas são concluídas |

**Arquivos alterados:** `src/types.ts` (Task + planId), `src/components/TaskForm.tsx`, `src/components/DashboardView.tsx`, `src/data/goalSync.ts` (estender para planos)

---

## 🟢 FASE 3 — Longo Prazo (Diferenciação Estratégica, 6+ sprints)

### 3.1 Planejamento semanal prospectivo

**O que o utilizador verá de novo:**
- Nova seção "Focos da Semana" acima do planejamento diário
- Ao abrir o planejamento na segunda, os focos da semana aparecem como sugestão
- Integração com Revisão Semanal: focos da próxima semana definidos na revisão de sexta

### 3.2 Workflow Plano → Meta → Tarefa → Planejamento → Revisão

**O que o utilizador verá de novo:**
- Ao criar um Plano, sugestão automática de Metas derivadas dos milestones
- Ao criar uma Meta, sugestão de tarefas iniciais
- Dashboard mostra "cadeia de execução": Plano X → Meta Y → Tarefa Z → concluída hoje
- Revisão Semanal mostra progresso por Plano (não só por Meta)

### 3.3 Time blocking com integração ao calendário

**O que o utilizador verá de novo:**
- Prioridades do planejamento diário podem ser arrastadas para slots de hora
- Sincronização bidirecional com Google Calendar (já existe base para isso)
- Visão "Dia" no calendário mostra planejamento + eventos + tarefas sobrepostos

### 3.4 Lembretes de revisão de Planos

**O que o utilizador verá de novo:**
- Ao criar plano de longo prazo, opção "Lembrar-me de revisar a cada X meses"
- Notificação: "Faz 3 meses que criou o plano 'Certificação AWS'. Quer revisar o progresso?"
- Depende do sistema de notificações

### 3.5 Correlação IA: bem-estar × produtividade

**O que o utilizador verá de novo:**
- Na Revisão Semanal: "Nos dias em que você bebeu 8+ copos, concluiu 40% mais tarefas"
- Sugestões personalizadas: "Tente manter 8 copos/dia esta semana para melhorar sua taxa de conclusão"

### 3.6 Heatmap de consistência de planejamento

**O que o utilizador verá de novo:**
- Grid de 18 semanas mostrando dias em que o planejamento diário foi preenchido
- Reforça o hábito de planejar — mesma mecânica do heatmap de hábitos

---