# DESIGN.md — Organiza Hub

> Sistema de design consolidado. Junta o vocabulário gerado pelo Stitch
> (linguagem de marca, sistema de elevação, hierarquia de forma) com os
> valores reais já em produção no código (`src/index.css`, componentes
> `.tsx`), corrigindo os dois pontos onde o Stitch divergiu do projeto real:
> paleta (Zinc + Indigo puro, não o token M3 arroxeado que ele gerou) e
> ícones (`lucide-react`, não Material Symbols). Documento de referência
> para qualquer prompt futuro no Stitch, no Antigravity, ou em qualquer PR
> de UI no código.
>
> **Atualização**: acrescentada a Secção 12, com base em pesquisa sobre o
> fenómeno documentado em 2026 como "the Purple Problem"/"AI slop design"
> (gradiente indigo→roxo, fonte Inter, grid de 3 cards com ícone fino no
> topo, hero centralizado com 1 CTA). Esses quatro sinais viraram
> reconhecíveis como "feito por IA sem curadoria" precisamente por
> ubiquidade — a origem é o `bg-indigo-500` padrão do Tailwind UI absorvido
> em massa pelos dados de treino dos modelos. Este projeto já usa indigo
> como cor de marca (decisão anterior a esta pesquisa, mantida), mas a
> Secção 12 existe para garantir que o indigo aqui é uma escolha deliberada
> e contida — nunca gradiente, nunca a "média" que qualquer ferramenta de
> IA geraria sem direção.

---

## 1. Identidade e tom

Organiza é uma bancada de trabalho digital para uma pessoa só — não um
painel corporativo. A estética é de **minimalismo funcional com um toque
editorial**: interface densa o suficiente para gente que já usa a
ferramenta a sério, mas com uma tipografia de destaque (Syne) que evita o
visual "genérico de SaaS". A referência de tom é Linear: rápido, sem
ornamento, sem gamificação vazia. A resposta emocional que a interface deve
provocar é de **controlo calmo** — o sistema desaparece para deixar o
trabalho da pessoa em primeiro plano.

## 2. Cor

Fonte de verdade: `src/index.css` + uso real nos componentes. Não usar os
tokens Material 3 (`surface-container`, `on-primary-container`, etc.) que o
Stitch gerou por conta própria — são um sistema à parte, mais rico em
nuance, mas inconsistente com o que já está implementado.

| Papel | Light mode | Dark mode |
|---|---|---|
| Fundo de página | `zinc-50` (#FAFAFA) | `zinc-950` (#09090B) |
| Superfície de card/sidebar | branco, borda `zinc-200` | `zinc-900`, borda `zinc-800` |
| Superfície de modal/popover | branco + `shadow-sm` | `zinc-900` + `shadow-sm` |
| Texto principal | `zinc-900` | `zinc-50` |
| Texto secundário | `zinc-500` | `zinc-400` |
| Cor primária (ações, foco, progresso, nav ativo) | `indigo-600` (#4F46E5) | `indigo-500` |
| Fundo de item ativo na sidebar | `indigo-50` | `indigo-950` |

Cores de status (uso pontual, nunca competindo com o indigo primário):
- Sucesso / concluído / streak ativo: `emerald-500`
- Atenção / adiado / prioridade média: `amber-500`
- Crítico / perigo / prioridade alta: `red-500`
- Em andamento / prioridade baixa: `zinc-400` ou `blue-500` conforme o contexto (baixa = neutro, em andamento = azul)

Regra herdada do Stitch, boa e para manter: cor de status é para *label,
badge e ícone pequeno* — nunca para preencher uma área grande da UI.
Contraste mínimo 4.5:1 em qualquer texto funcional, mesmo em badges pequenos.

**Proibido**: qualquer gradiente indigo→roxo/violeta em botão, faixa de CTA,
fundo de secção ou hero. O indigo aqui é sempre cor chapada (`indigo-600`
sólido). Gradiente é o sinal nº1 de "feito por IA sem direção" catalogado
na Secção 12 — a única exceção tolerada é o "shine" de 1px branco a 10% de
opacidade na borda superior interna de um botão primário (Secção 10), que é
um detalhe tátil, não um preenchimento gradiente da superfície inteira.

## 3. Tipografia

Estratégia de três fontes, mantida do Stitch porque já reflete o que o
`index.css` real declara:

| Uso | Fonte | Peso |
|---|---|---|
| Títulos de página e headers de secção | Syne | 600–800 |
| Texto de leitura longa, corpo geral, botões | DM Sans | 400–600 |
| Labels pequenos, tooltips, tabelas densas | Inter | 400–500 |
| Dados técnicos: IDs, timestamps, conteúdo de notas, código | JetBrains Mono | 400–500 |

Escala sugerida (px / line-height): display 42/48 · headline-lg 32/40 ·
headline-md 24/32 · body-lg 18/28 · body-md 16/24 · body-sm 14/20 ·
label-md 13/18.

## 4. Forma e espaçamento

- Cards, modais, containers grandes: `rounded-xl` (1.5rem)
- Botões, inputs, elementos interativos: `rounded-lg` (0.5rem) — a
  diferença de raio entre "container" e "ação" é deliberada, não cosmética
- Badges e tags pequenas: `rounded-md` (0.25rem)
- Unidade de espaçamento base: 4px. Gutter entre cards: 24px (desktop) /
  16px (mobile)
- Largura máxima de conteúdo: 1440px, centralizado com margem crescente além disso
- Densidade "compact-first": padding de 8–12px em listas e tabelas, nunca
  ao custo de alvos de toque menores que 40px de altura

## 5. Elevação

Sem sombras pesadas — profundidade por contorno e camadas tonais:

- **Nível 0 (fundo)**: `zinc-50` light / `zinc-950` dark
- **Nível 1 (cards, sidebar)**: branco + borda 1px `zinc-200` (light);
  `zinc-900` + borda 1px `zinc-800` (dark)
- **Nível 2 (modal, popover, dropdown)**: `shadow-sm` (blur 4px, opacidade
  0.05) para descolar do fundo
- **Foco de teclado/acessibilidade**: anel de 2px em `indigo-500`, offset
  de 2px

## 6. Ícones

`lucide-react`, `stroke-width` 1.5–2px, nunca preenchido — exceto para
indicar um estado de toggle ativo (ex: hábito marcado, favorito). **Não
usar Material Symbols** (divergência do primeiro output do Stitch a
corrigir manualmente ao portar qualquer tela gerada).

## 7. Header

- Altura fixa ~64px, borda inferior 1px `zinc-200`/`zinc-800`, fundo igual
  ao Nível 0 (não elevado — o header não "flutua" sobre o conteúdo)
- Da esquerda para a direita: campo de busca global (input com ícone de
  lupa, placeholder "Buscar tarefas, metas ou documentos...", `rounded-lg`,
  fundo `zinc-50`/`zinc-950`, expande para dropdown de resultados agrupados
  por tipo ao digitar), depois — colado à direita — toggle de dark/light
  mode (ícone sol/lua), sino de notificações (com ponto vermelho quando há
  novidade), e nome/avatar do utilizador
- Em mobile: campo de busca colapsa para um ícone que expande ao tocar;
  ícone de menu hambúrguer aparece à esquerda para abrir a sidebar em drawer

## 8. Sidebar

- Largura 260px expandida / 64px colapsada (só ícones, com tooltip do label
  ao passar o mouse), transição suave entre os dois estados
- Fundo Nível 1, borda direita 1px
- Topo: logo "Organiza Hub" (Syne, peso 700) + subtítulo "Personal
  Productivity" (Inter, `zinc-500`, tamanho pequeno) — desaparece o
  subtítulo quando colapsada, mantém só o ícone do logo
- Item "Dashboard" isolado no topo da navegação, com um separador fino
  abaixo dele antes dos grupos
- Três grupos de navegação com 8px de espaço vertical entre itens dentro do
  mesmo grupo, e um separador fino entre grupos:
  1. Operacional: Tarefas, Kanban, Planejamento, Calendário, Notas
  2. Estratégico: Metas, Hábitos, Revisão Semanal
  3. Sistema: Histórico, Automação
- Item ativo: fundo `indigo-50`/`indigo-950` + barra vertical de 3px em
  `indigo-500` na borda esquerda do item + ícone e texto em `indigo-600`/
  `indigo-400`; itens inativos em `zinc-600`/`zinc-400`, hover com fundo
  `zinc-100`/`zinc-800` sutil
- Rodapé da sidebar (sempre fixo, separado por linha superior): item
  "Configurações" e, abaixo dele, bloco de perfil (avatar + nome + plano/
  papel, ex: "Alex Rivera — Pro Account") que ao clicar leva para
  Configurações também
- Em mobile: vira drawer full-height sobre o conteúdo, com overlay
  semi-transparente atrás, fecha ao tocar fora ou num item

## 9. Footer

O produto é uma aplicação logada de página única (SPA) sem footer de
navegação dentro da área autenticada — o rodapé da sidebar (item 8) cumpre
esse papel. Footer tradicional só existe na **Landing pública**:
- Faixa fina, fundo Nível 0, borda superior 1px
- Logo pequeno à esquerda (ícone + "Organiza Hub" em Syne, tamanho
  reduzido), ao centro ou à direita: link "Entrar", texto de copyright
  discreto em `zinc-500`/Inter tamanho `label-md`
- Sem redes sociais, sem newsletter, sem mapa de links — mantém a mesma
  economia visual do resto do produto

## 10. Componentes reutilizáveis

- **Botão primário**: fundo `indigo-600`, texto branco, `rounded-lg`,
  padding 10x16px, borda superior interna de 1px branco a 10% de opacidade
  (efeito "shine" sutil), hover escurece levemente, active/pressed reduz
  brilho
- **Botão fantasma (ghost)**: sem fundo, texto `zinc-600`/`zinc-400`, hover
  com fundo `zinc-100`/`zinc-800`
- **Input**: fundo `zinc-50`/`zinc-950`, borda 1px `zinc-200`/`zinc-800`,
  foco troca borda para `indigo-500` + leve anel
- **Badge de prioridade/categoria/status**: `rounded-md`, padding 2x8px,
  texto `label-md` maiúsculo, fundo tonal claro da cor semântica + texto na
  variante escura da mesma cor (nunca fundo sólido saturado)
- **Card**: Nível 1, padding 16–24px, título em `headline-md` ou
  `body-lg` semibold conforme hierarquia da tela
- **Widget de IA flutuante**: botão circular 56px, canto inferior direito,
  fundo `indigo-600/10` com `backdrop-blur-xl`, borda `indigo-500/20`,
  sombra com glow indigo sutil, ícone lucide (`Sparkles` ou `Bot`),
  animação de pulso leve quando inativo para indicar disponibilidade sem
  ser intrusivo

## 11. Dark mode

Ativado via classe `.dark` na raiz (já implementado no projeto real via
`@custom-variant dark`). Todo componente novo tem de ser desenhado com os
dois estados desde o início — nunca "depois adiciono o dark mode". A regra
de Nível 0/1/2 acima já cobre a tradução automática entre os dois temas.

## 12. O que evitar — sinais de "feito por IA sem curadoria"

Catálogo dos quatro sinais mais reconhecíveis em 2026 (a origem de cada um
é o "median" que um modelo de linguagem produz quando ninguém dá direção
explícita) — cada um tem de ser deliberadamente evitado ou quebrado em
qualquer tela nova, do Stitch, do Antigravity, ou escrita à mão:

1. **Gradiente indigo→roxo**: proibido (ver Secção 2). Cor chapada sempre.
2. **Grid de 3 cards com ícone fino no topo** como padrão-reflexo de
   "seção de features": é o layout que os tutoriais de Tailwind usam pra
   ensinar grid, por isso é o que os modelos aprenderam como "seção de
   features". Quebrar deliberadamente: usar 2 blocos assimétricos, ou uma
   lista ao lado de um screenshot real do produto, ou 4/5 itens em vez de
   3, ou qualquer coisa que não seja "três colunas iguais, ícone, título,
   uma frase".
3. **Hero centralizado com título + subtítulo + 1 botão**, sem mais nada de
   específico do produto: sempre acompanhar de algo concreto e real do
   Organiza (mockup estilizado do Dashboard real, um trecho real de
   resposta do assistente de IA com dado do workspace, um screenshot do
   heatmap de hábitos) — nunca um hero "vazio" que serviria pra qualquer
   SaaS genérico.
4. **Fonte Inter como protagonista visual**: Inter fica só para labels
   pequenos e dados densos (Secção 3) — nunca para títulos ou corpo de
   texto em destaque. Reforçar a presença de JetBrains Mono em pelo menos
   um elemento visualmente notado por tela (não só em notas/dados) — é o
   detalhe que mais diferencia o Organiza do "SaaS genérico gerado por IA"
   descrito nas fontes desta pesquisa, porque poucos produtos usam
   monoespaçada como assinatura visual deliberada.

Regra geral por trás dos quatro pontos: qualquer escolha visual só é boa
se for **específica ao Organiza** — um dado real, uma proporção incomum,
um detalhe que exigiu decisão. Se o elemento serviria, sem qualquer
alteração, pra qualquer outro produto de produtividade, é o sinal de que
é a "média" que a IA gera sem direção, e precisa ser trocado.
