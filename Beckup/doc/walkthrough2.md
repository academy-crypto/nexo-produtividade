# Walkthrough - Redesenho de Header.tsx, Sidebar.tsx e Correção do Modo Claro no LandingView.tsx

Foi concluída com sucesso a reestruturação e alinhamento dos componentes globais de layout ([Header.tsx](file:///c:/Dev/Produtividade/src/components/Header.tsx) e [Sidebar.tsx](file:///c:/Dev/Produtividade/src/components/Sidebar.tsx)) com o [DESIGN.md](file:///c:/Dev/Produtividade/doc/DESIGN%20%281%29.md) (Secções 7, 8 e 12), juntamente com a correção da alternância de tema no [LandingView.tsx](file:///c:/Dev/Produtividade/src/components/LandingView.tsx).

## Alterações Realizadas

### 1. Header.tsx (Secção 7 do DESIGN.md)
- **Altura & Borda**: Fixado em `h-16` (~64px) com borda `border-b border-zinc-200 dark:border-zinc-800` e fundo Nível 0 (`bg-zinc-50 dark:bg-zinc-950`).
- **Busca Global**:
  - Campo de busca à esquerda com ícone `Search` (`lucide-react`) e placeholder *"Buscar tarefas, metas ou documentos..."*.
  - Reaproveita a função unificada `globalSearch` (`src/data/search.ts`) exibindo os resultados agrupados por tipo (Tarefas, Metas, Hábitos, Notas).
  - Atalho de teclado `Cmd+K` / `Ctrl+K` para focar o campo.
- **Lado Direito na Ordem Exata**:
  1. **Toggle Tema**: Ícones `Sun`/`Moon`, lendo e gravando em `prefs.getDarkMode()` e `prefs.setDarkMode()`.
  2. **Notificações**: Ícone `Bell` com indicador vermelho condicional quando houver itens não lidos.
  3. **Perfil / Avatar**: Avatar com as iniciais e nome do usuário, clicável para navegar para Configurações.
- **Comportamento Mobile**:
  - Botão de busca colapsa para ícone expansível em telas pequenas.
  - Ícone de menu hambúrguer (`Menu`) à esquerda abre a Sidebar em drawer.

### 2. Sidebar.tsx (Secção 8 do DESIGN.md)
- **Dimensões & Persistência**:
  - 260px expandida (`w-[260px]`) / 64px colapsada (`w-[64px]`), lida e gravada diretamente via `prefs.getSidebarCollapsed()` e `prefs.setSidebarCollapsed()`.
- **Topo / Marca**:
  - Logo "Organiza Hub" com o ícone `Target` (Syne 700) + subtítulo "Personal Productivity" em Inter/`zinc-500` (subtítulo oculto no modo colapsado).
- **Estrutura de Navegação**:
  - Item "Dashboard" isolado no topo + linha separadora.
  - 3 Grupos rotulados:
    1. **Operacional**: Tarefas (`CheckSquare`), Kanban (`Kanban`), Planejamento (`Calendar`), Calendário (`CalendarDays`), Notas (`FileText`).
    2. **Estratégico**: Metas (`Flag`), Hábitos (`Flame`), Revisão Semanal (`ClipboardCheck`).
    3. **Sistema**: Histórico (`History`), Automação (`Zap`).
- **Estilo do Item Ativo**:
  - Fundo `bg-indigo-50 dark:bg-indigo-950/80` + barra vertical de 3px em `indigo-600`/`indigo-500` na borda esquerda + texto/ícone em `indigo-600`/`indigo-400`.
- **Rodapé Fixo**:
  - Linha separadora superior.
  - Item "Configurações" (`Settings`).
  - Bloco de perfil (avatar, nome do usuário, "Pro Account"), ambos com navegação para Configurações (`settings`).
  - Botão de colapso/expansão desktop (`ChevronLeft`/`ChevronRight`).
- **Mobile Drawer**:
  - Drawer full-height com overlay semi-transparente (`bg-black/50 backdrop-blur-xs`), fecha ao clicar fora ou em qualquer item de navegação.

### 3. Correção do Modo Claro no LandingView.tsx
- Refatoradas as seleções de fundo e cores no `LandingView.tsx` para responder dinamicamente ao tema (`bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50`, cards em `bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800`).
- Ao desativar o modo escuro, a Landing page transiciona perfeitamente para um visual claro limpo e de alto contraste.

---

## Verificação e Testes

1. **Lint Check (`tsc --noEmit`)**:
   - Comando: `npm run lint`
   - Resultado: **Passou com 0 erros**.
2. **Build Check (`vite build && esbuild`)**:
   - Comando: `npm run build`
   - Resultado: **Passou com 0 erros** (built in 13.91s, 1743 módulos).
