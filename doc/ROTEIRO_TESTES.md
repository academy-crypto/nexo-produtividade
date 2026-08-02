# Roteiro de Testes — Organiza Hub
## Implementações Fases 1-9 + Curto/Médio Prazo + Backend

**Data:** 1 de Agosto de 2026  
**Objetivo:** Verificar cada implementação e reportar o que funciona e o que não funciona.

---

## Como usar este roteiro

1. Abre a aplicação (`npm run dev`)
2. Para cada teste, executa a ação descrita
3. Marca ✅ se funcionou ou ❌ se não funcionou
4. No final, copia o checklist e envia

---

## Fase 1 — Metas

### Teste 1.1: Criar meta com modo Numérico
1. Vai a **Metas** → clica **Nova Meta**
2. Preenche o título
3. No bloco **"Modo de Progresso"**, seleciona **Numérico**
4. Preenche: Valor Atual = 10, Valor Alvo = 100, Unidade = "livros"
5. Clica **Criar Objetivo**
- [ ] A meta aparece com progresso 10%
- [ ] O tooltip mostra a decomposição do cálculo

### Teste 1.2: Editar meta e mudar para modo Manual
1. Clica no lápis (editar) numa meta existente
2. Muda o modo para **Manual**
3. Move o slider para 65%
4. Clica **Guardar Alterações**
- [ ] A meta mostra 65% de progresso

### Teste 1.3: Adicionar milestone após criação
1. Expande uma meta (clica no card)
2. Escreve um novo milestone no campo "Adicionar novo marco"
3. Clica **Adicionar**
- [ ] O milestone aparece na lista
- [ ] Podes marcar/desmarcar o milestone

---

## Fase 2 — Configurações

### Teste 2.1: "Plano Foco PRO" removido
1. Vai a **Configurações** → **Visão Geral**
- [ ] Não aparece "Plano Foco PRO" em lado nenhum

### Teste 2.2: Toggles consolidados
1. Vai a **Configurações** → secção **Preferências de Produtividade**
- [ ] Só existe 1 toggle (Lembrete de Hidratação)
- [ ] Existe texto explicativo a redirecionar para "Notificações por Email"

---

## Fase 3 — Automação

### Teste 3.1: Criar regra com ação Reagendar
1. Vai a **Automação** → **Nova regra**
2. Nome: "Adiar atrasadas"
3. Gatilho: Tarefa atrasada, 3 dias
4. Ação: **Reagendar (adiar)**
5. Clica **Criar regra**
- [ ] A regra aparece com descrição "reagendar para daqui a 3 dias"

### Teste 3.2: Editar regra existente
1. Clica no lápis (editar) numa regra
2. Muda os dias de 3 para 5
3. Clica **Guardar alterações**
- [ ] A regra mostra "5 dias" na descrição

### Teste 3.3: Templates no estado vazio
1. Apaga todas as regras
- [ ] Aparecem 3 templates clicáveis (Escalar esquecidas, Adiar +7d, Destravar presas)

---

## Fase 4 — Notas

### Teste 4.1: Markdown renderizado
1. Vai a **Notas** → cria ou seleciona uma nota
2. Escreve: `# Título\n\n**Negrito** e *itálico*\n\n- Item 1\n- Item 2`
3. Clica em **Pré-visualizar**
- [ ] O texto aparece formatado (título grande, negrito, itálico, lista com bullets)

### Teste 4.2: Filtro por categoria
1. Atribui uma categoria a uma nota (ex: "Trabalho")
2. Clica na aba de filtro "Trabalho"
- [ ] Só aparecem notas com categoria "Trabalho"

### Teste 4.3: IA — Extrair Tarefas
1. Escreve uma nota com texto que descreva tarefas (ex: "Preciso comprar pão, pagar a conta de luz, estudar para o exame")
2. Clica em **Extrair Tarefas**
- [ ] Aparece feedback "N tarefa(s) criada(s)!" ou mensagem de erro se não houver IA configurada

### Teste 4.4: IA — Resumir
1. Escreve uma nota longa
2. Clica em **Resumir**
- [ ] Aparece "Resumo adicionado!" ou mensagem de erro

---

## Fase 5 — Calendário

### Teste 5.1: Toggle Mês/Semana
1. Vai a **Calendário**
2. Clica em **Semana**
- [ ] Aparecem 7 células (Seg-Dom) com navegação por setas
3. Clica em **Mês**
- [ ] Volta à vista mensal

### Teste 5.2: Drag-and-drop
1. Na vista de semana, arrasta uma tarefa de um dia para outro
- [ ] A tarefa muda de data (dueDate atualizado)

### Teste 5.3: Eventos do Google Calendar
1. Se tens Google Calendar sincronizado, abre o Calendário
- [ ] Aparecem blocos cinza (opacidade 70%) com títulos de eventos do Google

### Teste 5.4: Workload honesto
1. Cria uma tarefa com Esforço Estimado = 120 minutos
2. Coloca-a num dia com outras tarefas sem estimativa
3. Se o dia ficar sobrecarregado, verifica o indicador
- [ ] O indicador mostra "2h" em vez de contagem de tarefas

---

## Fase 6 — Hábitos

### Teste 6.1: Criar hábito quantitativo
1. Vai a **Hábitos** → **Novo Hábito**
2. No bloco **Meta Quantitativa**, preenche: Meta/Dia = 8, Unidade = "copos"
3. Clica **Rastrear Hábito**
- [ ] O hábito aparece com a info "8 copos/dia"

### Teste 6.2: restDays (Sábado/Domingo)
1. No mesmo formulário, ativa os botões **S** e **D**
- [ ] Os botões ficam a cor de destaque (amber)

---

## Fase 7 — Perfil

### Teste 7.1: Timezone
1. Vai a **Configurações** → secção **Perfil**
2. Muda o fuso horário para "Europe/Lisboa"
- [ ] A mudança persiste (recarrega a página e continua)

### Teste 7.2: Início da semana
1. Muda "Início da Semana" para "Domingo"
- [ ] A mudança persiste

---

## Fase 8 — Histórico

### Teste 8.1: Paginação
1. Vai a **Histórico**
2. Se houver mais de 50 entradas, clica em **Carregar mais**
- [ ] Aparecem mais 50 entradas
3. Quando não houver mais, verifica
- [ ] Aparece "Fim do histórico"

---

## Fase 9 — Backup

### Teste 9.1: Importar por ficheiro
1. Vai a **Configurações** → **Backup e Portabilidade**
2. Clica em **Selecionar ficheiro JSON**
3. Seleciona um ficheiro .json de backup
- [ ] Aparece o nome do ficheiro com ✓ verde
- [ ] Aparece um preview do conteúdo
- [ ] Aparece um ConfirmDialog pedindo para digitar "IMPORTAR"

### Teste 9.2: Exportar backup v2
1. Clica em **Exportar Backup (JSON)**
2. Abre o ficheiro descarregado
- [ ] O JSON tem `schemaVersion: "2.0"`
- [ ] Inclui `automationRules`, `notificationPrefs`, `activityLog`, `attachments`, `preferences`

---

## Curto Prazo

### Teste CP#1: dueTime + estimateMinutes
1. Vai a **Tarefas** → **Nova Tarefa**
2. Preenche: Hora = "14:30", Esforço Estimado = 60
- [ ] Os campos aparecem no formulário
- [ ] Ao guardar, a tarefa tem os campos preenchidos

---

## Médio Prazo

### Teste MP#6: Carry-over na Revisão
1. Vai a **Revisão Semanal** → seleciona uma revisão salva
2. Na secção de pendências, clica em **Mover pendentes para próxima semana**
- [ ] As tarefas pendentes são reagendadas

### Teste MP#6b: Criar tarefa a partir do foco
1. Na mesma revisão, num foco sem vínculo (sem 🔗), clica em **Criar tarefa**
- [ ] Uma nova tarefa é criada com prioridade alta

### Teste #8: Undo para metas/hábitos/notas
1. Apaga uma meta
- [ ] Aparece um toast "Meta 'X' excluída" com botão **Desfazer**
2. Clica em **Desfazer** dentro de 5 segundos
- [ ] A meta volta a aparecer

---

## Backend

### Teste #3: Motor de automação no backend
1. Cria uma regra de automação ativa
2. Fecha a aplicação
3. No servidor, verifica os logs do scheduler
- [ ] Aparece `[scheduler] Automação + Digest diário ativos`
- [ ] Na janela horária configurada, aparece `[automation] Ciclo concluído: N mutações aplicadas`

### Teste #4: automation_runs (idempotência)
1. Verifica que a migration `fase_12_1_automation_runs.sql` foi executada
2. Após o motor correr, verifica a tabela `automation_runs`
- [ ] Existem entradas com (rule_id, task_id, run_date)
- [ ] Não há duplicados para o mesmo par no mesmo dia

---

## Checklist Final

Copia este checklist, marca cada item e envia:

### Metas
- [ ] Criar meta com modo Numérico
- [ ] Editar meta e mudar para modo Manual
- [ ] Adicionar milestone após criação

### Configurações
- [ ] "Plano Foco PRO" removido
- [ ] Toggles consolidados (só 1 toggle)

### Automação
- [ ] Criar regra com ação Reagendar
- [ ] Editar regra existente
- [ ] Templates no estado vazio

### Notas
- [ ] Markdown renderizado em leitura
- [ ] Filtro por categoria
- [ ] IA — Extrair Tarefas
- [ ] IA — Resumir

### Calendário
- [ ] Toggle Mês/Semana
- [ ] Drag-and-drop entre dias
- [ ] Eventos do Google Calendar visíveis
- [ ] Workload honesto (minutos vs contagem)

### Hábitos
- [ ] Criar hábito quantitativo (targetPerDay + unit)
- [ ] restDays (S/D) no formulário

### Perfil
- [ ] Timezone configurável
- [ ] Início da semana configurável

### Histórico
- [ ] Paginação (Carregar mais)
- [ ] "Fim do histórico" quando não há mais

### Backup
- [ ] Importar por ficheiro + ConfirmDialog
- [ ] Exportar backup v2 (schemaVersion 2.0)

### Tarefas
- [ ] dueTime + estimateMinutes no formulário

### Revisão
- [ ] Carry-over (mover pendentes)
- [ ] Criar tarefa a partir do foco

### Undo
- [ ] Undo para metas
- [ ] Undo para hábitos
- [ ] Undo para notas

### Backend
- [ ] Motor de automação no scheduler
- [ ] automation_runs sem duplicados

---

*Roteiro gerado em 1 de Agosto de 2026 — Organiza Hub*