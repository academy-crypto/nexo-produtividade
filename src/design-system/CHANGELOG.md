# Changelog — Design System Organiza Hub

## v2.0.0 — 13 de outubro de 2026

Migração completa da paleta v1 (índigo/zinc) para o Design System v2 (âmbar sobre creme), com tema claro/escuro e WCAG 2.2 AA verificado por script.

### Fundação
- **Novos** `tokens.css` (38 cores por tema, tipografia fluida, espaço, raios, sombras, movimento, z-index, alvos de 44px), `base.css` (foco, seleção, movimento reduzido, alto contraste), `components.css` (botão, formulários, cartão, badge, alerta, abas, tabela, diálogo, toast, tooltip, progresso, esqueleto, avatar, kbd), `utilities.css` (classes semânticas `bg-surface`, `text-ink`, `radius-md`, `elev-sm`…) e `fonts.css`.
- **Novos** `index.ts` (tokens em TS, `buttonClass`/`badgeClass`/`alertClass`, `getTheme`/`setTheme`/`toggleTheme`/`initTheme`), `tokens.json` e `scripts/` (`check-contrast`, `check-vars`, `find-legacy-classes`, `build-tokens-json`).
- **Novos** `examples/Button.example.tsx` e `examples/Overlays-and-forms.example.tsx`.

### Migração (fases 0–9)
- **Cores**: 3370 classes de cor trocadas por tokens; 2416 prefixos `dark:` de cor apagados; focos e seleções passaram para o `base.css`. Zero resíduos de cor em `src/components` (verificado por `find-legacy-classes`).
- **Botões**: `btn-shine`/`btn-primary-shine` extintos; bloco deprecado removido do `index.css`. Todos os botões primários usam `btn btn-{sm,md,lg} btn-primary`.
- **Formulários**: `input`/`select`/`textarea` com 40px de altura (44px em toque) via `.input`/`.select`/`.textarea`.
- **Tipografia**: mínimo de 12px (`text-micro`) aplicado a tudo (376 ocorrências sub-12px); fontes `Syne`/`DM Sans` via `font-display`/`font-body`; aliases `font-syne`/`font-dmsans` removidos.
- **Módulo Notas** (Fase 8): `.notes-shell` liga as suas variáveis aos tokens do DS — o módulo segue o tema claro/escuro. Novo `--accent-ink` para texto sobre âmbar (o `--accent` sólido não passa AA como texto).
- **Landing, Termos e Privacidade** (Fase 7): migradas para tokens; as páginas legais usam `.legal-prose` (texto corrido sem o plugin typography). A Landing mantém o modo claro/escuro próprio, agora com o acento do DS.
- **Limpeza v1**: `.transition* { !important }` removido (conflitava com o movimento reduzido); `.ai-glass`/`.ai-glow*`/`.ai-ambient` deixaram de ser violeta fixo.

### Acessibilidade
- 102 verificações de contraste (claro e escuro), 0 falhas — WCAG 2.2 AA.
- Foco visível global (`:focus-visible` com `--color-focus`), `color-scheme` por tema, `prefers-reduced-motion` e `forced-colors` respeitados.

### Quebras intencionais
- `bg-primary` (âmbar) leva **texto escuro** (`on-primary`): texto branco sobre `#c8853f` dava 3,05:1.
- Texto cinza claro (zinc-300/400) passou a `ink-soft` (4,9:1) — hierarquia visual mais forte.
- Superfícies em 3 níveis (zinc-50/100) colidiram em `surface-sunken`; rever heróis e painéis aninhados.

## v1.0.0
Paleta índigo/zinc, tema escuro fixo em hero/painéis de IA, `.btn-shine` com gradiente índigo, `.transition*` globais com `!important`.
