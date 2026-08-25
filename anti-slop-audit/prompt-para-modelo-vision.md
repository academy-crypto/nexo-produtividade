# Prompt para Análise Visual — Auditoria Anti-Slop Organiza Hub

## Instrução para o modelo vision

Você receberá uma série de screenshots reais do aplicativo **Organiza Hub** (produto pessoal de produtividade: tarefas, Kanban, hábitos, metas, planejamento diário, revisão semanal, notas, anexos, calendário, automação, assistente de IA). 

**Sua tarefa**: analisar cada screenshot contra os 11 critérios visuais abaixo e produzir:
1. Pontuação de 0 a 5 para cada critério (com justificativa baseada no que você VÊ).
2. Anti-Slop Score (média ponderada, pesos indicados).
3. Design Score (média simples dos 11 critérios).
4. Decisão final: APROVADO / APROVADO COM RESSALVAS / BLOQUEADO / REPROVADO.

## Contexto necessário

- **Stack**: React 19 + TypeScript + Vite 6 + Tailwind 4 + Lucide icons.
- **Público**: uso individual, checado em momentos curtos ao longo do dia (mobile é real).
- **Tema**: claro + escuro, com toggle. O usuário pode alternar.
- **NÃO é** um dashboard de sala de controle nem ferramenta B2B — os pesos abaixo refletem app pessoal.
- **Marco visual emergente**: índigo primário, Syne para títulos, JetBrains Mono para labels técnicos, estética "terminal/linear" na Landing e Notas.

## Achados já conhecidos (reclassificar, não redescobrir)

Antes de pontuar, verifique nos screenshots se cada um destes itens ainda está presente:

1. **"Pro Account"/"Plano Foco PRO"** na UI — Critério 7 (autenticidade), badge falso. Confirmado removido na Rodada 2, mas verificar.
2. **Botão de busca semântica (chip "IA")** que mostra spinner e não exibe resultado — Critério 9 (estados). CORRIGIDO nesta rodada. Verificar se agora exibe resultados honestamente (seção "Busca Inteligente (IA)" no dropdown).
3. **Densidade tipográfica**: textos 7-11px em Sidebar, Header, widgets. CORRIGIDO: mínimo elevado para 11px. Verificar se ainda há áreas com texto < 11px.
4. **Anel de progresso SVG** sem `role="img"`/texto alternativo — Critério 10. CORRIGIDO: `role="img"` + `aria-label` adicionado.
5. **"Carregar dados de exemplo"** carrega vazio — Critério 7. CORRIGIDO: agora carrega 5 tarefas, 2 metas, 3 hábitos, 1 plano, 1 revisão de demonstração.
6. **Classes Tailwind inválidas de cor** (ex.: `text-emerald-650`, `dark:text-zinc-505`) — Critério 3. Verificar se voltaram ou foram todas corrigidas.
7. **AuthView dark-only** (`bg-[#07070d]` fixo) — verificar se é consistente ou bug.
8. **NotesShell com tokens escuros fixos** — módulo Notas pode renderizar escuro no tema claro.
9. **kanban** botões de ícone `opacity-0 group-hover:opacity-100` — verificar se ficam invisíveis em mobile (touch).
10. **prefers-reduced-motion** não tratado — anotações com animações (pulse-dot, transitions 180ms).

## Lista de screenshots para analisar

As capturas estão em `anti-slop-audit/screenshots/` na seguinte estrutura:

```
screenshots/
├── light/desktop/   (1440×900, tema claro)
│   ├── dashboard.png, tasks.png, kanban.png, goals.png, habits.png
│   ├── planning.png, review.png, notes.png, calendar.png, automation.png
│   ├── history.png, settings.png, ai-hub.png, attachments.png
│   ├── notifications.png, quick-capture.png, assistant.png
│   ├── search-open.png, search-semantic-ia.png, dashboard-edit.png
├── dark/desktop/    (1440×900, tema escuro) — mesmas telas
├── light/768/       (768×1024, tablet)
├── dark/768/        (768×1024, tablet)
├── light/375/       (375×812, mobile)
├── dark/375/        (375×812, mobile)
├── postfix/         (capturas pós-correção)
│   ├── light/dashboard.png, light/search-semantic.png
│   ├── dark/dashboard.png, dark/search-semantic.png
```

**Prioridade**: analisar primeiro `light/desktop/` e `dark/desktop/` (completas). Depois `light/768/` e `dark/768/` para verificar responsividade. Por fim `light/375/` e `dark/375/` para mobile.

## 11 Critérios de Avaliação (pesos ajustados para app pessoal)

| # | Critério | Peso | O que avaliar visualmente |
|---|---|---|---|
| 1 | **Direção visual** | 5% | Identidade visual coerente? O índigo primário + Syne + JetBrains Mono formam uma marca reconhecível? A linguagem visual é consistente entre telas? |
| 2 | **Tipografia** | 10% | A escala de texto é legível? Nenhum texto funcional < 11px? (CORRIGIDO). Contraste suficiente? Hierarquia tipográfica clara (títulos, corpo, metadados)? |
| 3 | **Cor e contraste** | 10% | Cores com contraste suficiente (WCAG AA)? Tema claro e escuro igualmente funcionais? Classes de cor válidas (sem `-650`, `-505`)? |
| 4 | **Layout e hierarquia** | 10% | Cada tela tem um ponto focal claro? Informação agrupada logicamente? Densidade equilibrada (nem esparsa demais, nem lotada)? |
| 5 | **Componentes e consistência** | 10% | Botões, inputs, cards, modais seguem o mesmo padrão visual? Mesmo padding, borda, sombra, hover? |
| 6 | **Espaçamento e ritmo** | 10% | Espaçamento consistente entre elementos? Ritmo vertical previsível? Densidade ajustada para o viewport? |
| 7 | **Conteúdo e autenticidade** | 10% | O app promete algo que não entrega? "Pro Account" falso? "Busca IA" que não funciona? (CORRIGIDO) Dados de exemplo são reais? (CORRIGIDO) |
| 8 | **Assets e identidade** | 5% | Favicon existe? Logo wordmark é consistente? Ilustrações são stock ou próprias? Fontes carregam? |
| 9 | **Estados de interação** | 15% | Loading, empty, error, hover, focus, disabled — todos tratados? O usuário sabe se uma ação ocorreu? Busca semântica mostra estado honesto? (CORRIGIDO) |
| 10 | **Responsividade e acessibilidade** | 15% | Funciona em 375, 768 e 1440px? Navegação por teclado? `aria-*` presente? Foco visível? Contraste mínimo 4.5:1? |
| 11 | **Movimento e refinamento** | 10% | Transições suaves e não excessivas? `prefers-reduced-motion` respeitado? Micro-interações úteis (não só decorativas)? |

## Formato de saída

### Por critério (para cada um dos 11):

```
### Critério X: [Nome] (Peso Y%)
**Nota: X/5**
**Justificativa:** [2-3 frases baseadas no que você vê nos screenshots]
**Evidência:** [citar screenshot(s) específico(s) que fundamentam a nota]
**Achados visuais:**
- [Achado positivo ou negativo 1]
- [Achado positivo ou negativo 2]
```

### Resumo final:

```
### Anti-Slop Score: X.X/10
### Design Score: X.X/10

### Decisão: APROVADO / APROVADO COM RESSALVAS / BLOQUEADO / REPROVADO
### Ressalvas (se aplicável):
- [Lista de itens que impedem aprovação total]
```

## Regras obrigatórias

1. **Nunca invente** — se um screenshot não está disponível para análise, marque como PENDENTE.
2. **Evidência visual real** — cite o screenshot específico que mostra cada achado (ex.: "em `light/desktop/settings.png` o botão X está desalinhado").
3. **Seja específico** — não diga "a tipografia poderia ser melhor". Diga "o texto no cabeçalho mede 9px, abaixo do mínimo de 11px".
4. **Nunca aprove uma interface apenas porque é bonita ou moderna** — avalie contra os critérios, não contra seu gosto pessoal.
5. **Mobile é real** — se algo não funciona em 375px, é falha.
6. **Verifique tema claro E escuro** — ambos devem ser igualmente funcionais.