# Handoff: migração para o Design System v2.0.0

Data: 13 de outubro de 2026 · Projeto: Organiza Hub · Estado: **fases 0 a 5 feitas, fase 6 parcial, 7 a 9 por fazer** (segunda entrega)

Este zip traz só os ficheiros novos e os que mudaram. Descompacta por cima do teu `src/` (a raiz do zip tem `src/`, `tools/` e este ficheiro).

> **Não foi testado a correr.** Não tinha `package.json` nem `node_modules` no zip, então não rodei o Vite, nem o `tsc` completo, nem abri o app. O que foi verificado: contraste por script, todos os `.ts/.tsx` passam o parser do TypeScript sem erro de sintaxe, e o `index.css` compila com Tailwind v4.3 (as classes novas, incluindo as arbitrárias com opacidade, são geradas). A validação visual é a primeira coisa a fazer (ver Fase 9).

---

## 1. O que descobri antes de começar

O zip só trazia os quatro `.md` do design system. **Não existiam** `tokens.css`, `base.css`, `components.css`, `utilities.css`, `fonts.css`, `index.ts` nem os scripts. O `index.css` ainda importava os ficheiros da v1 (que também não vieram).

Por isso a Fase 0 foi escrever esses ficheiros a partir do `DESIGN-SYSTEM.md`. Os valores que o doc dava (âmbar `#c8853f`, creme `#f6f1e8`, `on-primary`, `primary-ink`, foco, etc.) usei tal e qual. Os que o doc não dava (superfícies, bordas, semânticas, sombras) escolhi e validei pelo script de contraste. Se tens os ficheiros originais da v2 no teu projeto, **compara antes de sobrescrever**: os teus ganham, e basta rodar o `check-contrast` para ver se algo do meu código depende de um token que não existe lá.

Consequência: os números da tabela de contraste do `DESIGN-SYSTEM.md` não batiam com os meus tokens. Atualizei a tabela com os valores reais (e "122 verificações" virou 102, que é o que o script faz agora). O `AUDIT.md` continua a afirmar 90/90; **não reavaliei a rubrica**, só corrigi o número de verificações e o contraste mínimo do escuro.

---

## 2. Progresso por fase

| Fase | O quê | Estado |
|---|---|---|
| 0 | Fundação: CSS do DS, scripts, `index.css` | ✅ feita |
| 1 | Cores em todos os componentes (codemod) | ✅ feita, exceto Landing, Termos, Privacidade e `notes/` |
| 2 | Componentes base à mão + botões primários | ✅ feita |
| 3 | Restantes botões | 🟡 feita nos que têm texto; faltam os 224 só-ícone e cartões clicáveis |
| 4 | Formulários | 🟡 128 campos migrados; faltam rótulos (ver `reports/`) |
| 5 | Tipografia | 🟡 fontes e mínimo de 12px feitos; escala `text-display-*` não aplicada |
| 6 | Badges, alertas, tabelas, diálogos, toasts | 🟡 só badges (17) |
| 7 | Landing, Termos e Privacidade (tema escuro fixo) | ⬜ |
| 8 | Módulo Notas (`notes-shell`) | ⬜ |
| 9 | QA, limpeza dos aliases da v1, CI | ⬜ |

### Fase 0: fundação (feita)

Novos em `src/design-system/`: `tokens.css` (38 cores hex por tema, mais overlay, tipografia fluida, espaço, raios, sombras, movimento, z-index, alvos de 44px em toque), `base.css`, `components.css`, `utilities.css`, `fonts.css`, `tokens.json` (gerado) e `scripts/` com `check-contrast`, `check-vars`, `find-legacy-classes` e `build-tokens-json`.

`src/index.css` foi alterado:
- imports na ordem do guia (fontes, Tailwind, tokens, base, components, utilities);
- removido o `.transition* { ... !important }` global da v1 (contradizia o movimento reduzido);
- `.ai-glass`, `.ai-glow*`, `.ai-ambient` deixaram de ser violeta/azul-ardósia e passam a usar `--color-primary` e as superfícies do tema;
- `.btn-shine` e `.btn-primary-shine` agora usam o âmbar do DS. **Só dentro de `.landing-page` mantêm o gradiente índigo** até a Fase 7;
- `--ease` e `--transition-fast` saíram do `@theme` (colidiam com os tokens do DS); `font-syne`/`font-dmsans` ficam como aliases até a Fase 5; a fonte Inter saiu da pilha.

Verificado: `node src/design-system/scripts/check-contrast.mjs` dá 102 verificações, 0 falhas. `check-vars.mjs` dá 0 em falta.

### Fase 1: cores (feita)

Codemod em `tools/codemod-colors.mjs` (78 ficheiros alterados), aplicado em `components/`, `App.tsx` e `hooks/useCommandPalette.tsx`; `constants/aiProviders.ts` foi à mão.

- 3370 classes de cor trocadas por tokens (`bg-white dark:bg-zinc-900` virou `bg-surface`, `text-zinc-500 dark:text-zinc-400` virou `text-ink-muted`, `bg-indigo-600` virou `bg-primary`, `text-emerald-600` virou `text-success`, e por aí fora).
- 2416 prefixos `dark:` de cor apagados, porque o token já muda com o tema.
- 202 `focus:outline-none` / `focus:ring-*` soltos e 94 `focus:ring-<cor>`, `focus:border-<cor>` e `selection:*` removidos (o anel de foco e a seleção vêm do `base.css`).
- Hex arbitrários (`bg-[#F8F9FA]`, `text-[#e2e2e8]`, etc.) mapeados para tokens.
- Onde não há classe do DS (hover/focus/opacidade), o codemod gerou a forma arbitrária do Tailwind com variável: `border-[color:var(--color-primary)]/30`, `from-[var(--color-primary)]`. São **258 ocorrências**. Funcionam, mas na Fase 9 convém decidir se viram utilitários nomeados.
- Resíduos medidos pelo `find-legacy-classes`: antes, 9367 no total (8480 fora das áreas excluídas); agora 890 no total, dos quais 773 são a Landing, 88 Termos/Privacidade, 26 `notes/`, e **3** no resto (duas linhas de `prose-*`/sombra que são legítimas).

Para rever (o codemod apagou porque não achou par claro): `DashboardView.tsx:814` (a classe original tinha um typo, `zinc-505`) e `planning/DailyPlanningSection.tsx:611`.

### Fase 2: componentes base (parcial)

Feito à mão:
- `Card.tsx`: usa `bg-surface border-default radius-md elev-xs`. **Não usei `.card`** porque ele traz padding e os chamadores já passam o deles, o que duplicaria espaçamento.
- `EmptyState.tsx`: `.empty-state`, `.empty-state-title`, `btn btn-md btn-primary`, ícone `aria-hidden`.
- `ConfirmDialog.tsx`: `btn btn-sm btn-ghost` / `btn-danger` / `btn-primary`, campo com `label` + `htmlFor`, `aria-describedby`. A lógica (focus trap, Esc, type-to-confirm) ficou igual. Corrigi um bug que o codemod criou: o botão de confirmar "normal" ficou com texto `on-error`.
- `ToastUndo.tsx`: sai do estilo invertido (fundo escuro fixo) para superfície elevada, botões `btn-ghost`, botão de fechar com `aria-label`.
- Hero do `DashboardView`, painéis do `planning/DailyPlanningSection`, caixa de IA do `ReviewView`: eram blocos escuros fixos com texto branco. Passaram a `bg-primary-soft`/`bg-primary-softer` com texto `ink`.
- Gradientes de botões de IA (`AIAssistant`, `AIChatComposer`, `AIHomeComposer`, `AuthView`, `AssistantChatView`, `AIChatMessages`) achatados para `bg-primary`: dois tons iguais de âmbar não faziam gradiente e texto branco sobre âmbar não passa AA.

Feito por codemod (`tools/codemod-buttons.mjs`): **33 botões primários** (`<button>` com `bg-primary` + `text-on-primary`) viraram `btn btn-sm|md btn-primary` mais utilitários de layout (`w-full`, `shrink-0`, margens). Lista completa na saída do script.

Falta nesta fase: `Tooltip.tsx` (já está em tokens, falta usar `.tooltip-content` se quiseres), `ConnectivityBadge`, `Header`, `Sidebar`, `CommandPalette`. Estes estão com as cores certas mas ainda com classes soltas.

---

## 3. O que falta, fase a fase

### Fase 3: restantes botões (parcial)
Feito com `tools/codemod-buttons-2.mjs`: 32 botões com texto passaram a `btn btn-sm|md btn-secondary|ghost|primary` (inclui todos os `btn-shine` fora da Landing e de `notes/`). Total agora: 74 `className="btn …"`.

Falta:
- ~224 `<button>` (de 302 fora das áreas excluídas) são só-ícone, itens de lista/menu, abas, chips e cartões clicáveis. O codemod deixou-os de propósito. Só-ícone: `btn btn-sm btn-ghost btn-icon` **com `aria-label`**. Cartões clicáveis: `card card-interactive`. Abas: `.tabs` / `.tab` com `role="tab"`.
- Chips semânticos (verde/amarelo/azul suaves com texto) ficaram como estão.
- `btn-shine` só resta em `notes/` e na Landing. Quando essas duas fases fecharem, apagar o bloco deprecado do `index.css`.
- O raio dos botões passou de 12px para 8px (`radius-sm`).

### Fase 4: formulários (parcial)
Feito com `tools/codemod-forms.mjs`: 55 `input`, 48 `select`, 15 `textarea`, 8 `checkbox`, 1 `radio` com `className` em string simples. O `select` estreito do vínculo de tarefa (`w-9`, só emoji) recebeu `px-1 bg-none` para a seta não cortar o texto.

Falta:
- 8 campos com `className` em template literal ou condicional ficaram de fora.
- **Rótulos.** O DS pede `.field` + `.label` + `htmlFor`/`id` + `help-text`/`field-error` com `aria-describedby` e `aria-invalid`. Isto não se automatiza. `reports/campos-sem-rotulo-nem-id.txt` lista 77 campos sem `aria-label` nem `id` perto, por ficheiro e linha. Prioridade: `GoalsView`, `CalendarView`, `planning/DailyPlanningSection`, `TasksView`, `HabitsView`, `QuickCaptureModal`, `CreateSkillModal`, `CreateAgentForm`, `ProviderApiKeyModal`, `settings/*`, `AuthView`.
- Os campos agora têm 40px de altura (44px em toque) e texto de 14px. Os formulários densos (planejamento, calendário) vão ficar mais altos.

### Fase 5: tipografia (parcial)
Feito: `font-syne`/`font-dmsans` viraram `font-display`/`font-body` fora de Landing e `notes/`. Todos os tamanhos abaixo de 12px (`text-[7px]` a `text-[11px]`, 376 ocorrências, a maioria `text-[10px]` e `text-[9px]`) viraram `text-micro` (12px), que é o mínimo do DS.

**Este é o maior risco visual da segunda entrega.** Chips, badges e legendas crescem até 40%. Se algum layout partir (largura fixa, `truncate`, grelhas apertadas), é aqui. Se for demais, reverte só esta passagem e decide caso a caso.

Falta: usar a escala fluida (`text-display-*`, `text-body*`) nos títulos. Mantive os títulos como estavam (`text-xl font-display font-bold`) porque `text-display-xl` (34 a 48px) é grande para cabeçalhos de página de app. Decide qual nível usar para cada tipo de título e aplica. Números de KPI e tabelas: `num-tabular`. Os aliases `font-syne`/`font-dmsans` ficam no `index.css` até Landing e Notas fecharem.

### Fase 6: badges, alertas, tabelas, diálogos, toasts (parcial)
Feito: 17 badges (`<span>` com fundo suave e texto da mesma cor) viraram `badge badge-<papel>` (`tools/codemod-badges.mjs`).

Falta:
- Mais chips e badges com padrões diferentes (template literal, `div`).
- Alertas: `alert alert-<papel>` com `role="alert"` (erro/aviso) ou `role="status"`. Não há `.alert` no código ainda.
- Diálogos feitos à mão (`fixed inset-0`): `ProviderApiKeyModal`, `ActionReviewDrawer`, `PlansViewComponent`, `planning/PlansSection`, `QuickCaptureModal`, `AssistantSidebar`, `CommandPalette`, `TasksView`, `CreateSkillModal`, `Sidebar`, `HabitsView`, `GoalsView`, `AIAssistant`. Têm focus trap próprio (`useFocusTrap`). Migrar para `<dialog className="modal">` com `showModal()` mexe em comportamento, por isso não automatizei. Alguns são drawers ou menus e não devem virar `<dialog>`.
- Não há `<table>` no código. Nada a fazer em `.table-wrap`.

### Fase 7: Landing, Termos e Privacidade
- `LandingView.tsx` (773 resíduos) usa `.landing-page` com variáveis próprias em `index.css` e paleta índigo/escura. `TermsOfServicePage` e `PrivacyPolicyPage` têm fundo `#07070d` fixo.
- Decisão a tomar contigo: manter o look escuro de marketing (e só trocar índigo por âmbar) ou passar para os tokens e seguir o tema. O codemod serve para a segunda opção, mas **não rodei** porque são regiões de tema fixo e o resultado automático inverte o contraste.
- No fim, remover o override `.landing-page .btn-shine` do `index.css`.

### Fase 8: módulo Notas
- `.notes-shell` tem os seus próprios tokens escuros (`--bg-base`, `--accent: #6366f1`, etc.) e classes `.notes-*`. Os componentes em `notes/` quase não têm cores Tailwind, a mudança está no CSS. Mapear `--accent` para `--color-primary` e as camadas `surface-container-*` para as superfícies do DS.
- Deixei `notes/` **sem alterações** de propósito: aplicar tokens que seguem o tema dentro de um contentor escuro fixo dá texto escuro sobre fundo escuro no tema claro.

### Fase 9: QA e fecho
1. `npm run build` e `tsc --noEmit` (eu não consegui).
2. Passar o checklist do `MIGRATION-GUIDE.md` §9 em cada rota: `/`, `/dashboard`, `/tasks`, `/goals`, `/habits`, `/planning`, `/notes`, `/calendar`, `/settings`. Claro e escuro, 375/768/1024px.
3. Pontos onde eu apostaria que aparecem problemas (ver secção 4).
4. Script anti-flash do tema no `index.html` (o app já alterna `.dark` no `<html>` em `App.tsx` e `Header.tsx`, o que é compatível com os tokens; falta o script do guia para evitar o flash).
5. Escrever `index.ts` (helpers `buttonClass`, `badgeClass`, `setTheme`, etc.), `examples/` e `CHANGELOG.md`: o `README.md` lista estes ficheiros mas **não vieram no zip e eu não os criei**.
6. `check-contrast` e `find-legacy-classes` no CI.
7. Cores inline fora de classes: troquei as de `AuthView` (fundo em âmbar), `AssistantHome`, `HabitsView`, `GoalsView` e o gradiente do gráfico do `DashboardView` por `var(--color-*)`. Ficam só os hex do logótipo da Google no `AuthView` (marca, não mexer). O `stopColor="var(...)"` do SVG funciona nos navegadores atuais, confirma no Dashboard.

---

## 4. Decisões e riscos para olhares primeiro

1. **Regra do codemod**: quando uma linha tem o par claro e o escuro (`bg-zinc-50 dark:bg-zinc-950`), **manda o claro**; o escuro é só apagado. Se o claro era um acaso e o escuro era a intenção, o resultado fica diferente do que tinhas. Os suspeitos são superfícies em 3 níveis (página, cartão, cartão dentro de cartão), porque `zinc-50/100` viraram todos `surface-sunken`.
2. **Texto sobre cor sólida**: `text-white` sobre `bg-primary` virou `text-on-primary` (escuro), por causa do contraste. Sobre `bg-success/warning/info` sólido virou fundo suave + texto `-ink`, porque o DS não tem `on-success`. Vais ver botões e chips verdes/azuis mais "lavados".
3. **Texto cinza claro** (`zinc-400`, `zinc-300`) virou `ink-soft` (4,9:1) em vez de ficar apagado. Hierarquia visual mais forte, é a correção de contraste do DS.
4. **Blocos escuros fixos** (heros, painéis de IA) foram para tema normal à mão nos três sítios que achei. Pode haver outros que o codemod não apanhou e ficaram com texto escuro sobre fundo suave que parece estranho. Procurar por `bg-primary-soft` ou `bg-surface` com filhos `text-ink-soft`.
5. **`bg-primary` define também a cor do texto** (`on-primary`). Útil nos botões, inofensivo em bolinhas e barras.
6. **`hover:bg-white/5`** e similares (opacidade ≤ 30%) ficaram como estavam, são realces sobre fundo escuro. Em `notes/` está certo; fora dele, se algum aparecer, rever.
7. `Card` não tem padding próprio (ver Fase 2). `.card` continua disponível para o resto.
8. **Texto mínimo de 12px** (Fase 5): é a mudança que mais altera densidade. Ver acima.
9. **Campos e botões mais altos** (min-height de 40px, 44px em toque): onde havia controles de 28 a 32px, o espaço vertical cresce.

---

## 5. Como continuar

```bash
# medir (deve baixar fase a fase)
node src/design-system/scripts/find-legacy-classes.mjs src/components --files \
  --skip=LandingView.tsx,TermsOfServicePage.tsx,PrivacyPolicyPage.tsx,notes/

# validar o DS depois de mexer em tokens
node src/design-system/scripts/check-contrast.mjs
node src/design-system/scripts/check-vars.mjs
node src/design-system/scripts/build-tokens-json.mjs
```

`tools/codemod-colors.mjs <dir> <relatorio.json> [--skip=a,b]`, `codemod-buttons.mjs`, `codemod-buttons-2.mjs`, `codemod-forms.mjs <dir> <relatorio.json>` e `codemod-badges.mjs <dir>` são os codemods que usei (Node 18+, sem dependências). Rodam em ficheiros já versionados: **faz commit antes**. O de cores é idempotente (testei: a segunda passagem não altera nada), mas não o uses em regiões de tema fixo.

Sugestão de commits: um por fase (`feat(ds): fase 0 fundação`, `refactor(ds): fase 1 cores`, …), para a revisão visual poder ser feita por fase e qualquer regressão ter um `git revert` limpo.

---

## 6. Ficheiros neste zip

- **Novos:** `src/design-system/{tokens,base,components,utilities,fonts}.css`, `tokens.json`, `scripts/*.mjs` (4), `tools/*.mjs` (5 codemods), `reports/` (rótulos em falta e relatório do codemod de cores), este handoff.
- **Alterados:** `src/index.css`, `src/design-system/DESIGN-SYSTEM.md` e `AUDIT.md` (números), `src/App.tsx`, `src/constants/aiProviders.ts`, `src/hooks/useCommandPalette.tsx` e os componentes listados por `git diff --stat` depois de descompactar (quase todos só com mudanças de `className`).
- **Não tocados:** `LandingView`, `TermsOfServicePage`, `PrivacyPolicyPage`, tudo em `components/notes/`, `data/`, `services/`, `utils/`, `types.ts` e os restantes `hooks/`.
