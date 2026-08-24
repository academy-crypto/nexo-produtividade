# M08 - Habitos

**Auditoria senior — Rodada 2 (revalidacao dos 6 itens)**
**Arquivos auditados:** `src/components/HabitsView.tsx` (612 linhas, integral), `src/components/HabitHeatmap.tsx` (186), `src/data/streakUtils.ts` (126), `src/hooks/useDataHandlers.ts` (toggleHabitForDate), `src/types.ts` (Habit), `src/data/__tests__/streakUtils.test.ts`, mais `src/data/dateUtils.ts`, `src/data/repositories/core.repository.ts`, `supabase_migrations/fase_0_core_schema.sql`, `supabase_migrations/fase_10_2_habit_entries.sql` como evidencias de persistencia.

---

## 1. Funcao no produto/sistema

Modulo "Rastreador de Habitos Diarios e Semanais" do Organiza Hub: permite criar habitos (binarios ou com meta quantitativa declarada), marcar conclusao por dia na semana corrente, acompanhar streak (sequencia diaria/semanal), consistencia semanal (%), meta semanal, heatmap consolidado de todos os habitos e heatmap individual, vinculo opcional com metas (goalId, B4) e filtros por status (ativas/pausadas/arquivadas). Persistencia em Supabase via `core.repository.ts` (tabelas `habits` + `habit_entries`), apos refatoracao E11 (historico em tabela propria).

## 2. O que ja existe (evidencia direta, sem opiniao)

1. **Criacao de habito** com titulo, categoria, frequencia daily/weekly, meta de dias/semana (1-7), meta quantitativa opcional (targetPerDay+unit), dias de descanso (restDays, so Sab/Dom na UI) e meta vinculada (goalId). — `HabitsView.tsx:41-47, 97-117, 456-568`
2. **Grade semanal dinamica** (segunda a domingo ao redor de `new Date()`), com celulas clicaveis chamando `toggleHabitForDate(habit.id, day.dateStr)` sem nenhuma validacao de data futura. — `HabitsView.tsx:52-79, 280-305, 287`
3. **`toggleHabitForDate`** (useDataHandlers.ts:151-164): adiciona/remove a data em `history`, recalcula `streak = calculateStreak(nextHistory, todayStr, frequency, weeklyTarget, restDays)` e atualiza `bestStreak` via `Math.max` (linhas 161-162). `recordActivity` somente quando marca **hoje** pela 1a vez (linha 153-154).
4. **`calculateStreak`** (streakUtils.ts): diaria conta dias consecutivos terminando hoje **ou ontem** (folga de 1 dia incondicional, linhas 80-125); semanal conta semanas consecutivas que bateram `weeklyTarget`, com folga de 1 semana (linhas 30-77). `restDays` efetivo em 5 pontos: linha 28 (isRestDay), 45 (semanal pula descanso), 51 (effectiveTarget = max(1, weeklyTarget - restDays.length)), 85-89 (ancora = ultimo dia nao-descanso), 114-121 (skip de descansos nao marcados na sequencia).
5. **Heatmap consolidado** `habits.flatMap(h => h.history)` SEM filtro por habitStatus — `HabitsView.tsx:206-212`; heatmap individual `history={habit.history}` — `HabitsView.tsx:377-385`; intensidade = numero de conclusoes no dia (countCompletions) — `HabitHeatmap.tsx:74-76`.
6. **Filtro por status** aplicado apenas aos cards (linha 226: `filter(h => habitStatusFilter === 'all' || (h.habitStatus ?? 'active') === habitStatusFilter)`), com contagem no banner (linhas 215-222) e abas (190-201). Toggle pause/reativar/restaurar nos cards (347-363); **nenhum botao define 'archived'**.
7. **Consistencia semanal**: daily sempre compara com 7 dias; weekly com `weeklyTarget` — `HabitsView.tsx:129-137`; barra mostra `{completionsThisWeek} de {habit.weeklyTarget} ({consistency}%)` — linha 316.
8. **Exclusao** com ConfirmDialog; no confirm chama `prefs.clearHabitInsightsCache()` e remove do estado, SEM `recordActivity` — `HabitsView.tsx:595-609, 601-607`.
9. **Persistencia** (core.repository.ts): upsert de habits mapeia apenas `{id, user_id, name, category, streak, frequency, weekly_target, goal_id, updated_at}` (408-424); load mapeia `{id, title, category, streak, history(habit_entries), frequency, weeklyTarget, goalId}` (191-200). Tabela `habits` tem so as colunas `id, user_id, name, category, streak, history, frequency, weekly_target, created_at, updated_at` (fase_0_core_schema.sql:121-134); `habit_entries` so `user_id, habit_id, entry_date, created_at` (fase_10_2_habit_entries.sql:19-25).
10. **Testes** (streakUtils.test.ts): 8 casos diarios, 5 semanais, 3 restDays. Verificados manualmente contra o codigo: os 3 casos de restDays e a folga de 1 dia **refletem o comportamento real**.

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

### Revalidacao Rodada 2

1. **[PERSISTE] habitStatus sem efeito no heatmap consolidado.** `HabitsView.tsx:208` — `habits.flatMap(h => h.history)` mistura historico de ativos, pausados e arquivados. O filtro de status (linha 226) so atinge os cards; o "Mapa de Consistencia Consolidado (Todos os Habitos)" permanece identico ao pausar/arquivar. Pausar um habito deveria congelar sua contribuicao ao mapa consolidado. Impacto: metricas consolidadas nao refletem o estado real; o titulo "Todos os Habitos" engana.
2. **[PERSISTE] checkins — dead schema confirmado.** `types.ts:102` declara `checkins?: { date: string; value: number }[]`; grep em todo `src/` encontra **apenas essa declaracao** (nenhuma leitura/escrita/render). Nunca e criado no modal (HabitsView.tsx:101-113), nunca atualizado em `toggleHabitForDate`, nunca persistido (nem o upsert nem o load mapeiam; `habit_entries` nao tem coluna de valor). Campo morto integralmente.
3. **[RESOLVIDO (logica) / PERSISTE (persistencia)] restDays agora e respeitado no calculateStreak.** O bug da Rodada 1 foi corrigido: streakUtils.ts usa restDays em 5 pontos (28, 45, 51, 85-89, 114-121) e `toggleHabitForDate` o repassa (useDataHandlers.ts:160); testes cobrem (streakUtils.test.ts:83-105). **POREM** a correcao e apenas em memoria: `restDays` nao e gravado nem lido do banco (core.repository.ts:408-424/191-200; sem coluna em fase_0_core_schema.sql:121-134). Ao recarregar a pagina, os descansos somem e o streak volta a quebrar em sab/dom. Estado da Rodada 2: **parcial — logica ok, persistencia quebrada**.
4. **[PERSISTE] Marcacao de dias futuros sem validacao (streak inflavel).** `HabitsView.tsx:287` chama `toggleHabitForDate` para qualquer dia da semana gerada em `getWeekDays()` (52-77), que inclui os dias futuros da semana corrente; `toggleHabitForDate` (useDataHandlers.ts:151-164) nao guarda `dateStr > todayStr`. Consequencias: (a) consistencia semanal (linha 130) conta conclusoes futuras; (b) streak semanal (streakUtils.ts:40-53) conta conclusoes futuras da semana como batidas; (c) heatmap pinta dias futuros. Um usuario pode marcar a semana inteira na segunda-feira. Pior caso: streak diario nao e afetado (o loop anda para tras a partir de hoje), mas weekly sim.
5. **[PERSISTE] Streak nao recomputado na virada do dia (meia-noite).** `calculateStreak` e chamado SOMENTE dentro de `toggleHabitForDate` (grep: unica chamada de producao em useDataHandlers.ts:160). Nao ha recompute no mount nem timer/efeito de virada de dia. `getWeekDays()` e computado uma vez por render (HabitsView.tsx:79) e `todayLocalStr()` so na render. App aberto a meia-noite: grade semanal, "Hoje", consistencia e streak exibido (valor armazenado) ficam congelados ate um clique. Como o streak armazenado reflete a ultima interacao, um habito nao tocado ha 3 dias mostra streak antigo (a folga de 1 dia mitiga, mas nao atualiza o numero exibido).
6. **[RESOLVIDO em memoria / PERSISTE na persistencia] bestStreak atualizado em toggleHabitForDate, mas perdido no reload.** useDataHandlers.ts:161-162 — `bestStreak = Math.max(streak, h.bestStreak ?? h.streak ?? 0)` e a condicional preserva o maior. Logica correta. **POREM** `bestStreak` nao esta no upsert (408-424) nem no load (191-200) e nao ha coluna na tabela (fase_0_core_schema.sql:121-134): o recorde historico zera a cada refresh (cai para o streak atual via fallback `?? h.streak`). O campo e decorativo entre sessoes.

### Novos achados

7. **[ERRO] Perda silenciosa de TODOS os campos opcionais na persistencia — o mais grave do modulo.** O mapeamento Supabase dropa `bestStreak`, `habitStatus`, `targetPerDay`, `unit`, `restDays` e `checkins` nos dois sentidos (upsert 408-424; load 191-200) e a tabela `habits` nao tem colunas para eles (fase_0_core_schema.sql:121-134). Consequencias reais: **pausar um habito e recarregar a pagina reverte para ativo**; dias de descanso configurados somem; meta quantitativa e unidade somem. A feature de pausar (adicionada em Fase 6.9, types.ts:93-95) e usavel apenas dentro da sessao. Isso e distinto do item 3/6: e a causa raiz comum.
8. **[ATRAS-DO-MERCADO] Sem edicao de habito.** Nao ha fluxo de edicao (titulo, categoria, frequencia, meta, restDays, goalId) apos a criacao — so criar/excluir/pausar. O modal (419-588) so cria. Usuario que errou a meta quantitativa precisa excluir e recriar, perdendo historico.
9. **[ATRAS-DO-MERCADO] targetPerDay/unit coletados mas nunca exibidos nem usados.** Coletados no modal (HabitsView.tsx:45-46, 504-518) e guardados (110-111), mas o card nao os renderiza (272-274 so mostra `weeklyTarget`x/sem) e nenhuma logica consome (grep so encontra types.ts + HabitsView.tsx). O rodape do modal promete "8 copos/dia" (547), mas a UI nunca mostra progresso quantitativo; o habito continua binario na pratica.
10. **[ERRO] Inconsistencia visual na barra semanal de habitos diarios.** `getWeeklyConsistency` (129-137) calcula daily contra **7** dias; a barra (316) exibe `completionsThisWeek de habit.weeklyTarget` — ex.: 3 feitos, meta 5 → "3 de 5 (43%)", sendo 43% = 3/7. Denominador (5) contradiz o percentual (base 7). Tambem ignora `restDays` (meta efetiva deveria ser 7 - restDays).
11. **[ERRO menor] Sem validacao cruzada restDays x weeklyTarget na criacao.** E possivel criar daily com restDays=[0,6] e weeklyTarget=7 (semanal com meta 7 e 2 descansos → effectiveTarget=5, ok) — nao quebra, mas a UI nao informa a meta efetiva.
12. **[ATRAS-DO-MERCADO] 'archived' inalcançavel pela UI.** Os botoes (347-363) so alternam active/paused/restore; nenhum fluxo define `habitStatus: 'archived'` (o filtro "Arquivadas" em 190-201 nunca lista nada, e a persistencia nem guardaria o status). Codigo morto no ramo `archived` (botao "Restaurar", 357-362).
13. **[ATRAS-DO-MERCADO] Sem lembretes/notificacoes de habito** (Habitica/TickTick/Streaks enviam push/notificacao diaria). Existe `streakRiskAlert` em NotificationPreferences (types.ts:401) e um `prefs.clearHabitInsightsCache()` na exclusao, mas nada de lembrete no modulo.
14. **[INCOMPLETO] recordActivity ausente na edicao de habitos.** So ha log de `completed` (useDataHandlers.ts:154) e `created` via IA (useAIHandlers.ts:168). Excluir (HabitsView.tsx:601-607), pausar e reativar (347-363) nao gravam atividade — inconsistente com tasks, que logam created/completed/deleted/status_changed (useDataHandlers.ts:98-107, 147, 215, 225).
15. **[ERRO menor] cegueira temporal: `weekStartsOn` ignorado.** `prefs.getWeekStartsOn()` existe (preferences.repository.ts:133, default 1) e e exportado no backup (useDataHandlers.ts:255), mas `getWeekDays` (HabitsView.tsx:56), o heatmap (HabitHeatmap.tsx:25) e o streak semanal (streakUtils.ts:34) forcam segunda-feira. Usuario com preferencia de domingo ve semana incorreta no modulo de habitos.
16. **[INCOMPLETO] Acessibilidade.** Celulas do heatmap sao `<div>` com apenas `title`/popover hover, sem `role`, `tabIndex` ou foco (HabitHeatmap.tsx:164-176); grade da semana e `<button>` sem `aria-pressed`/`aria-label` (HabitsView.tsx:284-303); botoes de pause/delete so tem `title` (350-370). Leitor de tela nao percebe estado marcado/nao marcado.
17. **[INCOMPLETO] Titulo enganoso no heatmap individual.** "Mapa de Consistencia Anual" (HabitsView.tsx:382) mas renderiza 18 semanas / 126 dias (~4,2 meses) (HabitHeatmap.tsx:20-31).
18. **[TESTE OK] Regra de streak: teste reflete o comportamento real.** Verifiquei os 3 casos restDays e a folga de 1 dia contra o codigo — batem. Pontos de atencao: (a) a folga de 1 dia e **incondicional** (nao ha config por habito, como "allow breaks" do Streaks iOS); (b) os testes NAO cobrem historico com dias futuros (bug do item 4), nem habitos com habitStatus pausado/arquivado.

## 4. Comparacao com o padrao do mercado (Habitica, TickTick, Streaks iOS)

| Aspecto | Organiza Hub (M08) | Habitica | TickTick | Streaks iOS |
|---|---|---|---|---|
| Edicao de habito apos criacao | Ausente (item 8) | Completa (titulo, dificuldade, reset) | Completa | Completa |
| Meta quantitativa (valor/dia) | Campo morto (item 9) | N/A (dificuldade/recompensa) | Contadores por dia com valor | N/A (binario) |
| Dias de descanso / folga | So S/D na UI, logica ok, nao persiste (itens 3/7) | Config por habito | Config por habito | "Allow breaks" por habito |
| Streak com folga | 1 dia incondicional (streakUtils.ts:11-12) | Quebra imediata (padrao) | Quebra imediata | Quebra, salvo config |
| Lembretes/notificacoes | Ausente (item 13) | Dailies + push | Push por horario | Push por horario |
| Heatmap/visualizacao | 18 semanas, grid semanal | Grade diaria de Dailies | Heatmap anual estilo GitHub | Heatmap de aneis |
| Filtro status (pausado/arquivado) | Presente nos cards, ausente no consolidado (item 1) | Arquivamento real de habito | Pasta de concluidos | N/A |
| Recorde (best streak) | Corrigido em memoria, perdido no reload (item 6) | Best streak persistido | Persistido | Persistido |
| Acessibilidade heatmap | Divis sem role (item 16) | Semantica de lista | Celulas com title | VoiceOver labels |

O modulo fica abaixo do padrao em edicao, persistencia de config, lembretes e acessibilidade; o conceito de restDays corrigido na logica (item 3) e o melhor diferencial, mas nao sobrevive a um refresh.

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Persistencia de campos opcionais (bestStreak, habitStatus, targetPerDay, unit, restDays) | Erro (perda de dados) | Pausa/descanso/meta quantitativa revertem a cada reload; quebra a confianca no modulo |
| heatmap consolidado ignora habitStatus | Erro | Pausado/arquivado continuam pintando o mapa "de todos"; metrica nao reflete estado |
| checkins (valor/dia) — dead schema | Erro | Campo prometido no tipo sem qualquer efeito; dívida de schema |
| Marcacao de dias futuros sem guarda | Erro (integralidade) | Streak semanal e consistencia semanal inflaveis |
| Streak estatico a meia-noite / sem recompute | Erro | Numero exibido fica congelado; virada de dia nao atualiza |
| Sem edicao de habito | Atras-do-mercado | Usuario nao corrige meta/titulo sem perder historico |
| Meta quantitativa nao exibida nem usada | Atras-do-mercado | Feature "A2" prometida nao entrega progresso |
| Sem lembretes/notificacoes | Atras-do-mercado | Habito e o caso de uso que mais depende de lembrete diario |
| Archived inalcançavel na UI | Incompleto | Filtro "Arquivadas" e codigo de restore mortos |
| recordActivity ausente em pause/exclusao | Incompleto | Trilha de auditoria do modulo incompleta vs tasks |
| Acessibilidade heatmap/grade | Incompleto | Sem role/foco/aria-pressed; leitor de tela nao entende |
| weekStartsOn ignorado | Erro menor | Preferencia existente nao vale para habitos |
| Barra semanal "X de meta (%)" inconsistente (base 7) | Erro menor | "3 de 5 (43%)" confunde o usuario |
| Heatmap "Anual" com 18 semanas | Incompleto | Titulo nao corresponde ao render |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Persistir os campos opcionais de Habit no Supabase** (critico, resolve itens 3/6/7): migration adicionando colunas `best_streak integer`, `habit_status text DEFAULT 'active'`, `rest_days jsonb DEFAULT '[]'`, `target_per_day integer`, `unit text` (e, se for manter o conceito, `checkins jsonb` ou coluna `value` em `habit_entries`) a `habits`; espelhar nos mapeamentos de upsert (core.repository.ts:408-424) e load (191-200).
2. **Filtrar o heatmap consolidado por habitStatus** (item 1): `habits.filter(h => (h.habitStatus ?? 'active') === 'active').flatMap(h => h.history)` na linha 208, com tooltip indicando o filtro aplicado.
3. **Bloquear marcacao de dias futuros** (item 4): em `toggleHabitForDate` (useDataHandlers.ts:151), retornar cedo se `dateStr > todayStr`; na UI, desabilitar/estilizar celulas futuras (HabitsView.tsx:280-305) — Streaks iOS nem renderiza dias futuros.
4. **Recompute de streak e semana na virada do dia** (item 5): no App/HabitsView, um efeito com timer para a proxima meia-noite (ou `setInterval` de 1 min comparando `todayLocalStr()`) que re-renderize; opcionalmente recalcular `streak` de todos os habitos no mount via `calculateStreak(history, todayLocalStr(), ...)`.
5. **Implementar edicao de habito** (item 8): reutilizar o modal de criacao pre-populado (HabitsView.tsx:419-588) com PUT no estado; preserva historico.
6. **Exibir e usar a meta quantitativa** (item 9): no card, mostrar "3/8 copos hoje" com progresso; no clique da grade, para habito com `targetPerDay`, abrir mini-prompt de valor em vez de toggle binario (requer decidir o schema: `checkins` existente ou coluna em `habit_entries`).
7. **Calcular consistencia semanal com meta efetiva** (item 10): `target = Math.max(1, 7 - (habit.restDays?.length ?? 0))` para daily (e `weeklyTarget - restDays.length` para weekly), alinhando denominador da barra e percentual; mesma base que streakUtils.ts:51.
8. **Logar recordActivity em todas as acoes de habito** (item 14): 'paused'/'status_changed' ao pausar/reativar (HabitsView.tsx:347-363), 'deleted' no confirm (601-607), com acesso ao `recordActivity` ja existente.
9. **Expor archived na UI** (item 12): botao "Arquivar" alem de pausar; torna o filtro e o botao "Restaurar" funcionais.
10. **Respeitar weekStartsOn** (item 15): usar `prefs.getWeekStartsOn()` em `getWeekDays`, `HabitHeatmap` e na logica semanal de streakUtils (parametrizar dia de inicio da semana).
11. **Acessibilidade** (item 16): transformar celulas do heatmap em `<button>` (ou div com `role="gridcell"` + `tabIndex`), `aria-pressed`/`aria-label="Segunda 27/07: feito"` nas celulas da grade, `aria-label` nos botoes de pause/delete.
12. **Corrigir titulo do heatmap** (item 17): "Mapa de Consistência (18 semanas)" ou estender para 52 semanas.

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Persistir campos opcionais (bestStreak, habitStatus, restDays, targetPerDay, unit) | Correcao (dados) | Alto | Medio | P0 | Perda silenciosa de config e recorde a cada reload; base de todos os itens 3/6 |
| Bloquear dias futuros em toggleHabitForDate | Correcao (integralidade) | Alto | Baixo | P0 | Streak semanal e consistencia inflaveis; correcao de 2 linhas |
| Filtrar habitStatus no heatmap consolidado | Correcao (logica) | Medio | Baixo | P1 | Metrica consolidada enganosa com pausados/arquivados |
| Recompute de streak/semana na virada do dia | Correcao (cegueira temporal) | Medio | Baixo | P1 | Numeros congelados com app aberto a meia-noite |
| Consistencia semanal com meta efetiva (restDays) e denominador correto | Correcao (UI/logica) | Medio | Baixo | P1 | Barra "3 de 5 (43%)" contraditoria; confunde metas |
| recordActivity em pause/exclusao/reativar | Correcao (auditoria) | Baixo | Baixo | P2 | Trilha do modulo incompleta vs tasks |
| Edicao de habito | Funcionalidade | Alto | Medio | P2 | Padrao de mercado; evita recriacao com perda de historico |
| Exibir/usar meta quantitativa (checkins) | Funcionalidade | Medio | Medio | P2 | Fecha o dead schema A2 prometido |
| Lembretes/notificacoes de habito | Funcionalidade | Medio | Alto | P3 | Diferencial de mercado; exige infra de notificacao |
| Archived na UI | Funcionalidade | Baixo | Baixo | P3 | Filtro morto atualmente |
| weekStartsOn no modulo | Correcao (consistencia) | Baixo | Baixo | P3 | Preferencia existente ignorada |
| Acessibilidade (role/aria) | Qualidade | Medio | Medio | P3 | Sem leitura por screen reader |
| Titulo heatmap (18 semanas) | Correcao (UI) | Baixo | Trivial | P3 | Cosmetico |

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 4,5/10**

O nucleo do modulo (grade semanal, streak com folga e restDays na logica, heatmaps, filtros de status, vinculo com metas) funciona e os testes de streak refletem o comportamento real, mas o modulo e minado por tres falhas estruturais: (1) persistencia que dropa silenciosamente todos os campos opcionais — pausa, descansos, recorde e meta quantitativa nao sobrevivem a um reload; (2) integridade temporal ausente — dias futuros podem ser marcados e o streak nunca e recomputado na virada do dia; (3) features declaradas mas mortas — `checkins` e targetPerDay/unit existem no tipo e no modal sem nenhum efeito na UI ou na logica — o que o deixa no limite inferior do padrao de mercado (Habitica/TickTick/Streaks) em edicao, lembretes e acessibilidade.

### Conflitos documentais (subsecao final)

1. **Comentario vs comportamento — folga de streak:** docstring de streakUtils.ts:10-12 diz "uma folga de um dia, pra nao zerar so porque ainda nao passou o dia", mas o codigo aplica a folga de forma incondicional para TODO habito diario (linhas 95-106), sem configuracao por habito; nao e bug, mas a doc nao menciona que a folga vale sempre.
2. **Doc "meta quantitativa" vs realidade:** types.ts:96-102 e o rodape do modal (HabitsView.tsx:547, "8 copos/dia") prometem habito quantitativo; na pratica o toggle continua binario e o valor nunca e exibido (item 9). Documentacao (A2) nao corresponde ao codigo.
3. **Doc "Anual" vs 18 semanas:** HabitsView.tsx:382 rotula "Mapa de Consistência Anual" para um heatmap de 126 dias (~4,2 meses) (HabitHeatmap.tsx:20-31).
4. **Comment D3 em streakUtils.ts:114-121 vs comportamento:** o comentario diz "se o dia seguinte (o que acabamos de pular) é descanso", mas a condicao checa `isRestDay(currentCheck) || isRestDay(currentCheck + 1 dia)` — inclui tambem o dia atual; o comportamento (ignorar descansos nao marcados) esta correto e testado, mas a doc esta imprecisa.
5. **"Todos os Habitos" vs filtro:** titulo do heatmap consolidado (HabitsView.tsx:209) diz "Todos os Habitos" mesmo quando o filtro de status esta ativo nos cards (item 1) — conflito entre UI (filtro) e metrica (sem filtro).
6. **E11/backfill:** fase_10_2_habit_entries.sql:14-17 documenta que `habits.history` fica congelada, mas `core.repository.ts:196` ainda faz fallback `(Array.isArray(h.history) ? h.history : [])` e o upsert continua gravando `streak` sem recomputar no save — comportamento transicional nao documentado como tal.
7. **Informacao insuficiente:** nao ha schema SQL/documentacao que indique intencao de colunas para `best_streak`, `habit_status`, `rest_days`, `target_per_day`, `unit` ou `checkins` (grep nas migracoes: zero ocorrencias); sem isso, nao e possivel distinguir "feature planejada e nao concluida" de "schema abandonado" — registro como dead schema por ausencia total de uso.
