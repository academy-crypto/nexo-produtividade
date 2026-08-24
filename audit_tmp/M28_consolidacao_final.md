# 6. Consolidação final

## 6.1 Lacunas transversais

Padrões que apareceram em três ou mais módulos auditados nesta rodada (nº de módulos entre parênteses):

1. **Persistência parcial: campos type-only dropados na primeira gravação (9 módulos).** `Task.dueTime/estimateMinutes/planId/parentTaskId`, `Habit.bestStreak/habitStatus/targetPerDay/unit/restDays/checkins`, `Goal.progressMode/currentValue/targetValue/unit` (+ `goals.status` que tem coluna mas não é mapeado), `Note.category/tags/pinned/archived/isDeleted/deletedAt`, `Plan.startDate/targetDate/milestones`, `TaskTemplate.subtasks` — todos existem no `types.ts`, **nenhum tem coluna em migration**, e o upsert do `core.repository` grava o estado inteiro por debounce 1,5s. O PostgREST ignora colunas inexistentes silenciosamente: streak zera, plano perde milestones, pausar hábito reverte. [M06, M08, M09, M11, M12, M13, M14, M17, M24, M25]
2. **Cegueira temporal e fuso fragmentado (15 módulos).** Três representações de data no mesmo sistema (`timestamptz` em tasks.due_date, `text 'YYYY-MM-DD'` em habit_entries, `date` em reviews/planning), backend computando `todayStr` em **UTC** enquanto o frontend usa data local, comparações cruas `dueDate === todayStr`/`dueDate < todayStr` espalhadas por Sidebar, Kanban, Header, Calendário, Automação, Digest — apesar de `getDateOnly()/normalizeDueDate()/isSameDay()` existirem em `dateUtils.ts`. Consequência mais grave: **round-trip de `due_date` regride 1 dia por ciclo save/load em fusos negativos** (save `new Date('YYYY-MM-DD').toISOString()` = meia-noite UTC; load `isoToLocalDateStr` = dia local). [M01, M02, M03, M04, M06, M07, M08, M09, M10, M13, M14, M17, M22, M24, M25, M27]
3. **localStorage direto fora da camada de repositório (7 módulos).** `Header` (read_notification_ids, sem prefixo), `useDashboardLayout` (sem userId), `useCommandPalette` (sem userId), `useCustomSkills` (sem userId), `usePlanningTemplates` (sem userId), CalendarView (`orga_app_plannings_dict` — dupla fonte de verdade do planning), workload limit. O LRD 1.2 documenta a regra; o logout limpa só parte das chaves — **vazamento entre contas na mesma máquina** (templates de planejamento, layout, skills, busca). [M01, M02, M03, M05, M09, M13, M16, M17]
4. **`recordActivity` ausente em mutações fora do handler central (10 módulos).** Edição de metas, hábitos (pausar/excluir), planos, notas (ciclo de vida inteiro), planejamento, anexos (upload/delete/unlink), automação (edição/aplicação), revisões — nada registra; `ActivityEntityType` (types.ts:339) nem tem `'review'`, `'plan'`, `'note'`. O Histórico é uma trilha de auditoria com buracos; M15 confirma por grep: `recordActivity` só existe em 5 arquivos. [M06, M07, M08, M09, M10, M11, M12, M14, M15, M17]
5. **Erros engolidos como contrato (7 módulos).** 14+ pontos no data layer retornam `[]/null/false` com `console.error`; services retornam `[]/null/true` mesmo em falha (agent/session/semanticSearch); `deleteAttachmentFile` ignora o resultado do `storage.remove` (órfãos no bucket); `SaveStatus 'saved'` após 800ms cego; fire-and-forget sem retry perde linha do activity_log. O controller não distingue "não existe" de "falhou" — e o usuário nunca vê erro. No outro extremo, **erro bruto do provider LLM vaza ao cliente** (SSE `event: error` + JSON 500). [M11, M12, M15, M21, M22, M23, M24]
6. **Contratos frontend↔backend desalinhados (7 módulos).** Campo-fantasma `periodStart` (Sidebar) vs `weekStartDate` (tipo) vs `period_start` (DB); servidor devolve `sources:[{noteTitle}]` e o frontend lê `s.title` (chip vazio); feedback de mensagem: frontend envia `{messageId, rating}`, backend exige `{provider, rating}` → **400 sempre**; `AIFeedbackRequestBody` órfão; `AutomationRuleRow` (server) vs `AutomationRule` (frontend) sem correspondência; `statsHandler` expõe telemetria global sem userId. [M01, M04, M10, M14, M21, M26]
7. **Código implementado mas inacessível/morto/stub (12 módulos).** CommandPalette nunca montada (import `.jsx` inexistente); busca semântica chama o backend e descarta `data.results`; ações `create_habit`/`create_note` inalcançáveis; `AIReviewFlow.tsx` (215 linhas) sem import; botão "Excluir" de nota é no-op (`confirmDelete` nunca chamado); excluir anexo é stub; Ctrl+Z/Ctrl+Y têm tooltip e nenhum listener; `updateAutomationRule` não existe (edição de regra não persiste); `automation_runs`/`fetchAutomationRuns` sem consumidor; 9 de 15 widgets do Dashboard renderizam sem gating; `apiGuard.ts`/`async.ts` mortos; `validateEnv` nunca chamado; `reorder` de widgets sem UI. [M02, M03, M04, M05, M09, M10, M11, M12, M14, M15, M19, M20, M26]
8. **UI promete, código não entrega — rótulos enganosos (7 módulos).** "Gerar sugestão com IA" é heurística local com `setTimeout(800)`; "Salvo" falso no editor de notas; "Ver Como Funciona" vai para o login; "Criar Meta no Banco" é no-op (prop não repassada); métricas falsas na sidebar do Hub (24/1500); export promete "restauração completa" e omite reviews/plans/templates/rules e anexos; aviso "chave enviada apenas para o provedor" quando a chave trafega pelo servidor do app. [M05, M09, M11, M17, M18]
9. **Duas fontes de verdade com merge heurístico (5 módulos).** `chatContext.messages` vs `localSessionMessages` (heurística `m.role === 'assistant'` pega mensagem errada durante streaming; mensagens do usuário do Hub somem da UI); planning em `orga_app_plannings_dict` (CalendarView) vs tabela `planning` (PlanningView); motores de automação frontend (useEffect) vs backend (setInterval) com idempotência incompatível; autosave do editor de notas (800ms) vs pipeline do App (1500ms); `buildDigestForUser` vs `buildDailyBriefing` (mesma lógica, duas cópias). [M04, M11, M13, M14, M27]
10. **Autorização com furos de defesa em profundidade (6 módulos).** `automation.service.ts` atualiza tasks com service_role **sem `.eq('user_id', userId)`**; mutações por id do data layer (update/delete de automation_rules, unlinkAttachment, habit_entries, subtasks) dependem 100% da RLS sem filtro explícito; `statsHandler` devolve telemetria de todos os usuários a qualquer autenticado; botão offline de login visível em produção; rate limits por IP (um usuário bloqueia os demais no NAT); `google_tokens` corretamente sem policy (único caso certo). [M16, M19, M21, M22, M24, M26, M27]
11. **Docs marcam RESOLVIDO o que não foi integrado ou quebrou (5 módulos+).** Rodada 2 marcou widgets/paleta/semântica/persistência de hábitos/recorrência como resolvidos; a revalidação mostra: paleta não montada, filtros decorativos, semântica sem exibição, bestStreak/habitStatus/restDays sem coluna, `parentTaskId` nunca persistido (apesar de definido nas 3 implementações), E10 (round-trip de datas) ainda quebrado. Ao mesmo tempo, a Rodada 2 está **desatualizada para melhor** em backend (legacy agora autentica; asyncRoute aplicado). [M01, M02, M03, M04, M06, M08, M21]

## 6.2 Oportunidades estratégicas

1. **Confiança de dados como moat (persistência correta).** Corrigir schema + fuso + round-trip de datas é a maior alavanca: hoje streak zera, plano perde milestones, hábito pausado reverte. Nenhum concorrente pessoal (Todoist, TickTick, Habitica) tem esse tipo de "contrato de durabilidade" documentado; o Organiza pode se posicionar como "o app onde seus dados sobrevivem" — e só então qualquer feature de retenção funciona.
2. **Notificação v2: digest por fuso + revisão semanal + streak em risco (retenção).** O código já tem 80% (notification_log idempotente, prefs, buildDigest). Falta timezone por usuário e ligar `weekly_review_reminder`/`streak_risk_alert`. Nenhum app pessoal envia um resumo da SUA revisão semanal com seus focos e bem-estar; Sunsama cobra US$ 20/mês por menos.
3. **Command Palette + deep links universais (`openEntity`).** A paleta existe (263 linhas, nunca montada), o `entityId` chega ao histórico e aos resultados. Montar ⌘K com ações (criar tarefa/nota, perguntar à IA, navegar) e deep link de TODAS as entidades (não só tarefas) custa pouco e entrega o padrão Notion/Linear que nenhum concorrente pessoal brasileiro tem.
4. **Automação confiável = "Zapier pessoal".** Unificar os dois motores, corrigir o gatilho overdue e expor o histórico de execuções vira um diferencial (Motion cobra caro por auto-scheduling; aqui a pré-visualização de impacto já existe na UI). Com cron externo, roda sem app aberto — a automação que funciona é a que vira hábito.
5. **Copiloto que executa (7/7 ações).** Completar as ações inalcançáveis (`create_habit`, `create_note`) e expor no Hub todas as 7 com confirmação + `recordActivity` com autoria de assistente. É a tese do PRD 2.1 ("faces do mesmo dado") levada à IA: não um chat com contexto, mas um assistente que altera o workspace com trilha auditável.
6. **Busca semântica integrada.** O backend (reranking via LLM router) existe e é pago; o frontend descarta os resultados. Integrar "onde escrevi sobre X?" resolve o caso de uso de conhecimento (notas) que Notion/Reflect têm e nenhum app de tarefas tem — e reutiliza a cascata de providers já construída.

## 6.3 Roadmap recomendado

### Curto prazo (1–3 semanas) — correções de baixo esforço e alto impacto, sem infraestrutura nova
| Item | Origem (módulo/melhoria) |
|---|---|
| Corrigir contrato de feedback (alinhar payloads ou remover endpoint) | M26.1 |
| `.eq('user_id', userId)` em todas as mutações da automação | M27.1 / M22 |
| Migration de correção: colunas type-only + attachments (tipos+SET NULL) + `goals.status` mapeado | M25.1–2 |
| Chamar `validateEnv` no boot; remover código morto (apiGuard/async.ts, AIReviewFlow, `src/h`) | M19.2–3 / M20.3 / M10 |
| Consertar delete de nota (no-op) e delete de anexo (stub) — P0 de UX | M11.1 / M12.1 |
| Decidir CommandPalette: montar (código pronto) ou remover; corrigir import `.jsx` | M03 |
| Corrigir `lang`/idioma da landing e CTA "Ver Como Funciona" | M18 |
| Persistir `dueTime`/`estimateMinutes`/`planId`/`parentTaskId` (3 campos + cadeia de recorrência) | M06.1–2 |

### Médio prazo (1–3 meses) — fecha percursos e cria retenção
| Item | Origem |
|---|---|
| Cron externo (Vercel Cron/pg_cron) + execução imediata no boot + timezone por usuário | M27 |
| Unificar motores de automação; persistir edição de regra; histórico de execuções visível | M14 |
| Reset de senha, onboarding pós-registro, logout limpa todas as chaves | M16 |
| Export/import corrigido (planning sem corromper, versão+shape, anexos) | M17 |
| Planejamento com fonte única (planning no calendário vs PlanningView) + timeSlot persistido | M09 / M13 |
| `recordActivity` em metas/hábitos/planos/notas/planejamento/revisões/anexos + tipos `'review'` etc. | M07/M08/M10/M11/M12/M15 |
| Janela correta do WellbeingProductivityInsight (slice(-30)) + payload IA com teto total de tokens | M10.1 / M22.3 |
| Montar CommandPalette ⌘K com ações + deep links universais (`openEntity`) | M03 / M02 / M07 |

### Longo prazo (3+ meses) — diferenciação
| Item | Origem |
|---|---|
| Copiloto 7/7 ações executáveis no Hub com confirmação e trilha | M04 |
| Busca semântica integrada no frontend (reranking + RAG lexical) | M23 / M03 |
| Agentes com `allowedActions` enforced no backend + skills isoladas por userId + atividade de IA real | M05 |
| Billing real (remover PRO hard-coded) — só com sinal de procura medido | M17 / M16 |
| Revisão semanal como ciclo fechado (reminder por fuso + digest) | M10 / M27 |

## 6.4 Notas de conflito documental

1. `AUDITORIA_RODADA2_COMPLETA.md` afirma CommandPalette/filtros/semântica/widgets **resolvidos**; o código atual mostra paleta nunca montada, filtros decorativos, semântica sem exibição e 9 widgets sem gating. Fonte de verdade: código. Atualizar Rodada 2 (e as notas da Rodada 1).
2. `AUDITORIA_RODADA2_COMPLETA.md` afirma `bestStreak`/`habitStatus`/`restDays`/`checkins` **resolvidos**; o `core.repository` não mapeia e o schema não tem colunas — pausar hábito reverte no reload. Fonte: código + migrations. Atualizar.
3. `AUDITORIA_RODADA2_COMPLETA.md` afirma `parentTaskId` definido em uma das 3 implementações de recorrência; o código define em todas as 3 e **não persiste em nenhuma**. Fonte: código. Atualizar.
4. `AUDITORIA_RODADA2_COMPLETA.md` afirma 4 endpoints legacy sem auth e `asyncRoute` nunca usado; o código atual autentica os 4 e `server.ts` aplica `asyncRoute` em todas as rotas. Fonte: código (mudou para melhor). Atualizar — este é um caso em que a Rodada 2 está desatualizada.
5. `Organiza_LRD.md` RF46 afirma histórico de chat "não persistido"; o código persiste sessões/mensagens (parcialmente em localStorage). Fonte: código. Atualizar LRD.
6. `Organiza_LRD.md` 3.3 documenta `ChatMessage` com 4 campos; o tipo real tem 10+. Fonte: código. Atualizar LRD.
7. `Organiza_LRD.md` 1.2 afirma "nenhum componente chama supabase/localStorage diretamente"; Header/useDashboardLayout/useCommandPalette/useCustomSkills/usePlanningTemplates violam. Fonte: código. Atualizar LRD.
8. `server/config/env.ts` comenta "Chama no startup do servidor para falhar rápido"; `validateEnv` nunca é chamado. Fonte: código. Corrigir boot ou comentário.
9. `fase_10_2_habit_entries.sql` afirma "O código passa a ler/escrever daqui"; só as datas de conclusão são lidas — valores/checkins continuam type-only. Fonte: código. Atualizar migration.
10. `fase_12_1_automation_runs.sql` documenta "inserir run → se ok, aplicar mutação"; `automation.service.ts` insere antes e não trata conflito de unicidade. Fonte: código. Corrigir serviço.
11. `KanbanView.tsx` L99 comenta "Mais recentes primeiro"; o código ordena ascendente (soonest-first). Fonte: código (comentário errado).
12. `LandingView.tsx` "© 2026" fixo vs ano dinâmico em Termos/Privacidade; `index.html` declara `lang="en"` com conteúdo pt-BR/pt-PT. Fonte: código + público. Padronizar.
13. `PLANO_IMPLEMENTACAO_RODADA2.md` afirma endpoints legacy sem auth — desatualizado (legacy.controller.ts:100-101 autentica). Fonte: código.
14. `server/types/requests.ts` `AIFeedbackRequestBody` (messageId/rating/conversationId) é órfão; o controller usa tipo inline `{provider, rating}` incompatível com o frontend. Fonte: código. Unificar.

---

*Auditoria Rodada 3 concluída: 27 módulos (4 revalidações das Rodadas 1–2 + 14 módulos de frontend + 9 de backend), cada seção com evidência arquivo:linha. Onde não havia evidência lida, escreveu-se "informação insuficiente". O código vence a documentação; conflitos registrados em 6.4. Notas médias: Sidebar 6,5 · Dashboard 6,5 · Busca/Paleta 5,0 · Assistente IA 6,5 · Agentes/Skills 4,5 · Tarefas/Kanban 4,5 · Metas 5,5 · Hábitos 4,5 · Planejamento/Planos 5,0 · Revisão semanal 6,5 · Notas 5,0 · Anexos 5,5 · Calendário 6,5 · Automação 4,5 · Histórico 5,5 · Autenticação 5,0 · Configurações 6,5 · Landing 5,5 · Bootstrap 5,0 · Middleware 6,5 · Controllers 7,0 · Services 5,5 · Integrações 6,5 · Data layer 5,5 · Schema 4,5 · Tipos 5,0 · Jobs 4,0.*
