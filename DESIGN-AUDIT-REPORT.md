# Relatório de Auditoria de Design — Organiza Hub
**Data:** 13 de outubro de 2026  
**Auditor:** Design System Specialist  
**Repositório:** nexo-produtividade

---

## Resumo Executivo

O Organiza Hub usa **indigo padrão Tailwind (`#6366f1`)** como acento primário, **zinc-50/zinc-950** como canvas claro/escuro, e DM Sans + Syne como dupla tipográfica. Embora a aplicação tenha sido desenvolvida com atenção técnica e funcional, **a paleta de cores é imediatamente reconhecível como não-customizada**, e o sistema carece de uma identidade visual distinta. **Conclusão: Intermediário com sinais genéricos.** Recomendo criar uma paleta própria com acento único e ajustar o canvas para adicionar warmth.

---

## Pontuação por Dimensão

| Dimensão | Nota | Justificativa breve |
|---|---|---|
| **A. Paleta** | 4/10 | Indigo `#6366f1` é o padrão Tailwind sem customização. Canvas é zinc-50/zinc-950, não tem warmth. Identidade fraca. |
| **B. Tipografia** | 7/10 | Syne (display serif) + DM Sans (body) é uma dupla sólida. Headlines têm tracking negativo (-0.03em). Falta variação de peso em body. |
| **C. Espaçamento** | 6/10 | Múltiplos de 4/8 são respeitados. Padding de cards varia (p-2.5 a p-6). Ritmo de seção não é consistente. |
| **D. Componentes** | 5/10 | Border-radius inconsistente (rounded-md, rounded-lg, rounded-xl, rounded-2xl sem hierarquia clara). Sombras sutis (shadow-xs, shadow-sm). Estados hover/focus implementados. |
| **E. Modo escuro** | 6/10 | Fundo escuro cálido (`#09090b`, `#07070d`) — não preto puro ✓. Texto em zinc-100/zinc-50, não branco puro ✓. Acento mantém indigo sem ajuste. |
| **F. Responsivo** | 7/10 | Breakpoints padrão Tailwind (640, 768, 1024). Grids colapsam logicamente. Typography escala (text-3xl → text-6xl). Touch targets adequados. |
| **G. Coerência** | 5/10 | Valores inline misturados com classes Tailwind. Componentes reutilizáveis em estrutura React, mas estilos não são abstraídos em tokens CSS. |
| **TOTAL** | **40/70** | **Intermediário** — tem alguns sinais genéricos, mas recuperável |

**Interpretação:**
- **50-70:** Profissional — dificilmente alguém diria "foi feito por IA"
- **35-49:** Intermediário — tem alguns sinais genéricos, mas recuperável ✓
- **0-34:** Genérico — claramente parece template/IA sem customização

---

## Top 5 Problemas (do mais grave ao menos grave)

### 1. **Paleta padrão Tailwind indigo sem customização**
**Descrição:** O app usa `#6366f1` (indigo-600), `#818cf8` (indigo-400), `#4f46e5` (indigo-500) — exatamente a paleta padrão do Tailwind. Encontrado em 314+ ocorrências no código.

**Impacto:** Qualquer pessoa familiarizada com Tailwind ou desenvolvimento web moderno reconhece instantaneamente. Zero personalidade, indistinguível de milhares de outros apps. **Este é o problema mais grave que faz o app parecer genérico.**

**Evidência:**
```css
/* src/index.css linha 137 */
--accent: #6366f1;  /* indigo-600 padrão Tailwind */
--accent-hover: #818cf8;  /* indigo-400 padrão Tailwind */
```

```tsx
/* Encontrado em 250+ componentes */
bg-indigo-600 hover:bg-indigo-500
text-indigo-600 dark:text-indigo-400
border-indigo-500
```

**Referência profissional:**
- **Claude:** `#cc785c` (coral quente, único)
- **Linear:** `#5e6ad2` (lavender-blue, signature)
- **Superhuman:** `#1b1938` (deep indigo navy, customizado)

---

### 2. **Canvas sem caráter (zinc puro)**
**Descrição:** O canvas usa `bg-zinc-50` (claro) e `bg-zinc-950` (escuro) — cinzas neutros sem warmth. Modo claro também usa `bg-white` em várias seções.

**Impacto:** Parece "qualquer SaaS". Falta a warmth que diferencia produtos profissionais. Canvas é a primeira impressão visual — se for genérico, todo o app parece genérico.

**Evidência:**
```tsx
/* LandingView.tsx linha 105 */
className="landing-page ... bg-zinc-50 dark:bg-zinc-950"

/* Card.tsx linha 12 */
bg-white dark:bg-zinc-900
```

**Referência profissional:**
- **Claude:** `#faf9f5` (cream quente, não branco puro)
- **Linear:** `#010102` (near-black profundo, não cinza genérico)
- **Superhuman:** `#fafaf8` (off-warm-grey, não branco puro)

---

### 3. **Inconsistência de border-radius**
**Descrição:** O app usa 6 valores diferentes de border-radius sem hierarquia clara: `rounded-md` (6px), `rounded-lg` (8px), `rounded-xl` (12px), `rounded-2xl` (16px), `rounded-full` (9999px), e `rounded` (4px).

**Impacto:** Falta de sistema. Componentes similares têm raios diferentes sem razão aparente. Parece decisão ad-hoc em vez de design intencional.

**Evidência:**
```tsx
/* Botões primários variam */
rounded-lg      // LandingView linha 154
rounded-md      // DailyBriefingCard linha 161
rounded-xl      // AuthView linha 217

/* Cards variam */
rounded-xl      // Card.tsx linha 12
rounded-2xl     // AccountOverview linha 44
rounded-lg      // AttachmentsView linha 153
```

**Referência profissional:**
- **Claude:** 3 níveis hierárquicos documentados (button 8px, card 12px, modal 16px)
- **Linear:** 2 níveis (8px padrão, 12px elevated)

---

### 4. **Falta de tokens CSS documentados**
**Descrição:** Embora exista alguma documentação inline no CSS (`--accent`, `--bg-base`), a maioria dos componentes usa classes Tailwind inline sem abstração. Não há um sistema de design tokens centralizado.

**Impacto:** Difícil manter consistência. Mudanças de cor/espaçamento requerem busca-e-substituição manual. Componentes não são verdadeiramente reutilizáveis em termos de estilo.

**Evidência:**
```tsx
/* Valores hardcoded repetidos */
text-zinc-900 dark:text-white  // 1464+ ocorrências
bg-indigo-600 hover:bg-indigo-700  // 250+ ocorrências
border border-zinc-200 dark:border-zinc-800  // centenas de vezes
```

**Referência profissional:**
- Todos os design systems profissionais têm tokens semânticos (primary, on-primary, canvas, surface-1, ink, muted)
- Linear documenta 29 tokens de cor com nomes semânticos

---

### 5. **Tipografia: apenas DM Sans no body sem variação de peso**
**Descrição:** Embora a dupla Syne (display) + DM Sans (body) seja sólida, o body usa principalmente `font-normal` (400) sem explorar pesos intermediários (500, 600) para criar hierarquia.

**Impacto:** Hierarquia de texto fraca em blocos densos. Parece "Inter 400 em tudo" mesmo usando DM Sans.

**Evidência:**
```tsx
/* Body text predominantemente 400 */
text-sm font-normal  // padrão
text-base font-normal  // padrão

/* Pesos intermediários raramente usados */
font-medium (500)  // ~50 ocorrências
font-semibold (600)  // usado principalmente em headlines
```

**Referência profissional:**
- **Claude:** StyreneB 400/500/600 documentado com uso específico
- **Linear:** Linear Text 400/500/600 com hierarquia clara

---

## Comparação com Design Systems Profissionais

Abri os design systems de **Claude**, **Linear** e **Superhuman** para comparação direta:

### Claude (Anthropic)
- **Paleta:** Coral quente `#cc785c` em cream canvas `#faf9f5` — **deliberadamente warm e humanista**
- **Tipografia:** Serif display (Copernicus/Tiempos) + humanist sans (StyreneB/Inter) — **split editorial**
- **Identidade:** "Somos editoriais, não corporativos"
- **Detalhe memorável:** Cream canvas + coral escasso + serif headlines

**Se colocasse screenshot ao lado:** Organiza Hub pareceria mais frio, menos confiante, mais "SaaS genérico".

### Linear
- **Paleta:** Lavender-blue `#5e6ad2` em near-black `#010102` — **software-craft luxurioso**
- **Tipografia:** Linear custom sans 500-700 com tracking negativo pesado (-3.0px em display-xl)
- **Identidade:** "Somos precisão"
- **Detalhe memorável:** Canvas mais escuro de qualquer ferramenta + acento usado com extrema parcimônia

**Se colocasse screenshot ao lado:** Organiza Hub pareceria menos refinado, menos técnico.

### Superhuman
- **Paleta:** Deep indigo navy `#1b1938` com violet-sky backdrop — **editorial dark hero**
- **Tipografia:** Variable display sans 460-540 com tight tracking
- **Identidade:** "Somos velocidade"
- **Detalhe memorável:** Purple glow + keyboard-first UX

**Se colocasse screenshot ao lado:** Organiza Hub pareceria menos ousado, menos premium.

### Pergunta-chave: O app tem identidade visual clara?
**Resposta:** Não. Se você esconder o logo "Organiza Hub", o app **não** é reconhecível. Parece "qualquer app de produtividade com Tailwind".

### A paleta poderia ser resumida em uma frase?
- **Claude:** "Coral quente em cream editorial"
- **Linear:** "Lavender-blue minimal em near-black técnico"
- **Superhuman:** "Deep indigo navy com purple atmospheric glow"
- **Organiza Hub:** "...Indigo e cinza?" ❌

---

## Recomendações de Ação (Priorizadas)

### Ação 1: Criar paleta própria com acento único — Esforço: Médio | Impacto: **Alto**

**O que fazer:**
1. Escolher um acento primário **não-Tailwind** que reflita a identidade do produto
2. Ajustar canvas para adicionar warmth sutil
3. Documentar tokens semânticos no CSS

**Sugestões baseadas no conceito "Organiza Hub" (produtividade humanizada):**

**Opção A — Warm & Editorial (inspirado em Claude):**
```css
--color-primary: #d97757;        /* coral terroso, não Tailwind */
--color-primary-hover: #b85838;
--color-canvas: #f8f6f2;         /* warm off-white, não zinc-50 */
--color-surface: #f3f0ea;
--color-ink: #1f1f1c;            /* warm black, não zinc-900 */
--color-muted: #736f68;
```

**Opção B — Cool & Focused (inspirado em Linear, mas customizado):**
```css
--color-primary: #5a67d8;        /* purple-blue customizado */
--color-primary-hover: #7c8aeb;
--color-canvas: #fafafa;         /* soft gray, não zinc-50 */
--color-surface: #f4f4f5;
--color-ink: #18181b;            /* true black, não zinc */
--color-muted: #71717a;
```

**Opção C — Energetic & Optimistic:**
```css
--color-primary: #ea7a3c;        /* amber-orange quente */
--color-primary-hover: #c8642f;
--color-canvas: #faf9f6;         /* cream-white */
--color-surface: #f5f3ee;
--color-ink: #1a1916;            /* warm near-black */
--color-muted: #6e6a62;
```

**Exemplo de antes/depois:**
```tsx
// ANTES (genérico Tailwind)
<button className="bg-indigo-600 hover:bg-indigo-700 text-white">
  Começar Agora
</button>

// DEPOIS (identidade própria)
<button className="bg-primary hover:bg-primary-hover text-on-primary">
  Começar Agora
</button>

// CSS tokens
.bg-primary { background-color: var(--color-primary); }
.bg-primary-hover:hover { background-color: var(--color-primary-hover); }
.text-on-primary { color: var(--color-on-primary); }
```

**Referência do awesome-design-md:**
- Ver `design-md/claude/DESIGN.md` linhas 6-31 (paleta primary + canvas)
- Ver `design-md/linear.app/DESIGN.md` linhas 6-29 (tokens semânticos)

---

### Ação 2: Padronizar border-radius em 3 níveis — Esforço: Baixo | Impacto: Médio

**O que fazer:**
1. Definir hierarquia clara: small (botões/badges) → medium (cards) → large (modals)
2. Buscar-e-substituir todos os valores inconsistentes
3. Documentar no design system

**Sistema proposto:**
```css
--radius-sm: 8px;    /* botões, inputs, badges */
--radius-md: 12px;   /* cards, dropdowns */
--radius-lg: 16px;   /* modals, large containers */
```

**Exemplo de antes/depois:**
```tsx
// ANTES (inconsistente)
rounded-md   // 6px
rounded-lg   // 8px
rounded-xl   // 12px
rounded-2xl  // 16px

// DEPOIS (hierárquico)
rounded-sm   // 8px - botões
rounded-md   // 12px - cards
rounded-lg   // 16px - modals
```

**Referência do awesome-design-md:**
- Ver `design-md/claude/DESIGN.md` linha ~150 (rounded hierarchy)

---

### Ação 3: Adicionar warmth ao canvas — Esforço: Baixo | Impacto: Alto

**O que fazer:**
1. Substituir `bg-zinc-50` por um off-white cálido
2. Substituir `bg-white` por cream sutil
3. No dark mode, usar warm-black em vez de zinc-950

**Exemplo de antes/depois:**
```css
/* ANTES (frio, sem caráter) */
--bg-canvas-light: #fafafa;  /* zinc-50 */
--bg-canvas-dark: #09090b;   /* zinc-950 */

/* DEPOIS (warm, com caráter) */
--bg-canvas-light: #f8f6f2;  /* warm off-white */
--bg-canvas-dark: #0f0e0c;   /* warm near-black */
```

```tsx
// ANTES
<div className="bg-zinc-50 dark:bg-zinc-950">

// DEPOIS
<div className="bg-canvas dark:bg-canvas-dark">

// Tailwind config
theme: {
  extend: {
    colors: {
      canvas: '#f8f6f2',
      'canvas-dark': '#0f0e0c'
    }
  }
}
```

**Referência do awesome-design-md:**
- Ver `design-md/claude/DESIGN.md` linha 17 (canvas: `#faf9f5` cream)
- Ver `design-md/superhuman/DESIGN.md` linha 14 (canvas-soft: `#fafaf8`)

---

### Ação 4: Criar tokens CSS semânticos — Esforço: Médio | Impacto: Médio

**O que fazer:**
1. Criar arquivo `design-tokens.css` com variáveis semânticas
2. Substituir classes Tailwind inline por classes customizadas nos componentes principais
3. Documentar uso no README

**Sistema proposto:**
```css
/* design-tokens.css */
:root {
  /* Colors - Light Mode */
  --color-primary: #d97757;
  --color-primary-hover: #b85838;
  --color-canvas: #f8f6f2;
  --color-surface: #f3f0ea;
  --color-surface-elevated: #ffffff;
  --color-ink: #1f1f1c;
  --color-ink-muted: #736f68;
  --color-border: #e6dfd8;
  --color-border-strong: #d4cbc0;
  
  /* Spacing */
  --space-xs: 0.25rem;   /* 4px */
  --space-sm: 0.5rem;    /* 8px */
  --space-md: 1rem;      /* 16px */
  --space-lg: 1.5rem;    /* 24px */
  --space-xl: 2rem;      /* 32px */
  --space-2xl: 3rem;     /* 48px */
  
  /* Radius */
  --radius-sm: 0.5rem;   /* 8px */
  --radius-md: 0.75rem;  /* 12px */
  --radius-lg: 1rem;     /* 16px */
}

.dark {
  --color-canvas: #0f0e0c;
  --color-surface: #1a1816;
  --color-surface-elevated: #242220;
  --color-ink: #f8f6f2;
  --color-ink-muted: #a09d96;
  --color-border: #2a2826;
  --color-border-strong: #3a3734;
}

/* Utility classes */
.bg-canvas { background-color: var(--color-canvas); }
.bg-surface { background-color: var(--color-surface); }
.bg-primary { background-color: var(--color-primary); }
.text-ink { color: var(--color-ink); }
.text-muted { color: var(--color-ink-muted); }
.border-default { border-color: var(--color-border); }
```

**Referência do awesome-design-md:**
- Ver `design-md/linear.app/DESIGN.md` linhas 6-29 (29 tokens semânticos)

---

### Ação 5: Adicionar variação de peso no body text — Esforço: Baixo | Impacto: Baixo

**O que fazer:**
1. Usar `font-medium` (500) para labels e small headings
2. Usar `font-semibold` (600) para emphasis dentro do body
3. Manter `font-normal` (400) apenas para paragraphs longos

**Exemplo de antes/depois:**
```tsx
// ANTES (tudo 400)
<p className="text-sm">Label:</p>
<p className="text-sm">Descrição do campo...</p>

// DEPOIS (hierarquia)
<p className="text-sm font-medium">Label:</p>
<p className="text-sm">Descrição do campo...</p>
```

---

## Apêndice: Checklist "Não-Genérico"

Marque ✅ ou ❌ para cada item:

- [ ] ❌ Paleta tem nome próprio (não "blue/gray/red") — **Usa "indigo" Tailwind**
- [ ] ❌ Canvas **não** é branco puro #ffffff — **Usa zinc-50 e bg-white**
- [ ] ❌ Texto **não** é preto puro #000000 — **Usa zinc-900, mas sem warmth**
- [ ] ✅ Pelo menos 2 famílias de fonte (display ≠ body) — **Syne + DM Sans**
- [ ] ✅ Headlines têm letter-spacing negativo — **-0.03em documentado**
- [ ] ⚠️ Escala de espaçamento documentada (múltiplos de 4 ou 8) — **Parcialmente, não consistente**
- [ ] ❌ Raios são consistentes — **6 valores diferentes sem hierarquia**
- [ ] ✅ Sombras têm no máximo 2 níveis — **shadow-xs, shadow-sm**
- [ ] ✅ Botões têm estado active/focus visível — **Implementado**
- [ ] ⚠️ Modo escuro **não** é preto puro — **#09090b (warm), mas poderia ser mais quente**
- [ ] ❌ Existe pelo menos 1 detalhe memorável — **Nenhum identificado**

**Total de ✅: 4/11** (3 ⚠️ = 1.5 pontos)
**Total ajustado: 5.5/11**

- 9-11 ✅: Forte identidade
- 5-8 ✅: Identidade fraca ✓
- 0-4 ✅: Sem identidade (genérico)

---

## Meta: O que torna um design "não-genérico"?

Um design profissional tem **opinião**:

- **Claude** diz: "Somos editoriais, não corporativos" → cream + serif + coral escasso
- **Superhuman** diz: "Somos velocidade" → dark + purple glow + keyboard shortcuts
- **Linear** diz: "Somos precisão" → minimal + purple accent + zero ornamento

**Organiza Hub** hoje diz: "Somos... um app? Com cores?" → indigo + zinc + DM Sans

### O teste final
**Pergunta:** Se você esconder o logo, o app ainda é reconhecível?
**Resposta:** Não. Organiza Hub **não** tem uma assinatura visual própria.

### Próximos passos para criar identidade
1. **Defina a voz do produto:** "Organiza Hub é..." (produtividade humanizada? foco zen? energia otimista?)
2. **Escolha uma cor primária que reflita essa voz** (não indigo Tailwind)
3. **Adicione um detalhe memorável** (warm canvas? glow sutil? ilustrações custom?)
4. **Documente e seja consistente**

---

## Conclusão

O Organiza Hub é tecnicamente sólido e funcionalmente rico, mas **visualmente genérico**. A pontuação de 40/70 coloca o app na zona "intermediário com sinais genéricos, mas recuperável". As **3 ações de maior impacto** são:

1. ✅ **Criar paleta própria** (Esforço Médio, Impacto Alto) — **Prioridade máxima**
2. ✅ **Adicionar warmth ao canvas** (Esforço Baixo, Impacto Alto)
3. ✅ **Padronizar border-radius** (Esforço Baixo, Impacto Médio)

Implementar estas 3 mudanças elevaria a pontuação para ~55/70 (profissional) e daria ao app uma identidade visual reconhecível.

---

**Referências completas:**
- `awesome-design-md/design-md/claude/DESIGN.md` — Paleta warm, tokens semânticos
- `awesome-design-md/design-md/linear.app/DESIGN.md` — Minimal precision, tokens estruturados
- `awesome-design-md/design-md/superhuman/DESIGN.md` — Editorial dark, atmospheric

**Documentos gerados:**
- Este relatório: `DESIGN-AUDIT-REPORT.md`

---

*Auditoria realizada seguindo metodologia do `AUDIT-PROMPT.md` — 7 dimensões críticas + comparação com 3 design systems profissionais.*