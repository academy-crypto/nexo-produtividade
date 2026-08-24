## M07 - Metas

### 1. Funcao no produto/sistema

O módulo Metas (GoalsView) gerencia objetivos estratégicos de curto, médio e longo prazo. Cada meta pode ter **marcos (milestones)**, **tarefas vinculadas**, **notas ligadas**, **planos ligados** e **anexos**. O progresso é calculado automaticamente com base em quatro modos selecionáveis: `milestones` (padrão: média de marcos + tarefas + hábitos), `tasks` (só tarefas), `numeric` (valor atual/alvo) e `manual` (slider 0-100). O módulo é acessado pela aba `goals` no `AppRouter.tsx` (linha 251) e recebe todo o workspace como props. A criação de tarefa vinculada navega para a aba tasks com `prefillGoalId` (App.tsx linhas 77-80). A deleção usa cascata em `cascade.ts` para desvincular tarefas, notas e planos.

---

### 2. O que ja existe (evidencia direta, sem opiniao)

- **CRUD completo**: criação e edição via modal (`GoalsView.tsx` linhas 190-248), deleção com `ConfirmDialog` (linhas 1101-1113) e `handleDeleteGoal` em `useDataHandlers.ts` (linhas 207-216).
- **Quatro modos de progresso**: selecionáveis no modal (`GoalsView.tsx` linhas 972-1004). `computeGoalProgress` em `goalSync.ts` (linhas 21-72) implementa os quatro modos com branches explícitos.
- **Marcos (milestones)**: toggle de conclusão via checkbox (linhas 576-610), adição rápida inline (linhas 620-653), deleção individual (linhas 601-608). Seed de criação no modal (linhas 1060-1075).
- **Tarefas vinculadas**: exibição no card expandido (linhas 655-694), botão "+ Criar Tarefa Vinculada" que navega para `tasks` com `prefillGoalId` (linhas 662-668, `App.tsx` linhas 77-80).
- **Notas ligadas**: criação inline (linhas 696-749), deleção (linhas 713-718).
- **Planos ligados**: exibição de leitura (linhas 752-772).
- **Anexos**: upload, download, deleção (linhas 774-831).
- **Filtros**: por horizonte temporal, categoria e status (linhas 380-433).
- **Tooltip de progresso**: decomposição marcos/tarefas no hover (linhas 486-494).
- **Status toggle no card**: pausar (linha 522-527), reativar (linhas 529-537), concluir (linhas 538-546) — diretamente no card, sem abrir modal.
- **Deleção em cascata**: `cascade.ts` (linhas 17-29) desvincula tarefas, notas e planos ao deletar meta.
- **recordActivity na criação via IA**: `handleCreateGoalWithTasks` em `useAIHandlers.ts` (linha 73) registra `'goal' 'created'`.
- **recordActivity na deleção**: `useDataHandlers.ts` (linha 215) registra `'goal' 'deleted'`.
- **Busca textual**: Header indexa metas pelo título e descrição (Header.tsx linha 136). Resultado navega para aba `goals` (linha 231) mas **sem deep link** ao card específico.

---

### 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **`recordActivity` ausente na edição de metas** — `GoalsView.tsx` `handleSubmit` (linhas 223-246) chama `setGoals` sem disparar `recordActivity`. Toggle de milestone (linha 258-274), addQuickMilestone (276-297) e deleteMilestone (299-313) também não registram. O `Historico` (HistoryView) não exibe alterações em metas, apenas criação e deleção. **Isso quebra a rastreabilidade de mudanças no módulo.**

2. **Tooltip de progresso ignora `progressMode`** — O tooltip (linhas 490-494) sempre mostra decomposição marcos + tarefas, mesmo quando o modo é `'manual'`, `'numeric'` ou `'tasks'`. Não menciona hábitos. A fórmula hardcoded no tooltip não usa `computeGoalProgress`. **Engana o usuário sobre como o progresso é realmente calculado.**

3. **Milestones não editáveis no modal de edição** — `handleOpenEditModal` (linha 181) seta `setMilestonesInput('')`. O textarea de milestones só aparece na criação (`!editingGoal`, linha 1061). Não há rename ou reorder de milestones. **Usuário não pode corrigir ou reorganizar marcos após a criação sem recriar a meta.**

4. **Fórmula de hábito no progresso frágil** — `goalSync.ts` linha 57: `Math.min(100, (h.streak / (h.weeklyTarget || 5)) * 100)`. Usa streak (dias consecutivos) contra weeklyTarget. Se streak > weeklyTarget, satura em 100% independente do valor real. Se weeklyTarget é 0, fallback para 5. **Não reflete o esforço real do hábito e pode mascarar progresso incompleto.**

5. **Deep link de metas na busca não existe** — Header.tsx linha 231: `onClick: () => handleResultClick('goals')` sem passar `goalId`. Diferente de tarefas (linha 227: `handleResultClick('tasks', t.id)`). **Usuário que encontra uma meta na busca é levado à aba genérica, não ao card específico.**

6. **Cegueira temporal completa** — `targetDate` é string YYYY-MM-DD sem validação, sem cálculo de tempo restante, sem alerta de vencimento, sem progresso temporal. O campo "Data Limite Estimada" (linha 938-948) é apenas informativo. **Nenhum produto de metas profissional ignora o tempo como variável de progresso.**

7. **Sem "arquivar" no card** — Os botões de status no card (linhas 520-546) oferecem pausar, reativar e concluir, mas não arquivar. Para arquivar, o usuário precisa abrir o modal de edição e mudar o status manualmente. **Inconsistência de UX: concluir está no card, arquivar só no modal.**

8. **`buildGoalFields` ainda tem `progress: 0` como default frágil** — `GoalsView.tsx` linha 203: `progress: 0 as number`. Embora exista proteção para edição (linhas 213-217), o valor default 0 do spread fica vulnerável a futuras regressões se a ordem do spread mudar. **Manutenção frágil.**

---

### 4. Comparacao com o padrao do mercado (ClickUp Goals, Notion relations+rollups, Todoist/TickTick sem metas)

| Aspecto | Organiza Hub | ClickUp Goals | Notion | Todoist / TickTick |
|---------|--------------|---------------|--------|-------------------|
| Modos de progresso | 4 (milestones, tasks, numeric, manual) | 4 (milestones, tasks, numeric, manual) | Rollup manual com formulas | Sem metas nativas |
| Tarefas vinculadas | Sim, com `goalId` | Sim, integração nativa | Relation property | N/A |
| Deep link busca-para-meta | **Não** | Sim, URL direta | Sim, link view | N/A |
| Progresso temporal | **Não** | Sim, "on track/at risk/behind" | Pode ser calculado | N/A |
| Marcos editáveis (rename/reorder) | **Não** (só toggle e delete) | Sim, drag-and-drop | Sim, inline edit | N/A |
| Histórico de edição de meta | **Parcial** (só created/deleted) | Sim, activity log | Sim, page history | N/A |
| Hábitos no progresso | Sim, frágil | Não (ClickUp não tem hábitos) | Pode ser calculado | N/A |
| Planos ligados | Sim, leitura | N/A | Relation | N/A |
| Anexos por meta | Sim | Sim | Sim, file upload | N/A |
| Notas ligadas | Sim, inline | Sim | Sim, inline | N/A |

O módulo tem **cobertura de funcionalidades básicas boa** (vincula tarefas, notas, planos, anexos; 4 modos de progresso), mas **falha nos refinamentos de usabilidade** que produtos maduros oferecem: deep link, edição de marcos, alertas temporais, e activity tracking completo.

---

### 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|-----|---------------|----------------|
| Ausência de `recordActivity` na edição de metas | **Erro** | Quebra a rastreabilidade do módulo. HistoryView não mostra "meta editada", "marco concluído", "modo alterado". |
| Deep link busca→meta não existe | **Incompleto** | Usuário busca meta, clica no resultado, cai na aba genérica sem o card aberto. Precisa reencontrar manualmente. |
| Marcos não editáveis (rename/reorder) | **Incompleto** | Erro de digitação em marco exige deletar e recriar. Ordem fixa impede priorização. |
| Fórmula de hábito frágil no progresso | **Atras-do-mercado** | streak vs weeklyTarget não escala; saturação prematura em 100% mascara progresso real. |
| Sem progresso temporal / alertas de vencimento | **Atras-do-mercado** | Produtos maduros (ClickUp, Asana) mostram "on track/at risk". Organiza Hub não distingue meta atrasada de meta no prazo. |
| Tooltip de progresso ignora `progressMode` | **Erro** | Mostra decomposição marcos+tarefas mesmo em modo 'manual' ou 'numeric'. Engana o usuário. |
| Sem "arquivar" no card | **Incompleto** | Concluir está no card, arquivar só no modal. Inconsistência. |
| `buildGoalFields` default `progress: 0` frágil | **Erro latente** | Se a ordem do spread mudar, o progresso derivado é zerado (regressão). |

---

### 6. Melhorias recomendadas (lista numerada concreta)

1. **Adicionar `recordActivity` em toda mutação de meta** — Chamar `recordActivity('goal', goalId, title, 'updated', '...')` em `handleSubmit` (edição), `toggleMilestone`, `addQuickMilestone`, `deleteMilestone`, e nos toggles de status no card. Passar `recordActivity` como prop para GoalsView.

2. **Corrigir tooltip de progresso** — Substituir a decomposição hardcoded (linhas 490-494) por chamada a `computeGoalProgress` e exibir apenas os componentes relevantes ao `progressMode` atual. Incluir hábitos quando presentes.

3. **Implementar edição de milestones no modal** — No `handleOpenEditModal`, pré-carregar `milestonesInput` com os milestones existentes (um por linha). No `handleSubmit` (edição), atualizar a lista de milestones a partir do texto. Adicionar botões de "subir" e "descer" para reorder.

4. **Revisar fórmula de hábito** — Substituir `streak / weeklyTarget` por `checkins no período / weeklyTarget * dias no período` ou usar `history.length` nos últimos N dias. Considerar `frequency` (daily/weekly) no cálculo.

5. **Implementar deep link para metas na busca** — No `Header.tsx`, passar `goalId` no `handleResultClick('goals', g.id)` e no `GoalsView.tsx`, aceitar `selectedGoalId` prop para auto-expandir o card correspondente.

6. **Adicionar indicador temporal** — Calcular `diasRestantes = diasEntre(hoje, targetDate)` e exibir no card. Adicionar alerta visual (vermelho) se `diasRestantes < 0` (atrasada) ou `diasRestantes < 30` (próximo do prazo).

7. **Adicionar botão "Arquivar" no card** — Quando status é 'completed' ou 'paused', mostrar botão de arquivar no card, simétrico aos outros toggles de status.

8. **Proteger `buildGoalFields` contra regressão** — Remover `progress: 0` do objeto base (linha 203) e setar progress apenas nos branches específicos, ou usar um `Partial<Goal>` mais explícito.

---

### 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|----------|------|---------|---------|------------|---------------|
| 1. recordActivity em todas mutações | Bug fix | Alto | Baixo (médio) | **P0 - Crítica** | Sem isso, HistoryView é cego para o módulo Metas. Viola a premissa de auditoria. |
| 2. Corrigir tooltip progresso | Bug fix | Médio | Baixo | **P1 - Alta** | Engana o usuário sobre o progresso real. |
| 3. Edição de milestones no modal | Feature | Alto | Médio | **P1 - Alta** | Impeditivo de usabilidade: não editar marcos após criar. |
| 4. Revisar fórmula de hábito | Bug fix | Médio | Baixo | **P1 - Alta** | Fórmula atual não escala e pode mascarar progresso. |
| 5. Deep link busca→meta | Feature | Médio | Médio | **P2 - Média** | Melhora a navegação, mas não bloqueia operação. |
| 6. Indicador temporal | Feature | Médio | Baixo | **P2 - Média** | Atraso em relação ao mercado, mas não crítico. |
| 7. Arquivar no card | Feature | Baixo | Baixo | **P3 - Baixa** | Inconsistência de UX, não bloqueia funcionalidade. |
| 8. Proteger buildGoalFields | Manutenção | Médio | Baixo | **P2 - Média** | Previne regressão futura. |

---

### 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 5.5 / 10**

O módulo Metas tem uma base sólida — CRUD funcional, quatro modos de progresso implementados, integração com tarefas, notas, planos e anexos, e deleção em cascata correta. No entanto, a ausência de `recordActivity` nas edições (P0), a impossibilidade de editar marcos (P1), a fórmula frágil de hábitos (P1), e a falta de deep link na busca (P2) revelam lacunas significativas de maturidade. O módulo **funciona**, mas não é **auditável** e carece de refinamentos de usabilidade esperados em um produto competitivo.

---

### Conflitos documentais (subsecao final)

1. **Comentário vs comportamento no tooltip de progresso** — O comentário em `goalSync.ts` (linhas 14-19) documenta corretamente que `computeGoalProgress` respeita `progressMode`. O tooltip em `GoalsView.tsx` (linhas 490-494) **ignora** `progressMode` e sempre mostra decomposição marcos+tarefas. O comportamento real do `computeGoalProgress` está correto, mas a UI não reflete isso.

2. **D2 (auditoria Rodada 2) documentado como corrigido, mas `buildGoalFields` ainda tem `progress: 0` como default** — O comentário D1 (linhas 213-217) diz que "ao editar, NÃO zerar o progresso derivado". A proteção existe via `existingGoal.progress`, mas o `progress: 0` no objeto base (linha 203) é uma bomba-relógio de manutenção: se a ordem do spread no `return { ...g, ...fields }` (linha 227) ou na criação (linha 240) mudar, o progresso é zerado. A correção D1 mitiga o sintoma, não a causa raiz.

3. **Fase 6.1 documenta "progresso considera milestones E tarefas vinculadas"** (linha 255-257) mas o tooltip (linha 490-494) **não** menciona hábitos, embora `computeGoalSync` os inclua no modo `milestones` (linha 56-58). Documentação e UI inconsistentes.

4. **`handleCreateGoalWithTasks` (useAIHandlers.ts) não usa `computeGoalProgress`** — Cria meta com `progress: 0` (linha 48) sem calcular progresso. Embora correto para criação, não há recálculo posterior. Se a IA cria metas com tarefas vinculadas, o progresso fica 0 até que o usuário toggle um milestone manualmente.

---

### Revalidacao Rodada 2

| Item | Status | Evidencia |
|------|--------|-----------|
| (1) computeGoalProgress IGNORA goal.progressMode | **RESOLVIDO** | `goalSync.ts` linhas 21-72: branches explícitos para 'manual', 'numeric', 'tasks', 'milestones'. |
| (2) buildGoalFields zera progress para modo padrao | **RESOLVIDO** | `GoalsView.tsx` linhas 213-217: preserva `existingGoal.progress` em modo milestones/tasks na edição. |
| (3) Milestones nao editaveis no modal | **PERSISTE** | `handleOpenEditModal` linha 181: `setMilestonesInput('')`. Modal de edição não carrega milestones. Sem rename/reorder. |
| (4) Formula de habit no progresso fragil | **PERSISTE** | `goalSync.ts` linha 57: `h.streak / (h.weeklyTarget \|\| 5) * 100`. streak vs weeklyTarget não escala. |
| (5) Toggle de status so no modal | **RESOLVIDO** | `GoalsView.tsx` linhas 520-546: pausar, reativar e concluir no card. (Arquivar ainda é modal-only.) |
| (6) Deep link de metas na busca nao existe | **PERSISTE** | `Header.tsx` linha 231: `handleResultClick('goals')` sem `goalId`. Task linha 227: passa `t.id`. |