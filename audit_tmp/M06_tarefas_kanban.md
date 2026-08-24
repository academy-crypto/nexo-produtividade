# M06 - Tarefas / Kanban

## 1. Funcao no produto/sistema

O módulo **Tarefas / Kanban** é o núcleo operacional do Organiza Hub: gere o ciclo de vida completo de tarefas (criação, edição, conclusão, exclusão, filtragem, vinculação a metas/planos, recorrência, subtarefas, notas ligadas, anexos, sugestão IA de categoria/prioridade, sincronização com Google Calendar). O Kanban fornece uma visão alternativa por colunas de status (A Fazer, Em Andamento, Adiado, Concluído) com drag-and-drop nativo HTML5, navegação por teclado e fallback mobile por `<select>`. Ambos os componentes partilham o mesmo estado (`tasks` no App) e os mesmos handlers de dados (`useDataHandlers`).

---

## 2. O que ja existe (evidencia direta, sem opiniao)

### 2.1 TasksView (src/components/TasksView.tsx, 1287 linhas)
- Lista de tarefas com filtros por texto, status, prioridade, categoria.
- Modal único de criação/edição com campos: título, descrição, categoria, prioridade, status, data de entrega, hora, esforço estimado, recorrência (none/daily/weekly/monthly), meta vinculada, plano vinculado (FASE 2.5), subtarefas, notas ligadas, anexos.
- Template picker (apenas criação) e "salvar como template".
- Sugestão IA de categoria/prioridade via `POST /api/gemini/suggest-task` (L107-133).
- `toggleQuickStatus`: ciclo `todo → in_progress → completed → postponed → todo`; ao chegar em `completed` delega para `onToggleTaskStatus` (L447-468).
- `handleSubmit` (L305-441): ramo edição (L309-366) e criação (L367-423). Ambos geram recorrência quando status='completed' + recurrence!=none. Ambos chamam `recordActivity`. Edição regista 'status_changed' mesmo quando o status não mudou.
- `completedAt` definido na edição quando status transita para 'completed' (L313-315, D7 resolvido). **Não limpa `completedAt` quando status sai de 'completed'** (L315 usa `editingTask.completedAt`).
- Modal sem `role="dialog"`, sem `aria-modal`, sem `aria-labelledby`, sem foco retido, sem fecho por Escape (L781-1264).
- Delete aciona `ConfirmDialog` (L1272-1284).
- Subtarefas expandidas na lista usam `setTasks(tasks.map(...))` com `tasks` do fecho (L706-716) — risco de estado estalejado.

### 2.2 KanbanView (src/components/KanbanView.tsx, 258 linhas)
- Quatro colunas: todo, in_progress, postponed, completed.
- `onMoveTask` = `updateTaskStatus` (AppRouter L243).
- `updateTaskStatus`: se destino `completed` delega a `toggleTaskStatus`; senão regista 'status_changed' e atualiza estado (useDataHandlers L143-149).
- `isOverdue` usa `isBeforeDay(dueDate, todayLocalStr())` (L60-61, T4 resolvido), que normaliza via `normalizeDueDate`.
- Ordenação: `tasksByStatus` ordena por `a.dueDate.localeCompare(b.dueDate)` (L101) — ascendente, sem normalização, sem prioridade secundária.
- Comentário da ordenação (L99): "Mais recentes primeiro, dentro de cada coluna, por data de vencimento" — contradiz a ordenação ascendente (código faz soonest-first, não most-recent-first).
- Display de data: `task.dueDate.split('-').reverse().join('/')` (L224) — frágil para timestamptz (embora em estado pós-load seja YYYY-MM-DD).
- Drag-and-drop HTML5 nativo; teclado: Space/Enter seleciona, setas movem, Escape cancela (L69-89).
- `aria-grabbed` (deprecated), `role="list"` nas colunas, `role="listitem"` nos cartões, `tabIndex={0}`.
- Delete sem confirmação: chama `onDeleteTask` diretamente (L203) → `handleDeleteTask` com undo toast.
- Botão delete `opacity-0 group-hover:opacity-100` — invisível em touch.
- Fallback `<select>` de status com `sm:hidden` — visível em mobile (<640px); em tablet (≥640px, grid-cols-2) fica oculto e sem drag (HTML5 DnD não funciona em touch) → **sem forma de mudar status em tablet**.
- Sem filtros, sem busca, sem ordenação por prioridade, sem WIP limits, sem swimlanes.

### 2.3 useDataHandlers (src/hooks/useDataHandlers.ts, 297 linhas)
- `toggleTaskStatus(id, source?)`: alterna completed↔todo, gera recorrência, regista 'completed' ou 'status_changed', define/limpa `completedAt` (L93-141).
- `updateTaskStatus(taskId, newStatus)`: se 'completed' delega a `toggleTaskStatus`; senão regista 'status_changed' e atualiza (L143-149). **Não limpa `completedAt` se status sai de 'completed'**.
- `handleDeleteTask(taskId)`: undo toast com commit-once guard (`let committed = false`, L224-227). `setTimeout(commitDelete, 5500)`. **Não restaura notas ligadas** no undo.
- `handleCreateQuickTask`: cria tarefa com `dueDate: todayStr` (frozen do App — cegueira temporal).
- Checagem de duplicação na recorrência (L121): `prev.some(t => (t.parentTaskId === taskToToggle.id || t.id === taskToToggle.parentTaskId || t.title === taskToToggle.title) && t.dueDate === nextDateStr && t.recurrence === taskToToggle.recurrence)` — mais abrangente que a do modal.

### 2.4 Camada de dados (src/data/repositories/core.repository.ts)
- **Save** (L338-401): mapeia apenas `id, user_id, goal_id, title, description, category, priority, status, due_date, recurrence, created_at, completed_at, updated_at`. **Não persiste**: `parentTaskId`, `dueTime`, `estimateMinutes`, `planId`.
- **Load** (L154-177): mapeia `id, title, description, priority, status, dueDate (isoToLocalDateStr), category, createdAt, recurrence, goalId, completedAt, subtasks`. **Não carrega**: `parentTaskId`, `dueTime`, `estimateMinutes`, `planId`.
- `due_date` guardado como `new Date(t.dueDate).toISOString()` (L353) — ISO timestamptz; carregado com `isoToLocalDateStr` (L170) → YYYY-MM-DD local.
- Persistência debounced (1.5s) com retry/backoff 1s→3s→8s (useAppData L156-186).
- `recordActivity` persistido em background (optimistic local + fire-and-forget Supabase, useAppData L76-77).

### 2.5 Recorrência (3 implementações)
1. **TasksView.handleSubmit edição** (L317-364): `new Date(dueDate + 'T12:00:00')`; checagem `prev.some(item => item.title === title && item.dueDate === nextDateStr && item.recurrence === recurrence)`.
2. **TasksView.handleSubmit criação** (L385-419): mesma lógica, com `parentTaskId: newTask.id`.
3. **useDataHandlers.toggleTaskStatus** (L109-140): mesma lógica de data; checagem mais abrangente (parentTaskId, self, title).
- Sempre gera próxima instância, sem data de fim, sem RRULE, sem dias específicos da semana.
- `parentTaskId` definido na criação da recorrência mas nunca persistido.

### 2.6 Sugestão IA (TasksView L107-133)
- Chama `POST /api/gemini/suggest-task` com `{ title, recentTasks: tasks.slice(0, 10) }`.
- **Não envia** `aiSettings` (provider/apiKey/model) — diferentemente de `useAIChat` (L374-376), `AIReviewFlow` (L44-46), `DailyBriefingCard` (L107-109), `AIPatternsFlow` (L39-41) que enviam `userApiKey/userProvider/userModel`.
- Servidor (legacy.controller.ts L134-155) aceita `userApiKey, userProvider, userModel` mas sem eles usa default do servidor.
- `recentTasks` = primeiros 10 do array (sem filtro de recência/status real).

### 2.7 useAIHandlers (src/hooks/useAIHandlers.ts)
- `handleCompleteTaskFromAI` (L137-141): chama `toggleTaskStatus(taskId, 'assistant')` — regista 'completed' com source 'assistant'.
- `handleRestoreTaskStatus` (L203-205): atualiza estado mas **não chama `recordActivity`**.

### 2.8 Dados não persistidos (triplo-drop)
| Campo | Estado | Save | Load |
|-------|--------|------|------|
| `dueTime` | ✗ Não incluído no create (L369-383) nem edit (L350-362) | ✗ | ✗ |
| `estimateMinutes` | ✗ Idem | ✗ | ✗ |
| `planId` | ✗ Idem | ✗ | ✗ |
| `parentTaskId` | ✓ Definido ao gerar recorrência (L333-346, L401-416, L123-135) | ✗ | ✗ |
| `prefillPlanId` | Prop declarada (L65) mas **nunca consumida** (sem useEffect) | — | — |

---

## 3. Avaliacao critica

### 3.1 Triplo-drop de campos: `dueTime`, `estimateMinutes`, `planId`
**Onde**: TasksView handleSubmit, ramo create (L369-383) e edit (L350-362); core.repository save (L344-358) e load (L164-177).
**Problema**: O modal exibe campos de Hora, Esforço Estimado e Plano, e o usuário pode preenchê-los. No entanto:
- `handleSubmit` create não os inclui no objeto `newTask`. Edit não os inclui no `updated`.
- `core.repository` save não mapeia `due_time`, `estimate_minutes`, `plan_id` no upsert.
- `core.repository` load não mapeia essas colunas.
- `prefillPlanId` (declarado em TasksViewProps) nunca é consumido — nenhum useEffect o lê.
**Por que importa**: Dados inseridos pelo usuário são silenciosamente descartados. O campo "Plano" no modal é cosmético: a tarefa nunca fica vinculada ao plano. O Time Blocking (`dueTime`) e a estimativa de esforço (`estimateMinutes`) são lidos por CalendarView, DailyTimelineCard, DailyTimeBlockView, mas como nunca são guardados, essas views mostram sempre `--:--` e 0 minutos. O rastreio plano→tarefa (FASE 2.5) está quebrado.

### 3.2 `parentTaskId` nunca persistido (recorrência quebrada após reload)
**Onde**: core.repository save (L338-358) e load (L154-177).
**Problema**: `parentTaskId` é definido nas três implementações de recorrência, mas nunca é guardado no Supabase nem carregado de volta. Após um reload, a cadeia de recorrência (tarefa original → instância gerada) perde-se. A checagem de duplicação em `toggleTaskStatus` (L121) usa `parentTaskId` — esta verificação falha após reload, podendo gerar duplicatas.
**Por que importa**: A funcionalidade de recorrência é parcialmente funcional apenas dentro de uma sessão. Após reload, o vínculo entre instâncias desaparece.

### 3.3 Três caminhos de conclusão com logging divergente
**Onde**: (a) TasksView toggleQuickStatus (L447-468), (b) Kanban onMoveTask→updateTaskStatus (AppRouter L243, useDataHandlers L143-149), (c) Modal de edição (handleSubmit L305-441).
**Problema**:
- `toggleQuickStatus` para destino `completed` delega a `onToggleTaskStatus` (= `toggleTaskStatus`) → regista 'completed' (com completedAt e recorrência). Para não-completed, atualiza localmente **sem `recordActivity`** (comentário C-03: "não há recorrência nem log necessário").
- Kanban onMoveTask→updateTaskStatus: para não-completed regista 'status_changed' (com detalhes). Para 'completed' delega a `toggleTaskStatus` → regista 'completed'.
- Modal edit: regista 'status_changed' **sempre**, mesmo quando o status não mudou (ex.: só editou o título) e mesmo quando o destino é 'completed' (deveria ser 'completed', não 'status_changed').
**Por que importa**: Uma ação equivalente do usuário ("marcar como Em Andamento") produz ou não entrada no histórico dependendo de onde é feita (lista vs Kanban vs modal). O histórico de atividades fica incompleto. A ação 'completed' nunca é registada pelo modal.

### 3.4 `completedAt` não limpo ao desfazer conclusão (2 de 3 caminhos)
**Onde**: TasksView edit (L315) e updateTaskStatus (L143-149).
**Problema**: `toggleTaskStatus` define `completedAt` como `undefined` quando status sai de 'completed' (L138). Mas:
- TasksView edit: `completedAtForUpdate` (L315) usa `editingTask.completedAt` quando status não é 'completed' → mantém o timestamp antigo.
- `updateTaskStatus` (Kanban): não mexe em `completedAt` → se arrastar uma tarefa concluída de volta para todo, `completedAt` permanece definido.
**Por que importa**: Inconsistência de dados: uma tarefa não concluída com `completedAt` preenchido corrompe relatórios e contagens de conclusão.

### 3.5 Kanban inacessível em tablet (touch + layout)
**Onde**: KanbanView, grid layout (L123) e fallback select (L227-237).
**Problema**: O `<select>` de mudança de status tem classe `sm:hidden` (escondido em ≥640px). Em tablets (768px–1023px), o grid usa `sm:grid-cols-2`. HTML5 DnD não funciona em touch (iOS Safari, Android Chrome). Sem teclado físico, o usuário não tem como mover tarefas entre colunas. O botão de delete é `opacity-0 group-hover:opacity-100` — invisível em touch. Acessibilidade incompleta.
**Por que importa**: Usuários de tablet (iPad, Samsung Tab) não conseguem usar o Kanban como ferramenta de gestão de fluxo.

### 3.6 Modal sem acessibilidade básica
**Onde**: TasksView L781-1264.
**Problema**: O modal de criação/edição não tem `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, nem `aria-describedby`. Não há focus trap (Tab pode sair para o fundo). Não há fecho por tecla Escape. O botão de fechar (X) funciona, mas sem suporte a leitores de tela para a função do modal.
**Por que importa**: Usuários de leitores de tela não percebem que estão num diálogo modal. O vazamento de foco pode causar confusão e operações acidentais.

### 3.7 Sugestão IA ignora configuração do usuário
**Onde**: TasksView L107-133; comparar com useAIChat L374-376, AIReviewFlow L44-46, DailyBriefingCard L107-109.
**Problema**: `handleAISuggestAttributes` envia apenas `{ title, recentTasks }`. Não envia `aiSettings` (provider, apiKey, model). O servidor aceita `userApiKey/userProvider/userModel` apenas do body — sem eles, usa o provider padrão do servidor. O usuário que configurou uma chave OpenAI/OpenRouter no Settings não vê esse provider usado para sugestão de categoria/prioridade.
**Por que importa**: Experiência inconsistente: o assistente de chat usa o provider configurado, a sugestão de tarefa não. O usuário pode achar que a IA não funciona bem sem perceber que está a usar o modelo padrão do servidor.

### 3.8 Recorrência sem RRULE, sem fim, monthly drift
**Onde**: Três implementações (TasksView L320, L388; useDataHandlers L115).
**Problema**:
- Apenas daily/weekly/monthly com offset fixo (+1, +7, +1 mês). Sem RRULE, sem suporte a "dia específico da semana" (ex.: segunda/quarta/sexta).
- Sem data de fim: a recorrência gera infinitamente a cada conclusão.
- `setMonth(nextDate.getMonth() + 1)` tem o bug clássico: 31 de Janeiro → `setMonth(1)` → 31 de Fevereiro → JS converte para 3 de Março (ou 2 em ano bissexto). A data deriva.
- Checagem de duplicação diverge entre modal (só título) e toggle (parentTaskId + título).
**Por que importa**: Usuários com padrões de recorrência realistas (ex.: "a cada 2 dias", "toda segunda e quinta") não conseguem configurá-los. A deriva mensal corrompe o prazo.

### 3.9 Ordenação Kanban: apenas por dueDate, sem prioridade, comment contradiz código
**Onde**: KanbanView L98-103.
**Problema**: `tasksByStatus` ordena apenas por `a.dueDate.localeCompare(b.dueDate)`. Sem ordenação secundária por prioridade (crítica/high primeiro). O comentário L99 diz "Mais recentes primeiro" (most recent first / descending), mas o código é ascendente (soonest first). Sem `normalizeDueDate` na ordenação.
**Por que importa**: Tarefas críticas podem ficar no fim da coluna. O comentário engana futuros mantenedores.

### 3.10 Delete undo não restaura notas ligadas
**Onde**: useDataHandlers L218-228.
**Problema**: `handleDeleteTask` desvincula notas via `unlinkNotesFromTask` (L223). No undo, faz `setNotes(prev => prev.map(n => n.linkedTaskId === undefined && task.id ? n : n))` — mapeia mas retorna `n` sempre, sem redefinir `linkedTaskId`. Anexos são eliminados/desvinculados antes do undo e não restaurados.
**Por que importa**: Undo de exclusão de tarefa não recupera dados vinculados (notas, anexos). O usuário que acidentalmente apagar uma tarefa perde notas e anexos.

### 3.11 Cegueira temporal: `todayStr` congelado no App
**Onde**: App.tsx L32; passado para useDataHandlers (handleCreateQuickTask usa como dueDate).
**Problema**: `const todayStr = todayLocalStr()` é recalculado a cada render do App, mas React não re-renderiza automaticamente à meia-noite. Uma tarefa criada após a meia-noite sem re-render recebe a data do dia anterior.
**Por que importa**: Quick capture e criação de tarefas após meia-noite podem ter data errada.

---

## 4. Comparacao com o padrao do mercado (Todoist, TickTick, ClickUp, Linear, Trello)

| Aspecto | Organiza Hub | Mercado |
|---------|-------------|---------|
| **RRULE / Recorrência avançada** | Apenas daily/weekly/monthly, sem fim, sem dias específicos | Todoist, TickTick: RRULE completo (a cada N dias, dias específicos, data de fim) |
| **Ordenação Kanban** | Só por dueDate, sem prioridade | Linear, Trello: drag para reordenar, prioridade visual, filtros na coluna |
| **Acessibilidade Kanban** | HTML5 DnD + teclado básico, sem suporte touch | Trello, Linear: DnD touch, API de acessibilidade completa |
| **Modal acessível** | Sem role/aria-modal/focus trap | Todoist, ClickUp: modais WCAG AA |
| **Time blocking** | Campo dueTime existe mas não é persistido | TickTick: calendário integrado com time slots |
| **Estimativa de esforço** | Campo estimateMinutes não persistido | Todoist, ClickUp: pomodoro, time tracking, estimativas visíveis |
| **Vínculo tarefa→plano** | planId não persistido, prefillPlanId não consumido | ClickUp: relações nativas entre tasks, docs, goals |
| **Histórico de conclusão** | 3 caminhos divergentes (toggle vs kanban vs modal) | Todos: ação única, log consistente |
| **Delete undo** | commit-once, notas não restauradas | Todoist: undo completo, incluindo conteúdo vinculado |
| **Sugestão IA** | Provider configurado ignorado, 10 tarefas sem filtro | Linear: AI nativa com contexto completo do projeto |
| **Subtarefas** | Sem indicação visual de progresso da tarefa-pai | Todoist: barra de progresso na tarefa pai |
| **Filtros Kanban** | Nenhum | Trello, Linear: filtros por label, prioridade, membro |

---

## 5. Funcionalidades ausentes ou fracas

| Gap | Classificação | Porque importa |
|-----|---------------|----------------|
| dueTime, estimateMinutes, planId não persistidos | **Erro grave** | Dados do usuário perdidos; time blocking quebrado; plano→tarefa não funciona |
| parentTaskId não persistido | **Erro grave** | Cadeia de recorrência quebrada após reload; duplicatas possíveis |
| 3 caminhos de conclusão com logging divergente | **Erro grave** | Histórico incompleto e inconsistente; auditoria enganosa |
| completedAt não limpo ao desfazer conclusão (2/3 caminhos) | **Erro** | Dados inconsistentes: tarefa não concluída com timestamp de conclusão |
| Kanban inacessível em tablet | **Erro** | Touch não funciona; select oculto; delete invisível |
| Modal sem role="dialog" / aria-modal / focus trap / Escape | **Erro** | Leitores de tela não reconhecem o modal; foco vaza |
| Sugestão IA ignora provider configurado | **Erro** | Experiência inconsistente; modelo padrão do servidor pode ser inferior |
| Recorrência: sem RRULE, sem fim, monthly drift, 3 dedups | **Atraso mercado** | Usuários com fluxos reais não conseguem configurar recorrência |
| Kanban sem filtros/busca/ordenação por prioridade | **Atraso mercado** | Kanban pouco funcional para mais de 15-20 tarefas |
| Delete undo não restaura notas nem anexos | **Erro** | Perda de dados vinculados ao desfazer |
| prefillPlanId declarado mas não consumido | **Erro** | Fluxo de criação vinculada (Plans→Tasks) não funciona |
| handleRestoreTaskStatus sem recordActivity | **Erro menor** | Restauro de status via IA não aparece no histórico |
| Subtask toggle na lista usa estado estalejado | **Erro** | Risco de race condition em renders rápidos |
| Cegueira temporal (todayStr não reage a meia-noite) | **Erro menor** | Quick capture após 00:00 pode ter data do dia anterior |
| Kanban date display fragile (split('-').reverse()) | **Erro menor** | Embora dueDate seja normalizado, código é frágil para timestamptz |

---

## 6. Melhorias recomendadas

1. **Persistir `dueTime`, `estimateMinutes`, `planId`** — adicionar ao objeto `newTask`/`updated` em TasksView.handleSubmit e ao mapeamento save/load em core.repository. Consumir `prefillPlanId` via useEffect similar ao `prefillGoalId`.

2. **Persistir `parentTaskId`** — adicionar ao upsert e load em core.repository. Completar a cadeia de recorrência.

3. **Unificar logging de conclusão**: modal edit deve registar 'completed' quando status muda para 'completed' (não 'status_changed'). Criar ação 'updated' no tipo `ActivityAction` para edições sem mudança de status.

4. **Limpar `completedAt` ao desfazer conclusão** — em TasksView edit (completadoAtForUpdate) e em updateTaskStatus (Kanban), definir `completedAt: undefined` quando `newStatus !== 'completed'`.

5. **Acessibilidade Kanban**: adicionar `<select>` visível em todos os breakpoints (não só mobile); para touch, usar botões de movimento ou `<select>` sempre visível. Tornar botão delete `opacity-0` apenas em hover com mouse (usar `@media (hover: hover)`). Adicionar `aria-live="polite"` para feedback de movimento.

6. **Acessibilidade modal**: adicionar `role="dialog"`, `aria-modal="true"`, `aria-labelledby` (apontando para o `<h3>`), `aria-describedby`. Implementar focus trap (focar primeiro input ao abrir, ciclo Tab, fechar com Escape). Registar o modal no `aria-hidden` do fundo.

7. **Enviar `aiSettings` na sugestão IA**: tal como `useAIChat`/`AIReviewFlow`/`DailyBriefingCard` fazem, extrair `getProviderKey(aiSettings, aiSettings.provider)` e enviar `userApiKey`, `userProvider`, `userModel` no body.

8. **Recorrência**: substituir lógica manual por uma implementação de RRULE (ex.: rrule.js). Adicionar data de fim, suporte a "a cada N dias", dias específicos da semana. Corrigir monthly drift.

9. **Ordenação Kanban**: adicionar ordenação secundária por prioridade (critical > high > medium > low). Usar `normalizeDueDate` na ordenação. Corrigir comentário ("Mais recentes primeiro" → "Prazo mais próximo primeiro").

10. **Restaurar notas no undo de delete**: no undo handler, redefinir `linkedTaskId` das notas que tinham `linkedTaskId === taskId` antes da deleção.

11. **Temporal refresh**: adicionar um timer que força re-render ao cruzar meia-noite, ou recalcular `todayStr` em cada chamada em vez de usar o valor congelado do App.

12. **Subtarefas**: evitar estado estalejado usando `setTasks(prev => ...)` (função atualizadora) no toggle inline. Adicionar barra de progresso na tarefa pai quando todas as subtarefas estão concluídas.

---

## 7. Prioridade

| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|----------|------|---------|---------|------------|---------------|
| 1. Persistir dueTime/estimateMinutes/planId | Bug | Alto | Baixo | **Crítica** | Dados perdidos; funcionalidade quebrada; correção localizada (3 arquivos) |
| 2. Persistir parentTaskId | Bug | Alto | Baixo | **Crítica** | Recorrência quebrada após reload; correção localizada |
| 3. Unificar logging de conclusão | Bug | Médio | Baixo | **Alta** | Histórico inconsistente; correção de action type e limpeza completedAt |
| 4. Limpar completedAt ao desfazer | Bug | Alto | Baixo | **Alta** | Inconsistência que afeta contagens; 2 linhas |
| 5. Kanban acessível em tablet | Bug | Alto | Médio | **Alta** | Touch break; UX de tablet inviável; impacto em usuários mobile |
| 6. Modal acessível | Bug | Alto | Médio | **Alta** | Não conformidade WCAG; quebra leitores de tela |
| 7. AI suggest com provider configurado | Bug | Médio | Baixo | **Média** | Experiência inconsistente; uso de modelo errado |
| 8. RRULE / recorrência avançada | Gap | Médio | Alto | **Média** | Funcionalidade base existe; dependência externa (rrule.js) |
| 9. Ordenação Kanban + prioridade | Gap | Baixo | Baixo | **Média** | UX de Kanban prejudicada sem ordenação por prioridade |
| 10. Restaurar notas no undo | Bug | Médio | Baixo | **Média** | Perda de dados vinculados ao desfazer |
| 11. Temporal refresh | Bug | Baixo | Baixo | **Baixa** | Corner case de meia-noite; impacto raro |
| 12. Subtarefas: estado estalejado | Bug | Baixo | Baixo | **Baixa** | Risco baixo; visível apenas em debug |

---

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 4.5 / 10**

O módulo Tarefas/Kanban oferece um conjunto razoável de funcionalidades (filtros, modal completo, templates, recorrência básica, Kanban com teclado, sincronização GCal, sugestão IA), mas sofre de **três bugs estruturais de persistência** (dueTime/estimateMinutes/planId nunca guardados, parentTaskId nunca guardado, completedAt não limpo consistentemente) e **três divergências de comportamento** (logging de conclusão, dedup de recorrência, delete UX entre lista e kanban). A acessibilidade do Kanban em touch e do modal está aquém do mínimo aceitável. A funcionalidade de recorrência é limitada demais para uso produtivo real. O módulo funciona para cenários básicos dentro de uma sessão, mas não é confiável para dados persistentes ou fluxos de trabalho sérios.

---

## Conflitos documentais

### Comentários vs código
1. **KanbanView L99**: "Mais recentes primeiro" — o código ordena por `a.dueDate.localeCompare(b.dueDate)` (ascendente, soonest-first). O comentário está errado.
2. **TasksView C-03 (L456-462)**: "não há recorrência nem log necessário" para transições não-completed — contradiz updateTaskStatus que SEMPRE regista 'status_changed' para a mesma transição via Kanban.
3. **TasksView D7 (L310-315)**: "seta completedAt quando a edição marca como concluída" — resolvido, mas não limpa ao desfazer.

### Funcionalidade declarada vs implementada
4. **FASE 2.5 — Plano**: `planId` no modal, `prefillPlanId` na prop, `ExecutionChainCard` lê `planId` — mas `planId` nunca é persistido. Vínculo tarefa→plano não funciona.
5. **D6 (recorrência)**: "vincula a recorrência à tarefa original" — `parentTaskId` definido em estado mas nunca no Supabase; cadeia perdida no reload.
6. **`handleRestoreTaskStatus` (useAIHandlers L203-205)**: restaura status sem `recordActivity` — histórico omite a operação.

### Divergência entre caminhos equivalentes
7. **Três implementações de recorrência**: cada uma com checagem de duplicação diferente (modal edit: title+dueDate+recurrence; modal create: idem; toggle: parentTaskId + self + title + dueDate + recurrence).
8. **Três caminhos de conclusão**: toggle regista 'completed' com completedAt e recorrência; Kanban via updateTaskStatus→toggleTaskStatus idem; modal edit regista 'status_changed' (nunca 'completed').
9. **Delete UX**: lista usa ConfirmDialog + undo toast; kanban usa undo toast direto (sem confirmação).
10. **completedAt cleanup**: toggleTaskStatus limpa; modal edit e updateTaskStatus (Kanban) não limpam.

---

## Informação insuficiente

- **RRULE**: não há implementação de RRULE nos arquivos auditados; a recorrência actual é apenas offset fixo (daily/weekly/monthly). A análise sobre "RRULE" baseia-se na ausência do padrão, não em código existente.
- **Acessibilidade do CalendarView**: não auditado; lista de subtarefas em CalendarView pode ter problemas similares.
- **Testes**: nenhum arquivo de teste foi encontrado nos diretórios auditados; não é possível afirmar se há cobertura para os bugs identificados.
- **Sincronização GCal**: `useCalendarSync` não foi auditado em detalhe; apenas as interfaces (`calendarLinks`, `calendarSyncErrors`, `onRetryCalendarSync`) foram verificadas.
- **Impacto de `todayStr` congelado no `useAutomationEngine`**: não foi verificado se o motor de automação usa `todayStr` do App ou `todayLocalStr()` internamente.

---

## Itens de Revalidação Rodada 2

| Item | Status | Observação |
|------|--------|------------|
| (1) 3 implementações divergentes de recorrência | **PERSISTE** | TasksView edit (L317-364), create (L385-419), toggleTaskStatus (L109-140). `parentTaskId` definido em todas. Checagem de duplicação diverge: modal usa title+dueDate+recurrence; toggle usa parentTaskId+self+title+dueDate+recurrence. |
| (2) Modal de edição não define completedAt ao concluir | **RESOLVIDO parcial** | D7: seta completedAt ao concluir (L313-315). **Não limpa** ao desfazer conclusão (L315 retém `editingTask.completedAt`); toggleTaskStatus limpa, updateTaskStatus não. |
| (3) Modal não chama recordActivity | **RESOLVIDO parcial** | D8: criação (L422) e edição (L366) chamam. Mas edição regista 'status_changed' mesmo quando status muda para 'completed' (deveria ser 'completed') e mesmo quando status não muda. |
| (4) Kanban isOverdue string + localeCompare | **RESOLVIDO** | T4: isOverdue usa `isBeforeDay` (normaliza). localeCompare no sort persiste (L101) mas devidoDate pós-load é YYYY-MM-DD, funciona. Comentário "Mais recentes primeiro" contradiz ordem ascendente. |
| (5) onMoveTask vs updateTaskStatus log divergente | **PERSISTE** | onMoveTask = updateTaskStatus (AppRouter L243). Divergência real: toggleQuickStatus (não-completed) não regista; updateTaskStatus (Kanban) regista; modal edit regista sempre. Três comportamentos diferentes. |
| (6) Sem ordenação por prioridade no Kanban | **PERSISTE** | tasksByStatus ordena apenas por `dueDate.localeCompare` (L101). Sem prioridade secundária. |
| (7) toggleQuickStatus sem recordActivity | **PERSISTE** | C-03 documenta como intencional. Mas cria divergência com Kanban (que regista). Histórico incompleto. |
| (8) commit-once guard (L225) e T12:00:00 | **PERSISTE** | L225 `let committed = false` + setTimeout 5500ms. `new Date(dueDate + 'T12:00:00')` em 3 implementações. T12:00:00 funciona porque load normaliza dueDate para YYYY-MM-DD. |