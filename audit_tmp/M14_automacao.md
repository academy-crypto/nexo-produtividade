# M14 - Automacao

**Auditor:** agente de auditoria (Rodada 2, revalidacao dos itens 1-6)
**Escopo:** src/components/AutomationView.tsx; src/hooks/useAutomationEngine.ts; src/data/repositories/automations.repository.ts; src/types.ts (AutomationRule/ProposedAutomation); src/App.tsx (montagem do motor); server/services/automation.service.ts; server/services/scheduler.service.ts; suporte: src/data/dateUtils.ts, src/hooks/useAppData.ts, migrations fase_3_2/11_1/12_1, supabase_migrations/fase_0_core_schema.sql.
**Data:** sessao atual. Nenhum codigo-fonte foi editado (somente leitura).

---

## 1. Funcao no produto/sistema

Automação é a funcionalidade de "regras gatilho→ação" sobre tarefas: quando uma tarefa atrasa N dias (`overdue`) ou fica presa em "Em Andamento" há N dias (`stale_in_progress`), o sistema aplica uma de três ações — elevar prioridade (`raise_priority`), mudar status (`set_status`) ou reagendar (`reschedule`). Papéis no produto:
- **View** (`AutomationView.tsx`): CRUD visual das regras, templates no estado vazio e pré-visualização de impacto. Não avalia nada sozinha (comentario L9-12).
- **Motor de frontend** (`useAutomationEngine.ts`): `useEffect` que avalia regras contra `tasks` e aplica mutações via `setTasks`, montado na raiz do `App` (App.tsx L128-146) — roda com o app aberto.
- **Motor de backend** (`automation.service.ts` + `scheduler.service.ts`): ciclo diário disparado por `setInterval` de 30 min, executado apenas na janela `DIGEST_HOUR_UTC` (default 8h UTC; env.ts L35), chamado em `server.ts` L136.
- **Camada de dados** (`automations.repository.ts`): CRUD de regras, idempotência `automation_runs`, preferências de notificação.

## 2. O que ja existe (evidencia direta, sem opiniao)

- Regra tipada: `AutomationActionType = 'raise_priority' | 'set_status' | 'reschedule'`; `AutomationTriggerType = 'overdue' | 'stale_in_progress'`; `AutomationRule` com `triggerDays`/`actionValue?` (types.ts L364-376). `ProposedAutomation` para regras propostas pela IA (types.ts L383-389).
- View com: formulário de criação/edição (L174-287), 3 templates no estado vazio (L41-60), toggle ativar/desativar (L349-355), editar (E1, L341-347), apagar (L357-363), pré-visualização de impacto (D4, L141-150 e L266-268).
- Motor frontend: guardas por regra ativa (L67-68), cálculo de `daysOverdue` com `isBeforeDay`/`normalizeDueDate` (T7, L83-88), `daysSinceCreated` (L90-96), avaliação de gatilhos (L101-106), guarda de idempotência por dia via `activityLog` + tag `#automation:<ruleId>` + `action === 'status_changed'` (L108-113), aplicação em um único `setTasks` (L162-168) e `recordActivity` fire-and-forget (L171). Comentário declarando as deps "correcto e deliberado" (L39-45).
- `recordActivity` é `useCallback([session?.user?.id])` com atualização otimista + persistência fire-and-forget (useAppData.ts L77-92).
- Repositório: `createAutomationRule`/`updateAutomationRuleEnabled`/`deleteAutomationRule` (L51-109); idempotência `recordAutomationRun`/`hasAutomationRunToday`/`fetchAutomationRuns` (L115-178) — mas NENHUM consumidor no frontend (grep: só no barrel `repository.ts` L67-69 e arquivos antigos; o motor importa apenas create/updateEnabled/delete, useAutomationEngine.ts L12-13).
- Backend: `runAutomationForUser` replica o mesmo motor (automation.service.ts L12-124) com idempotência via `automation_runs` UNIQUE(rule_id, task_id, run_date) (migration fase_12_1 L31; check no service L58-66 e insert L93-97). `runAutomationCycle` itera usuários com regras ativas na janela horária (L126-155). Scheduler: `setInterval(30min)` (scheduler.service.ts L16-19).
- `tasks.due_date` é **timestamptz** (fase_0_core_schema.sql L72). O frontend persiste mutações via save debounced 1.5s com retry/backoff (useAppData.ts L159-186).
- `automation_runs` migration declara explicitamente: "O motor roda no backend com service_role (nunca no cliente)" (fase_12_1 L34) — contrariado pela existencia do motor no cliente.
- `undoToast` existe no App (App.tsx L101, L441-447) mas não é usado pelo motor de automação (grep: nenhuma referencia em useAutomationEngine/AutomationView).

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

### Revalidacao Rodada 2 (status por item)

**(1) Dois motores, idempotencia divergente — [PERSISTE]**
- Frontend: `useEffect` em useAutomationEngine.ts L64-173, deps `[tasks, automationRules, activityLog, activityLogLoading, isDataLoaded]`; guarda de idempotência por **parsing de string** no activity_log (tag `#automation:<ruleId>` + `action === 'status_changed'` + `createdAt.slice(0,10) === todayStr`, L108-113). Backend: ciclo diário via scheduler (scheduler.service.ts L16-19) com idempotência por `automation_runs` (UNIQUE rule+task+date, fase_12_1 L31).
- **Não há comunicação entre os dois**: o frontend nunca consulta/grava `automation_runs` (as funções existem no repositório mas não são chamadas) e o backend grava activity_log **sem** a tag `#automation` (automation.service.ts L77/80/88: `logDetails` sem tag). Logo, a guarda do frontend não reconhece aplicações do backend e vice-versa.
- Consequência: com `SUPABASE_SERVICE_ROLE_KEY` configurada e app aberto no mesmo dia, a mesma regra pode ser aplicada 2x no mesmo dia (fonte de verdade indefinida; risco de `raise_priority` escalar 2 níveis/dia). Hoje o impacto real é limitado porque o gatilho `overdue` do backend está morto (ver item 2), mas `stale_in_progress` e `reschedule` do backend funcionam e podem duplicar com o frontend.

**(2) daysOverdue com comparacao de string — [RESOLVIDO no frontend / PERSISTE no backend e na view]**
- Frontend: corrigido (T7) — `isBeforeDay` + `normalizeDueDate` (useAutomationEngine.ts L83-88; dateUtils.ts L55-67, L120-125). OK para `due_date` timestamptz.
- Backend: **NÃO corrigido** — `if (task.due_date && task.due_date < todayStr)` (automation.service.ts L40) compara string bruta; com `due_date timestamptz` (serializado pelo PostgREST como ISO com offset, ex. `2025-06-10T00:00:00+00:00`), `task.due_date < '2025-06-10'` é sempre `false` (posição 10: `T` vs fim-de-string). Mesmo se passasse, `new Date(task.due_date + 'T12:00:00')` gera `Invalid Date` → `NaN >= triggerDays` é falso (L41-44). **O gatilho `overdue` do backend nunca dispara em produção** para qualquer `due_date` não-nulo. Só `stale_in_progress` funciona (usa `created_at.slice(0,10)`, L48-51).
- View: pré-visualização ainda usa `t.dueDate < todayLocalStr()` bruto (AutomationView.tsx L150) → subconta tarefas com dueDate timestamptz; e `createdAt.slice(0,10)` em UTC (L145).

**(3) Acoes aplicadas sem confirmacao — [PERSISTE]**
- `raise_priority`, `set_status` e `reschedule` são aplicados sem confirmação do usuário e sem feedback: nenhum toast/undo (o `undoToast` existe no App L101 mas o motor não o usa), nenhum aviso na UI de que a automação agiu. O único rastro é o activity_log (se `recordActivity` não falhar silenciosamente). O texto da view até divulga ("Regras que agem sozinhas", L158), mas não há auditoria visível nem reversão.

**(4) recordActivity fora das deps do useEffect — [RESOLVIDO com ressalva]**
- Comentário documenta a escolha como deliberada (L39-45). Risco de stale closure é baixo: `recordActivity` é `useCallback([session?.user?.id])` (useAppData.ts L77-92) e usa update funcional (`setActivityLog(prev => ...)`), sem estado antigo capturado. Ressalva: (a) se a identidade da sessão mudar em runtime, o efeito mantém o closure antigo até uma dep mudar; (b) `activityLog` nas deps faz o motor reavaliar **todas** as regras × tarefas a cada entrada de log (inclusive de ações manuais), O(regras×tarefas) por mudança de log.
- **Falha relacionada na própria guarda de idempotência**: `entry.createdAt.slice(0,10)` usa `new Date().toISOString()` (UTC) comparado com `todayStr` **local** (useAutomationEngine.ts L112 + useAppData.ts L88). Perto da meia-noite (UTC±), a guarda não reconhece as próprias entradas do dia e a regra pode ser **reaplicada no mesmo dia** (ex.: 23:30 local em UTC-3 → entrada com data UTC de amanhã). É exatamente a classe de bug que a migration fase_12_1 (L5-10) diz ter resolvido — mas só para o backend.

**(5) Idempotencia por dia impede re-aplicacao apos mudar triggerDays — [PERSISTE]**
- Guarda é per-dia nos dois motores (frontend L108-113; backend UNIQUE rule+task+date). Se o usuário mudar `triggerDays` de 3 para 1 no mesmo dia, tarefas já processadas só voltam a ser avaliadas no dia seguinte. Comportamento por design, mas sem feedback de que a mudança não terá efeito imediato.

**(6) set_status com actionValue default 'postponed' silencioso — [PERSISTE]**
- `actionValue` default `'postponed'` no estado do form (AutomationView.tsx L69); `openEditForm` cai para `'postponed'` quando a regra não tem `actionValue` (L86). Regra `set_status` sem `actionValue` (ex.: criada via IA, `handleCreateAutomationRuleFromAI` L191-199) **não faz nada silenciosamente** em ambos os motores (`rule.actionValue && rule.actionValue !== task.status`, useAutomationEngine.ts L129-131; automation.service.ts L78). O usuário que editar essa regra vê "Adiado" pré-selecionado e, ao salvar, grava `postponed` sem perceber.

### Problemas adicionais identificados na Rodada 2

**P-A. Edicao de regra NAO persiste (perda de dados).** `handleUpdateRule` só atualiza estado local (useAutomationEngine.ts L206-208); não existe `updateAutomationRule` (campos) no repositório — só `updateAutomationRuleEnabled` (automations.repository.ts L93-100). Editar nome/gatilho/dias/ação e recarregar → alterações perdidas. A feature E1 (editar, AutomationView.tsx L341-347) é funcionalmente falsa em persistência.

**P-B. Backend desalinhado em fuso e formato.** `reschedule` do backend usa `newDate.toISOString().slice(0,10)` (UTC, automation.service.ts L84) enquanto o frontend usa `toLocalDateStr` (local, useAutomationEngine.ts L145); `todayStr` do backend é UTC (`toISOString().slice(0,10)`, L132) vs local no frontend; `stale_in_progress` backend usa `created_at.slice(0,10)` UTC (L48). Mesma regra aplicada pelos dois motores pode produzir datas diferentes.

**P-C. Pre-visualizacao de impacto incorreta.** Conta **todas** as tarefas atrasadas, sem aplicar `triggerDays` (AutomationView.tsx L150: `tasks.filter(t => t.status !== 'completed' && t.dueDate < todayLocalStr())`), enquanto o motor só age com `daysOverdue >= triggerDays`. O número exibido ("Esta regra afetaria X tarefas atrasadas hoje") superestima o impacto real e usa comparação de string com timestamptz (subconta). Apenas o branch `stale_in_progress` aplica os dias (L142-149).

**P-D. Cascata sem limite e sem ordenacao.** No mesmo ciclo do efeito, **várias regras** podem gerar mutações para a mesma tarefa (todas aplicadas num `setTasks` único, L162-168): ex. regra `raise_priority` + regra `set_status` + regra `reschedule` simultâneas; prioridade pode subir 2 níveis/dia com 2 regras. Sem orçamento diário, sem teto de regras, sem prioridade/ordem configurável (ordem = `created_at asc`, automations.repository.ts L30).

**P-E. Divergencia de fontes de verdade de "hoje" e ausencia de disparo temporal real.** `todayStr` é capturado uma vez no App (`const todayStr = todayLocalStr()`, App.tsx L32) e nunca rola à meia-noite; o frontend só avalia quando deps mudam (app aberto + interação). Backend roda 1x/dia na janela `DIGEST_HOUR_UTC` (default 8h UTC, env.ts L35) — horário global, sem timezone por usuário (assimetria já documentada em FASE_0_DIAGNOSTICO_REFACTORING.md L309). Tarefa que vence à 1h da manhã só dispara quando o app abre ou na janela UTC das 8h.

## 4. Comparacao com o padrao do mercado (Motion, Zapier/IFTTT, Todoist zero automacao)

- **Motion**: automação é o núcleo do produto — reagendamento inteligente contínuo, regras com múltiplas condições, e **histórico/execuções visíveis** com efeito explicado. O M14 tem gatilho único (2 tipos) e ação única por regra, sem condições combinadas, sem agendamento próprio.
- **Zapier/IFTTT**: padrão de automação maduro = gatilho→ação com **teste de regra** (test run), logs de execução por passo, status de sucesso/erro por execução, e **limites/planos** explícitos. O M14 não tem teste, nem log de execução visível (a tabela `automation_runs` existe mas nada na UI a consome), nem tratamento de erro visível (erros viram `console.error`).
- **Todoist (zero automação)**: baseline honesto — o M14 está à frente (tem motor real + templates + pré-visualização), mas o diferencial mínimo aceitável de mercado (feedback de execução, undo, confirmação de ações destrutivas) não existe.
- **Em resumo**: o M14 está entre o Todoist (nada) e o Zapier (padrão maduro): o esqueleto existe e funciona quando o app está aberto, mas falta confiabilidade (2 motores divergentes), observabilidade (execuções/erros) e controle (confirmação, limites, teste).

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Persistencia da edicao de regra (handleUpdateRule local-only) | Errado (perda de dados) | Editar e recarregar perde a alteração — feature E1 enganosa |
| Gatilho `overdue` do backend morto (timestamptz vs string) | Errado | Backend nunca age em tarefas atrasadas; motor duplicado é inútil para o caso de uso principal |
| Fonte de verdade unica entre os 2 motores + idempotencia compartilhada | Errado | Dupla aplicação da mesma regra no mesmo dia (prioridade escala 2x) |
| Feedback ao usuario (toast/undo) quando a automacao age | Atras-do-mercado | Ações silenciosas quebram confiança; Motion/Zapier mostram execução |
| Historico de execucoes visivel (automation_runs existe, sem consumidor) | Atras-do-mercado | `fetchAutomationRuns`/`recordAutomationRun` implementados e mortos; usuário não sabe o que a automação fez |
| Confirmação para ações destrutivas (set_status, reschedule) | Atras-do-mercado | Mudar status/reagendar sem consentimento gera dados inesperados |
| Gatilhos e condições adicionais (vencendo em N dias, categoria, concluir, múltiplas condições, tempo real) | Atras-do-mercado | Escopo atual (2 gatilhos, 3 ações, 1 condição) cobre só o caso "esqueci a tarefa" |
| Teste de regra (dry-run/test run) | Atras-do-mercado | Pré-visualização existe mas não simula a regra (ver P-C); sem teste, regras erradas agem no mundo real |
| Limites/controle de cascata (nº regras, orçamento diário, ordenação) | Atras-do-mercado | Muitas regras ativas podem mutilar a mesma tarefa no mesmo ciclo |
| Acessibilidade (toggle sem role/aria, botões só com title, labels sem htmlFor) | Incompleto | AutomationView.tsx L349-355 (toggle sem `role="switch"`/`aria-checked`), L341-363 (ícones só com `title`), L183-217 (labels sem `htmlFor`) |
| Tratamento de erro visivel (create/delete/updateEnabled fire-and-forget) | Incompleto | `createAutomationRule` retorna null em erro e o usuário não vê nada (automations.repository.ts L76-79) |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Unificar o motor no backend como fonte de verdade**: manter `automation_runs` como idempotência única; no frontend, parar de aplicar mutações e apenas **exibir** as execuções (ou aplicar via backend e sincronizar). No mínimo: fazer o frontend checar/gravar `automation_runs` (funções já existem: `hasAutomationRunToday`/`recordAutomationRun`) e fazer o backend escrever a tag `#automation:<ruleId>` no activity_log para compatibilidade.
2. **Corrigir o gatilho `overdue` do backend**: usar `normalizeDueDate`-equivalente no service (ex.: comparar `due_date::date < todayStr` via SQL ou normalizar em JS antes de comparar/concatenar) e alinhar `todayStr` ao fuso do usuário (coluna de timezone ou fuso via `user_id`).
3. **Persistir a edição de regra**: adicionar `updateAutomationRule(ruleId, updates)` no repositório e chamá-lo em `handleUpdateRule` (useAutomationEngine.ts L206-208).
4. **Feedback + undo**: ao aplicar mutações, disparar `setUndoToast` (infra já existe, App.tsx L101/L441-447) com ação de reversão (guardar snapshot `{taskId, prior: Partial<Task>}`) e registrar as execuções em `automation_runs` no cliente também.
5. **Corrigir a pré-visualização** (AutomationView.tsx L141-150): aplicar o mesmo cálculo do motor (`normalizeDueDate` + `daysOverdue >= triggerDays`) e rotular como estimativa, não como fato.
6. **Corrigir a guarda de idempotência do frontend**: comparar datas normalizadas em fuso local (`isoToLocalDateStr(entry.createdAt)` ou `todayLocalStr()`), e incluir `'rescheduled'` na checagem de ação para a guarda cobrir `reschedule` (hoje a guarda só reconhece `status_changed`).
7. **Controle de cascata/limites**: por ciclo, no máximo 1 ação por tarefa (priorizar por ordem de regra e ação não-destrutiva primeiro), teto configurável de regras e de execuções/dia.
8. **Conferir `actionValue` na criação/edição**: validar que `set_status` exija `actionValue` explícito (não aceitar default silencioso) e remover o fallback cego `|| 'postponed'` (L86).
9. **Acessibilidade e observabilidade**: `role="switch"`+`aria-checked` no toggle, `aria-label` nos botões de ícone, `htmlFor`/`id` nos labels, e superfície de "execuções" na view consumindo `fetchAutomationRuns`.

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Unificar motores / idempotencia compartilhada | Correção (arquitetura) | Alto (dupla aplicação de dados) | Médio | **P0** | Risco de corromper prioridade/status/dueDate com 2 engines agindo no mesmo dia |
| Corrigir gatilho overdue do backend | Correção (bug) | Alto (função principal morta) | Baixo | **P0** | `task.due_date < todayStr` com timestamptz nunca é true — motor backend inútil p/ overdue |
| Persistir edição de regra | Correção (perda de dados) | Alto | Baixo | **P0** | Editar e perder a mudança no reload quebra a feature E1 |
| Corrigir guarda de idempotência (fuso + rescheduled) | Correção (bug) | Médio (reaplicação em borda de dia) | Baixo | **P1** | Bug de meia-noite pode dobrar ações no mesmo dia |
| Corrigir pré-visualização de impacto | Correção (bug) | Médio (informação errada ao usuário) | Baixo | **P1** | Número exibido não corresponde ao que a regra faz |
| Feedback/undo das ações | Melhoria (mercado) | Alto (confiança) | Médio | **P1** | Diferencial mínimo vs Motion/Zapier; infra de toast já existe |
| Histórico de execuções na UI | Melhoria (mercado) | Médio | Médio | **P2** | Tabela e funções prontas, falta consumidor |
| Confirmação de ações destrutivas | Melhoria (mercado) | Médio | Médio | **P2** | Alinhar com expectativa de consentimento |
| Limites e controle de cascata | Melhoria (robustez) | Médio | Médio | **P2** | Evita regras múltiplas mutilando a mesma tarefa |
| Mais gatilhos/condições + test run | Melhoria (mercado) | Alto (valor) | Alto | **P3** | Expande o escopo além de "tarefa esquecida" |
| Acessibilidade | Melhoria (qualidade) | Baixo-Médio | Baixo | **P3** | toggle/labels/botões sem ARIA |

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 4.5/10**

O módulo tem um esqueleto real e funcional no frontend (regras, templates, pré-visualização, log de atividade), mas é inseguro como produto: dois motores divergentes sem fonte de verdade única, edição de regra que não persiste, gatilho `overdue` do backend morto por comparação de string com timestamptz, ações aplicadas sem confirmação nem feedback, e idempotência frágil perto da meia-noite — antes de escalar em funcionalidades, é preciso decidir quem é o motor único e corrigir as bases de dados e de idempotência.

---

### Conflitos documentais (subsecao final)

1. **Migration fase_12_1 (L34) vs codigo real**: "O motor roda no backend com service_role (nunca no cliente)" — falso; o motor principal que efetivamente age é o `useEffect` do frontend (useAutomationEngine.ts), e o frontend nunca usa `automation_runs`.
2. **Migration fase_12_1 (L5-10) vs guarda do frontend**: a migration documenta a fragilidade da guarda por parsing de string no activity_log ("Se a gravação do log falhasse... a ação era reaplicada") como problema **resolvido**; mas o frontend continua usando exatamente essa guarda (L108-113), agora com um segundo bug de fuso (UTC vs local).
3. **Comentario do hook (useAutomationEngine.ts L39-45) vs achados**: "A guarda de idempotência usa o activityLog persistido no Supabase... para sobreviver a reloads sem duplicar automação" — a guarda não reconhece aplicações do backend (sem tag) nem entradas `rescheduled`; "Não modificar esta lógica sem evidência de bug real" — a evidência de bug real está documentada neste relatório (itens 1, 2 e 4).
4. **Doc AUDITORIA_COMPLETA_FASES_0_7.md (L83-85, L238-240)**: `recordAutomationRun`/`hasAutomationRunToday`/`fetchAutomationRuns` marcadas como implementadas ✅ — tecnicamente existem, mas **sem nenhum consumidor** (mortas); a auditoria anterior as listou como funcionalidade entregue sem verificar uso.
5. **AutomationView.tsx L158 ("Rodam sempre que uma tarefa muda") vs backend**: o backend só roda na janela `DIGEST_HOUR_UTC` (8h UTC global); a frase só descreve o motor do frontend.
6. **server/types/automation.ts L13-21 vs types.ts L364-376**: tipos duplicados em dois lugares (frontend/backend) com drift potencial (ex.: backend `AutomationRuleRow` não tem `created_at`, frontend tem) — dois contratos para a mesma entidade.

---

### Resumo (max 50 linhas)

**Nota:** 4.5/10 — esqueleto funcional no frontend, mas inseguro: 2 motores divergentes, edição sem persistência, backend overdue morto, ações sem feedback.

**5 problemas (errado/crítico):**
1. Dois motores (frontend useEffect vs backend scheduler) com idempotência incompatível (activity_log tag vs automation_runs UNIQUE) e zero comunicação — dupla aplicação possível no mesmo dia (useAutomationEngine.ts L108-113; automations.repository.ts L124-155; migration fase_12_1 L31).
2. Gatilho `overdue` do backend morto: `task.due_date < todayStr` + `+ 'T12:00:00'` com `due_date timestamptz` → comparação de string sempre false/NaN (automation.service.ts L40-44; schema L72).
3. Edição de regra não persiste: `handleUpdateRule` só atualiza estado local; não existe `updateAutomationRule` no repositório (useAutomationEngine.ts L206-208; automations.repository.ts).
4. Guarda de idempotência do frontend quebrada em borda de dia (createdAt UTC vs todayStr local) e cega para ação `rescheduled` (useAutomationEngine.ts L108-113, L151; useAppData.ts L88).
5. Ações aplicadas silenciosamente sem confirmação/undo/toast (infra `undoToast` existe, App.tsx L101, mas não é usada) e cascata sem limite: várias regras agem na mesma tarefa no mesmo ciclo (L162-168).

**5 gaps (ausente/atrás do mercado):**
1. Sem histórico de execuções visível — `automation_runs`/`fetchAutomationRuns` existem sem consumidor.
2. Sem feedback ao usuário quando a automação age (Motion/Zapier mostram execução e efeito).
3. Sem confirmação para ações destrutivas (set_status/reschedule).
4. Sem test run/dry-run e pré-visualização incorreta (conta atrasadas sem aplicar triggerDays, view L150).
5. Sem limites (nº regras, orçamento/dia, ordenação) e sem acessibilidade (toggle sem role/aria, labels sem htmlFor).

**Padrões transversais:**
- Datas por string em todo lugar (view, backend) apesar de `normalizeDueDate`/`isBeforeDay` existirem — adoção inconsistente do utilitário.
- "Falso fix": infraestrutura criada (automation_runs, funções de run) sem consumidor; comentários afirmando correção (hook L39-45, migration L5-10) contradizem o código.
- Fire-and-forget sem erro visível (recordActivity, create/delete/updateEnabled) — falhas silenciosas.
- UTC vs local inconsistente (todayStr, createdAt, reschedule backend, stale created_at).
- Dois contratos de tipo duplicados (types.ts vs server/types/automation.ts).

**Informacao insuficiente:**
- Se `SUPABASE_SERVICE_ROLE_KEY` está configurada em produção (sem ela, o motor backend nunca roda — scheduler desativado, scheduler.service.ts L11-14); sem isso, a dupla aplicação é potencial, não confirmada em runtime.
- Serialização real do PostgREST para `due_date` (assumido ISO com offset; confirmar com dados reais para atestar o item 2 empiricamente).
- Tamanho do activity_log/índices e volume real de regras×tarefas (impacto de performance do efeito O(regras×tarefas) por mudança de log).
- Se há UI de atividade que mostre as entradas de automação ao usuário final (existência do log não prova visibilidade).
- Comportamento de `recordActivity` em falha de rede (gravação otimista local vs falha na persistência — a guarda depende da entrada local, que existe, mas o estado real do Supabase pode divergir).
