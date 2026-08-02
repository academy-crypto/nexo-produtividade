# Análise Estratégica — Organiza Hub de Produtividade Pessoal

> **Ator:** Product Manager Sênior + Solution Architect + UX Analyst  
> **Base:** Organiza_LRD.md + Organiza_PRD.md  
> **Data:** 27 de julho de 2026  
> **Escopo:** single-user por decisão de negócio (não avaliar multi-utilizador)

---

## 1. RESUMO EXECUTIVO PARA APRESENTAÇÃO

Organiza é um hub de produtividade pessoal com uma **proposta de valor sólida e diferenciada**: tarefas, metas, hábitos, planejamento e revisão semanal interligados num só ecossistema, com um assistente de IA que responde com contexto real do workspace — não com conselhos genéricos.

**O que está bem:**
- Arquitetura moderna (React 19 + Vite + Supabase + Express) com RLS por utilizador.
- Diferenciador de IA contextual já funcional (snapshot real do workspace).
- Interligação inteligente entre tarefas → metas → revisão semanal.
- Motor de automação simples com idempotência diária (usa histórico persistido).
- Sincronização com Google Calendar já implementada.

**O que precisa de atenção antes da apresentação:**
- **3 riscos técnicos críticos** que podem quebrar em ambiente novo (migration em falta, schema core sem DDL, provider "Anthropic" fantasma).
- **1 lacuna de produto gritante**: zero notificações proativas — o produto depende inteiramente do utilizador lembrar-se de abrir a app.
- **Zero testes automatizados** — regressões dependem de verificação manual.

**Mensagem-chave para stakeholders:** *"O produto tem um MVP funcional e diferenciado. Com 2–3 semanas de trabalho focado em fechar riscos técnicos e adicionar notificações básicas, teremos uma base sólida para escalar com confiança."*

---

## 2. RISCOS CRÍTICOS — RESOLVER ANTES DE QUALQUER APRESENTAÇÃO

| # | Risco | Severidade | Porquê |
|---|---|---|---|
| R1 | **Migration `fase_6_3_attachments_goal.sql` em falta** | 🔴 Crítica | Código usa `linked_goal_id` em anexos, mas a migration no pacote não tem esta coluna. Vincular anexo a uma meta falha silenciosamente em qualquer ambiente novo. |
| R2 | **Schema core (`goals`, `tasks`, `habits`, etc.) sem migration SQL** | 🔴 Crítica | Nenhuma DDL confirmada no pacote para as tabelas principais. Impossível reconstruir staging ou onboarding de novo developer com confiança. |
| R3 | **`LLMProvider` inclui `'anthropic'` sem implementação no backend** | 🔴 Crítica | Utilizador seleciona "Anthropic", a chave é ignorada, cai no cascade automático. Comportamento silenciosamente incorreto — parece bug. |
| R4 | **Debounce de 1.5s partilhado por todos os módulos** | 🟡 Alto | Falha de rede no meio perde mudanças pendentes de *todos* os módulos, não só do que estava a ser editado. |
| R5 | **Inconsistência de fuso horário parcialmente corrigida** | 🟡 Alto | `toISOString().split('T')[0]` ainda presente em múltiplos pontos (`App.tsx`, `repository.ts`, `CalendarView.tsx`, `HabitsView.tsx`). Risco de divergência de "hoje" perto da meia-noite em fusos negativos. |
| R6 | **Zero testes automatizados** | 🟡 Alto | `tsc --noEmit` e `vite build` são os únicos gates. Regressões em regras de negócio puras (`goalSync.ts`, `cascade.ts`, `calculateStreak`) só são detetadas manualmente. |
| R7 | **Sem paginação no histórico** | 🟡 Médio | `fetchActivityLog` tem `limit=100`, mas `HistoryView.tsx` não tem UI de paginação. Utilizador perde acesso a entradas antigas após 100 ações. |
| R8 | **Documentos internos desatualizados vs. código** | 🟡 Médio | Fase 3 marcada como pendente no `TASK.md`, mas o código e migrations já existem. Fonte de confusão para equipa e stakeholders. |

---

## 3. QUICK WINS (1–3 dias cada, alto impacto/baixo esforço)

| # | Melhoria | Impacto | Esforço |
|---|---|---|---|
| QW1 | **Criar migration `fase_6_3_attachments_goal.sql`** | Elimina falha silenciosa em anexos a metas | 2h |
| QW2 | **Formalizar schema core SQL (`fase_0_core_schema.sql`)** | Permite reconstruir ambiente novo com 1 comando | 4h |
| QW3 | **Remover "Anthropic" da UI ou implementar `callAnthropic`** | Elimina confusão do utilizador | 2h (remover) / 4h (implementar) |
| QW4 | **Padronizar fuso horário para `toLocaleDateString('sv-SE')`** em todos os pontos restantes | Evita bugs de data em fusos negativos | 3h |
| QW5 | **Adicionar paginação UI ao `HistoryView`** | Acesso a histórico completo | 4h |
| QW6 | **Adicionar indicador "última sincronização" no Google Calendar** | Transparência para o utilizador | 2h |
| QW7 | **Melhorar empty states** (Dashboard sem dados, Kanban vazio, etc.) | Primeira impressão de novos utilizadores | 4h |
| QW8 | **Adicionar tooltip/explicação nos campos de automação** | Reduz fricção de configuração | 2h |
| QW9 | **Cachear resultado de busca global por 30s** | Reduz cálculo repetido em memória | 2h |
| QW10 | **Adicionar badge "Beta" ou "Novo" no assistente de IA** | Gestão de expectativas em demo | 30min |

---

## 4. MELHORIAS ESTRUTURAIS (semanas, alto impacto)

| # | Melhoria | Impacto Negócio | Impacto UX | Risco Técnico | Esforço |
|---|---|---|---|---|---|
| ME1 | **Sistema de notificações proativas** (email/push: streak em risco, resumo diário/semanal, tarefas críticas) | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | Médio | 2–3 semanas |
| ME2 | **Testes automatizados** nas regras puras (`goalSync.ts`, `cascade.ts`, `calculateStreak`) | ⭐⭐⭐⭐ | ⭐⭐⭐ | Baixo | 1 semana |
| ME3 | **Onboarding guiado** para novos utilizadores (3 passos: criar 1 meta, 1 hábito, 1 tarefa) | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | Baixo | 1 semana |
| ME4 | **Refatorar debounce partilhado** → granularidade por módulo + fila de retry offline | ⭐⭐⭐ | ⭐⭐⭐⭐ | Médio | 1–2 semanas |
| ME5 | **Templates de hábitos** (além de templates de tarefas) | ⭐⭐⭐ | ⭐⭐⭐⭐ | Baixo | 3 dias |
| ME6 | **Suporte a Outlook Calendar / iCal** | ⭐⭐⭐ | ⭐⭐⭐⭐ | Médio | 1–2 semanas |
| ME7 | **Relatório semanal por email** (exportação automática da revisão) | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | Baixo | 3 dias |
| ME8 | **Filtros avançados no histórico** (por entidade, ação, data) | ⭐⭐ | ⭐⭐⭐ | Baixo | 3 dias |
| ME9 | **Heatmap global** de todos os hábitos num só ecrã | ⭐⭐ | ⭐⭐⭐⭐ | Baixo | 2 dias |
| ME10 | **Modo offline com sync em background** | ⭐⭐⭐ | ⭐⭐⭐⭐ | Alto | 2–3 semanas |

---

## 5. OPORTUNIDADES PARA DEMO / APRESENTAÇÃO

Estas funcionalidades **já existem** e devem ser destacadas numa apresentação a stakeholders — são o core do diferencial de produto:

| # | Funcionalidade | Narrativa de Demo |
|---|---|---|
| D1 | **Assistente de IA com contexto real** | "Não é um ChatGPT genérico. Pergunto 'O que devo priorizar hoje?' e a IA responde com as TAREFAS REAIS do utilizador, metas ativas e streaks de hábitos." |
| D2 | **Revisão semanal automática + rascunho IA** | "Sexta-feira à tarde, o sistema já sabe quantas tarefas concluiu esta semana. Um clique gera um rascunho de aprendizados e 3 prioridades para a próxima semana." |
| D3 | **Progresso de metas derivado automaticamente** | "Não precisa de atualizar percentagens. Concluir uma tarefa ligada a uma meta sobe o progresso sozinho." |
| D4 | **Sincronização Google Calendar** | "Tarefa com prazo aparece automaticamente no calendário. Altera o prazo na app, atualiza no Google. Apaga a tarefa, apaga o evento." |
| D5 | **Kanban drag-and-drop** sobre as mesmas tarefas | "A mesma tarefa, vista de formas diferentes. Não há duplicação de dados." |
| D6 | **Heatmap de hábitos (18 semanas)** | "Motivação visual. 18 semanas de consistência num olhar." |
| D7 | **Captura rápida com sugestão IA** | "Digita 'Preparar apresentação para o cliente' e a IA sugere categoria 'Trabalho' e prioridade 'high' com base no padrão histórico do utilizador." |
| D8 | **Automação de tarefas atrasadas** | "Configura uma regra: 'Se uma tarefa estiver atrasada 2 dias, eleva a prioridade'. O sistema vigiará sozinho." |
| D9 | **Busca global unificada** | "Procura em tarefas, metas, hábitos, notas, planos, anexos e templates — tudo ao mesmo tempo." |
| D10 | **Exportação completa JSON/CSV** | "Os dados são do utilizador. Pode sair a qualquer momento com tudo num ficheiro." |

---

## 6. TOP 10 MELHORIAS PRIORITÁRIAS

| Rank | Melhoria | Categoria | Impacto Negócio | Impacto UX | Risco Técnico | Esforço | Justificativa |
|---|---|---|---|---|---|---|---|
| **1** | **Sistema de notificações proativas** (streak em risco, resumo diário/semanal, lembretes de tarefas críticas) | Estrutural | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | Médio | 2–3 sem | Maior lacuna de produto identificada no PRD (Jornada 3 de Beatriz). O produto depende do utilizador lembrar-se de abrir a app. Sem notificações, hábitos frágeis quebram. |
| **2** | **Fechar riscos técnicos críticos** (migration attachments_goal + schema core SQL + remover Anthropic fantasma) | Risco | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | Baixo | 2 dias | Ambiente novo falha silenciosamente. Impossível demoar com confiança se anexos a metas não funcionam ou o schema não é replicável. |
| **3** | **Testes automatizados nas regras puras** (`goalSync`, `cascade`, `calculateStreak`, `priorityUtils`) | Estrutural | ⭐⭐⭐⭐ | ⭐⭐⭐ | Baixo | 1 sem | Estas funções determinam se o produto "faz a conta certa". Sem testes, uma regressão numa release estraga a credibilidade do produto em demo. |
| **4** | **Onboarding guiado de 3 passos** (1 meta → 1 hábito → 1 tarefa ligada) | Estrutural/UX | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | Baixo | 1 sem | A curva de configuração inicial é o maior ponto de abandono em apps de produtividade. A persona Mara abandonou o Notion por isso. |
| **5** | **Corrigir inconsistência de fuso horário** em todos os pontos do código | Risco | ⭐⭐⭐ | ⭐⭐⭐⭐ | Baixo | 3 dias | Bug silencioso que afeta hábitos, planejamento diário e revisão semanal. Piora perto da meia-noite. |
| **6** | **Refatorar debounce partilhado** → granularidade por módulo + fila de retry | Estrutural | ⭐⭐⭐ | ⭐⭐⭐⭐ | Médio | 1–2 sem | Perda de dados em falha de rede é inaceitável para um produto que promete ser o "sistema de confiança" do utilizador. |
| **7** | **Paginação e filtros no histórico** | Quick Win+ | ⭐⭐ | ⭐⭐⭐ | Baixo | 3 dias | `limit=100` sem paginação esconde dados do utilizador. Baixo esforço, impacto imediato na transparência. |
| **8** | **Relatório semanal automático por email** | Estrutural | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | Baixo | 3 dias | Fecha o loop da revisão semanal: não só gera dentro da app, como envia para o email do utilizador. Diferenciador para demo. |
| **9** | **Heatmap global + templates de hábitos** | Estrutural/UX | ⭐⭐ | ⭐⭐⭐⭐ | Baixo | 3 dias | A persona Beatriz (foco em hábitos) precisa de mais ferramentas de motivação visual. Templates reduzem fricção de criação. |
| **10** | **CI/CD mínimo** (build + lint + testes no push) | Estrutural | ⭐⭐⭐⭐ | ⭐⭐ | Baixo | 2 dias | Pré-requisito para qualquer equipa >1 pessoa. Garante que o código no repositório está sempre num estado deployável. |

---

## 7. ROADMAP EM 3 FASES

### FASE 1 — Fundação Sólida (Semanas 1–2)
**Objetivo:** Eliminar riscos críticos e fechar lacunas que quebram a experiência.

| Semana | Entregáveis |
|---|---|
| S1 | • Criar `fase_0_core_schema.sql` (DDL completo das tabelas principais)  <br>• Criar `fase_6_3_attachments_goal.sql` (coluna `linked_goal_id`)  <br>• Remover "anthropic" da UI ou implementar `callAnthropic` no backend  <br>• Padronizar fuso horário (`toLocaleDateString('sv-SE')`) em todos os pontos |
| S2 | • Escrever testes unitários para `goalSync.ts`, `cascade.ts`, `calculateStreak`, `priorityUtils.ts`  <br>• Adicionar paginação UI ao `HistoryView`  <br>• Configurar CI/CD mínimo (GitHub Actions: `npm run lint`, `npm run build`, `npm test`)  <br>• Atualizar documentação interna (`TASK.md`, `implementation_plan.md`) para refletir estado real do código |

**Métricas de sucesso:**
- `tsc --noEmit` + build + testes passam no CI em 100% dos pushes.
- Migration de ambiente novo: `supabase db reset` com todas as migrations gera schema funcional.
- Zero ocorrências de `toISOString().split('T')[0]` no código.

---

### FASE 2 — Engajamento Proativo (Semanas 3–5)
**Objetivo:** Reduzir a dependência do utilizador "lembrar-se de abrir a app".

| Semana | Entregáveis |
|---|---|
| S3 | • Implementar sistema de notificações por email (backend Express + scheduler)  <br>• Notificação 1: "Streak em risco" (enviada 2h antes do fim do dia se hábito diário não marcado / 1 dia antes do fim da semana se weekly < target)  <br>• Notificação 2: Resumo diário por email (tarefas de hoje, hábitos pendentes, foco do planejamento) |
| S4 | • Notificação 3: Resumo semanal por email (estatísticas da revisão + 3 prioridades da próxima semana)  <br>• Notificação 4: Alerta de tarefas críticas atrasadas (configurável nas preferências)  <br>• Onboarding guiado de 3 passos para novos utilizadores (tooltips/overlay) |
| S5 | • Refatorar debounce partilhado → fila de mudanças por módulo com retry offline  <br>• Indicador de "sync pendente" / "último sync com Supabase" na UI  <br>• Relatório semanal automático por email (conteúdo da `WeeklyReview` formatado) |

**Métricas de sucesso:**
- Taxa de notificações abertas > 40%.
- Taxa de fecho de revisão semanal aumenta 20% (com lembrete por email).
- Zero perda de dados em simulação de falha de rede (teste automatizado).

---

### FASE 3 — Diferenciação e Escala (Semanas 6–8)
**Objetivo:** Aprofundar o diferencial de IA e expandir integrações.

| Semana | Entregáveis |
|---|---|
| S6 | • Heatmap global (todos os hábitos num só ecrã)  <br>• Templates de hábitos pré-definidos (ex: "Beber 2L de água", "Caminhar 30min", "Ler 20min")  <br>• Sugestão de hábitos por IA (com base nas metas ativas do utilizador) |
| S7 | • Suporte a Outlook Calendar / iCal (replicar arquitetura de `task_calendar_links`)  <br>• Filtros avançados no histórico (por entidade, ação, data, palavra-chave)  <br>• Melhorar empty states e microcopy em todos os ecrãs |
| S8** | • Analytics de produto (métricas definidas no PRD: taxa de fecho de revisão, streaks > 3 semanas, proporção de tarefas ligadas a metas)  <br>• Modo offline com sync em background (service worker + IndexedDB)  <br>• Revisão de roadmap: avaliar se há sinal de procura para plano "equipa pequena" (não substituir modo individual) |

**Métricas de sucesso:**
- > 30% dos novos utilizadores completam o onboarding de 3 passos.
- Proporção de tarefas com `goalId` preenchido > 50%.
- > 20% dos hábitos criados usam templates.

> **Nota sobre S8:** Semanas 7–8 são buffer. Se notificações ou onboarding revelarem fricções maiores que o esperado, o tempo é realocado para iteração.

---

## 8. TABELA DETALHADA: PROBLEMA | IMPACTO | SOLUÇÃO | PRIORIDADE | ESFORÇO

| # | Problema | Impacto | Solução Sugerida | Prioridade | Esforço |
|---|---|---|---|---|---|
| 1 | **Nenhum sistema de notificações** (push/email). Utilizador não recebe lembrete de streak em risco, tarefas críticas ou revisão semanal. | Alta taxa de abandono de hábitos; produto depende de memória do utilizador; Jornada 3 de Beatriz quebra. | Scheduler no Express (node-cron) + envio de email via SendGrid/Resend/AWS SES. Começar por: streak em risco + resumo diário/semanal. | **P0** | 2–3 sem |
| 2 | **Migration `fase_6_3_attachments_goal.sql` em falta.** Anexos a metas falham silenciosamente. | Dados "perdidos" (anexos não vinculam); confiança em demo comprometida se alguém testar anexos em metas. | Criar migration com `ALTER TABLE attachments ADD COLUMN linked_goal_id` + índice + RLS policy. | **P0** | 2h |
| 3 | **Schema core sem migration SQL.** Tabelas principais (`goals`, `tasks`, `habits`, etc.) só existem no código, não em DDL versionado. | Impossível reconstruir ambiente novo (staging, novo dev, disaster recovery) com confiança. | Criar `fase_0_core_schema.sql` com DDL completo de todas as tabelas inferidas do `repository.ts`, validado contra instância Supabase real. | **P0** | 4h |
| 4 | **Provider "Anthropic" na UI sem backend.** Utilizador seleciona opção que não funciona. | Frustração; parece produto inacabado; perda de credibilidade. | Opção A: implementar `callAnthropic` no `server.ts` (4h). Opção B: remover `'anthropic'` do tipo `LLMProvider` e da UI (2h). | **P0** | 2–4h |
| 5 | **Zero testes automatizados.** Regressões só detetadas manualmente. | Risco de "quebrar a conta" numa release; confiança da equipa baixa; não escala para >1 developer. | Testes unitários Jest/Vitest nas funções puras (`goalSync`, `cascade`, `calculateStreak`, `priorityUtils`). Começar aqui porque não precisam de mock de Supabase. | **P1** | 1 sem |
| 6 | **Debounce partilhado por todos os módulos.** Falha de rede no meio de uma edição perde mudanças de *todos* os módulos pendentes. | Perda de dados silenciosa; utilizador não sabe o que foi gravado ou não. | Refatorar `saveUserData` para fila de mudanças por módulo (ou por entidade), com retry exponencial e indicador de "sync pendente" na UI. | **P1** | 1–2 sem |
| 7 | **Fuso horário inconsistente.** Múltiplos pontos usam `toISOString().split('T')[0]`, que pode gravar "ontem" em fusos UTC negativos. | Hábitos, planejamento e revisão podem aparecer no dia errado para utilizadores fora de UTC+0/+1. | Substituir todas as ocorrências por `toLocaleDateString('sv-SE')` (já corrigido em `PlanningView.tsx`, replicar nos restantes). | **P1** | 3 dias |
| 8 | **Sem onboarding para novos utilizadores.** A app abre num Dashboard vazio. | Abandono nas primeiras 24h; curva de configuração é a razão #1 de churn em apps de produtividade (persona Mara). | Overlay de 3 passos: (1) criar primeira meta, (2) criar primeiro hábito, (3) criar primeira tarefa ligada à meta. Com progresso visual e celebração ao finalizar. | **P1** | 1 sem |
| 9 | **Histórico sem paginação.** `limit=100` no backend, mas UI não permite ver mais. | Utilizador perde acesso a histórico antigo; auditoria incompleta. | Adicionar botão "Carregar mais" no `HistoryView` com offset/limit, ou scroll infinito. | **P2** | 3 dias |
| 10 | **Sem CI/CD.** Nenhuma verificação automática no push. | Código quebrado pode entrar na main; não escala para equipa; deploy manual arriscado. | GitHub Actions com: checkout → install → lint → build → testes. Gate obrigatório no PR. | **P2** | 2 dias |
| 11 | **Revisão semanal não chega ao utilizador fora da app.** Utilizador precisa de abrir a app para ver o que gerou. | Menor adesão ao hábito de revisão; conteúdo gerado fica "preso" na app. | Exportar conteúdo da `WeeklyReview` como email semanal automático (formatado em HTML simples). | **P2** | 3 dias |
| 12 | **Empty states genéricos ou inexistentes.** Dashboard vazio, Kanban vazio — não guiam o utilizador. | Primeira impressão negativa; utilizador não sabe por onde começar. | Ilustrações + copy orientador + CTA clara em cada empty state (ex: "Criar primeira tarefa"). | **P2** | 4 dias |
| 13 | **Documentação interna desatualizada.** `TASK.md` marca Fase 3 como pendente, mas código já existe. | Confusão na equipa; stakeholders consultam docs errados; onboarding de novo dev com informação incorreta. | Sincronizar `TASK.md`, `implementation_plan.md`, `walkthrough.md` com estado real do código. Marcar código como fonte de verdade. | **P2** | 1 dia |
| 14 | **Sem templates de hábitos.** Só tarefas têm templates. | Fricção extra para criar hábitos comuns (beber água, exercício, leitura). | Adicionar `habit_templates` (estrutura similar a `task_templates`) com 5–10 templates pré-definidos. | **P2** | 3 dias |
| 15 | **Google Calendar é o único calendário suportado.** Utilizadores de Outlook/iCal ficam de fora. | Mercado potencial reduzido; persona Tiago pode usar Outlook no trabalho. | Replicar arquitetura de `task_calendar_links` para Outlook Graph API e iCal/CalDAV. | **P3** | 1–2 sem |
| 16 | **Busca global limitada a 4 resultados por grupo.** Query genérica pode não mostrar o que o utilizador procura. | Tempo perdido a navegar manualmente entre módulos. | Adicionar "Ver todos os resultados de X" no dropdown de busca, ou aumentar limit com scroll. | **P3** | 2 dias |
| 17 | **Sem indicador de último sync / estado de rede.** Utilizador não sabe se os dados estão seguros. | Ansiedade sobre perda de dados; chamadas de suporte desnecessárias. | Badge sutil no header: "✓ Sincronizado há 2 min" / "⟳ A sincronizar..." / "✗ Falha de ligação". | **P3** | 2 dias |
| 18 | **Sem analytics de produto.** Não se sabe quais funcionalidades geram valor. | Decisões de produto baseadas em intuição, não em dados. | Instrumentar eventos nas ações-chave (criar tarefa ligada a meta, fechar revisão, streak > 21 dias). | **P3** | 3 dias |
| 19 | **IA não sugere hábitos.** Só sugere categoria/prioridade de tarefas e deteta padrões de hábitos existentes. | Oportunidade perdida de guidar novo utilizador na formação de rotina. | Endpoint `/api/gemini/suggest-habits` que recebe metas ativas e sugere 2–3 hábitos alinhados. | **P3** | 2 dias |
| 20 | **Modo offline inexistente.** Sem rede, a app não funciona. | Utilizador em viagem/transporte não pode interagir. | Service Worker + IndexedDB para cache de dados + sync em background quando online. | **P4** | 2–3 sem |

---

## 9. RECOMENDAÇÕES ESPECÍFICAS POR ÁREA DE FOCO

### 9.1 Revisão Semanal (ponto forte do produto)
**Estado:** Bem implementada. Estatísticas automáticas, rascunho IA, prevenção de duplicados.
**Oportunidade:** Fechar o loop fora da app — enviar o conteúdo da revisão por email aos domingos. Isto transforma a revisão de "algo que faço se me lembrar de abrir a app" para "algo que me encontra".

### 9.2 Tarefas, Metas e Hábitos Interligados
**Estado:** A interligação tarefa→meta funciona bem (progresso derivado). A ligação revisão→tarefa (via `PriorityItem.taskId`) é um diferenciador sutil mas poderoso.
**Oportunidade:** Falta visibilidade *transversal* — não há um ecrã que mostre "a tua meta X tem Y tarefas pendentes, Z hábitos a suportá-la". O Dashboard poderia ter um card "Meta em foco" com a meta mais próxima do prazo e as tarefas que a alimentam.

### 9.3 IA com Contexto do Workspace
**Estado:** Funcional. `buildWorkspaceSnapshot` é robusto (limites por tipo, formato estruturado).
**Oportunidade:** O snapshot podia ser mais inteligente — incluir tarefas atrasadas como secção prioritária, não só no meio da lista. E o assistente podia ter um comando "Foca-me" que filtra só o que é urgente/importante, em vez de listar tudo.

### 9.4 Automação
**Estado:** Motor simples funcional com idempotência diária (via histórico).
**Oportunidade:** As regras são muito básicas (só atraso → prioridade/status). Poderia expandir para: "Se completar hábito X por 7 dias seguidos, criar tarefa Y" ou "Se meta Z atingir 100%, arquivar tarefas ligadas".

### 9.5 Notificações
**Estado:** **Inexistente.** Maior lacuna do produto.
**Oportunidade:** Começar por email (mais simples que push). Casos de uso ordenados por impacto:
1. Streak em risco (hoje/semana)
2. Resumo diário de manhã (tarefas + hábitos + foco)
3. Resumo semanal da revisão (domingo à noite)
4. Tarefas críticas atrasadas

### 9.6 Arquitetura e Dados
**Estado:** Stack moderna, RLS bem aplicado, separação de camadas boa.
**Riscos:**
- `App.tsx` é um orquestrador muito pesado (estado global + efeitos + roteamento). Considerar Context API ou Zustand para separar estado por módulo.
- `server.ts` concentra backend Express + LLM router + Calendar API. Considerar separar em routers (`routes/ai.ts`, `routes/calendar.ts`).
- `repository.ts` é o único ponto de acesso a dados — bom, mas `saveUserData` faz upsert+delete por diff de IDs em 8 tabelas de uma só vez. Considerar transações Postgres (`BEGIN...COMMIT`) para garantir atomicidade.

---

## 10. DESTAQUES PARA APRESENTAÇÃO A STAKEHOLDERS

### Abertura (30 segundos)
> *"Organiza não é mais uma lista de tarefas. É um sistema onde tarefas, metas, hábitos e revisão semanal conversam entre si — e um assistente de IA que sabe o estado real do teu workspace, não responde no vazio."*

### Demo ao vivo (3–4 minutos)
1. **Captura rápida com IA:** Digitar "Preparar apresentação para stakeholders" → IA sugere categoria "Trabalho", prioridade "high".
2. **Ligar a uma meta:** Mostrar que a tarefa criada está ligada à meta "Lançar Produto Q3".
3. **Concluir a tarefa:** O progresso da meta sobe automaticamente.
4. **Revisão semanal:** Gerar rascunho com IA em 1 clique — estatísticas reais da semana, aprendizados e 3 prioridades para a próxima.
5. **Kanban:** Mover a tarefa para "Concluído" no board — é a mesma tarefa, não uma cópia.
6. **Assistente de IA:** Perguntar "O que devo priorizar hoje?" → Resposta cita tarefas reais do utilizador.
7. **Google Calendar:** Mostrar que a tarefa com prazo apareceu no calendário automaticamente.
8. **Exportação:** "Os teus dados são teus" — exportar tudo em JSON com 1 clique.

### Fecho (30 segundos)
> *"O produto está funcional hoje. O próximo passo é adicionar notificações proativas para que o sistema encontre o utilizador, não o contrário — e fechar 3 riscos técnicos que garantem que qualquer ambiente novo corre como o de produção. Com isso, teremos uma base pronta para escalar."*

---

*Documento gerado para uso em reunião. Baseado exclusivamente nos documentos Organiza_LRD.md e Organiza_PRD.md.*
