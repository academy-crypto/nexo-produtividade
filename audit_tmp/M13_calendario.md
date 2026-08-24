# M13 - Calendario

## 1. Funcao no produto/sistema

O modulo Calendario e o centro de planejamento visual do Organiza Hub. Consolida tarefas, habitos, planejamento diario e eventos do Google Calendar em uma grade mensal/semanal com painel de detalhe ao lado. Permite: (a) criar tarefas rapidas em uma data, (b) editar o planejamento diario (foco, 3 prioridades vinculaveis a tarefas), (c) registrar humor e hidratacao, (d) arrastar tarefas entre datas, (e) importar eventos do Google Calendar (somente leitura), (f) configurar limite de carga de trabalho por dia. O estado de planejamento do dia de hoje e compartilhado com o resto do app via `planning` (DailyPlanning); planejamentos de outros dias usam um dicionario proprio em localStorage. A sincronizacao com Google Calendar opera em segundo plano via `useCalendarSync`, criando/atualizando/deletando eventos no calendario do usuario.

## 2. O que ja existe (evidencia direta, sem opiniao)

- **Grade mensal/semanal**: `CalendarView.tsx` renderiza um grid 7xN de celulas (<button>) com alternancia entre modo mes e modo semana (L143, L400-411, L484-621). Navegacao por botoes "Mes anterior/proximo", "Semana anterior/proxima", "Hoje" (L147-160, L180-181).
- **Painel de detalhe do dia**: ao clicar em uma celula, o painel direito (col-span-5, L626-968) exibe (a) formulario de Planejamento Diario (foco, 3 prioridades com vinculo a tarefa, humor, anotacoes, hidratacao), (b) lista de tarefas do dia com check-in e delecao, (c) registro de habitos.
- **Workload visual**: exibe indicador de sobrecarga (vermelho) quando `getOpenTaskCount(cell.dateStr) > workloadLimit` (L500-508). Limite configurado por input numerico, persistido em `localStorage.getItem('orga_app_workload_limit')` (L88-99, L452-458).
- **Plannings dict**: estado `plannings` (Record<string, DailyPlanning>) inicializado de `localStorage.getItem('orga_app_plannings_dict')` (L59-72), salvo no mesmo localStorage em cada alteracao (L115-117). O save (`handleSavePlanning`, L274-298) mescla no dict e, se a data for hoje, tambem chama `setCurrentPlanning(updatedPlanning)` para propagar ao estado global do app.
- **Criacao rapida de tarefa**: formulario inline (L851-877) cria Task com `dueDate = selectedDateStr`, prefixo `t_cal_`, prioridade medium, categoria selecionavel.
- **Drag-and-drop**: `handleDragStart/Over/Drop/End` (L331-352) move a tarefa entre celulas alterando `t.dueDate`.
- **Google Calendar display**: `fetchGoogleCalendarEvents(14)` chamado no mount (L328-330); eventos renderizados como blocos read-only ate 2 por celula (L565-574).
- **Time Blocking**: `DailyTimeBlockView.tsx` (usado em PlanningView, nao em CalendarView) exibe timeline 06:00-22:00 com prioridades que possuem `timeSlot` e tarefas com `dueTime` (L16-158).
- **Sincronizacao Google**: `useCalendarSync.ts` (L35-162) gerencia 4 refs de controle, estado `calendarLinks`/`calendarSyncErrors`, e um useEffect que (a) verifica status de tasks nao verificadas, (b) deleta eventos de tasks removidas (com 150ms de intervalo), (c) cria/atualiza eventos de tasks com dueDate alterada (com 300ms de intervalo). O backend `calendar.service.ts` (L142-230) usa access_token renovado via refresh_token OAuth, cria eventos all-day (`start: {date: dueDate}`, L176-177), e persiste vinculo em `task_calendar_links`.
- **Importacao de eventos**: backend `importEventsHandler` (calendar.controller.ts L119-139) chama `CalendarService.importCalendarEvents` que lista eventos da Google Calendar API (L290-330). Registrado em `server.ts` L59 com `calendarLimiter` (600/h).
- **Refresh token**: salvo em `google_tokens` via `supabaseAdmin` (calendar.service.ts L96-126) e reutilizado para renovar access_token (L36-87). O frontend envia `provider_refresh_token` no login pelo Google (useAppAuth.ts L37-42).

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

**E1 — Dupla fonte de verdade do planejamento diario.** CalendarView mantem `plannings` dict em localStorage (`orga_app_plannings_dict`, L61) enquanto o app usa `planning` na arvore de estado do React, persistido no Supabase tabela `planning` (core.repository.ts L474-499). Apenas a data de hoje propaga entre os dois (L292-294). Consequencias: (a) planejamentos de dias nao-hoje sao device-local e nunca chegam ao Supabase, (b) se o usuario edita o planejamento de hoje em PlanningView, CalendarView mostra versao stale do dict ate remontar, (c) ao salvar o planejamento de hoje no CalendarView, o campo `timeSlot` das prioridades (definido em DailyTimeBlockView) e perdido — handleSavePlanning nao inclui timeSlot (L279). **Impacto: ALTO** — perda de dados e inconsistencia cross-device.

**E2 — getTasksForDate usa comparacao de string bruta.** `t.dueDate === dateStr` (L355) nao normaliza timestamptz. A funcao alimenta a exibicao de tarefas nas celulas e na checklist do dia. Se alguma tarefa chegar com dueDate em formato ISO (timestamptz), ela desaparece da celula mas ainda e contada por `getOpenTaskCount` (que usa `isSameDay`, L104-105) — o workload badge e a checklist mostram numeros diferentes. **Impacto: MEDIO** — bug silencioso de inconsistencia visual.

**E3 — useCalendarSync sem limite de tasks por ciclo.** O loop de sync (L111-149) processa todas as tasks com dueDate alterada em sequencia, sem cap. Com 200 tasks, sao ~200 chamadas POST com 300ms de intervalo = ~60s de background, cada uma consumindo o calendarLimiter (600/h). Em cenarios de importacao macica ou reset, pode exaurir o rate limit compartilhado com outros endpoints (google-token, import-events, status). **Impacto: MEDIO** — risco de 429 e fila longa.

**E4 — Deletados sem superficie de erro.** `deleteTaskFromGoogleCalendar` (L96-108) ignora o retorno booleano; se a delecao falhar, nao ha indicacao na UI, nem retry, nem registro. Contrasta com `syncTaskToGoogleCalendar` que povoa `calendarSyncErrors`. **Impacto: MEDIO** — falhas silenciosas de limpeza de eventos.

**E5 — Cegueira temporal na importacao de eventos.** `listEvents` (google/calendar.ts L222) extrai `startDate = ev.start?.dateTime?.slice(0,10)` — a data UTC de um evento com horario. Esta string e comparada com `cell.dateStr` (data local) em CalendarView L565. Eventos entre 00:00 e o offset do fuso (ex: 21:00-23:59 UTC-3) aparecem no dia errado. **Impacto: BAIXO-MEDIO** — afeta apenas usuarios com eventos timed perto da meia-noite local.

**E6 — DailyTimeBlockView usa split('T')[0] UTC.** `DailyTimeBlockView.tsx` L26: `t.dueDate?.includes('T') ? t.dueDate.split('T')[0] : t.dueDate` — extrai a data UTC de timestamptz, nao a data local. Inconsistente com `dateUtils.isoToLocalDateStr` que usa `new Date(isoString)` (hora local). **Impacto: BAIXO** — raro, pois tasks carregadas do Supabase ja vem normalizadas para YYYY-MM-DD (core.repository L170).

**E7 — CalendarView nao exibe estado de sync.** CalendarView nao recebe `calendarLinks`/`calendarSyncErrors` (AppRouter L293-303 vs L231-233). O usuario que usa o calendario nao ve se uma tarefa foi sincronizada com Google Calendar nem se ha erro — essa indicacao so existe em TasksView. **Impacto: BAIXO** — experiencia de integracao incompleta.

**E8 — workload limit sem userId.** `orga_app_workload_limit` (L90, L98) e global ao navegador, sem escopo de usuario. Dois usuarios no mesmo browser compartilham o limite; logout limpa (useAppAuth L63-70) mas durante sessao concorrente ha interferencia. **Impacto: BAIXO** — raro em app single-user.

## 4. Comparacao com o padrao do mercado (Google Calendar, Sunsama, Motion, TickTick)

| Aspecto | Organiza Hub | Google Calendar | Sunsama | Motion | TickTick |
|---|---|---|---|---|---|
| Grade mensal/semanal | Sim, alternavel | Sim, multiplas vistas | Sim, timeline diaria | Sim, agenda+timeline | Sim, 4 vistas |
| Planejamento diario acoplado ao calendario | Sim, formulario inline | Nao nativo | Sim, daily planning | Nao | Nao |
| Time blocking | Sim, em PlanningView (DailyTimeBlockView) | Sim, arrasta eventos | Sim, time blocks nativos | Sim, agendamento automatico | Sim, arrasta tarefas |
| Sincronizacao Google Calendar | Sim, unidirecional (task->event) | Nativo | Bidirecional | Bidirecional | Bidirecional |
| Importar eventos como tarefas | Nao (backend existe, frontend so exibe) | N/A | Sim | Sim | Sim |
| Workload/limite diario | Manual, config por input | Nao nativo | Sim, horas estimadas | Sim, IA otimiza | Sim, pomodoro |
| Vistas multiplas (dia/mes/semana/ano) | Mes e semana | Dia/semana/mes/ano/agenda | Dia/semana | Dia/semana/mes | Dia/semana/mes/ano |
| Drag-and-drop tarefas | Sim, entre celulas | Sim, entre dias | Sim | Sim | Sim |
| Planejamento cross-device | Parcial (sincroniza apenas hoje) | Completo | Completo | Completo | Completo |
| Habitos no calendario | Sim, mini-dots | Nao | Sim | Nao | Sim |
| Estado de espirito/hidratacao | Sim | Nao | Sim (mood) | Nao | Nao |

**Atraso detectado**: (a) planejamento multi-dia nao persiste no servidor (device-local), (b) importacao de eventos como tarefas existe so no backend, sem frontend, (c) falta de vista de dia, (d) time blocking existe mas nao integrado ao calendario (so em PlanningView).

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Planejamento multi-dia so vive em localStorage | **Fraca** | Perde-se ao trocar de dispositivo; heatmap/tendencias cegas (recentPlanningEntries); `timeSlot` perdido ao salvar no calendario |
| Importacao de eventos do Google como tarefa nao implementada | **Fraca** | Backend endpoint existe; frontend so exibe como blocos read-only (L565-574). Roadmap E2 reconhece o gap |
| getTasksForDate usa comparacao de string nao normalizada | **Fraca** | Inconsistencia entre contagem de workload e exibicao de tarefas na celula |
| useCalendarSync sem limite de tasks por ciclo | **Fraca** | Risco de exaustao do rate limit 600/h; fila longa em background |
| Sem indicacao de sync no calendario (calendarLinks ausente) | **Fraca** | Usuario do calendario nao ve quais tarefas estao sincronizadas com Google |
| Time blocking nao integrado ao calendario (so em PlanningView) | **Ausente** | CalendarView nao permite definir timeSlot; ao salvar, perde timeSlot definido em PlanningView |
| Overlay de dia (vista diaria) | **Ausente** | Mercado oferece; o painel lateral substitui mas nao ha rota / view de dia dedicada |
| Acessibilidade: aria-selected, aria-current, aria-pressed, skip link | **Fraca** | Celulas sao botoes (bom), mas sem atributos ARIA de selecao; drag-and-drop apenas mouse |
| Google events multi-day so exibe inicio e fim | **Fraca** | Filtro `ev.startDate === cell.dateStr \|\| ev.endDate === cell.dateStr` (L565) — evento de 3 dias so aparece nos dias 1 e 3 |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Unificar fonte de verdade do planning**: migrar `plannings` dict para armazenamento no Supabase (tabela `planning` ja existe). O estado `plannings` do CalendarView deve ser populado com fetch de planning entries do backend, nao de localStorage. Ao salvar, persistir no Supabase. Remover `orga_app_plannings_dict`. Incluir `timeSlot` no save.

2. **Normalizar getTasksForDate**: substituir `t.dueDate === dateStr` por `isSameDay(t.dueDate, dateStr)` (ja disponivel em dateUtils.ts L109-114), consistente com getOpenTaskCount e getWorkloadMinutes.

3. **Capacitar useCalendarSync**: adicionar limite de tasks por ciclo (ex: 20 por lote) com paginacao; implementar retry com backoff para falhas de rede; expor erros de delecao no estado `calendarSyncErrors`.

4. **Corrigir cegueira temporal na importacao de eventos**: em `listEvents`, converter `startDateTime` para data local com `isoToLocalDateStr` (dateUtils.ts L48-50) em vez de `slice(0,10)`.

5. **Integrar time blocking ao calendario**: adicionar input de horario (timeSlot) para cada prioridade no formulario de planejamento diario do CalendarView, e/ou vincular DailyTimeBlockView ao painel lateral.

6. **Adicionar indicador de sync no calendario**: passar `calendarLinks` e `calendarSyncErrors` para CalendarView e exibir icone de status (sincronizado/erro) nas tarefas das celulas.

7. **Implementar importacao de eventos como tarefa**: adicionar botao "Importar como tarefa" nos blocos de evento do Google, chamando endpoint de criacao de tarefa.

8. **Adicionar vista de dia**: toggle "Dia" ao lado de "Mes" e "Semana", com timeline horizontal e blocos de tempo editaveis.

9. **Melhorar acessibilidade**: adicionar `aria-selected` nas celulas, `aria-pressed` nos botoes de humor/hidratacao, `aria-label` nos botoes de navegacao, alternativa de teclado para drag-and-drop.

10. **Escopar workload limit por usuario**: incluir `userId` na chave do localStorage ou migrar para Supabase (tabela `user_preferences`).

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Unificar fonte de verdade do planning | Arquitetura | Alto | Medio | **P0** | Perda de dados confirmada (timeSlot, device-local); heatmap cego; inconsistencia cross-views |
| Normalizar getTasksForDate | Bug | Medio | Baixo | **P0** | Inconsistencia visual entre workload badge e checklist |
| Capacitar useCalendarSync | Robustez | Medio | Medio | **P1** | Risco de 429 e falhas silenciosas de delecao |
| Corrigir cegueira temporal import eventos | Bug | Baixo | Baixo | **P1** | Eventos timed aparecem no dia errado perto da meia-noite |
| Indicador de sync no calendario | UX | Baixo | Baixo | **P2** | Usuario sem feedback visual de sync no modulo que mostra datas |
| Time blocking integrado ao calendario | Funcionalidade | Medio | Medio | **P2** | Perda de timeSlot ao salvar no calendario; funcionalidade existe mas fragmentada |
| Importar evento como tarefa | Funcionalidade | Medio | Medio | **P2** | Backend existe; gap reconhecido no roadmap E2 |
| Vista de dia | UX | Baixo | Alto | **P3** | Desejavel mas esforco significativo; painel lateral atenua |
| Acessibilidade | Conformidade | Baixo | Medio | **P3** | Nao bloqueia uso, mas falha em conformidade WCAG basica |
| Escopar workload limit | Suporte multi-usuario | Baixo | Baixo | **P3** | Apenas relevante em multi-usuario no mesmo browser |

## 8. Veredito do modulo (nota 0-10 + frase)

### Nota: 6,5 / 10

**O modulo entrega uma visao integrada de tarefas, habitos e planejamento diario com boa usabilidade visual, mas a dualidade de persistencia (localStorage vs Supabase) compromete a confiabilidade dos dados multi-dia, e a sincronizacao com Google Calendar carece de robustez contra falhas.**

### Conflitos documentais (subsecao final)

- **Auditoria Rodada 2, item T5**: declarou que `getOpenTaskCount` e `getWorkloadMinutes` foram corrigidos para usar `isSameDay`. **CONFIRMADO RESOLVIDO** (L104-105, L109). Porem, `getTasksForDate` (L355) permanece com comparacao bruta — a auditoria anterior nao cobriu esse caminho.
- **Auditoria Rodada 2, item (1)**: "planning salvo no Calendario usa localStorage — DUAS fontes de verdade". **PERSISTE** — nao houve migracao. O problema se agravou com a constatacao de que `timeSlot` e perdido ao salvar pelo calendario.
- **Auditoria Rodada 2, item (2)**: "workload limit em localStorage sem userId". **PERSISTE** — sem alteracao.
- **Auditoria Rodada 2, item (3)**: "getOpenTaskCount/getWorkloadMinutes comparam dueDate === dateStr sem normalizacao". **ALTERADO** — as duas funcoes foram corrigidas para `isSameDay`, mas `getTasksForDate` (L355) e `getHabitsForDate` (L356) e `handleSavePlanning` (L276) e a exibicao de eventos do Google (L565) permanecem com comparacao string bruta ou inclusao de array. O problema original foi resolvido apenas parcialmente.
- **Auditoria Rodada 2, item (4)**: "plannings do Calendario nao alimentam recentPlanningEntries". **PERSISTE** — `fetchRecentPlanningEntries` (core.repository.ts L622-647) le apenas da tabela Supabase `planning`; o dicionario localStorage do CalendarView (datas nao-hoje) nunca chega la.
- **Auditoria Rodada 2, item (5)**: "useCalendarSync dispara por task com dueDate sem limite de tasks por ciclo". **PERSISTE** — nao ha cap no loop de sync (L111-149).
- **Auditoria Rodada 2, item (6)**: "sync sequencial com await 150ms entre deletes". **PERSISTE** — implementado conforme descrito (L107). A avaliacao confirma que e um design intencional, nao um bug.
- **Documento FASE_5_PROPOSTA_CALENDAR.md**: propunha `importEventsHandler` como endpoint medio. **CONFIRMADO** — implementado em calendar.controller.ts L119, registrado em server.ts L59. O frontend consome (CalendarView L328-330) mas apenas para exibicao read-only; a importacao como tarefa (roadmap E2) nao foi implementada.
- **doc/PLANO_IMPLEMENTACAO_RODADA2.md E2**: "Importar eventos do Google como tarefas no dia; exibir no calendario com icone distinto." — **NAO IMPLEMENTADO** no frontend. Backend endpoint existe.

---