# Organiza Hub — Design System

**Versão:** 2.0.0 · tokens CSS, componentes, utilitários e TypeScript para React (com ou sem Tailwind).

Identidade: **âmbar quente sobre papel creme**, com tema escuro quente. Acessível por omissão (WCAG 2.2 AA verificado por script).

---

## Início rápido

### 1. Copiar a pasta

Coloque esta pasta em `src/design-system/`.

### 2. Importar o CSS (por esta ordem)

```css
/* src/index.css */
@import "./design-system/fonts.css";      /* Syne, DM Sans, JetBrains Mono */
@import "tailwindcss";                    /* se usar Tailwind v4 */
@custom-variant dark (&:where(.dark, .dark *));

@import "./design-system/tokens.css";
@import "./design-system/base.css";
@import "./design-system/components.css";
@import "./design-system/utilities.css";
```

### 3. Usar

```tsx
<button type="button" className="btn btn-md btn-primary">Criar tarefa</button>

<div className="card">
  <h3 className="text-display-sm">Título</h3>
  <p className="text-body-sm text-ink-muted">Conteúdo</p>
</div>
```

Para alternar o tema, ver [DESIGN-SYSTEM.md → Tema claro e escuro](./DESIGN-SYSTEM.md#tema-claro-e-escuro).

---

## Conteúdo da pasta

```
design-system/
├── tokens.css          Fonte única: cores (claro/escuro), tipografia, espaço, raios, sombras, movimento
├── base.css            Padrões globais: fundo, texto, foco, seleção, movimento reduzido
├── components.css      Botão, formulários, cartão, badge, alerta, abas, tabela, diálogo, toast…
├── utilities.css       Classes semânticas (bg-surface, text-ink, radius-md, elev-sm…)
├── fonts.css           Carregamento das fontes
├── index.ts            Tokens como var(--…), helpers de classes, gestão de tema
├── tokens.json         Exportação para Figma / Style Dictionary / canvas (derivado)
├── scripts/
│   ├── check-contrast.mjs      Valida contraste WCAG de todos os pares (usar em CI)
│   ├── check-vars.mjs          Falha se um var(--x) usado não estiver declarado
│   ├── find-legacy-classes.mjs Conta resíduos da v1/Tailwind durante a migração
│   └── build-tokens-json.mjs   Regenera tokens.json a partir de tokens.css
├── examples/
│   ├── Button.example.tsx            Button, Card, Badge, Input, Alert
│   └── Overlays-and-forms.example.tsx  Select, Checkbox, Switch, Tabs, Tabela, Diálogo, Tema
├── DESIGN-SYSTEM.md    Referência completa (LEIA ESTE)
├── MIGRATION-GUIDE.md  Migração passo a passo + tabela de renomeações v1 → v2
├── AUDIT.md            Rubrica de 90 pontos, antes/depois e evidências
├── CHANGELOG.md        Alterações por versão
└── README.md           Este ficheiro
```

---

## Identidade

| | Claro | Escuro |
|---|---|---|
| Acento (`primary`) | `#c8853f` | `#daa05f` |
| Fundo (`canvas`) | `#f6f1e8` | `#1a1816` |
| Texto (`ink`) | `#1f2421` | `#f0ede6` |

Botões primários levam **texto escuro** sobre o âmbar (5,91:1). Texto branco sobre `#c8853f` só dá 3,05:1 e não passa AA.

---

## Verificar

```bash
node scripts/check-contrast.mjs        # todos os pares de cor, claro e escuro (sai com erro se falhar)
node scripts/check-vars.mjs            # variáveis CSS usadas vs declaradas
node scripts/build-tokens-json.mjs     # regenera tokens.json
```

Requer Node 18+. Sem dependências.

---

## Boas práticas

**Fazer**

```tsx
<button type="button" className="btn btn-md btn-primary">OK</button>
<div className="bg-surface text-ink">…</div>
<span className="badge badge-success badge-dot">Concluído</span>
```

**Evitar**

```tsx
<button className="bg-indigo-600">…</button>        {/* cor fora do sistema */}
<div className="bg-zinc-50 dark:bg-zinc-950">…</div> {/* os tokens já tratam do tema */}
<div onClick={…}>…</div>                             {/* use <button> ou <a> */}
```

**Quando usar Tailwind:** layout (`flex`, `grid`, `gap-*`), posicionamento e responsivo (`md:`). **Design system:** cor, tipografia e componentes.

---

## Personalizar

Altere só o `tokens.css` (nos dois temas) e depois:

```bash
node scripts/check-contrast.mjs && node scripts/build-tokens-json.mjs
```

Se uma cor nova falhar o contraste, o script diz qual par e quanto falta.

---

## Resolução de problemas

| Sintoma | Causa provável | Solução |
|---|---|---|
| Cores não mudaram | `tokens.css` não importado, ou cache | verificar imports; `Ctrl+Shift+R` |
| Tema escuro não ativa | falta `.dark` / `data-theme="dark"` no `<html>` | `document.documentElement.classList.add('dark')` |
| Fontes diferentes | `fonts.css` não carregou | ver o separador Rede; verificar o `@import` no topo |
| Um `w-full`/`mt-4` do Tailwind não funciona num `.btn` | impossível em v2 (componentes estão em `@layer components`) | confirmar que usa a v2 |
| `rounded-md`/`shadow-sm` do Tailwind mudaram de aspeto | resíduo da v1 (sobrescrevia o Tailwind) | usar a v2; ver [MIGRATION-GUIDE](./MIGRATION-GUIDE.md) |

---

## Licença e manutenção

Proprietário — Organiza Hub · © 2026. Mantido pela equipa Organiza Hub.
