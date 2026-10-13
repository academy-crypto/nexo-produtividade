# Organiza Hub — Design System

**Versão:** 2.0.0 · **Data:** 13 de outubro de 2026
**Estado:** estável. Contraste verificado por script (102 verificações, WCAG 2.2 AA); a validação visual no app real faz parte da migração (ver [MIGRATION-GUIDE.md](./MIGRATION-GUIDE.md)).

---

## Índice

1. [Princípios](#princípios)
2. [Instalação](#instalação)
3. [Tema claro e escuro](#tema-claro-e-escuro)
4. [Cores](#cores)
5. [Tipografia](#tipografia)
6. [Espaçamento, raios, sombras, movimento](#espaçamento-raios-sombras-movimento)
7. [Responsivo e toque](#responsivo-e-toque)
8. [Componentes](#componentes)
9. [Acessibilidade](#acessibilidade)
10. [Quando usar Tailwind e quando usar o design system](#quando-usar-tailwind-e-quando-usar-o-design-system)
11. [Governança](#governança)

---

## Princípios

1. **Uma fonte da verdade.** `tokens.css` define tudo. `tokens.json` é derivado por script; `index.ts` aponta para as variáveis CSS e por isso não pode ficar desatualizado.
2. **Cor com papel.** Cada cor semântica tem três papéis: base (preenchimento), `-ink` (texto e ícones) e `-soft` (fundo). Nunca se usa a cor base como texto sobre fundo claro.
3. **Estados completos.** Todo o componente interativo tem `hover`, `active`, `focus-visible`, `disabled`, e quando aplicável `aria-invalid` e `aria-busy`.
4. **Acessível por omissão.** Foco visível, alvos de toque de 44px em ecrãs de toque, movimento reduzido, modo de alto contraste.
5. **Não interfere no resto do app.** Camadas CSS (`@layer`) e prefixo `--ds-` nos tokens que o Tailwind v4 também define.

---

## Instalação

```css
/* src/index.css */

/* 1. Fontes (ver fonts.css; preferir auto-alojar em produção) */
@import "./design-system/fonts.css";

/* 2. Tailwind (se existir) */
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

/* 3. Design system — ESTA ORDEM */
@import "./design-system/tokens.css";
@import "./design-system/base.css";
@import "./design-system/components.css";
@import "./design-system/utilities.css";
```

Sem Tailwind: importe os mesmos quatro ficheiros pela mesma ordem. As camadas ficam `base → components → utilities`, e qualquer CSS do app (sem camada) vence sempre.

> `@import` de fontes tem de estar no topo do ficheiro. Em HTML, `<link rel="preconnect">` + `<link rel="stylesheet">` é mais rápido do que `@import`.

---

## Tema claro e escuro

O claro é o padrão. O escuro ativa-se de três formas equivalentes:

| Forma | Quando usar |
|---|---|
| `class="dark"` no `<html>` | Já usa `@custom-variant dark` do Tailwind |
| `data-theme="dark"` no `<html>` | Preferir atributos a classes |
| `data-theme="system"` no `<html>` | Seguir a preferência do sistema operativo (opt-in) |

`color-scheme` é definido nos dois temas: barras de rolagem, `<select>` nativo, `<dialog>` e controlos de formulário acompanham o tema.

**Evitar o "flash" do tema errado** — colocar no `<head>`, antes de qualquer CSS:

```html
<script>
  try {
    var t = localStorage.getItem('ds-theme');
    var dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    var r = document.documentElement;
    r.classList.toggle('dark', dark);
    r.setAttribute('data-theme', dark ? 'dark' : 'light');
    r.style.colorScheme = dark ? 'dark' : 'light';
  } catch (e) {}
</script>
```

Em React, use `setTheme`, `getResolvedTheme` e `subscribeTheme` de `index.ts` (exemplo reativo em `examples/Overlays-and-forms.example.tsx`).

---

## Cores

### Papéis

| Papel | Exemplo | Usar para |
|---|---|---|
| base | `--color-success` | preenchimentos, barras, bordas de alerta |
| `-ink` | `--color-success-ink` | texto e ícones (contraste AA garantido) |
| `-soft` | `--color-success-soft` | fundos suaves (badges, alertas) |

### Acento: âmbar

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `primary` | `#c8853f` | `#daa05f` | preenchimento de botões, barras, indicadores |
| `on-primary` | `#141716` | `#1a1816` | texto sobre `primary` (escuro nos dois temas) |
| `primary-ink` | `#80490f` | `#daa05f` | links, texto e ícones âmbar |
| `primary-soft` / `-softer` | `#f0e3d0` / `#f8f3ea` | `#3d3020` / `#2d2418` | fundos suaves |
| `focus` | `#8f5410` | `#edb678` | anel de foco |

**Âmbar em ícones, barras e pontos (não-texto, mínimo 3:1):** `primary` (`#c8853f`) dá só 2,71:1 sobre o `canvas` claro, por isso não serve para elementos gráficos que transmitem informação. Use `.bg-primary-graphic` (fundo, = `primary-active`, `#b4722e`, 3,46:1 sobre o canvas) ou `.stroke-primary` (traço, mesma cor). `primary` fica para preenchimentos com texto por cima (botões). Vale o mesmo para `warning` no tema claro (`#aa7709`, 3,49:1). Enfeites puramente decorativos (`aria-hidden`, brilhos, bordas a 30–40% de opacidade) estão isentos. O `check-contrast.mjs` valida estes pares.

**Porquê texto escuro sobre âmbar:** branco sobre `#c8853f` dá 3,05:1 (falha AA). `#141716` dá 5,91:1 e mantém a cor da marca.

### Superfícies e tinta

| Token | Uso |
|---|---|
| `canvas` | fundo da aplicação |
| `surface` | cartões e contentores |
| `surface-elevated` | modais, menus, popovers |
| `surface-sunken` | fundo de inputs e áreas rebaixadas |
| `ink-strong` | títulos |
| `ink` | corpo de texto |
| `ink-muted` | texto secundário, rótulos |
| `ink-soft` | placeholders, dicas (4,90:1 — passa AA) |
| `ink-faint` | **apenas** estados desativados (isento de contraste) |

### Bordas

| Token | Uso | Contraste |
|---|---|---|
| `border`, `border-soft`, `border-strong` | cartões, divisores, tabelas (decorativas) | n/a |
| `border-input` | limite de inputs, checkbox, radio, switch | ≥ 3:1 (WCAG 1.4.11) |

### Semânticas

`success`, `warning`, `error`, `info`, cada uma com `-soft` e `-ink`. `error` tem ainda `error-hover`, `error-active` e `on-error`.

`accent-teal` e `accent-plum` são **decorativos** (gráficos, ilustrações). Não usar para texto.

### Contraste verificado (por `scripts/check-contrast.mjs`)

| Uso | Primeiro plano → fundo | Claro | Escuro | Mínimo |
|---|---|---|---|---|
| Texto principal | `ink` → `canvas` | 14.01:1 | 15.14:1 | 4.5:1 |
| Texto de títulos | `ink-strong` → `canvas` | 16.04:1 | 16.68:1 | 4.5:1 |
| Texto secundário | `ink-muted` → `canvas` | 6.26:1 | 8.87:1 | 4.5:1 |
| Placeholder / terciário | `ink-soft` → `surface-sunken` | 4.90:1 | 6.53:1 | 4.5:1 |
| Botão primário | `on-primary` → `primary` | 5.91:1 | 7.73:1 | 4.5:1 |
| Botão primário (hover) | `on-primary` → `primary-hover` | 5.20:1 | 9.75:1 | 4.5:1 |
| Botão primário (pressionado) | `on-primary` → `primary-active` | 4.63:1 | 6.24:1 | 4.5:1 |
| Botão perigo | `on-error` → `error` | 5.44:1 | 5.16:1 | 4.5:1 |
| Link / texto âmbar | `primary-ink` → `canvas` | 6.49:1 | 7.73:1 | 4.5:1 |
| Badge primário | `primary-ink` → `primary-soft` | 5.77:1 | 5.59:1 | 4.5:1 |
| Badge sucesso | `success-ink` → `success-soft` | 5.51:1 | 7.11:1 | 4.5:1 |
| Badge aviso | `warning-ink` → `warning-soft` | 6.39:1 | 7.86:1 | 4.5:1 |
| Badge erro | `error-ink` → `error-soft` | 5.63:1 | 5.95:1 | 4.5:1 |
| Badge informação | `info-ink` → `info-soft` | 5.76:1 | 6.59:1 | 4.5:1 |
| Limite de input | `border-input` → `surface-sunken` | 3.26:1 | 4.98:1 | 3:1 |
| Anel de foco | `focus` → `canvas` | 5.42:1 | 9.75:1 | 3:1 |

Correr `node scripts/check-contrast.mjs` depois de alterar qualquer cor. Termina com erro (código 1) se um par falhar, por isso serve em CI.

---

## Tipografia

| Família | Token | Uso |
|---|---|---|
| Syne | `--ds-font-display` | títulos, números grandes (KPIs) |
| DM Sans | `--ds-font-body` | interface e texto corrido |
| JetBrains Mono | `--ds-font-mono` | código, IDs, dados técnicos |

Syne é uma sans geométrica larga (não é "slab"). As fontes têm de ser carregadas: ver `fonts.css`.

### Escala

| Classe | Tamanho | Peso | Uso |
|---|---|---|---|
| `text-display-2xl` | 40 → 56px (fluido) | 800 | hero |
| `text-display-xl` | 34 → 48px | 700 | título de página |
| `text-display-lg` | 28 → 36px | 700 | título de secção |
| `text-display-md` | 24 → 30px | 600 | título de cartão, KPI |
| `text-display-sm` | 24px | 600 | subtítulo |
| `text-body-xl` | 20px | 400 | introdução |
| `text-body-lg` | 18px | 400 | corpo grande |
| `text-body` | 16px | 400 | **corpo padrão** |
| `text-body-sm` | 14px | 400 | interface densa |
| `text-caption` | 13px | 400 | legendas, ajuda |
| `text-micro` | 12px | 400 | metadados (mínimo absoluto) |

Os tamanhos de display usam `clamp()`: encolhem sozinhos em telemóveis, sem media queries.

**Regras**

- Tracking negativo (`-0.03em`) apenas em display ≥ 30px.
- Números em colunas, tabelas e KPIs: `num-tabular` (algarismos de largura fixa).
- Texto corrido com `measure` (máx. 68 caracteres por linha).
- Rótulos em maiúsculas (`text-eyebrow`, `badge-caps`): só texto curto; em português, maiúsculas longas lêem-se mal.

---

## Espaçamento, raios, sombras, movimento

### Espaçamento (base 4px)

`--space-1` 4 · `-2` 8 · `-3` 12 · `-4` 16 · `-5` 20 · `-6` 24 · `-8` 32 · `-10` 40 · `-12` 48 · `-16` 64 · `-20` 80 · `-24` 96. Existem também meios-passos (`-0-5`, `-1-5`, `-2-5`) para ajustes finos em componentes.

| Contexto | Valor |
|---|---|
| Espaço entre ícone e texto | `space-2` |
| Padding de cartão | `space-6` (desktop), `space-4` (≤ 640px) |
| Entre campos de formulário | `space-4` |
| Entre secções | `space-12` |

### Raios

| Token | Valor | Uso |
|---|---|---|
| `--ds-radius-sm` | 8px | botões, badges, inputs |
| `--ds-radius-md` | 12px | cartões, tabelas, dropdowns |
| `--ds-radius-lg` | 16px | modais, painéis |
| `--ds-radius-xl` | 20px | contentores grandes |
| `--ds-radius-full` | 9999px | pílulas, avatares, switch |

### Sombras (5 níveis)

| Token | Uso |
|---|---|
| `xs` | botões, cartões em repouso |
| `sm` | cartões elevados |
| `md` | cartão interativo em hover |
| `lg` | toasts, menus |
| `xl` | modais |

No tema escuro as sombras têm mais opacidade (têm de se ver sobre fundo escuro).

### Movimento

| Token | Duração | Uso |
|---|---|---|
| `--transition-fast` | 150ms | pressionar, ícones |
| `--transition-base` | 200ms | hover, foco |
| `--transition-slow` | 300ms | barras de progresso, painéis |

Com `prefers-reduced-motion: reduce` os três tokens passam a `0ms`, os elementos deixam de se mover no hover e o esqueleto fica estático. O spinner continua, mais devagar (é um indicador essencial).

### Camadas (z-index)

`dropdown 1000 · sticky 1100 · fixed 1200 · modal-backdrop 1300 · modal 1400 · popover 1500 · tooltip 1600 · toast 1700`.

---

## Responsivo e toque

| Ponto | Valor | Uso |
|---|---|---|
| `sm` | 40rem (640px) | cartões passam a padding maior, toasts a 24rem |
| `md` | 48rem (768px) | secções com padding de desktop |
| `lg` | 64rem (1024px) | `container-lg` |
| `xl` | 80rem (1280px) | `container-xl` |

(Coincidem com os breakpoints padrão do Tailwind v4.)

**Toque:** em dispositivos com `pointer: coarse`, `--size-control-sm` e `--size-control-md` sobem de 32/40px para **44px** e `--size-control-lg` fica em 48px. Todos os componentes (botões, inputs, abas, `.choice`) seguem os tokens, sem classes extra.

**Inputs a 16px em telemóvel:** abaixo de 40rem o texto de `.input` é 16px, para o iOS não fazer zoom automático ao focar.

---

## Componentes

> Sempre HTML semântico. `<button>` para ações, `<a href>` para navegação. Nunca `div` com `onClick`.

### Botão

```html
<button type="button" class="btn btn-md btn-primary">Criar tarefa</button>
<button type="button" class="btn btn-md btn-secondary">Cancelar</button>
<button type="button" class="btn btn-md btn-ghost">Ver mais</button>
<button type="button" class="btn btn-md btn-danger">Eliminar</button>
<button type="button" class="btn btn-link">Saber mais</button>

<!-- Só ícone: aria-label obrigatório -->
<button type="button" class="btn btn-md btn-ghost btn-icon" aria-label="Fechar">…</button>

<!-- A carregar: mantém o texto, bloqueia cliques -->
<button type="button" class="btn btn-md btn-primary" aria-busy="true">
  <span class="spinner spinner-sm" aria-hidden="true"></span> A guardar…
</button>
```

| Tamanho | Altura (rato) | Altura (toque) |
|---|---|---|
| `btn-sm` | 32px | 44px |
| `btn-md` | 40px | 44px |
| `btn-lg` | 48px | 48px |

`min-height` (não `height`): o botão cresce com o zoom de texto em vez de cortar.

### Campos de formulário

```html
<div class="field">
  <label class="label label-required" for="titulo">Título</label>
  <input id="titulo" class="input" aria-describedby="titulo-ajuda" required>
  <p id="titulo-ajuda" class="help-text">Seja claro e objetivo.</p>
</div>

<!-- Com erro: borda + mensagem + aria-invalid (nunca só a cor) -->
<div class="field">
  <label class="label" for="email">E-mail</label>
  <input id="email" class="input" type="email" aria-invalid="true" aria-describedby="email-erro">
  <p id="email-erro" class="field-error">Introduza um e-mail válido.</p>
</div>

<select class="select">…</select>
<textarea class="textarea"></textarea>

<label class="choice"><input type="checkbox" class="checkbox"> Lembrar-me</label>
<label class="choice"><input type="radio" name="p" class="radio"> Opção A</label>
<label class="choice"><input type="checkbox" role="switch" class="switch"> Notificações</label>
```

`.choice` torna a linha inteira clicável (alvo de toque amplo).

**Rótulos:** ligue sempre o `<label>` visível ao campo com `htmlFor`/`id` (como acima). Use `aria-label` só quando não há texto visível (campo de pesquisa, select de ícone, botão só-ícone), nunca para repetir um `<label>` que já existe. Controlos dentro de um `<label>` que os envolve (checkbox, radio, input de ficheiro escondido) já têm nome acessível.

### Cartão

```html
<div class="card">…</div>
<div class="card card-elevated">…</div>
<a href="/projeto" class="card card-interactive">…</a>   <!-- só se for clicável -->
```

`card-hover` continua a funcionar como alias de `card-interactive`. Um cartão que levanta no hover tem de **ser** clicável: use `<a>` ou `<button>`, nunca um `div` decorativo.

### Indicador (KPI)

```html
<div class="card stat">
  <span class="stat-label">Tarefas concluídas</span>
  <span class="stat-value">128</span>
  <span class="stat-delta stat-delta-up">+12% esta semana</span>
</div>
```

### Badge

```html
<span class="badge badge-success badge-dot">Concluído</span>
<span class="badge badge-warning badge-dot">Em curso</span>
<span class="badge badge-error badge-dot">Atrasado</span>
<span class="badge badge-neutral">Arquivado</span>
```

Texto em frase por omissão. `badge-caps` ativa maiúsculas. Estado nunca é só cor: inclua sempre o texto (e o ponto `badge-dot` ajuda a varrer).

### Alerta

```html
<div class="alert alert-error" role="alert">
  <svg class="icon-md" aria-hidden="true">…</svg>
  <div><div class="alert-title">Não foi possível guardar</div>Tente novamente.</div>
</div>
```

`role="alert"` para erro e aviso (interrompe o leitor de ecrã); `role="status"` para sucesso e informação.

### Abas

```html
<div role="tablist" class="tabs" aria-label="Secções">
  <button role="tab" class="tab" aria-selected="true"  aria-controls="p1" id="t1">Resumo</button>
  <button role="tab" class="tab" aria-selected="false" aria-controls="p2" id="t2" tabindex="-1">Histórico</button>
</div>
<div role="tabpanel" id="p1" aria-labelledby="t1">…</div>
```

Navegação por setas, `Home` e `End` é responsabilidade do JS: implementação pronta em `examples/Overlays-and-forms.example.tsx`.

### Tabela

```html
<div class="table-wrap" role="region" aria-label="Tarefas" tabindex="0">
  <table class="table">
    <thead><tr><th scope="col">Tarefa</th><th scope="col" class="num">Horas</th></tr></thead>
    <tbody><tr><th scope="row">Relatório</th><td class="num">3,5</td></tr></tbody>
  </table>
</div>
```

O contentor rola na horizontal em ecrãs estreitos; o cabeçalho fica fixo; números alinhados à direita com algarismos tabulares.

### Diálogo

```html
<dialog class="modal" aria-labelledby="dlg-t">
  <div class="modal-header"><h2 id="dlg-t" class="text-display-sm">Eliminar projeto?</h2></div>
  <div class="modal-body">Esta ação não pode ser desfeita.</div>
  <form method="dialog" class="modal-footer">
    <button class="btn btn-md btn-ghost">Cancelar</button>
    <button class="btn btn-md btn-danger">Eliminar</button>
  </form>
</dialog>
```

Abrir com `dialog.showModal()`: o navegador trata de focus trap, `Esc`, inércia do resto da página e devolução de foco.

### Toast

```html
<div class="toast-region" role="region" aria-live="polite" aria-label="Notificações">
  <div class="toast">Guardado com sucesso.</div>
</div>
```

### Estado vazio, tooltip, progresso, esqueleto, avatar, tecla

```html
<div class="empty-state">
  <h3 class="empty-state-title">Ainda não há tarefas</h3>
  <p>Crie a primeira para começar.</p>
  <button class="btn btn-md btn-primary">Criar tarefa</button>
</div>

<span class="tooltip"><button class="btn btn-ghost btn-icon" aria-describedby="tip">?</button>
  <span id="tip" role="tooltip" class="tooltip-content">Ajuda</span></span>

<div class="progress" role="progressbar" aria-valuenow="60" aria-valuemin="0" aria-valuemax="100">
  <div class="progress-bar" style="width:60%"></div>
</div>

<div class="skeleton skeleton-text" aria-hidden="true"></div>
<span class="avatar avatar-md">AS</span>
<kbd class="kbd">Ctrl</kbd>
```

---

## Acessibilidade

### O que o sistema garante

| Critério | WCAG | Como |
|---|---|---|
| Contraste de texto ≥ 4,5:1 | 1.4.3 | tokens `-ink`, `on-*`; verificado por script |
| Contraste de limites de UI ≥ 3:1 | 1.4.11 | `border-input`, `focus` |
| Foco visível | 2.4.7 (AA) | `:focus-visible` com anel de 2px e offset de 2px |
| Alvos de toque | 2.5.8 (AA pede 24px) | 44px em `pointer: coarse` |
| Movimento reduzido | 2.3.3 (AAA, boa prática) | tokens a 0ms, sem hover animado |
| Cor não é o único meio | 1.4.1 | badges e erros incluem texto/ícone/mensagem |
| Reflow e zoom | 1.4.4 / 1.4.10 | `min-height`, `rem`, `clamp()` |
| Alto contraste (Windows) | — | bloco `forced-colors` |

### O que continua a ser responsabilidade da equipa

- `<label>` associado a cada campo; `aria-describedby` para ajuda e erro.
- `aria-label` em todo o botão só com ícone.
- Foco devolvido ao gatilho ao fechar painéis que não sejam `<dialog>`.
- Texto alternativo em imagens; hierarquia de títulos (`h1` → `h2` → `h3`).
- Testar com teclado (`Tab`, `Shift+Tab`, `Enter`, `Esc`) e com um leitor de ecrã real.

---

## Quando usar Tailwind e quando usar o design system

| Design system | Tailwind |
|---|---|
| Cor, tipografia, componentes (`btn`, `card`, `input`, `badge`…) | Layout (`flex`, `grid`, `gap-*`) |
| Superfícies e tinta (`bg-surface`, `text-ink`) | Posicionamento (`absolute`, `sticky`) |
| Tema claro/escuro (automático via tokens) | Responsivo (`md:`, `lg:`) |

Como o tema vem dos tokens, **deixa de ser preciso escrever `dark:`** em cores. `bg-surface` já muda sozinho.

`.table` convive com o utilitário `table` do Tailwind (este só define `display`); não há conflito.

---

## Governança

| Tarefa | Como |
|---|---|
| Alterar uma cor | editar `tokens.css` (os dois temas) → `node scripts/check-contrast.mjs` → `node scripts/build-tokens-json.mjs` |
| Novo token de cor | adicionar em `tokens.css` (claro e escuro) **e** em `colorNames` de `index.ts` |
| Novo componente | `components.css` dentro de `@layer components`; só tokens, nunca valores soltos |
| Nunca | hex solto em componentes · `!important` · `transition: all` · cor base como texto |

Versionamento: SemVer. Renomear ou remover classes/tokens é `MAJOR` (ver [CHANGELOG.md](./CHANGELOG.md)).

---

**Documentos relacionados:** [README](./README.md) · [Migração](./MIGRATION-GUIDE.md) · [Auditoria](./AUDIT.md) · [Changelog](./CHANGELOG.md)
