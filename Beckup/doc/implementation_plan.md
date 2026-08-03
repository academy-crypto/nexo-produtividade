# Implementation Plan - Redesign do LandingView.tsx (Organiza Hub)

Reescrever o componente `LandingView.tsx` seguindo estritamente as diretrizes do `DESIGN.md` (em especial a Secção 12 — O que evitar / "AI slop design") e incorporando os ajustes finais de consistência e limpeza.

## User Review Required

> [!IMPORTANT]
> **Ajustes de Design, Marca e Limpeza de Código**:
> 1. **Zero Gradientes (Indigo/Roxo)**: Substituição de qualquer fundo gradiente por `indigo-600` chapado sólido (incluindo a hero e a faixa final de CTA). A única exceção é o brilho sutil de 1px no topo do botão primário (`btn-primary-shine`), conforme o DESIGN.md.
> 2. **Consistência de Marca no Logo (`Target`)**: O logo do Organiza Hub manterá o ícone `Target` (igual ao `AuthView.tsx` e resto do produto). Para evitar duplicação, a funcionalidade de "Metas Estratégicas" na grid Bento utilizará exclusivamente o ícone `Flag`.
> 3. **Ícones `lucide-react`**: Uso de ícones `lucide-react` com `strokeWidth` 1.5 a 2.0 (sem preenchimento solido).
> 4. **Paleta Real**: Uso exclusivo dos tokens do projeto (`zinc-950`, `zinc-900`, `zinc-800`, `indigo-600`, `zinc-50`, `zinc-400`), sem tokens M3.
> 5. **Quebra da Grid de 3 Cards**: A seção "Sincronia total entre pensar e fazer" será reestruturada de forma assimétrica (os 2 primeiros pontos em formato texto + mockup interativo do Dashboard; o 3º ponto como destaque isolado em banner da Revisão Semanal).
> 6. **Presença Notável da JetBrains Mono (`font-mono`)**: Presença visual clara no mockup do workspace (dados, badges `14d streak`, tags) e no terminal simulado da IA Gemini.
> 7. **Header com Ações Distintas + Toggle de Tema**: Separar claramente "Entrar" (login) e "Começar Agora" (criar conta), além de incluir o botão de alternância de tema Dark/Light Mode no canto superior direito do header.
> 8. **Precisão Factual de Privacidade**: Eliminar qualquer menção errônea a "totalmente offline / armazenamento local" para dados do produto. A promessa refletirá a arquitetura real (Supabase com *Row Level Security* — RLS por `user_id` — dados isolados por conta, nunca compartilhados).
> 9. **Tom Técnico em Filosofia**: Tom focado no minimalismo técnico (estilo Linear), eliminando clichês e termos descontextualizados.
> 10. **Mockup 100% Nativo CSS e Remoção de Assets Legados**: Mockup interativo totalmente construído em CSS/Tailwind. Os arquivos antigos `public/landing/slide-1.png`, `public/landing/slide-2.png`, `public/landing/slide-3.png` e `scripts/generate-landing-assets.ts` serão removidos para não virarem código morto.
> 11. **Responsividade Mobile Completa**: Layout adaptável para dispositivos móveis (< 768px), empilhando a seção assimétrica verticalmente.

## Proposed Changes

### Componente Principal & Assets

#### [MODIFY] [LandingView.tsx](file:///c:/Dev/Produtividade/src/components/LandingView.tsx)

- **Header / Navegação**:
  - Logo "Organiza Hub" em fonte Syne (`font-syne`), ícone `Target` da `lucide-react` para perfeita consistência visual com a tela de Autenticação (`AuthView`).
  - Links de navegação: "Como Funciona", "Recursos", "Filosofia".
  - Toggle de Tema (Dark/Light mode) com ícone `Sun` / `Moon`.
  - Ações separadas: Botão fantasma "Entrar" e Botão primário "Começar Agora" (`bg-indigo-600` + `btn-primary-shine`).
- **Hero Section**:
  - Título em Syne (`font-syne`) focado em clareza mental e intencionalidade: *"Sua mente serve para criar, não para acumular."*
  - Subtítulo em DM Sans (`font-dmsans`).
  - Botão de ação "Começar Agora — É Grátis" (`bg-indigo-600` sólido) + botão secundário "Ver Como Funciona".
  - Mockup assimétrico do Dashboard em código CSS com abas/visões reais (*Kanban*, *Mapa de Consistência*, *Revisão Semanal*), contendo métricas em JetBrains Mono (`font-mono`).
- **Seção Assimétrica "Sincronia Total entre Pensar e Fazer"**:
  - Layout assimétrico (quebrando a grid de 3 cards idênticos):
    - **Bloco Principal (Textos + Preview Interativo em CSS)**: Pontos "1. Kanban de Alta Performance" e "2. Mapa de Consistência & Hábitos" ao lado de um mockup animado das telas.
    - **Bloco Destaque em Banner**: Ponto "3. Revisão Semanal com Gemini IA" formatado como banner em `bg-zinc-900` e borda `border-zinc-800` com badge de destaque.
  - Empilhamento vertical em dispositivos móveis (< 768px).
- **Bloco de IA Contextual (Assistente Gemini)**:
  - Componente/Card em JetBrains Mono (`font-mono`), exibindo resposta realista do assistente baseada nos dados do workspace (status do Kanban e hábitos).
- **Grid Bento de Features**:
  - Cards em `bg-zinc-900` e borda `border-zinc-800`.
  - Ícone `Flag` escolhido para "Metas Estratégicas", preservando a marca do logo (`Target`).
- **Seção Filosofia & Arquitetura**:
  - Texto focado na velocidade, dados isolados via Supabase RLS, e foco absoluto na execução.
- **CTA Final (Faixa de Destaque)**:
  - Fundo sólido `bg-indigo-600` (sem gradientes indigo→purple).
  - Título em Syne, texto de apoio e botões de entrada/cadastro.
- **Footer**:
  - Conforme Secção 9 do DESIGN.md: logo minimalista com `Target`, copyright e link direto para o app.

#### [DELETE] `public/landing/slide-1.png` (se existente)
#### [DELETE] `public/landing/slide-2.png` (se existente)
#### [DELETE] `public/landing/slide-3.png` (se existente)
#### [DELETE] `scripts/generate-landing-assets.ts` (se existente)

## Verification Plan

### Automated Tests
- Executar `npm run lint` (`tsc --noEmit`) para confirmar zero erros de TypeScript.
- Executar `npm run build` (`vite build && esbuild...`) para validar a compilação do bundle.

### Manual & Structural Verification
- **Verificação de Consistência de Marca**: Confirmar uso do ícone `Target` no logo da LandingView e `Flag` nas Metas.
- **Verificação de Limpeza**: Confirmar que os assets estáticos legados foram removidos do repositório.
- **Verificação de Privacidade**: Confirmar que a promessa de privacidade refere Supabase RLS por conta.
- **Verificação de Ações do Header**: Garantir a presença de "Entrar" e "Começar Agora" como dois botões distintos.
- **Verificação de Tema**: Testar a alternância Dark/Light mode através do botão do header.
- **Verificação Visual de Gradientes**: Checar que nenhum elemento possui gradiente indigo→roxo.
- **Verificação de Fonte**: Confirmar uso notável da JetBrains Mono.
- **Verificação de Responsividade Mobile**: Testar em viewport < 768px.
