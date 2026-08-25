# Inventário Anti-Slop — Organiza Hub (Rodada 4)

> **Status: PARCIAL — aguarda screenshots.** Este inventário foi construído por leitura
> do código-fonte (o host não permitiu spawn de processos durante a investigação:
> erro 0xC0000142 em pwsh/glob/grep). As seções de screenshots estão marcadas como
> PENDENTE e serão preenchidas na rodada com ambiente funcional. Nenhum critério
> visual foi pontuado com base apenas em classes CSS.

---

## 1. Telas (rotas/abas)

Confirmado via `src/components/AppRouter.tsx` (switch por `activeTab`):

| # | Aba/Rota | Componente | Status |
|---|---|---|---|
| 1 | `/` (pública) | LandingView (`src/components/LandingView.tsx`, 776 linhas) | Lida |
| 2 | `/entrar`, `/login` (pública) | AuthView (`AuthView.tsx`, 299 linhas) | Lida |
| 3 | `/privacy-policy`, `/politica-privacidade` | PrivacyPolicyPage | Não lida |
| 4 | `/terms-of-service`, `/termos-servico` | TermsOfServicePage | Não lida |
| 5 | dashboard | DashboardView (1293 linhas) | Lida |
| 6 | tasks | TasksView (1287 linhas) | Parcial (início) |
| 7 | kanban | KanbanView (258 linhas) | Lida |
| 8 | goals | GoalsView (1116 linhas) | Parcial (início) |
| 9 | habits | HabitsView (612 linhas) | Parcial (início) |
| 10 | planning (daily/plans/trends) | PlanningView + planning/* | Lida (PlanningView), PlansSection lida |
| 11 | calendar | CalendarView (975 linhas) | Parcial (início) |
| 12 | review | ReviewView (790 linhas) | Parcial (início) |
| 13 | plans | PlanningView com initialTab="plans" | Lida |
| 14 | notes | NotesView → NotesShell (330 linhas) + notes/* | Lida (shell) |
| 15 | history | HistoryView | Não lida |
| 16 | automation | AutomationView | Não lida |
| 17 | settings (overview/settings) | SettingsView + AccountOverview + AccountSettingsTab + settings/* | Lidas (principais) |
| 18 | attachments | AttachmentsView | Não lida |
| 19 | ai_hub | AIHubView → AssistantWorkspacePage + AssistantHome + chat | Lidas (principais) |
| 20 | — (flutuante) | AIAssistant (modal), QuickCaptureModal, ToastUndo, ConfirmDialog | Lidas (AIAssistant início, App.tsx) |

Fluxos críticos confirmados: autenticação (Supabase) → app; captura rápida (⌘⇧K); busca global
(literal, funcional); busca semântica (chip IA — **quebrada**, ver report.md); assistente NEXO com
confirmação de ações; Kanban com teclado (Space + setas); calendário mensal; Notas 3 colunas.

## 2. Layouts

- Shell do app: `App.tsx` — Sidebar fixa (260px/64px colapsada) + Header 64px sticky + viewport
  scrollável (`max-w-7xl`). AIHub é full-bleed (`overflow-hidden p-0`).
- Dashboard: hero índigo escuro + widgets personalizáveis (useDashboardLayout) + bento grid 3 col.
- Kanban: grid 1/2/4 colunas por status, DnD nativo HTML5.
- Notas: grid de 3 colunas (coleção 3 | editor 6 | contexto 3), dark-only via `.notes-shell`.
- Assistente: hub NEXO com glassmorphism (`ai-glass`, `gradient-border-nexo`).

## 3. Componentes

Reutilizados: ConfirmDialog, EmptyState, Tooltip, ToastUndo, QuickCaptureModal, badges de
prioridade (padrão por view — não compartilhado: TasksView/Kanban/Dashboard reimplementam
`getPriorityStyle`), HabitHeatmap, widgets de Dashboard (DailyBriefingCard, DailyTimelineCard,
ExecutionChainCard, PlanReviewReminder), tabs de Planning, painéis de Settings.

Duplicados/divergentes:
- **Badges de prioridade/status reimplementados em 3+ lugares** (KanbanView `getPriorityStyle`,
  DashboardView inline, TasksView inline) — pequenas divergências de cor/size prováveis (confirmar
  em screenshot).
- **Componente EmptyState** existe e é usado em TasksView/HabitsView, mas Dashboard usa empty
  states inline diferentes.
- **Cadeias de ação do assistente**: ActionReviewDrawer + AIChatProvider + useAISessionManager —
  bem modularizado.

## 4. Design tokens (lidos do código, não inventados)

- Fontes: DM Sans (corpo), Syne (títulos), JetBrains Mono (mono), Inter (fallback).
  Carregadas via Google Fonts (`index.css` L1). **Sem fonte local/self-hosted.**
- Cores: Tailwind default (indigo como primária #6366f1/#4f46e5, zinc neutros, emerald/amber/red
  semânticas). Token custom: `--color-warm-white: #f2efe8`.
- CSS vars do Landing/Notes: `--bg-base: #09090b`, `--text-primary: #f2efe8` (escuro fixo).
- Raios: `rounded-lg` (8px) e `rounded-xl` (12px) dominantes; `rounded-2xl` em cards de Settings;
  pills `rounded-full`.
- Sombras: `shadow-xs`/`shadow-sm`; `shadow-xl` em dropdowns; `ai-glow` (violeta) no hub NEXO.
- Espaçamento: Tailwind default (4px base); gap-1..gap-6; Dashboard widgets `p-4`.
- Breakpoints: sm 640 / md 768 / lg 1024 (Tailwind default). Testar 320/375/414/768/desktop.
- Animações: transitions 180ms forçadas (`index.css` L103-111), pulse-dot, reveal on-scroll da
  Landing (IntersectionObserver), `prefers-reduced-motion` **não tratado** (confirmar).

## 5. Ícones / imagens / assets

- Ícones: **lucide-react** (biblioteca, sem assets próprios).
- Logo: ícone `Target` índigo + wordmark "Organiza **Hub**" (fontes Syne) — sem SVG próprio.
- Favicon: ✅ presente (`public/favicon.svg`, gradiente índigo→violeta com "O", referenciado no index.html).
- Imagens: nenhuma imagem/branding além do CSS (gradientes/glows).
- Avatares: iniciais do usuário em círculo (`text-[11px]` no Sidebar).

## 6. Dados mockados / textos placeholder

- `handleLoadExampleData` (useDataHandlers L175-179) define **todos os arrays como vazios** —
  o botão "Carregar dados de exemplo" do DangerZonePanel promete "conteúdo de demonstração
  padrão" mas **não carrega nada** (achado de conteúdo, ver report.md A-06).
- LandingView tem mockup interativo (dados fictícios "Alexandre Rivera", "14d Streak", textos de
  IA simulados) — é uma landing pública demonstrativa, aceitável, porém contém frases como
  "DADOS NUNCA REPASSADOS PARA TREINO" e "CONEXÃO SEGURA VIA SUPABASE RLS" que precisam ser
  verificadas quanto à veracidade (promessa de produto).
- Notificações derivadas: textos reais de tarefas/hábitos/metas + fallback "Bem-vindo ao
  Organiza Hub!..." (ok).

## 7. Pontos de inconsistência claro/escuro (por código, a confirmar em screenshot)

- **Notas (`.notes-shell`)**: tokens escuros fixos (`--bg-base: #09090b`); o módulo renderiza
  escuro mesmo em tema claro — inconsistência de identidade (candidato a achado alto).
- **AuthView**: fundo `#07070d` fixo (escuro) em ambos os temas — pode ser decisão de marca.
- **Landing**: usa Tailwind `bg-zinc-50 dark:bg-zinc-950` + `.landing-page` com vars escuras;
  conferir se o tema claro realmente aplica.
- Dashboard: `bg-[#F8F9FA] dark:bg-zinc-950` no shell; widgets usam `bg-white dark:bg-zinc-900`
  — consistente em código.

## 8. Screenshots (PENDENTE — ambiente bloqueado)

Lista de capturas obrigatórias (claro + escuro × 375/768/desktop):
Dashboard, Tarefas, Kanban, Metas, Hábitos, Planejamento, Revisão Semanal, Notas, Calendário,
Automação, Configurações, Assistente IA aberto, Landing, Auth, busca aberta, dropdown de
notificações, anel de progresso, search semântica (estado quebrado), widget editor do Dashboard,
QuickCaptureModal, Revisão com IA.

## 9. Fluxos quebrados (por código)

- Busca semântica: chip "IA" no dropdown de busca → spinner → resultados descartados
  (Header.tsx L129-156). Confirmado no código; falta evidência visual.
- CommandPalette: componente não montado + import de hook inexistente (`useCommandPalette.jsx`
  não existe) — código morto, não compilável se importado.
- "Carregar dados de exemplo": carrega vazio (ver seção 6).

## 10. Componentes duplicados (resumo)

- `getPriorityStyle`/badges: KanbanView, DashboardView, TasksView.
- Empty states: componente próprio vs. inline no Dashboard.
- Cálculo de semana (monday..sunday): reimplementado em Sidebar, DashboardView, ReviewView,
  HabitsView (risco de divergência de fuso — já mitigado parcialmente com helpers).
