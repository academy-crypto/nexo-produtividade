# Walkthrough - Redesign do LandingView.tsx (Organiza Hub)

A reescrita do componente [LandingView.tsx](file:///c:/Dev/Produtividade/src/components/LandingView.tsx) foi concluída com sucesso, alinhada com o [DESIGN.md](file:///c:/Dev/Produtividade/doc/DESIGN%20%281%29.md) e atendendo rigorosamente a todos os requisitos.

## Alterações Realizadas

### Componente Principal & Interface
- **Zero Gradientes (Indigo/Purple)**: Todos os fundos gradientes foram trocados por `indigo-600` chapado sólido (incluindo o hero e a faixa final de CTA). A única exceção é o brilho tátil de 1px `btn-primary-shine` nos botões primários.
- **Marca & Ícones (`lucide-react`)**:
  - Logotipo no topo e footer mantidos com o ícone `Target` (Syne font), em total sintonia visual com o `AuthView.tsx`.
  - Grid Bento de Metas utiliza o ícone `Flag` (sem duplicidade com o logo).
  - Ícones com `strokeWidth` 1.5–2.0 e zero preenchimentos genéricos.
- **Ações Separadas no Header & Theme Toggle**:
  - Header adaptado para visitante com dois caminhos distintos: **"Entrar"** (login) e **"Começar Agora"** (criar conta).
  - Botão de alternância Dark/Light mode no canto superior direito (`Sun`/`Moon`).
- **Layout Assimétrico (Sincronia Total)**:
  - Substituída a antiga grid de 3 cards idênticos por um layout assimétrico: 2 blocos textuais + mockup dinâmico do Dashboard Kanban e Hábitos + 1 banner em destaque para a Revisão Semanal.
- **Destaque Visual JetBrains Mono (`font-mono`)**:
  - Presente de forma notável no terminal de status do mockup e na resposta simulada da IA Gemini.
- **Precisão Factual de Privacidade**:
  - Removida a alegação errônea de "armazenamento local" de tarefas/metas. A promessa reflete o isolamento por conta via **Supabase Postgres com Row Level Security (RLS)**.
- **Preservação de Polish & Interface**:
  - Preservado o `IntersectionObserver` para animação de scroll-reveal (`revealedSections`).
  - Preservada a propriedade/callback `onEnterApp` para integração direta com `App.tsx`.

### Limpeza de Assets Legados
- Removidos os arquivos estáticos `public/landing/slide-1.png`, `public/landing/slide-2.png`, `public/landing/slide-3.png` e o script `scripts/generate-landing-assets.ts`.

---

## Resumo do Diff (`LandingView.tsx`)

```diff
- import { Check, Flame, Play, Pause, RotateCcw, ... TaskIcon, HabitIcon, AiIcon } from 'lucide-react';
+ import { Target, LayoutDashboard, CheckSquare, Flame, Sparkles, ArrowRight, Zap, Clock, CheckCircle2, Sun, Moon, ShieldCheck, Flag, Workflow, BrainCircuit, Activity } from 'lucide-react';

- export default function LandingView({ onEnterApp }: LandingViewProps) {
-   // Slideshow states with external static slide images (/landing/slide-1.png...)
+ export default function LandingView({ onEnterApp }: LandingViewProps) {
+   // 1. Dark/Light Theme state with root element toggle
+   const [isDarkMode, setIsDarkMode] = useState<boolean>(() => ...);
+   // 2. IntersectionObserver preserved for scroll-reveal (.reveal-active)
+   // 3. Native CSS Interactive Dashboard Mockup state

-   {/* Hero Header CTA */}
-   <button id="btn-landing-top-enter" onClick={onEnterApp} className="px-4 py-2 ...">
-     Acessar o Painel
-   </button>
+   {/* Header with Theme Toggle & Distinct Actions */}
+   <button onClick={toggleTheme}> ... </button>
+   <button onClick={onEnterApp}>Entrar</button>
+   <button id="btn-landing-top-register" onClick={onEnterApp} className="bg-indigo-600 btn-primary-shine">
+     Começar Agora
+   </button>

-   {/* Hero background gradient */}
-   className="px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-indigo-500 ..."
+   {/* Hero solid indigo-600 button with shine */}
+   className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold rounded-lg btn-primary-shine text-white ..."

-   {/* Privacy claim */}
-   <div className="text-xs text-zinc-500 font-mono mt-1">OFFLINE E SEGURO</div>
+   {/* Accurate tech stack */}
+   <div className="text-[11px] text-zinc-400 font-mono mt-0.5">DADOS POR CONTA (SUPABASE RLS)</div>

-   {/* Symmetric 3-Cards Section */}
-   <div className="grid grid-cols-1 md:grid-cols-3 gap-6"> ... </div>
+   {/* Asymmetric Section: 2 Main Blocks + Standout Banner for Revisão Semanal */}
+   <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"> ... </div>
+   <div className="bg-zinc-900 border border-zinc-800 ..."> 3. LOOP FECHADO COM IA </div>

-   {/* Final CTA gradient background */}
-   <div className="relative bg-zinc-950 ...">
+   {/* Solid Indigo-600 Final CTA */}
+   <div className="bg-indigo-600 p-8 sm:p-14 rounded-xl border border-indigo-500/40 text-center space-y-6 shadow-xl">
```

---

## Verificação e Testes

1. **Lint Check (`tsc --noEmit`)**:
   - Comando: `npm run lint`
   - Resultado: **Passou com 0 erros**.
2. **Build Check (`vite build && esbuild`)**:
   - Comando: `npm run build`
   - Resultado: **Passou com 0 erros** (built in 5.34s, 1756 módulos transformados).
3. **Preservação de Polish & Assinatura**:
   - TypeScript e interface `onEnterApp` 100% preservadas.
   - Animação scroll-reveal (`IntersectionObserver`) ativa.
