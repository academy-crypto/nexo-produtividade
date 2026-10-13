# Auditoria do Design System — rubrica de 90 pontos

**Versão auditada:** v1.0.0 → v2.0.0
**Resultado:** **29/90 → 89/90** (reavaliado em 13/10/2026; a v2 original indicava 90/90)

> **Como ler esta pontuação.** A rubrica abaixo foi definida para esta auditoria: 9 dimensões, 5 critérios cada, 0/1/2 pontos por critério (2 = cumpre, 1 = cumpre em parte, 0 = não cumpre). A v1 afirmava "62/70", mas sem rubrica nem evidência; aqui cada ponto tem uma verificação que pode repetir. Os 89/90 são uma pontuação atribuída contra esta rubrica — não substituem testes com utilizadores, com leitores de ecrã reais, nem a validação visual no app (ver [Limites](#limites-desta-auditoria)).

---

## Resumo

| Dimensão | v1 | v2 |
|---|---|---|
| A. Paleta | 4/10 | **10/10** |
| B. Tipografia | 5/10 | **10/10** |
| C. Espaçamento, raios, sombras, movimento | 6/10 | **10/10** |
| D. Componentes | 4/10 | **10/10** |
| E. Modo escuro | 4/10 | **10/10** |
| F. Responsivo e toque | 2/10 | **10/10** |
| G. Coerência e documentação | 1/10 | **10/10** |
| H. Acessibilidade | 2/10 | **9/10** |
| I. Engenharia e integração | 1/10 | **10/10** |
| **Total** | **29/90** | **89/90** |

---

## Critérios, estado na v1 e evidência na v2

### A. Paleta

| # | Critério | v1 | v2 | Evidência v2 |
|---|---|---|---|---|
| A1 | Identidade própria (não é o Tailwind por omissão) | 2 | 2 | âmbar `#c8853f` + creme `#f6f1e8` mantidos |
| A2 | Papéis separados: preenchimento / texto / fundo suave | 0 | 2 | tokens `-ink`, `-soft`, `on-*` em `tokens.css` |
| A3 | Todos os pares de texto ≥ 4,5:1, nos dois temas | 1 | 2 | `check-contrast.mjs`: 102 verificações, 0 falhas |
| A4 | Estados hover/active do primário e do perigo mantêm contraste | 0 | 2 | pares `on-primary`/`on-error` × (base, hover, active) no script |
| A5 | Acentos, overlay e desativado com regra de uso | 1 | 2 | `accent-*` marcados decorativos; `overlay`; `ink-faint` só desativado |

### B. Tipografia

| # | Critério | v1 | v2 | Evidência v2 |
|---|---|---|---|---|
| B1 | Escala em tokens | 2 | 2 | `--ds-text-*` |
| B2 | Famílias display / corpo / mono com fallbacks | 2 | 2 | `--ds-font-*` |
| B3 | Fontes carregadas ou instruções claras | 1 | 2 | `fonts.css` (`display=swap`) + nota de auto-alojamento |
| B4 | Escala fluida em ecrãs pequenos | 0 | 2 | `clamp()` em `--ds-text-display-*` |
| B5 | Regras: tracking só em títulos grandes, mínimo 12px, maiúsculas opt-in, números tabulares, medida de leitura | 0 | 2 | `num-tabular`, `measure`, `badge-caps`, `text-eyebrow` |

### C. Espaçamento, raios, sombras, movimento

| # | Critério | v1 | v2 | Evidência v2 |
|---|---|---|---|---|
| C1 | Escala de espaçamento em tokens | 2 | 2 | `--space-*` |
| C2 | Raios: documentação = código | 1 | 2 | docs: 4 níveis + pílula (a v1 dizia "3 níveis") |
| C3 | Sombras: documentação = código | 1 | 2 | docs: 5 níveis (a v1 dizia "3 níveis"); versão escura própria |
| C4 | Tokens de movimento e camadas | 2 | 2 | `--transition-*`, `--z-*`; sem `transition: all` |
| C5 | Movimento reduzido respeitado | 0 | 2 | tokens a 0ms + regras em `base.css` e `components.css` |

### D. Componentes

| # | Critério | v1 | v2 | Evidência v2 |
|---|---|---|---|---|
| D1 | Botão completo (variantes, tamanhos, carregamento, só ícone, link) | 1 | 2 | `.btn-*`, `.btn-icon`, `.btn-link`, `aria-busy` |
| D2 | Formulários completos (campo, rótulo, ajuda, erro, select, checkbox, radio, switch) | 1 | 2 | `.field`, `.label`, `.help-text`, `.field-error`, `.select`, `.checkbox`, `.radio`, `.switch`, `.choice` |
| D3 | Feedback visível em qualquer superfície | 1 | 2 | esqueleto e trilho de progresso com tokens próprios (a v1 usava `surface`, invisível sobre cartões) |
| D4 | Navegação e dados: abas, tabela, diálogo, toast, estado vazio, KPI | 0 | 2 | `.tabs`, `.table`, `.modal`, `.toast`, `.empty-state`, `.stat` |
| D5 | Estados: hover, active, focus-visible, disabled, invalid, busy | 1 | 2 | secção de estados em cada componente |

### E. Modo escuro

| # | Critério | v1 | v2 | Evidência v2 |
|---|---|---|---|---|
| E1 | Paleta e sombras escuras completas | 2 | 2 | 38 cores nos dois temas (chaves idênticas, verificado) |
| E2 | `color-scheme` (controlos nativos, rolagem, `<dialog>`) | 0 | 2 | `color-scheme: light/dark` |
| E3 | Contraste AA no escuro | 1 | 2 | v1: branco sobre âmbar 2,29:1; v2 mínimo 5,16:1 (texto) |
| E4 | Ativação por classe, atributo ou sistema, sem flash | 1 | 2 | `.dark`, `data-theme="dark"`, `data-theme="system"` + script anti-flash |
| E5 | Bordas de controlo legíveis no escuro (≥ 3:1) | 0 | 2 | `border-input` escuro: 3,04–4,01:1 |

### F. Responsivo e toque

| # | Critério | v1 | v2 | Evidência v2 |
|---|---|---|---|---|
| F1 | Alvos de 44px em dispositivos de toque | 0 | 2 | `@media (pointer: coarse)` sobe `--size-control-*` |
| F2 | Tipografia fluida; inputs a 16px em telemóvel (sem zoom do iOS) | 0 | 2 | `clamp()`; `.input` `max(14px, 16px)` abaixo de 40rem |
| F3 | Contentores e secções com padding responsivo | 1 | 2 | `.container-*` com `padding-inline`; `.section*`; `.card` adapta-se |
| F4 | Tabelas e abas tratam overflow | 0 | 2 | `.table-wrap`, `.tabs { overflow-x: auto }` |
| F5 | Breakpoints documentados e alinhados com o Tailwind | 1 | 2 | tabela em `DESIGN-SYSTEM.md` (40/48/64/80rem) |

### G. Coerência e documentação

| # | Critério | v1 | v2 | Evidência v2 |
|---|---|---|---|---|
| G1 | Documentação coincide com o código | 0 | 2 | tabela de contraste gerada dos valores reais; níveis de raio/sombra corrigidos |
| G2 | Sem ligações partidas | 0 | 2 | removidas as ligações a `DESIGN-AUDIT-REPORT.md` (ficheiro inexistente); este `AUDIT.md` é o relatório |
| G3 | Fonte única de tokens, sem deriva | 0 | 2 | `index.ts` usa `var(--…)`; `tokens.json` gerado; `colorNames` == `tokens.json` (verificado) |
| G4 | Exemplos corretos e acessíveis | 1 | 2 | `tsc --strict` sem erros; rótulos, `aria-*`, limpeza de timeouts |
| G5 | Afirmações verificáveis | 0 | 2 | pontuação com rubrica e comandos reproduzíveis; v1 dizia "pronto para produção" com a auditoria de acessibilidade ainda no roadmap |

### H. Acessibilidade

| # | Critério | v1 | v2 | Evidência v2 |
|---|---|---|---|---|
| H1 | Foco visível em todos os componentes interativos | 0 | 2 | `:focus-visible` com anel de 2px, `--color-focus` ≥ 5,13:1 |
| H2 | Semântica correta (rótulos, aria, `button`/`a`) | 1 | 1 | sistema: exemplos e docs; `Input` exige `label`. App: 20 botões só-ícone e 90 campos passaram a ter `aria-label` (scan sem pendentes). Rótulos visíveis ligados por `htmlFor`/`id` (43 pares). Falta só confirmar com leitor de ecrã real (roteiro em `SCREEN-READER-TEST.md`) → 1 até lá |
| H3 | Estado nunca só pela cor | 1 | 2 | `.field-error` + `aria-invalid`; badges com texto/ponto |
| H4 | Movimento reduzido e alto contraste | 0 | 2 | `prefers-reduced-motion`, `forced-colors` |
| H5 | Limites de UI ≥ 3:1 (inputs, checkbox, foco, ícones/barras) | 0 | 2 | `border-input`, `focus` e estados em não-texto (`primary-active`, `warning`, etc.) verificados no script; `warning` claro corrigido para `#aa7709` |

### I. Engenharia e integração

| # | Critério | v1 | v2 | Evidência v2 |
|---|---|---|---|---|
| I1 | Sem colisões com o Tailwind v4 (tokens e classes) | 0 | 2 | prefixo `--ds-`; utilitários renomeados (ver [MIGRATION-GUIDE](./MIGRATION-GUIDE.md)) |
| I2 | Camadas CSS e especificidade controlada | 0 | 2 | `@layer base, components, utilities` |
| I3 | TypeScript correto e reativo | 0 | 2 | `buttonClass/badgeClass…` sem ambiguidade; tema com `subscribeTheme` |
| I4 | Ferramentas de verificação incluídas | 0 | 2 | `check-contrast`, `check-vars`, `find-legacy-classes`, `build-tokens-json` |
| I5 | Guia de migração seguro | 1 | 2 | tabela v1→v2; aviso contra `sed` cego; validação com teclado e toque |

---

## O que estava mal na v1 (medido)

| Problema | Medição |
|---|---|
| Texto branco sobre o botão primário | 3,05:1 (claro) e 2,29:1 (escuro); mínimo 4,5:1 |
| Hover do botão primário | 4,37:1 |
| Badges primário / aviso / erro / sucesso | 2,41 / 2,45 / 4,23 / 4,42:1 |
| Placeholder (`ink-soft` sobre input) | 2,93:1 |
| Texto âmbar (links) sobre o fundo | 2,71:1 |
| Borda de input | 1,18:1; mínimo 3:1 |
| Anel de foco (`primary`) | 2,71:1 |
| Botão perigo no escuro | 3,14:1 |
| Tokens `--radius-*`, `--shadow-*`, `--text-*`… | mesmo nome que o tema do Tailwind v4: alteravam o resto do app |
| Utilitários `rounded-*`, `shadow-*`, `font-bold`, `transition-all`… | sobrepunham os do Tailwind |
| `getVariantClass('primary')` | devolvia sempre `btn-primary`, mesmo para badges |
| `useDarkMode()` | não era um hook; não reagia a mudanças |
| Documentação | "3 níveis" de raio/sombra para 4 e 5 reais; ligação para ficheiro inexistente |

---

## Como reproduzir

```bash
node scripts/check-contrast.mjs        # 144 verificações de contraste (texto e não-texto)
node scripts/check-vars.mjs            # variáveis CSS declaradas
node scripts/build-tokens-json.mjs     # regenera tokens.json
node design-system/scripts/find-legacy-classes.mjs   # a partir da raiz do projeto (precisa de src/components)
```

Verificações feitas na revisão (fora desta pasta, por precisarem de dependências): compilação `tsc --strict --noUnusedLocals` de `index.ts` e dos exemplos com TypeScript 5 e `@types/react` 18; análise sintática do CSS com PostCSS 8.

---

## Limites desta auditoria

- **Não foi testado no seu app.** Os valores vêm de cálculo e compilação, não de capturas do app a correr. A migração tem uma etapa de validação visual por rota.
- **Tailwind v4:** a análise de colisões baseia-se nos nomes das variáveis e classes do tema do Tailwind v4 e na sintaxe de imports do guia v1. Não foi executada uma build com Tailwind.
- **Leitores de ecrã e dispositivos reais:** o sistema segue os padrões WAI-ARIA e HTML nativo (`<dialog>`, `<label>`…), mas só um teste com NVDA/VoiceOver/TalkBack e dispositivos de toque o confirma.
- **Contraste:** WCAG 2.x calcula luminância relativa; para texto muito fino sobre fundos coloridos, o futuro APCA pode dar resultados diferentes.
- **Reavaliação 13/10/2026.** Único ponto retirado: H2 (1/2). Para voltar a 90/90: executar o `SCREEN-READER-TEST.md` com NVDA/VoiceOver/TalkBack sem falhas.
- **90/90 não é um limite.** Qualquer nova cor, componente ou tema deve voltar a passar pelos scripts.
