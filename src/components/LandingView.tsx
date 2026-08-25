import { useState, useEffect, useRef } from 'react';
import { 
  Target, 
  LayoutDashboard, 
  CheckSquare, 
  Flame, 
  Sparkles, 
  ArrowRight, 
  Zap, 
  Clock, 
  CheckCircle2, 
  Sun, 
  Moon, 
  ShieldCheck, 
  Flag, 
  Workflow, 
  BrainCircuit, 
  ChevronRight, 
  BarChart3, 
  Activity,
  Layers,
  Pause,
  Play,
  RotateCcw
} from 'lucide-react';
import { prefs } from '../data/repository';

interface LandingViewProps {
  onEnterApp: (mode?: 'login' | 'register') => void;
}

// Helper function to navigate to login page
const navigateToLogin = (mode: 'login' | 'register' = 'register') => {
  const params = new URLSearchParams();
  if (mode === 'register') {
    params.set('mode', 'register');
  }
  const query = params.toString();
  window.location.href = `/entrar${query ? '?' + query : ''}`;
};

export default function LandingView({ onEnterApp }: LandingViewProps) {
  // 1. Dark/Light Theme state — hydrated from & persisted to central prefs repository
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return prefs.getDarkMode();
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const toggleTheme = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      prefs.setDarkMode(next);
      return next;
    });
  };

  // 2. Intersection Observer for scroll-reveal animations
  const [revealedSections, setRevealedSections] = useState<Record<string, boolean>>({});
  const sectionRefs = {
    hero: useRef<HTMLDivElement>(null),
    demo: useRef<HTMLDivElement>(null),
    features: useRef<HTMLDivElement>(null),
    details: useRef<HTMLDivElement>(null),
    cta: useRef<HTMLDivElement>(null),
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sectionId = entry.target.getAttribute('data-section-id');
            if (sectionId) {
              setRevealedSections((prev) => ({ ...prev, [sectionId]: true }));
            }
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    Object.values(sectionRefs).forEach((ref) => {
      if (ref.current) observer.observe(ref.current);
    });

    return () => observer.disconnect();
  }, []);

  // 3. Interactive Dashboard Mockup state (Simulated live task flow)
  const [activeTab, setActiveTab] = useState<'kanban' | 'habits' | 'review'>('kanban');

  return (
    <div className="landing-page min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 selection:bg-indigo-600 selection:text-white font-dmsans transition-colors duration-200">
      
      {/* Structural Top Glow (Clean solid radial blur, non-gradient) */}
      <div className="glow-top" />

      {/* HEADER / NAVIGATION BAR */}
      <header className="sticky top-0 z-50 w-full bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          
          {/* Brand Logo - Retains Target icon for AuthView brand consistency */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-sm">
              <Target className="w-4.5 h-4.5 text-white stroke-[2]" />
            </div>
            <span className="font-syne font-bold text-lg tracking-tight text-zinc-900 dark:text-zinc-50 flex items-center gap-1.5">
              Organiza <span className="text-indigo-600 dark:text-indigo-500 font-bold">Hub</span>
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-600 dark:text-zinc-400">
            <a href="#como-funciona" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">Como Funciona</a>
            <a href="#recursos" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">Recursos</a>
            <a href="#filosofia" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">Filosofia</a>
          </nav>

          {/* Action Buttons & Theme Toggle */}
          <div className="flex items-center gap-3">
            {/* Dark/Light Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900/60 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
              title={isDarkMode ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
              aria-label="Alternar tema"
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-zinc-700" />}
            </button>

            {/* Separate Actions: Login vs Sign-up */}
            <button
              onClick={() => navigateToLogin('login')}
              className="hidden sm:inline-flex px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors cursor-pointer"
            >
              Entrar
            </button>

            <button
              id="btn-landing-top-register"
              onClick={() => navigateToLogin('register')}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg btn-primary-shine border border-indigo-500/30 hover:bg-indigo-500 transition-all cursor-pointer shadow-sm"
            >
              Começar Agora
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section 
        ref={sectionRefs.hero}
        data-section-id="hero"
        className={`relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 pt-12 pb-16 md:pt-20 md:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center transition-all duration-700 ${
          revealedSections.hero ? 'reveal-active' : 'opacity-0 translate-y-4'
        }`}
      >
        {/* Left Column: Messaging & CTAs */}
        <div className="lg:col-span-7 flex flex-col space-y-6 text-left">
          
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/40 rounded-md text-xs font-mono font-medium text-indigo-700 dark:text-indigo-300 self-start">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>BANCADA DE TRABALHO INTELIGENTE</span>
          </div>

          {/* Headline (Syne Font) */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold font-syne leading-[1.08] tracking-tight text-zinc-900 dark:text-zinc-50">
            Sua mente serve para criar, não para <span className="text-indigo-600 dark:text-indigo-400">acumular</span>.
          </h1>

          {/* Description (DM Sans) */}
          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-xl font-normal leading-relaxed">
            Uma estrutura unificada e sem ruído para sincronizar seu <strong className="text-zinc-900 dark:text-zinc-200 font-semibold">Kanban</strong>, seu <strong className="text-zinc-900 dark:text-zinc-200 font-semibold">Mapa de Consistência</strong> e sua <strong className="text-zinc-900 dark:text-zinc-200 font-semibold">Revisão Semanal</strong> orientada a IA.
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
            <button
              id="btn-landing-hero-start"
              onClick={() => navigateToLogin('register')}
              className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold rounded-lg btn-primary-shine text-white flex items-center justify-center gap-2 group cursor-pointer transition-all active:scale-[0.98] shadow-sm"
            >
              Começar Agora — É Grátis
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => navigateToLogin('login')}
              className="px-6 py-3.5 bg-white dark:bg-zinc-900/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-sm font-semibold rounded-lg text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-50 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
            >
              Ver Como Funciona
            </button>
          </div>

          {/* Technical Proof & RLS Security Badges (JetBrains Mono) */}
          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-zinc-200 dark:border-zinc-800/60 max-w-lg">
            <div>
              <div className="text-xl font-bold font-syne text-zinc-900 dark:text-zinc-100">Supabase RLS</div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">DADOS POR CONTA</div>
            </div>
            <div>
              <div className="text-xl font-bold font-syne text-zinc-900 dark:text-zinc-100">Zero Ruído</div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">ESTILO LINEAR</div>
            </div>
            <div>
              <div className="text-xl font-bold font-syne text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                Gemini IA
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 inline-block pulse-dot" />
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">RETROSPECTIVA AMBIENTE</div>
            </div>
          </div>
        </div>

        {/* Right Column: Asymmetric CSS Native Dashboard Mockup */}
        <div className="lg:col-span-5 relative flex justify-center lg:justify-end mt-6 lg:mt-0">
          <div className="w-full max-w-[490px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden">
            
            {/* Window Topbar */}
            <div className="h-9 border-b border-zinc-200 dark:border-zinc-800/80 px-3.5 flex items-center justify-between bg-zinc-100 dark:bg-zinc-950/60">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
              </div>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono font-bold tracking-wider">ORGANIZA HUB WORKSPACE</span>
              <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/40">RLS SECURE</span>
            </div>

            {/* Interactive Tab Header */}
            <div className="flex border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/30 text-xs font-mono">
              <button
                onClick={() => setActiveTab('kanban')}
                className={`flex-1 py-2.5 px-3 border-b-2 text-center transition-colors cursor-pointer ${
                  activeTab === 'kanban' ? 'border-indigo-600 dark:border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-zinc-900/60 font-semibold' : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-300'
                }`}
              >
                Kanban
              </button>
              <button
                onClick={() => setActiveTab('habits')}
                className={`flex-1 py-2.5 px-3 border-b-2 text-center transition-colors cursor-pointer ${
                  activeTab === 'habits' ? 'border-indigo-600 dark:border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-zinc-900/60 font-semibold' : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-300'
                }`}
              >
                Mapa de Consistência
              </button>
              <button
                onClick={() => setActiveTab('review')}
                className={`flex-1 py-2.5 px-3 border-b-2 text-center transition-colors cursor-pointer ${
                  activeTab === 'review' ? 'border-indigo-600 dark:border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-zinc-900/60 font-semibold' : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-300'
                }`}
              >
                Revisão Semanal
              </button>
            </div>

            {/* Simulated Live Workspace UI Content */}
            <div className="p-4 space-y-3.5 bg-zinc-50 dark:bg-zinc-900">
              
              {/* User Header Snippet (JetBrains Mono accent) */}
              <div className="flex items-center justify-between p-2.5 bg-white dark:bg-zinc-950/60 rounded-lg border border-zinc-200 dark:border-zinc-800/60">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded bg-indigo-600 flex items-center justify-center text-[11px] font-bold text-white font-mono">
                    OH
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Alexandre Rivera</h4>
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">WORKSPACE ATIVO</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-mono text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800/40">
                  <Flame className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                  <span>14d Streak</span>
                </div>
              </div>

              {/* Dynamic View Panel */}
              {activeTab === 'kanban' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    <span>Kanban do Dia</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">2/3 Concluídos</span>
                  </div>
                  
                  {/* Task Card 1 */}
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-950/40 border border-emerald-200 dark:border-emerald-900/40 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                      <span className="text-xs text-zinc-500 dark:text-zinc-400 line-through">Revisar metas trimestrais de produto</span>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded">DONE</span>
                  </div>

                  {/* Task Card 2 */}
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-950/80 border border-indigo-200 dark:border-indigo-800/50 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-3.5 h-3.5 rounded-full border border-indigo-500 flex items-center justify-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400" />
                      </div>
                      <span className="text-xs text-zinc-900 dark:text-zinc-100 font-medium">Executar sprint no Kanban do Organiza</span>
                    </div>
                    <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded">IN FOCUS</span>
                  </div>

                  {/* Task Card 3 */}
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-950/40 border border-zinc-200 dark:border-zinc-800/60 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-3.5 h-3.5 rounded-full border border-zinc-300 dark:border-zinc-600" />
                      <span className="text-xs text-zinc-700 dark:text-zinc-300">Consolidar notas da Revisão Semanal</span>
                    </div>
                    <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-900 px-1.5 py-0.5 rounded">TODO</span>
                  </div>
                </div>
              )}

              {activeTab === 'habits' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    <span>Mapa de Consistência</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">100% HOJE</span>
                  </div>

                  <div className="space-y-2">
                    {['Foco Profundo (90m)', 'Leitura Técnica', 'Exercício Matinal'].map((habit, idx) => (
                      <div key={habit} className="p-2 bg-white dark:bg-zinc-950/40 rounded-lg border border-zinc-200 dark:border-zinc-800/60 space-y-1">
                        <div className="flex justify-between items-center text-xs text-zinc-800 dark:text-zinc-200 font-medium">
                          <span>{habit}</span>
                          <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">Ativo</span>
                        </div>
                        <div className="flex gap-1">
                          {[true, true, true, true, idx !== 1, true, true].map((done, dIdx) => (
                            <div 
                              key={dIdx}
                              className={`h-5 flex-1 rounded text-[11px] font-mono flex items-center justify-center font-bold ${
                                done ? 'bg-emerald-500 text-white dark:text-zinc-950' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-500'
                              }`}
                            >
                              {['S','T','Q','Q','S','S','D'][dIdx]}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'review' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    <span>Retrospectiva IA</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">GEMINI IA</span>
                  </div>

                  <div className="p-3 bg-white dark:bg-zinc-950/80 border border-indigo-200 dark:border-indigo-900/50 rounded-lg space-y-2 font-mono text-[11px]">
                    <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-bold">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>RELATÓRIO DE DESEMPENHO</span>
                    </div>
                    <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed text-[11px]">
                      "Alexandre, seu Mapa de Consistência atingiu 92% de adesão nos hábitos operacionais. No Kanban, 18 de 20 tarefas com alta prioridade foram entregues."
                    </p>
                  </div>
                </div>
              )}

              {/* Bottom Status Terminal (JetBrains Mono) */}
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                <span>STATUS: KAIZEN_SYNC</span>
                <span>LATÊNCIA: 12ms</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ASYMMETRICAL SECTION: SINCRONIA TOTAL ENTRE PENSAR E FAZER (Breaking 3-card grid) */}
      <section 
        id="como-funciona"
        ref={sectionRefs.demo}
        data-section-id="demo"
        className={`relative z-10 bg-zinc-100 dark:bg-zinc-950 py-20 border-y border-zinc-200 dark:border-zinc-800/60 transition-all duration-700 ${
          revealedSections.demo ? 'reveal-active' : 'opacity-0 translate-y-4'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          
          {/* Section Header */}
          <div className="text-left max-w-2xl space-y-3">
            <span className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">FLUXO CONTINUO DE TRABALHO</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-syne text-zinc-900 dark:text-zinc-50">
              Sincronia total entre pensar e fazer
            </h2>
            <p className="text-zinc-600 dark:text-zinc-400 text-sm sm:text-base leading-relaxed">
              Metas, hábitos e tarefas deixam de ser módulos isolados em aplicativos diferentes. No Organiza Hub, cada ação diária realimenta o seu progresso geral.
            </p>
          </div>

          {/* Asymmetric Layout: 2 Main Text-to-Preview Blocks */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            {/* Block 1: Kanban & Metas (Text + Visual Interactive Preview) */}
            <div className="lg:col-span-7 bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-xl border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-6 shadow-xs">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <LayoutDashboard className="w-5 h-5" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold font-syne text-zinc-900 dark:text-zinc-50">
                  1. Kanban de Alta Performance & Metas
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Transforme suas metas estratégicas de longo prazo em quadros Kanban operacionais claros. Organize prioridades, visualize estados de execução em tempo real e elimine a paralisia por excesso de escolhas.
                </p>
              </div>

              {/* Integrated Visual Snippet inside Block 1 */}
              <div className="p-4 bg-zinc-50 dark:bg-zinc-950/80 rounded-lg border border-zinc-200 dark:border-zinc-800 space-y-2.5 font-mono text-xs">
                <div className="flex justify-between items-center text-zinc-500 dark:text-zinc-400 text-[11px]">
                  <span>VÍNCULO ESTRATÉGICO</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">100% ALINHADO</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-white dark:bg-zinc-900 rounded border border-zinc-200 dark:border-zinc-800">
                  <span className="text-zinc-800 dark:text-zinc-200 truncate">Meta: Lançar MVP do Módulo</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-bold shrink-0">Kanban → 5/5 Tasks</span>
                </div>
              </div>
            </div>

            {/* Block 2: Mapa de Consistência & Hábitos */}
            <div className="lg:col-span-5 bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-xl border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-6 shadow-xs">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-800/40 flex items-center justify-center text-amber-600 dark:text-amber-400">
                  <Flame className="w-5 h-5" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold font-syne text-zinc-900 dark:text-zinc-50">
                  2. Mapa de Consistência
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Acompanhe seus hábitos diários com métricas visuais contínuas. Mantenha sequências de dias e transforme repetição em identidade produtiva sem esforço cognitivo desnecessário.
                </p>
              </div>

              <div className="p-4 bg-zinc-50 dark:bg-zinc-950/80 rounded-lg border border-zinc-200 dark:border-zinc-800 space-y-2 font-mono text-xs">
                <div className="flex justify-between text-zinc-500 dark:text-zinc-400 text-[11px]">
                  <span>SEQUÊNCIA ATUAL</span>
                  <span className="text-amber-600 dark:text-amber-400 font-bold">14 DIAS SEGUIDOS</span>
                </div>
                <div className="flex gap-1 pt-1">
                  {[1,2,3,4,5,6,7,8,9,10,11,12,13,14].map((day) => (
                    <div key={day} className="h-4 flex-1 bg-amber-500 rounded-[2px]" title={`Dia ${day}`} />
                  ))}
                </div>
              </div>
            </div>

          </div>

          {/* Standout Isolated Banner: Point 3 - Revisão Semanal com IA */}
          <div className="bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-xl border border-zinc-200 dark:border-zinc-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800/50 rounded text-[11px] font-mono text-indigo-700 dark:text-indigo-400 font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>3. LOOP FECHADO COM IA</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold font-syne text-zinc-900 dark:text-zinc-50">
                Revisão Semanal Inteligente com Gemini
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Ao final de cada ciclo, o assistente Gemini analisa o seu volume de entregas no Kanban e sua taxa no Mapa de Consistência, gerando diagnósticos objetivos para refinar sua próxima semana.
              </p>
            </div>

            <button
              onClick={() => navigateToLogin('register')}
              className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white rounded-lg btn-primary-shine shrink-0 transition-all cursor-pointer shadow-sm"
            >
              Experimentar Revisão
            </button>
          </div>

        </div>
      </section>

      {/* CONTEXTUAL AI BLOCK (Gemini IA Terminal) */}
      <section className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-16">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-10 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/40">
                <BrainCircuit className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-syne text-zinc-900 dark:text-zinc-50">Assistente Gemini Conectado</h3>
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">ANÁLISE CONTEXTUAL DO WORKSPACE REAL</span>
              </div>
            </div>
            <span className="text-xs font-mono text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-2.5 py-1 rounded border border-indigo-200 dark:border-indigo-800/40 self-start sm:self-auto font-semibold">
              GEMINI IA
            </span>
          </div>

          {/* Simulated AI Markdown/JSON Output Card (JetBrains Mono) */}
          <div className="bg-zinc-50 dark:bg-zinc-950 p-5 rounded-lg border border-zinc-200 dark:border-zinc-800/80 font-mono text-xs sm:text-sm text-zinc-800 dark:text-zinc-300 space-y-3 leading-relaxed">
            <div className="text-indigo-600 dark:text-indigo-400 font-bold text-xs flex items-center gap-2">
              <span>[REVISÃO SEMANAL — INSIGHT AUTOMÁTICO]</span>
            </div>
            <p className="text-zinc-700 dark:text-zinc-300 font-mono">
              "Analisando sua última semana no Organiza Hub: você atingiu <strong className="text-emerald-600 dark:text-emerald-400">88% de conclusão no Kanban</strong> e manteve o hábito <strong className="text-amber-600 dark:text-amber-400">'Foco Profundo'</strong> por 14 dias seguidos. Notamos uma desaceleração nas tarefas de Quinta-feira. Recomendação: redistribua 2 tarefas de alta carga para a Terça-feira matinal."
            </p>
            <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-500 pt-2 border-t border-zinc-200 dark:border-zinc-900">
              <span>CONEXÃO SEGUIRA VIA SUPABASE RLS</span>
              <span>DADOS NUNCA REPASSADOS PARA TREINO</span>
            </div>
          </div>
        </div>
      </section>

      {/* RECURSOS PREMIUM (Bento Grid Style - Non-Cliché) */}
      <section 
        id="recursos"
        ref={sectionRefs.features}
        data-section-id="features"
        className={`relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-20 transition-all duration-700 ${
          revealedSections.features ? 'reveal-active' : 'opacity-0 translate-y-4'
        }`}
      >
        <div className="text-left max-w-2xl space-y-3 mb-14">
          <span className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">FERRAMENTAS ESSENCIAIS</span>
          <h2 className="text-2xl sm:text-4xl font-extrabold font-syne text-zinc-900 dark:text-zinc-50">
            Projetado para quem produz de verdade
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 text-sm sm:text-base leading-relaxed">
            Sem excesso de botões irrelevantes. Cada módulo do Organiza cumpre um papel direto na sua rotina.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Card 1: Planejamento & Kanban */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-indigo-500/30 transition-colors flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-syne text-zinc-900 dark:text-zinc-100">Planejamento Diário & Kanban</h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Organize seu dia definindo focos prioritários. Arraste e execute tarefas com clareza visual absoluta.
              </p>
            </div>
            <div className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 font-bold uppercase">MÓDULO OPERACIONAL</div>
          </div>

          {/* Card 2: Metas Estratégicas (Uses Flag icon - Preserves Target logo) */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-indigo-500/30 transition-colors flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Flag className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-syne text-zinc-900 dark:text-zinc-100">Metas Estratégicas</h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Mapeie seus grandes objetivos e veja barras de progresso avançarem matematicamente conforme executa suas tarefas.
              </p>
            </div>
            <div className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 font-bold uppercase">VISÃO ESTRATÉGICA</div>
          </div>

          {/* Card 3: Mapa de Consistência */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-indigo-500/30 transition-colors flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Flame className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-syne text-zinc-900 dark:text-zinc-100">Mapa de Consistência</h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Construa hábitos sustentáveis com o visual de mapa de calor de contribuições ativas.
              </p>
            </div>
            <div className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 font-bold uppercase">COMPORTAMENTO</div>
          </div>

          {/* Card 4: Revisão Semanal Gemini (Col Span 2 on Desktop) */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-indigo-500/30 transition-colors md:col-span-2 flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-syne text-zinc-900 dark:text-zinc-100">Revisão Semanal Inteligente</h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Nosso motor inteligente alimentado pelo Gemini lê as métricas reais da sua semana no Supabase para entregar conselhos personalizados sem expor seus arquivos.
              </p>
            </div>
            <div className="flex justify-between items-center text-[11px] font-mono text-zinc-400 dark:text-zinc-500 font-bold uppercase">
              <span>IA INTEGRADA</span>
              <span className="text-indigo-600 dark:text-indigo-400">RETROSPECTIVA AUTOMÁTICA</span>
            </div>
          </div>

          {/* Card 5: Histórico & Automação */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-indigo-500/30 transition-colors flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-950 flex items-center justify-center text-sky-600 dark:text-sky-400">
                <Workflow className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-syne text-zinc-900 dark:text-zinc-100">Histórico & Automação</h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Consulte registros passados e automatize rotinas recorrentes de planejamento com um clique.
              </p>
            </div>
            <div className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 font-bold uppercase">SISTEMA</div>
          </div>

        </div>
      </section>

      {/* FILOSOFIA & ARQUITETURA TÉCNICA */}
      <section 
        id="filosofia"
        ref={sectionRefs.details}
        data-section-id="details"
        className={`relative z-10 bg-zinc-100 dark:bg-zinc-900 py-20 border-t border-zinc-200 dark:border-zinc-800 transition-all duration-700 ${
          revealedSections.details ? 'reveal-active' : 'opacity-0 translate-y-4'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          <div className="space-y-6">
            <span className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">FILOSOFIA DO PRODUTO</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-syne text-zinc-900 dark:text-zinc-50 leading-tight">
              Engenharia voltada ao trabalho profundo
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed font-normal">
              Softwares de produtividade modernos se tornaram redes sociais disfarçadas, repletos de notificações barulhentas e recursos cosméticos.
            </p>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed font-normal">
              O Organiza Hub adota o minimalismo funcional: velocidade imediata, zero propaganda, sem gamificação vazia e com rigor técnico na proteção dos seus dados.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-200">
                  <strong className="font-semibold text-zinc-900 dark:text-zinc-50">Dados Isolados por Conta:</strong> Criptografia e Row-Level Security (RLS) via Supabase Postgres.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Zap className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-200">
                  <strong className="font-semibold text-zinc-900 dark:text-zinc-50">Zero Latência:</strong> Resposta reativa instantânea para cadastrar e reorganizar tarefas no Kanban.
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-950 p-6 sm:p-8 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-5 font-mono text-xs shadow-xs">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
              <span className="text-zinc-500 dark:text-zinc-400 font-bold uppercase">ARQUITETURA DE DADOS</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">STATUS: PROTEGIDO</span>
            </div>
            
            <div className="space-y-3 text-zinc-700 dark:text-zinc-300">
              <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900 rounded border border-zinc-200 dark:border-zinc-800">
                <span className="text-indigo-600 dark:text-indigo-400 font-bold block mb-0.5">AUTH & PERMISSÕES</span>
                <span>Sessões gerenciadas por Token com isolamento estrito por `user_id`.</span>
              </div>
              <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900 rounded border border-zinc-200 dark:border-zinc-800">
                <span className="text-emerald-600 dark:text-emerald-400 font-bold block mb-0.5">POSTGRES RLS ENGINE</span>
                <span>Políticas de tabela aplicadas na camada do banco de dados.</span>
              </div>
              <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900 rounded border border-zinc-200 dark:border-zinc-800">
                <span className="text-amber-600 dark:text-amber-400 font-bold block mb-0.5">MODELO DE IA PRIVADO</span>
                <span>Solicitações à IA sempre disparadas por ações explícitas do usuário, nunca em segundo plano.</span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* FINAL CALL TO ACTION (Solid Indigo-600 Background - NO Gradient) */}
      <section 
        ref={sectionRefs.cta}
        data-section-id="cta"
        className={`relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-16 transition-all duration-700 ${
          revealedSections.cta ? 'reveal-active' : 'opacity-0 translate-y-4'
        }`}
      >
        <div className="bg-indigo-600 p-8 sm:p-14 rounded-xl border border-indigo-500/40 text-center space-y-6 shadow-xl">
          
          <div className="space-y-3 max-w-2xl mx-auto">
            <span className="text-xs font-mono font-bold text-indigo-100 uppercase tracking-wider">PRONTO PARA TRANSFORMAR SEU FLUXO?</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-syne text-white">
              Assuma o controle da sua produtividade hoje
            </h2>
            <p className="text-indigo-100 text-sm sm:text-base leading-relaxed">
              Junte-se à bancada de trabalho pensada para quem busca clareza mental e execução diária com o Organiza Hub.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              id="btn-landing-cta-start"
              onClick={() => navigateToLogin('register')}
              className="px-8 py-3.5 text-sm font-semibold text-indigo-950 bg-zinc-50 hover:bg-white rounded-lg btn-primary-shine transition-all cursor-pointer w-full sm:w-auto shadow-md"
            >
              Começar Agora — É Grátis
            </button>
            <button
              onClick={() => navigateToLogin('login')}
              className="px-8 py-3.5 text-sm font-semibold text-white border border-white/20 hover:bg-indigo-700/50 rounded-lg transition-all cursor-pointer w-full sm:w-auto"
            >
              Já Tenho uma Conta
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-indigo-100 font-mono pt-4 border-t border-indigo-500/40 max-w-md mx-auto">
            <span>✓ Supabase RLS</span>
            <span>✓ Sem Custos Ocultos</span>
            <span>✓ Setup Rápido</span>
          </div>

        </div>
      </section>

      {/* FOOTER (Section 9 of DESIGN.md) */}
      <footer className="relative z-20 border-t border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-6 text-sm">
          
          {/* Logo & Copyright */}
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-indigo-600 flex items-center justify-center text-white">
              <Target className="w-3.5 h-3.5" />
            </div>
            <span className="font-syne font-bold text-sm tracking-tight text-zinc-900 dark:text-zinc-100">
              Organiza Hub © 2026
            </span>
          </div>

          {/* Technical Specs */}
          <div className="flex items-center gap-6 text-zinc-500 dark:text-zinc-400 font-mono text-xs">
            <span>React 19</span>
            <span>•</span>
            <span>TypeScript</span>
            <span>•</span>
            <span>Supabase RLS</span>
          </div>

          {/* Links */}
          <div className="flex items-center gap-6 text-zinc-600 dark:text-zinc-400 text-xs">
            <button 
              onClick={() => navigateToLogin('login')} 
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer font-medium"
            >
              Acessar o App
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
}
