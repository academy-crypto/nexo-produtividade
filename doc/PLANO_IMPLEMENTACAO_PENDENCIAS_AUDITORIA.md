# Plano de Implementacao - Pendencias da Auditoria Rodada 1
## Organiza Hub - 12 Itens Pendentes Confirmados

**Data:** 04/08/2026
**Base:** `doc/RELATORIO_AUDITORIA_RODADA1_RIGOROSA.md` secao 7.3

---

## Visao Geral

| Prioridade | Itens | Esforco Total |
|---|---|---|
| Curto prazo (Sprint 1 - Semana 1) | 5 itens | ~8-12h |
| Medio prazo (Sprints 2-3 - Semanas 2-4) | 4 itens | ~30-40h |
| Longo prazo (Sprints 4-6 - Semanas 5-12) | 3 itens | ~57-81h |

---

## SPRINT 1 - Curto Prazo (Semana 1)

### 1. Tooltip customizado na sidebar colapsada
**Esforco:** 3-4h | **Arquivo:** novo `src/components/Tooltip.tsx`

- Componente com `createPortal` para renderizar no `document.body`
- Posicionamento inteligente (top/right/bottom) conforme viewport
- Delay 300ms ao hover, suporte a long-press em touch
- Animacao `opacity` + `translateY`
- Substituir `title={isCollapsed ? item.label : undefined}` em `Sidebar.tsx` L158
- Aplicar tambem no toggle de colapso (L238) e avatar (L310)

### 2. Timer de meia-noite no Dashboard
**Esforco:** 2-3h | **Arquivos:** `DashboardView.tsx`, `data/dateUtils.ts`

- Adicionar `useState<Date>` para `displayDate`
- `useEffect` com `setTimeout` ate a proxima meia-noite local
- Listener `visibilitychange` para recalcular `todayStr` ao retomar foco
- Modificar `todayLocalStr()` para aceitar parametro opcional `date?: Date`
- Substituir `new Date()` em L286 por `displayDate`

### 3. Acessibilidade do SVG de progresso
**Esforco:** 1-2h | **Arquivo:** `DashboardView.tsx`

- Adicionar `role="img"` e `aria-label="Progresso de tarefas: X% concluido"` ao SVG (L644)
- Quando `totalTodayTasksCount === 0`, mostrar "—" em vez de "0% Foco"

### 4. aria-label no botao flutuante do AIAssistant
**Esforco:** 0.5h | **Arquivo:** `AIAssistant.tsx`

- Adicionar `aria-label="Abrir assistente NEXO AI (Ctrl+K)"` ao botao L131

### 5. Aviso de privacidade no chat de IA
**Esforco:** 1-2h | **Arquivo:** `AIAssistant.tsx`

- Adicionar texto abaixo do composer (apos L232): "As suas tarefas, metas, habitos e notas sao enviados como contexto ao modelo de IA."
- Se `provider !== 'integrated'`, informar que dados sao processados pelo provedor externo
- Link "Gerir privacidade" que navega para Configuracoes

---

## SPRINTS 2-3 - Medio Prazo (Semanas 2-4)

### 6. Paleta de comandos Ctrl+K completa
**Esforco:** 12-16h | **Arquivos:** novo `CommandPalette.tsx`, `App.tsx`, `Header.tsx`, `repository.ts`

**Componente `CommandPalette.tsx`:**
- Modal com backdrop, input com autofoco, busca integrada com `globalSearch()`
- Secoes: Navegacao (modulos), Acoes (criar tarefa/nota/perguntar a IA), Recentes (via `prefs`)
- Navegacao por setas (seta para cima/baixo) + Enter, Esc para fechar
- Highlight do termo buscado nos resultados
- 3 acoes no fim da lista: "Criar tarefa {query}", "Criar nota {query}", "Perguntar a IA sobre {query}"

**Repository (`data/repository.ts`):**
- `addRecentItem(userId, { type, id, title, tab })` - max 20 itens, LRU
- `getRecentItems(userId)` - retorna ultimos 10

**Integracao:**
- Hook `useHotkey` no `App.tsx` para `Ctrl/Cmd+K`
- Remover handler `Ctrl+K` do `Header.tsx` L182-200
- Registrar item recente ao navegar entre abas

### 7. Memoria de buscas recentes
**Esforco:** 4-6h | **Arquivos:** `Header.tsx`, `repository.ts`

**Repository:**
- `getRecentSearches(userId): string[]` - chave `orga_search_recent:{userId}`
- `addRecentSearch(userId, query)` - max 5 termos, LRU, deduplicacao
- `clearRecentSearches(userId)`

**Header.tsx:**
- Quando `searchQuery === ''` e dropdown aberto, mostrar ultimos 5 termos com icone `Clock`
- Botao "Limpar pesquisas recentes" no rodape
- Ao submeter busca, chamar `addRecentSearch`

### 8. Filtros por tipo/categoria/data na busca
**Esforco:** 6-8h | **Arquivos:** `Header.tsx`, `search.ts`

**search.ts:**
- Nova interface `GlobalSearchFilter` com `types`, `category`, `dateRange`
- Parametro opcional `filter?` em `globalSearch()`
- Filtragem em tempo real (tudo em memoria, sem round-trip)

**Header.tsx:**
- Linha de chips abaixo do input: "Tudo" | "Tarefas" | "Notas" | "Metas" | "Habitos" | "Planos"
- Dropdown compacto para categoria (Trabalho/Pessoal/Saude/Financas/Estudos/Todas)

### 9. Citacoes clicaveis no chat de IA
**Esforco:** 8-10h | **Arquivos:** prompt backend, `types.ts`, `AIChatMessages.tsx`, `useAIChat.ts`

**Backend:**
- Atualizar prompt de sistema para retornar `referencedEntities` no JSON
- Formato: `[{ type: "task"|"goal"|"habit"|"note", id: string, title: string }]`

**Tipos:**
- Adicionar `referencedEntities` ao `ChatStreamDonePayload` e `ChatMessage`

**Frontend:**
- Renderizar chips clicaveis abaixo do `ReactMarkdown` em `AIChatMessages.tsx`
- Cada chip com icone por tipo + titulo + hover estilo indigo
- `onClick` navega via `setActiveTab` + `setSelectedTaskId`/`prefillGoalId`

---

## SPRINTS 4-6 - Longo Prazo (Semanas 5-12)

### 10. Busca semantica via LLM router
**Esforco:** 20-30h | **Arquivos:** novo endpoint `POST /api/ai/semantic-search`, `search.ts`, `Header.tsx`

- Endpoint que usa o LLM router existente para avaliar relevancia semantica
- Cache de embeddings para buscas repetidas
- Toggle "Busca Inteligente" (icone `Sparkles`) no Header
- Fallback para busca literal quando offline/quota excedida
- Rate limit local: 1 busca semantica a cada 30s

### 11. Faixa de agenda/workload do dia no Dashboard
**Esforco:** 12-16h | **Arquivos:** `DashboardView.tsx`, `workloadUtils.ts`

- Componente `DailyTimelineCard` entre hero e bento grid
- Barra horizontal com horas (6h-22h), tarefas com `dueTime` como blocos
- Tarefas sem hora na zona "Flexivel"
- Indicador de carga: verde < 4h, amarelo 4-6h, vermelho > 6h
- Soma de `estimateMinutes` para carga total
- Card colapsavel (expandir/recolher)

### 12. Widgets personalizaveis no Dashboard
**Esforco:** 25-35h | **Arquivos:** `DashboardView.tsx`, sistema de layout

- Biblioteca `@dnd-kit/core` + `@dnd-kit/sortable` para drag and drop
- Cada card vira widget independente com botao "x" para esconder
- Botao "+ Adicionar widget" para restaurar
- Layout persistido em `prefs` (ordem e visibilidade)
- Modo "Editar Dashboard" com toggle
- 3 presets: "Foco", "Bem-estar", "Completo"

---

## Cronograma

| Sprint | Semana | Itens | Horas |
|---|---|---|---|
| Sprint 1 | 1 | #1 Tooltip, #2 Timer, #3 SVG, #4 aria-label, #5 Privacidade | 8-12h |
| Sprint 2 | 2-3 | #6 Paleta Cmd+K (inicio), #7 Buscas recentes | 16-22h |
| Sprint 3 | 3-4 | #6 Paleta Cmd+K (fim), #8 Filtros, #9 Citacoes | 20-28h |
| Sprint 4 | 5-8 | #10 Busca semantica | 20-30h |
| Sprint 5 | 9-10 | #11 Timeline do dia | 12-16h |
| Sprint 6 | 11-12 | #12 Widgets personalizaveis | 25-35h |

---

## Regras de Implementacao

1. **Persistencia:** Usar `prefs` do `repository.ts` — nunca `localStorage` direto (LRD 1.2)
2. **Testes:** Criar `__tests__/` para cada funcao pura nova
3. **Acessibilidade:** `aria-label`, `role`, `aria-live` em todos componentes novos
4. **Tema:** Suporte dark mode com prefixo `dark:` em todas classes Tailwind
5. **Mobile:** Responsivo abaixo de 768px (testar drawer/search/paleta em mobile)