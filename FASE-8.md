# Fase 8: módulo Notas a seguir o tema

Descompacta por cima do `src/` (já com as fases 0 a 7). Faz commit antes.

## Como foi feito
Os componentes de `notes/` já usavam variáveis (`--text-primary`, `--accent`, `--bg-elevated`...). Em vez de reescrever cada componente, o `.notes-shell` do `index.css` passou a ligar essas variáveis aos tokens do DS, por isso o módulo muda com o tema claro/escuro.

| Variável do módulo | Token do DS |
|---|---|
| `--bg-base` / `--bg-elevated` / `--surface` | `canvas` / `surface-sunken` / `surface` |
| `--text-primary` / `-secondary` / `-muted` | `ink` / `ink-muted` / `ink-soft` |
| `--accent` (fundos, bordas) | `primary` |
| `--accent-ink` (novo, para texto) | `primary-ink` |
| `--accent-soft` / `--accent-hover` | `primary-soft` / `primary-hover` |
| `--success` / `--info` / `--danger` (texto) | `success-ink` / `info-ink` / `error-ink` |
| `--border-subtle` / `--border-strong` | `border-soft` / `border-strong` |
| `--surface-container-*` | `surface-sunken`, `surface`, `surface-elevated` |

## Porquê `--accent-ink`
`--accent` era usado como fundo e como cor de texto. O âmbar sólido não passa AA como texto sobre superfície, então as 14 linhas com `color: 'var(--accent)'` passaram a `var(--accent-ink)`. Fundos e bordas ficam em `--accent`.

## Outras mudanças
- `rgba(99,102,241,…)` e `rgba(239,107,107,…)` fixos viraram `color-mix` com `--color-primary` e `--color-error`.
- `text-white` virou `text-on-primary` (os botões do módulo têm fundo âmbar).
- `hover:bg-white/5` e `/10` viraram `hover-bg-sunken`; hovers vermelhos viraram `hover-bg-error-soft` e `hover-text-error`.
- Pontos de estado do `SaveStatusBadge`: `bg-warning`, `bg-success`, `bg-error`, `bg-border-strong`.
- Fontes: `font-syne` e `'Syne'`/`'DM Sans'` viraram `font-display`/`font-body`/variáveis do DS. Os `!important` dos títulos saíram.
- Tamanhos abaixo de 12px (classes `text-[Npx]`, `fontSize` inline e `font-size` no CSS do módulo) foram para 12px.

## Verificado (sem abrir no browser)
- Contraste dos pares novos, calculado nos dois temas: o pior é `ink-soft` sobre `surface-sunken`, 4,9:1 no claro. Todos passam AA.
- `check-vars`: 112, 0 em falta. `check-contrast`: 102, 0 falhas. `tsc`: 101 erros, iguais ao original.
- `find-legacy-classes` em todo `src/components`, incluindo `notes/`: só 3 resíduos, em AssistantChatView, AssistantConnectionsView e SettingsView.

## Rever a olho
1. `/notes` em claro e escuro: lista, editor, cartões laterais, toolbar.
2. Preview de markdown (`MarkdownPreview`): tabelas, código, citações.
3. Os 12px mínimos apertam a lista de notas e os chips; o `NoteListItem` e o `NotesFilters` são os suspeitos.
4. Depois disto, apaga o bloco deprecado `.btn-shine` do `index.css`, se já nada o usa.
