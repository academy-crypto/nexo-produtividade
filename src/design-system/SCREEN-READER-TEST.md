# Roteiro de teste com leitor de ecrã

Objetivo: confirmar H2 do `AUDIT.md` (rótulos e semântica) em leitor de ecrã real. Não foi executado: precisa de uma pessoa com NVDA, VoiceOver ou TalkBack. Registe o resultado no fim.

**Ferramentas:** NVDA (Windows + Firefox/Chrome, gratuito), VoiceOver (macOS Safari: Cmd+F5; iOS: Definições › Acessibilidade), TalkBack (Android). Teste pelo menos um desktop e um telemóvel, nos temas claro e escuro.

**Como ouvir:** navegue só com Tab / Shift+Tab (desktop) ou deslizar (telemóvel). Em cada controlo deve ouvir **nome + tipo + estado** (ex.: "Título do Plano, caixa de edição, obrigatório").

## Fluxos e o que deve ouvir
| # | Fluxo | Verificar |
|---|---|---|
| 1 | Login (`AuthView`) | "E-mail" e "Palavra-passe" anunciados; botão mostrar/ocultar com nome |
| 2 | Captura rápida (`QuickCaptureModal`) | campo da tarefa, "Prioridade", "Categoria"; foco preso no diálogo; Esc fecha |
| 3 | Nova meta (`GoalsView`) | cada campo com o seu rótulo (Estado da Meta, Valor Atual, Valor Alvo, Unidade, Progresso Manual); botão "Fechar" |
| 4 | Novo plano (`PlansSection` / `PlansViewComponent`) | 8 campos com rótulo; "Adicionar marco" e "Remover marco" |
| 5 | Calendário (`CalendarView`) | 3 prioridades, cada selects "Vincular … a uma tarefa"; "Categoria da tarefa rápida" |
| 6 | Revisão (`ReviewView`) | 3 focos + selects de vínculo; "Cancelar nova revisão" |
| 7 | Tarefas (`TasksView`) | subtarefas: checkbox anuncia o título; "Remover subtarefa", "Remover nota ligada" |
| 8 | Notas | pesquisa, ordenação, filtro de vínculo, categoria, tarefa/meta vinculada |
| 9 | Definições | perfil, palavra-passe, os 4 interruptores de email, hidratação |
| 10 | Chat IA | caixa de mensagem anunciada; botão "Enviar mensagem"; "Fechar assistente" |

## Critérios de falha
- Controlo anunciado só como "botão", "caixa de edição" ou "lista" sem nome.
- Nome repetido duas vezes (rótulo visível + `aria-label` a dizer o mesmo).
- Estado não anunciado (selecionado, marcado, obrigatório, inválido).
- Foco que sai de um diálogo aberto ou não regressa ao botão que o abriu.
- Pontos/barras informativos sem equivalente em texto.

## Resultado (preencher)
Data: ___  Leitor/SO/navegador: ___  Falhas: ___  Por corrigir: ___
Se não houver falhas nos 10 fluxos, o H2 pode voltar a 2/2 e o total a 90/90.
