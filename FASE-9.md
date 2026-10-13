# Fase 9 — QA e fecho da migração para o Design System v2.0.0

Data: 13 de outubro de 2026 · Executado sobre o `src/` com as fases 0 a 8.

---

## 1. Estado em que recebi

O `src/` da entrega anterior (fases 0–8) tinha **91 dos 100 ficheiros `.tsx`** de componentes: `App.tsx` importava `AppRouter`, `AIChatProvider`, `LandingView`, `TermsOfServicePage`, `PrivacyPolicyPage`, `NotesView`, os hooks/utilitários de `notes/` e `main.tsx` — ficheiros que **não existiam** no `src/`. O `src/index.css` já tinha removido o bloco de variáveis próprio da `.landing-page`, pelo que a Landing, na prática, estava partida.

Fase 8 (módulo Notas): **concluída** exceto um detalhe — 6 botões em `notes/` ainda usavam a classe deprecada `btn-primary-shine`.

---

## 2. O que fiz

### Completar o `src/` (erro estrutural)
Copiei de `src_original` os 19 ficheiros em falta: `AccountSettingsTab`, `AIChatProvider`, `AIHubView`, `AppRouter`, `LandingView`, `NotesView`, `PrivacyPolicyPage`, `TermsOfServicePage`, `NotesCollectionPane`, `main.tsx`, os 7 `.ts` de `notes/`, e os `README.md` + `MIGRATION-GUIDE.md` do design system. Os 6 `.tsx` recém-chegados sem tema fixo passaram pelo codemod de cores (0 alterações: não tinham cores para migrar).

### Fase 7 — Landing, Termos e Privacidade
- **`TermsOfServicePage` e `PrivacyPolicyPage`**: eram de tema escuro fixo (`bg-[#07070d]`, índigo). Passaram a **seguir o tema** com tokens do DS e à classe `.legal-prose` que já estava escrita no `index.css` (substitui o bloco `prose prose-invert prose-zinc …`). Cabeçalho, botão "Voltar" (`btn btn-sm btn-ghost`), cartões de factos rápidos, índice (TOC) e rodapé migrados.
- **`LandingView`** (773 resíduos): já alternava claro/escuro por si; só mudava a cor. Codemod de cores + correções à mão:
  - 4 botões `btn-primary-shine` → `btn btn-{sm,md} btn-primary`; o botão principal da CTA (claro sobre âmbar) → `btn btn-md btn-secondary`.
  - **Contraste da CTA final**: `bg-primary` (âmbar) com texto `text-primary` não passa — texto sobre âmbar sólido tem de ser `text-on-primary` (#141716). Corrigidos os 3 textos e o botão "Já Tenho uma Conta" (antes `text-white`).
  - `font-syne`/`font-dmsans` → `font-display`/`font-body` (20 ocorrências); 28 textos abaixo de 12px → `text-micro` (mínimo do DS).
- O override `.landing-page .btn-shine` e o bloco de variáveis da Landing já tinham saído do `index.css`; a `.landing-page` agora só define a família tipográfica.

### Fase 8 — fecho do módulo Notas
- 6 usos de `btn-primary-shine` em `NoteEditorHeader`, `NoteEditorPane`, `NoteList`, `NoteMetadataCard`, `NotesToolbar` (botão partido) → `btn btn-sm btn-primary`.
- **Apaguei o bloco deprecado `.btn-shine` / `.btn-primary-shine` do `index.css`** (item pendente do `FASE-8.md`) e os aliases `font-syne`/`font-dmsans` — já nada os usa.

### Inconsistências residuais (o codemod não apanha)
- `AssistantChatView`: shadow arbitrária com variante `dark:` → `elev-md`.
- `AssistantConnectionsView`: `border-white/5` → `border-soft`.
- `SettingsView`: anel de foco com `ring-offset-zinc-*` removido (o `base.css` garante o foco).
- `AuthView` (2 sítios): glow **índigo** `rgba(99,102,241,…)` sobre uma barra âmbar → `color-mix` com `--color-primary`.
- `DailyTimelineCard`: hex crus `#ef4444`/`#6366f1` em estilo inline → `var(--color-error)`/`var(--color-primary)`.
- Mantidos: os 4 hex do logótipo Google no `AuthView` (marca) e o `prose prose-sm dark:prose-invert` do `AIChatMessages` (cores já vêm de tokens do DS).

### Ficheiros do DS em falta (prometidos no `README.md`)
- **`index.ts`** — tokens em TS (`color`, `font`, `radius`, `shadow`, `motion`), helpers `buttonClass()`, `badgeClass()`, `alertClass()` e gestão de tema `getTheme()`/`setTheme()`/`toggleTheme()`/`initTheme()`/`watchSystemTheme()`.
- **`examples/Button.example.tsx`** — botões, cartão, badges, campos, alertas.
- **`examples/Overlays-and-forms.example.tsx`** — checkbox, switch, select, abas, tabela, `<dialog className="modal">`, alternador de tema.
- **`CHANGELOG.md`** — v2.0.0 e quebras intencionais.
- **`tools/check-imports.mjs`** — novo script que falha se algum import local não resolver.
- **`tools/find-fields-without-label.mjs`** + **`reports/campos-sem-rotulo-nem-id.txt`** — o relatório de rótulos em falta não veio no zip; regenerei (148 campos; a heurística é mais abrangente que a da entrega anterior).

---

## 3. O que ficou por fazer (decisão deliberada)

Estes itens do handoff são **refatorações manuais grandes**, sem risco de cor/contraste, mas com risco de regressão de comportamento. As cores, tokens e contraste de tudo o que tocá estão válidos; estas são as frentes que restam:

| Frente | Estado | Nota |
|---|---|---|
| **Fase 2** — `Tooltip`, `ConnectivityBadge`, `Header`, `Sidebar`, `CommandPalette` em classes de componente (`.tooltip-content`, `.btn`…) | por fazer | já têm as cores certas; é cosmético |
| **Fase 3** — ~224 botões só-ícone (→ `btn btn-sm btn-ghost btn-icon` **com `aria-label`**), cartões clicáveis (→ `card card-interactive`), abas (→ `.tabs`/`.tab`) | por fazer | o codemod deixou deliberadamente |
| **Fase 4** — rótulos dos 148 campos | por fazer | `reports/campos-sem-rotulo-nem-id.txt` está regenerated; não automatizável |
| **Fase 6** — diálogos manuais (`fixed inset-0` + `useFocusTrap`) → `<dialog className="modal">` | por fazer | mexe em comportamento (foco, Esc); alguns são drawers/menus |
| **Fase 5** — escala fluida `text-display-*` nos títulos de página | por fazer | decisão de design (qual nível para cada título) |

O `AUDIT.md` ainda afirma 90/90; a rubrica não foi reavaliada nesta entrega (só os números de verificações e contraste foram corrigidos na entrega anterior).


---

## 4. Validação

| Verificação | Resultado |
|---|---|
| `find-legacy-classes src` (105 ficheiros) | **0 resíduos** (antes: 9367) |
| `check-vars` | 112 variáveis, **0 em falta** |
| `check-contrast` | 102 verificações, **0 falhas** (WCAG 2.2 AA, claro e escuro) |
| `build-tokens-json` | `tokens.json` regenerado |
| `check-imports` (imports locais) | **0 faltas** dentro do escopo do snapshot |

**Não foi possível** (o workspace não tem `package.json`, `node_modules`, `index.html` nem CI):
1. `npm run build` e `tsc --noEmit` — não há dependências instaladas. **Fazer primeiro** no repo real.
2. QA visual por rota (`.dark`, 375/768/1024px) — precisa do app a correr.
3. Script anti-flash no `index.html` — o ficheiro não está neste snapshot.
4. `check-contrast` + `find-legacy-classes` no CI — não há config.

---

## 5. Fazer no repo real (por ordem)

**1. Anti-flash de tema** — colar dentro de `<head>` no `index.html`, antes de tudo:

```html
<script>
  (function () {
    var t = 'light';
    try {
      var s = localStorage.getItem('theme');
      if (s === 'light' || s === 'dark') t = s;
      else if (window.matchMedia('(prefers-color-scheme: dark)').matches) t = 'dark';
    } catch (e) {}
    document.documentElement.classList.toggle('dark', t === 'dark');
    document.documentElement.setAttribute('data-theme', t);
    document.documentElement.style.colorScheme = t;
  })();
</script>
```

É a mesma lógica do `initTheme()` em `src/design-system/index.ts`; o inline corre antes do primeiro frame. Confirmar que `prefs.setDarkMode` grava também em `localStorage['theme']` (ou trocar a chave do script).

**2. CI** — adicionar ao `package.json`:

```json
"scripts": {
  "ds:contrast": "node src/design-system/scripts/check-contrast.mjs",
  "ds:vars": "node src/design-system/scripts/check-vars.mjs",
  "ds:legacy": "node src/design-system/scripts/find-legacy-classes.mjs src",
  "ds:imports": "node tools/check-imports.mjs"
}
```

E num passo do CI: `npm run ds:contrast && npm run ds:vars && npm run ds:legacy && npm run ds:imports` (todos saem com código ≠ 0 se falharem).

**3. `tsc --noEmit && npm run build`** antes do deploy.

**4. Rever a olho** (pontos mais arriscados, por ordem):
1. **`/notes`** — o módulo passou de escuro fixo a seguir o tema; confirmar lista, toolbar, editor e cartões laterais no **claro** (é a maior mudança visual da Fase 8).
2. **Termos e Privacidade** — agora seguem o tema; confirmar a leitura no claro (`.legal-prose`) e no escuro.
3. **CTA da Landing** — botão principal claro (`btn-secondary`) sobre o painel âmbar; o "Já Tenho uma Conta" ficou com borda translúcida de `--color-on-primary`.
4. **Densidade dos 12px mínimos** — `NoteListItem`, `NotesFilters` e os `text-micro` da Landing (28) cresceram.
5. **Superfícies em 3 níveis** — onde havia zinc-50/100 aninhados, tudo colidiu em `surface-sunken`; procurar `bg-primary-soft`/`bg-surface` com filhos `text-ink-soft` (handoff §4.4).
6. **Campos e botões mais altos** (40px, 44px em toque) — vistas densas: `planning/DailyPlanningSection`, `CalendarView`.
7. **`stopColor="var(...)"`** no gradiente do gráfico do `DashboardView` — funciona nos browsers atuais; confirmar.
