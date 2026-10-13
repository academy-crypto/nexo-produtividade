# Guia de Migração — Design System v2.0.0

**Tempo estimado:** 3–4 horas para o app (mais 20 min se já aplicou a v1).
**Resultado:** cores, tipografia e componentes vindos dos tokens; tema claro/escuro automático; acessibilidade AA.

---

## Antes de começar

- [ ] `git commit -am "Snapshot antes da migração"` e trabalhar numa branch (`design-system-v2`)
- [ ] App a correr em local
- [ ] Node 18+ (para os scripts)
- [ ] Saber se o projeto usa **Tailwind v4** (`@import "tailwindcss"` no CSS). Este guia assume que sim; sem Tailwind, ignore as notas marcadas "Tailwind".

Medir o ponto de partida:

```bash
node src/design-system/scripts/find-legacy-classes.mjs src/components
```

Anote o total. Ao fim da migração deve ser **0**.

---

## Se já aplicou a v1: o que mudou (leia isto primeiro)

A v2 corrige dois problemas da v1 que afetavam **o app inteiro**:

1. **A v1 alterava o Tailwind sem avisar.** Os tokens `--radius-*`, `--shadow-*`, `--text-*`, `--leading-*`, `--tracking-*` e `--font-weight-*` têm o mesmo nome que as variáveis de tema do Tailwind v4; e as utilitárias `rounded-*`, `shadow-*`, `font-bold`, `transition-all`, `aspect-video` eram redefinidas. Resultado: `rounded-lg`, `text-sm`, etc. mudavam de valor em ecrãs que não eram do design system.
2. **A v1 falhava contraste AA** (botão primário 3,05:1, badges, placeholders, bordas de inputs, foco).

### Renomeações obrigatórias

| v1 | v2 |
|---|---|
| `var(--radius-sm|md|lg|xl|full)` | `var(--ds-radius-…)` |
| `var(--shadow-xs…xl)` | `var(--ds-shadow-…)` |
| `var(--text-…)` (inclui `display-*`) | `var(--ds-text-…)` |
| `var(--leading-…)`, `--tracking-…`, `--font-weight-…` | `var(--ds-leading-…)`, `--ds-tracking-…`, `--ds-font-weight-…` |
| `var(--font-display|body|mono)` | `var(--ds-font-display|body|mono)` |
| classe `rounded-sm|md|lg|xl|full` (do DS) | `radius-sm|md|lg|xl|full` |
| classe `shadow-xs…xl`, `shadow-none` (do DS) | `elev-xs…xl`, `elev-none` |
| `font-normal|medium|semibold|bold|extrabold` (do DS) | `weight-normal|medium|semibold|bold|extrabold` |
| `font-mono` (do DS) | `font-code` |
| `transition-fast|base|slow|colors|all` (do DS) | `motion-fast|base|slow|colors|all` |
| `aspect-square|video|golden` (do DS) | `ratio-square|video|golden` |
| `.disabled` | `.is-disabled` |

> **Cuidado com substituições cegas.** Na v1, um `rounded-md` no seu código renderizava com o raio do design system (12px). Na v2, `rounded-md` é do Tailwind (6px). Se queria o raio do sistema, troque por `radius-md`; se era uma classe Tailwind legítima, deixe como está. Rever ficheiro a ficheiro, não com `sed` global.

### Mudanças de comportamento

| Item | v1 | v2 |
|---|---|---|
| Texto do botão primário | branco (3,05:1) | `on-primary`, escuro (5,91:1) |
| `.text-primary`, `.text-success`, `.text-warning`, `.text-error`, `.text-info` | cor base | variante `-ink` (AA) |
| Badges | maiúsculas | frase; `badge-caps` para maiúsculas |
| `.input` | borda 1,18:1; sem anel de foco real | borda ≥ 3:1; anel de foco visível |
| `.card-hover` | sempre levantava | continua (alias), mas prefira `card-interactive` em `<a>`/`<button>` |
| `.btn:disabled` | `pointer-events: none` | cursor `not-allowed` |
| Alturas de botão | fixas 32/40/48 | `min-height`; 44px em ecrãs de toque |
| CSS | sem camadas | `@layer base/components/utilities` |

### API TypeScript

| v1 | v2 |
|---|---|
| `getVariantClass(v)` (misturava botão e badge: `primary` devolvia sempre `btn-primary`) | `buttonClass({variant,size})`, `badgeClass(variant)`, `alertClass(variant)` |
| `getSizeClass(size, comp)` | incluído em `buttonClass` / `avatarClass` |
| `useDarkMode()` (não era um hook, não reagia a mudanças) | `getResolvedTheme()` + `subscribeTheme` + `setTheme()` |
| `getTokenColor(token, isDark)` | `readToken(name)` (lê o tema ativo) / `colorVar(name)` |
| `tokens.colors.primary` = hex fixo | `tokens.colors.primary` = `var(--color-primary)` (muda com o tema) |
| `<Card hover>` | `<Card interactive>` |
| `<Input>` sem rótulo | `<Input label="…">` (obrigatório) |

---

## Passo 1 — Instalação (15 min)

1. Copiar a pasta para `src/design-system/` (substituir a v1 se existir).
2. Atualizar `src/index.css`:

```css
@import "./design-system/fonts.css";
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

@import "./design-system/tokens.css";
@import "./design-system/base.css";
@import "./design-system/components.css";
@import "./design-system/utilities.css";
```

3. Opcional mas recomendado: o script anti-flash do tema no `<head>` ([DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md#tema-claro-e-escuro)).
4. Verificar no console do navegador:

```js
getComputedStyle(document.documentElement).getPropertyValue('--color-primary')
// "#c8853f"
```

5. Correr `node src/design-system/scripts/check-contrast.mjs`. Deve terminar com "Todos os pares passam WCAG 2.2 AA."

---

## Passo 2 — Cores (1 h)

| Antes (Tailwind) | Depois (design system) |
|---|---|
| `bg-indigo-600` | `bg-primary` (já traz o texto escuro correto) |
| `bg-indigo-500` / `hover:bg-indigo-*` | `btn btn-primary` (o hover vem do componente) |
| `text-indigo-600 dark:text-indigo-400` | `text-primary` |
| `bg-zinc-50 dark:bg-zinc-950` | `bg-canvas` |
| `bg-white dark:bg-zinc-900` | `bg-surface` |
| `bg-white dark:bg-zinc-900` em modais/menus | `bg-surface-elevated` |
| `text-zinc-900 dark:text-white` | `text-ink` (ou `text-ink-strong` em títulos) |
| `text-zinc-600 dark:text-zinc-400` | `text-ink-muted` |
| `text-zinc-400` (dicas, placeholders) | `text-ink-soft` |
| `border-zinc-200 dark:border-zinc-800` | `border-default` |
| `border-zinc-300` em inputs | já vem de `.input` (`border-input`) |
| `text-red-600`, `text-green-600`, … | `text-error`, `text-success`, `text-warning`, `text-info` |

**Regra de ouro:** com os tokens, o tema muda sozinho. **Apague os `dark:` de cores**, não os traduza.

Substituições com `sed` só em ficheiros que já reviu, numa branch e uma regra de cada vez:

```bash
find src/components -name "*.tsx" -exec sed -i 's/bg-indigo-600 hover:bg-indigo-700/bg-primary hover-bg-primary/g' {} \;
find src/components -name "*.tsx" -exec sed -i 's/text-indigo-600 dark:text-indigo-400/text-primary/g' {} \;
find src/components -name "*.tsx" -exec sed -i 's/bg-white dark:bg-zinc-900/bg-surface/g' {} \;
```

Depois de cada regra: rever o diff, abrir no navegador, `git commit`.

**Ficheiros prioritários** (números de linha da v1; podem ter mudado): `LandingView.tsx` (116, 120, 154, 175, 181, 194) · `Header.tsx` (743) · `DashboardView.tsx` (497, 507, 538…) · `Card.tsx` (12) · `AuthView.tsx` (96).

---

## Passo 3 — Botões

```tsx
// ANTES
<button className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg border border-indigo-500/30 hover:bg-indigo-500">
  Começar agora
</button>

// DEPOIS
<button type="button" className="btn btn-md btn-primary">Começar agora</button>
```

```tsx
// Secundário / textual
<button type="button" className="btn btn-sm btn-ghost">Entrar</button>

// Com ícone
<button type="button" className="btn btn-md btn-primary">
  <Plus className="icon-md" aria-hidden="true" /> Adicionar
</button>

// Só ícone — aria-label obrigatório
<button type="button" className="btn btn-md btn-ghost btn-icon" aria-label="Fechar">
  <X className="icon-md" aria-hidden="true" />
</button>
```

Ficheiros: `LandingView.tsx` (154, 194, 200) · `EmptyState.tsx` (31) · `GoalsView.tsx` (644, 740).

---

## Passo 4 — Cartões

```tsx
// ANTES (Card.tsx)
const base = "bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-xs transition-shadow";
// DEPOIS
const base = "card";
```

- Cartão clicável: `<a className="card card-interactive" href=…>` ou `<button className="card card-interactive">`.
- Modal/menu: `card card-elevated radius-lg`, ou melhor, `<dialog className="modal">`.

**Migrar primeiro `Card.tsx`**: é a base dos outros. Depois `DashboardView.tsx` e `GoalsView.tsx`.

---

## Passo 5 — Tipografia

```tsx
// ANTES
<h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold font-syne leading-[1.08] tracking-tight text-zinc-900 dark:text-zinc-50">
// DEPOIS (o tamanho já é fluido: sem sm:/md:/lg:)
<h1 className="text-display-2xl">
```

| Antes | Depois |
|---|---|
| `text-lg font-bold text-zinc-900` | `text-display-sm` |
| `text-base sm:text-lg text-zinc-600` | `text-body-lg text-ink-muted` |
| `text-sm text-zinc-500` | `text-body-sm text-ink-muted` |
| `text-xs text-zinc-400` | `text-caption` |
| números em tabelas/KPIs | acrescentar `num-tabular` |

Os títulos `text-display-*` já têm a cor `ink-strong`. Ficheiros: `LandingView.tsx` (hero) · `DashboardView.tsx` · `Header.tsx`.

---

## Passo 6 — Formulários

```tsx
// ANTES
<input className="w-full px-2.5 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500" />

// DEPOIS — com rótulo, ajuda e erro ligados
<div className="field">
  <label className="label" htmlFor="titulo">Título</label>
  <input id="titulo" className="input" aria-describedby="titulo-ajuda" />
  <p id="titulo-ajuda" className="help-text">Seja claro e objetivo.</p>
</div>
```

- Erro: `aria-invalid="true"` + `<p className="field-error">` (nunca só a borda vermelha).
- `<select className="select">`, `<textarea className="textarea">`.
- Checkbox/radio/switch: `<label className="choice"><input className="checkbox" type="checkbox"/> …</label>`.
- Substituir `focus:outline-none focus:ring-*`: o foco já vem do sistema.

Ficheiros: `GoalsView.tsx` (633, 736) · `CalendarView.tsx` (682, 700…) · `planning/DailyPlanningSection.tsx`.

---

## Passo 7 — Badges e estados

```tsx
<span className="badge badge-success badge-dot">Concluído</span>
<span className="badge badge-warning badge-dot">Em curso</span>
<span className="badge badge-error badge-dot">Atrasado</span>
```

O estado tem de ter **texto**; não confie só na cor. Ficheiros: `LandingView.tsx` (174) · `KanbanView.tsx` · `TasksView.tsx`.

---

## Passo 8 — Fundos e superfícies

| Elemento | Classe |
|---|---|
| Raiz da app (`min-h-screen`) | `bg-canvas` (ou deixe o `base.css` tratar do `body`) |
| Cartões, barras laterais, painéis | `bg-surface` |
| Modais, menus, popovers | `bg-surface-elevated elev-xl` |
| Área rebaixada / campo | `bg-surface-sunken` |

Ficheiros: `App.tsx` · `LandingView.tsx` (105) · `Sidebar.tsx` · `Header.tsx`.

---

## Passo 9 — Validação (30–45 min)

### 9.1 Automática

```bash
node src/design-system/scripts/check-contrast.mjs          # deve passar
node src/design-system/scripts/find-legacy-classes.mjs src/components   # deve dar Total: 0
```

### 9.2 Visual, em cada rota (`/`, `/dashboard`, `/tasks`, `/goals`, `/habits`, `/planning`, `/notes`, `/calendar`, `/settings`)

- [ ] Âmbar (não índigo) e fundo creme
- [ ] Botões com altura consistente; texto escuro legível sobre âmbar
- [ ] Cartões com raio consistente (12px)
- [ ] Hierarquia tipográfica clara

### 9.3 Tema escuro

- [ ] Fundo escuro quente (`#1a1816`), sem cinza-azulado
- [ ] Texto, bordas de inputs e foco bem visíveis
- [ ] Sem nenhum bloco que continue "branco" (sinal de cor fixa esquecida)

### 9.4 Teclado e leitor de ecrã (10 min, vale a pena)

- [ ] `Tab` percorre tudo numa ordem lógica e o anel de foco vê-se sempre
- [ ] `Esc` fecha diálogos e o foco volta ao botão que os abriu
- [ ] Erros de formulário são anunciados (use NVDA, VoiceOver ou TalkBack)

### 9.5 Responsivo e toque

- [ ] 375px, 640px, 768px, 1024px
- [ ] Num telemóvel real (ou emulador de toque): botões e campos com 44px; sem zoom automático ao focar inputs
- [ ] Tabelas rolam na horizontal sem partir a página

### 9.6 Movimento reduzido

- [ ] Ativar "Reduzir movimento" no sistema: nada se move no hover; o esqueleto fica estático

---

## Resolução de problemas

| Problema | Solução |
|---|---|
| Cores não mudaram | verificar imports e ordem; limpar cache; procurar `!important` |
| Dark mode quebrado | `.dark` (ou `data-theme="dark"`) no `<html>`; confirmar o script anti-flash |
| Espaçamento inconsistente | usar `.btn-md`, `.card`; não misturar padding Tailwind com o componente |
| Fontes não carregaram | ver `fonts.css`; no separador Rede as fontes têm de dar 200; os fallbacks do sistema já são aceitáveis |
| Algo do Tailwind deixou de ter o aspeto da v1 | era a v1 a sobrescrevê-lo; ver tabela de renomeações |

---

## Fim da migração

```bash
git add -A
git commit -m "feat: design system v2.0.0

- Paleta âmbar/creme via tokens; tema claro e escuro automáticos
- Contraste WCAG 2.2 AA verificado por script
- Componentes: botão, formulários, cartão, abas, tabela, diálogo, toast…
- Tokens com prefixo --ds- onde colidiam com o Tailwind v4
- Utilitários renomeados (radius-*, elev-*, weight-*, motion-*, ratio-*)

BREAKING: ver MIGRATION-GUIDE.md (tabela de renomeações)"
```

No pull request: capturas antes/depois (claro e escuro), link para este guia, saída de `check-contrast.mjs` e o total de `find-legacy-classes.mjs`.

**Próximos passos:** testes com utilizadores reais, Storybook/Figma a partir de `tokens.json`, auditoria com leitor de ecrã nas rotas principais.
