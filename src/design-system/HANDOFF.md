# Handoff — Design System (Organiza Hub)

Atualizado: 13/10/2026

## Estado verificado
- Tokens: 38 cores, mesmas chaves em claro e escuro; `tokens.json` em dia; `check-vars` = 0 em falta.
- Contraste: 144 verificações (inclui não-texto), todas passam nos dois temas.
- `find-legacy-classes`: 0 resíduos em 100 ficheiros.
- `index.ts` e exemplos compilam com `tsc --strict`.
- Landing e Notas já estão migradas. O handoff anterior (fases 7–9 em falta, 890 resíduos) estava desatualizado.

## Feito nesta sessão (acessibilidade, parcial)
- **Botões só-ícone: 20 corrigidos** com `aria-label` (fechar, remover, adicionar, enviar, voltar). Os 2 restantes detetados eram falsos positivos (têm texto `{s}` / `{c}`).
- **Campos sem rótulo: 59 corrigidos (sessão 1) + 31 (sessão 2)** com `aria-label` a partir do `label` visível ou do `placeholder` estático, em 25 ficheiros.
- Docs: `AUDIT.md` 39 → 38 cores; `DESIGN-SYSTEM.md` `ink-strong` escuro 16,40 → 16,68:1.

## Estado das tarefas
### 1. Campos sem rótulo — CONCLUÍDO (sessão 2)
Os 37 restantes foram tratados: 31 receberam `aria-label` (selects de vínculo, prioridades, categorias, checkboxes de notificações, textareas do chat, etc.) e 6 já estão dentro de um `<label>` com texto visível, portanto acessíveis (falsos positivos do scan): `GoalsView:819`, `TasksView:1215`, `NoteAttachmentsCard:106`, `BackupDataPanel:103` (input file), `BatchActionCard:64` (checkbox), `AISettingsPanel:71` (radio).
Resultado: 90 campos com `aria-label` no total; 0 não resolvidos no scan, exceto os 6 acima.

Nota: o scan é heurístico. Rever à mão se o idioma/redação dos rótulos agrada (ex.: "Assistente" vs "NEXO AI").

### 2. Âmbar em ícones e barras — CONCLUÍDO (sessão 3)
O "âmbar" a 2,71:1 era o `primary` (#c8853f) sobre o canvas; o `warning` claro também falhava (2,24:1).
- `warning` (claro): `#d19a1c` → `#aa7709` (3,49:1 canvas, 3,86:1 surface, 3,22:1 sunken; texto escuro `on-primary` sobre ele 4,60:1). `tokens.json` regenerado.
- `primary` mantém-se como fundo de botão (texto escuro por cima). Para não-texto sobre claro usa-se `primary-active` (#b4722e, 3,46:1 canvas): novo utilitário `.bg-primary-graphic`; `.stroke-primary` passou a usar `primary-active`.
- Migrados 8 pontos/indicadores `bg-primary` → `bg-primary-graphic` (ReviewView, Header, DailyTimeBlockView, DashboardView ×3, LandingView ×2).
- `check-contrast.mjs` ganhou 20 verificações de não-texto (≥3:1) + `on-primary → warning`: 144 verificações, 0 falhas.
- Bordas a 30–40% de opacidade são decorativas e ficam como estão.
- Em aberto: restantes `bg-primary` usados como fundo de indicador/barra fora desta lista (procurar `bg-primary` sem texto dentro); `DESIGN-SYSTEM.md` ainda não documenta `.bg-primary-graphic`.

### 3. `htmlFor`/`id` — CONCLUÍDO (sessão 5)
43 pares `htmlFor`/`id` (antes duplicados em `aria-label`) em AIReviewFlow, CalendarView, CreateSkillModal, GoalsView, HabitsView, ModelSelector, PlansViewComponent, PlansSection, SuggestedTaskEditorCard, AISettingsPanel, EmailNotificationsPanel, PasswordSettingsPanel, ProfileSettingsPanel, GuidedGoalWorkflow, AuthView. Verificado por script: todos os `htmlFor` têm exatamente um `id`. Os `id` são estáticos (`<componente>-<rótulo>`): se um destes formulários passar a renderizar-se mais de uma vez na mesma página, trocar por `useId()`. `Sidebar.tsx` tem ids duplicados que já existiam no original (não tocado).
`aria-label` fica onde não há texto visível (pesquisa, selects de ícone, botões só-ícone).

### 2b. Sweep `bg-primary` sem texto — CONCLUÍDO (sessão 5)
Migrados para `bg-primary-graphic`: DailyPlanningSection:332, DailyTimeBlockView:85, HabitHeatmap (legenda), HabitsView:179, Sidebar:172. Deixados: AuthView (sublinhado de foco), AIChatMessages (cursor `aria-hidden`) — decorativos. `DESIGN-SYSTEM.md` documenta agora `.bg-primary-graphic` e a regra de rótulos.

### 4. 90/90 — REAVALIADO (sessão 4)
`AUDIT.md` passou a **89/90**: só H2 desce para 1/2 (rótulos por `aria-label` em vez de `htmlFor`/`id`, sem teste com leitor de ecrã). H5 mantém 2/2 e ganhou evidência de não-texto. Contagem de verificações no AUDIT: 102 → 144. Voltar a 90/90 = tarefa 3 + teste NVDA/VoiceOver.

### 5. Pendente
1. **Teste com leitor de ecrã** — não executável pelo Claude. Roteiro pronto em `SCREEN-READER-TEST.md` (10 fluxos). Se passar sem falhas, H2 = 2/2 e `AUDIT.md` volta a 90/90.
2. `tsc` e `vitest` no projeto completo (nunca corridos nestas sessões; o zip só traz `src`).
3. Fases pendentes do plano de migração: retomar a partir do estado real do código.

## Como verificar
```
node src/design-system/scripts/check-contrast.mjs
node src/design-system/scripts/check-vars.mjs
node src/design-system/scripts/find-legacy-classes.mjs   # correr da raiz do projeto
npm run lint
```
