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
    <div className="landing-page min-h-screen flex flex-col bg-canvas text-ink-strong font-body transition-colors duration-200">
      
      {/* Structural Top Glow (Clean solid radial blur, non-gradient) */}
      <div className="glow-top" />

      {/* HEADER / NAVIGATION BAR */}
      <header className="sticky top-0 z-50 w-full bg-[var(--color-surface)]/90 backdrop-blur-md border-b border-default">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          
          {/* Brand Logo - Retains Target icon for AuthView brand consistency */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-sm">
              <Target className="w-4.5 h-4.5 text-on-primary stroke-[2]" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-ink-strong flex items-center gap-1.5">
              Organiza <span className="text-primary font-bold">Hub</span>
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-ink-muted">
            <a href="#como-funciona" className="hover-text-ink-strong transition-colors">Como Funciona</a>
            <a href="#recursos" className="hover-text-ink-strong transition-colors">Recursos</a>
            <a href="#filosofia" className="hover-text-ink-strong transition-colors">Filosofia</a>
          </nav>

          {/* Action Buttons & Theme Toggle */}
          <div className="flex items-center gap-3">
            {/* Dark/Light Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-default bg-surface-sunken hover-bg-border text-ink-muted hover-text-ink-strong transition-colors cursor-pointer"
              title={isDarkMode ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
              aria-label="Alternar tema"
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-warning" /> : <Moon className="w-4 h-4 text-ink" />}
            </button>

            {/* Separate Actions: Login vs Sign-up */}
            <button
              onClick={() => navigateToLogin('login')}
              className="hidden sm:inline-flex px-3.5 py-2 text-xs font-semibold text-ink hover-text-ink-strong transition-colors cursor-pointer"
            >
              Entrar
            </button>

            <button
              id="btn-landing-top-register"
              onClick={() => navigateToLogin('register')}
              className="btn btn-sm btn-primary transition-all cursor-pointer"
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
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary-softer border border-[color:var(--color-primary)]/30 rounded-md text-xs font-mono font-medium text-primary self-start">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>BANCADA DE TRABALHO INTELIGENTE</span>
          </div>

          {/* Headline (Syne Font) */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold font-display leading-[1.08] tracking-tight text-ink-strong">
            Sua mente serve para criar, não para <span className="text-primary">acumular</span>.
          </h1>

          {/* Description (DM Sans) */}
          <p className="text-base sm:text-lg text-ink-muted max-w-xl font-normal leading-relaxed">
            Uma estrutura unificada e sem ruído para sincronizar seu <strong className="text-ink-strong font-semibold">Kanban</strong>, seu <strong className="text-ink-strong font-semibold">Mapa de Consistência</strong> e sua <strong className="text-ink-strong font-semibold">Revisão Semanal</strong> orientada a IA.
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
            <button
              id="btn-landing-hero-start"
              onClick={() => navigateToLogin('register')}
              className="btn btn-md btn-primary flex items-center justify-center gap-2 group cursor-pointer transition-all active:scale-[0.98]"
            >
              Começar Agora — É Grátis
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => navigateToLogin('login')}
              className="px-6 py-3.5 bg-surface hover-bg-sunken border border-default text-sm font-semibold rounded-lg text-ink hover-text-ink-strong flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
            >
              Ver Como Funciona
            </button>
          </div>

          {/* Technical Proof & RLS Security Badges (JetBrains Mono) */}
          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-default max-w-lg">
            <div>
              <div className="text-xl font-bold font-display text-ink-strong">Supabase RLS</div>
              <div className="text-micro text-ink-muted font-mono mt-0.5">DADOS POR CONTA</div>
            </div>
            <div>
              <div className="text-xl font-bold font-display text-ink-strong">Zero Ruído</div>
              <div className="text-micro text-ink-muted font-mono mt-0.5">ESTILO LINEAR</div>
            </div>
            <div>
              <div className="text-xl font-bold font-display text-primary flex items-center gap-1.5">
                Gemini IA
                <span className="w-1.5 h-1.5 rounded-full bg-primary-graphic inline-block pulse-dot" />
              </div>
              <div className="text-micro text-ink-muted font-mono mt-0.5">RETROSPECTIVA AMBIENTE</div>
            </div>
          </div>
        </div>

        {/* Right Column: Asymmetric CSS Native Dashboard Mockup */}
        <div className="lg:col-span-5 relative flex justify-center lg:justify-end mt-6 lg:mt-0">
          <div className="w-full max-w-[490px] rounded-xl border border-default bg-surface shadow-2xl overflow-hidden">
            
            {/* Window Topbar */}
            <div className="h-9 border-b border-default px-3.5 flex items-center justify-between bg-surface-sunken">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-border-strong" />
                <span className="w-2.5 h-2.5 rounded-full bg-border-strong" />
                <span className="w-2.5 h-2.5 rounded-full bg-border-strong" />
              </div>
              <span className="text-micro text-ink-muted font-mono font-bold tracking-wider">ORGANIZA HUB WORKSPACE</span>
              <span className="text-micro font-mono text-success bg-success-soft px-1.5 py-0.5 rounded border border-[color:var(--color-success)]/30">RLS SECURE</span>
            </div>

            {/* Interactive Tab Header */}
            <div className="flex border-b border-default bg-canvas text-xs font-mono">
              <button
                onClick={() => setActiveTab('kanban')}
                className={`flex-1 py-2.5 px-3 border-b-2 text-center transition-colors cursor-pointer ${
                  activeTab === 'kanban' ? 'border-primary text-primary bg-surface font-semibold' : 'border-transparent text-ink-muted hover-text-ink-strong'
                }`}
              >
                Kanban
              </button>
              <button
                onClick={() => setActiveTab('habits')}
                className={`flex-1 py-2.5 px-3 border-b-2 text-center transition-colors cursor-pointer ${
                  activeTab === 'habits' ? 'border-primary text-primary bg-surface font-semibold' : 'border-transparent text-ink-muted hover-text-ink-strong'
                }`}
              >
                Mapa de Consistência
              </button>
              <button
                onClick={() => setActiveTab('review')}
                className={`flex-1 py-2.5 px-3 border-b-2 text-center transition-colors cursor-pointer ${
                  activeTab === 'review' ? 'border-primary text-primary bg-surface font-semibold' : 'border-transparent text-ink-muted hover-text-ink-strong'
                }`}
              >
                Revisão Semanal
              </button>
            </div>

            {/* Simulated Live Workspace UI Content */}
            <div className="p-4 space-y-3.5 bg-surface-sunken">
              
              {/* User Header Snippet (JetBrains Mono accent) */}
              <div className="flex items-center justify-between p-2.5 bg-surface rounded-lg border border-default">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded bg-primary flex items-center justify-center text-micro font-bold text-on-primary font-mono">
                    OH
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-ink-strong">Alexandre Rivera</h4>
                    <span className="text-micro text-ink-muted font-mono">WORKSPACE ATIVO</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-micro font-mono text-warning bg-warning-soft px-2 py-0.5 rounded border border-[color:var(--color-warning)]/30">
                  <Flame className="w-3 h-3 text-warning" />
                  <span>14d Streak</span>
                </div>
              </div>

              {/* Dynamic View Panel */}
              {activeTab === 'kanban' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-micro font-mono text-ink-muted uppercase tracking-wider">
                    <span>Kanban do Dia</span>
                    <span className="text-primary font-bold">2/3 Concluídos</span>
                  </div>
                  
                  {/* Task Card 1 */}
                  <div className="p-2.5 rounded-lg bg-surface border border-[color:var(--color-success)]/30 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                      <span className="text-xs text-ink-muted line-through">Revisar metas trimestrais de produto</span>
                    </div>
                    <span className="text-micro font-mono text-success bg-success-soft px-1.5 py-0.5 rounded">DONE</span>
                  </div>

                  {/* Task Card 2 */}
                  <div className="p-2.5 rounded-lg bg-surface border border-[color:var(--color-primary)]/30 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-3.5 h-3.5 rounded-full border border-primary flex items-center justify-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary-graphic" />
                      </div>
                      <span className="text-xs text-ink-strong font-medium">Executar sprint no Kanban do Organiza</span>
                    </div>
                    <span className="text-micro font-mono text-primary bg-primary-softer px-1.5 py-0.5 rounded">IN FOCUS</span>
                  </div>

                  {/* Task Card 3 */}
                  <div className="p-2.5 rounded-lg bg-surface border border-default flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-3.5 h-3.5 rounded-full border border-strong" />
                      <span className="text-xs text-ink">Consolidar notas da Revisão Semanal</span>
                    </div>
                    <span className="text-micro font-mono text-ink-muted bg-surface-sunken px-1.5 py-0.5 rounded">TODO</span>
                  </div>
                </div>
              )}

              {activeTab === 'habits' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-micro font-mono text-ink-muted uppercase tracking-wider">
                    <span>Mapa de Consistência</span>
                    <span className="text-success font-bold">100% HOJE</span>
                  </div>

                  <div className="space-y-2">
                    {['Foco Profundo (90m)', 'Leitura Técnica', 'Exercício Matinal'].map((habit, idx) => (
                      <div key={habit} className="p-2 bg-surface rounded-lg border border-default space-y-1">
                        <div className="flex justify-between items-center text-xs text-ink font-medium">
                          <span>{habit}</span>
                          <span className="text-micro font-mono text-success font-bold">Ativo</span>
                        </div>
                        <div className="flex gap-1">
                          {[true, true, true, true, idx !== 1, true, true].map((done, dIdx) => (
                            <div 
                              key={dIdx}
                              className={`h-5 flex-1 rounded text-micro font-mono flex items-center justify-center font-bold ${
                                done ? 'bg-success-soft text-success' : 'bg-border text-ink-muted'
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
                  <div className="flex items-center justify-between text-micro font-mono text-ink-muted uppercase tracking-wider">
                    <span>Retrospectiva IA</span>
                    <span className="text-primary font-bold">GEMINI IA</span>
                  </div>

                  <div className="p-3 bg-surface border border-[color:var(--color-primary)]/30 rounded-lg space-y-2 font-mono text-micro">
                    <div className="flex items-center gap-1.5 text-primary font-bold">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>RELATÓRIO DE DESEMPENHO</span>
                    </div>
                    <p className="text-ink leading-relaxed text-micro">
                      "Alexandre, seu Mapa de Consistência atingiu 92% de adesão nos hábitos operacionais. No Kanban, 18 de 20 tarefas com alta prioridade foram entregues."
                    </p>
                  </div>
                </div>
              )}

              {/* Bottom Status Terminal (JetBrains Mono) */}
              <div className="pt-2 border-t border-default flex items-center justify-between text-micro font-mono text-ink-muted">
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
        className={`relative z-10 bg-surface-sunken py-20 border-y border-default transition-all duration-700 ${
          revealedSections.demo ? 'reveal-active' : 'opacity-0 translate-y-4'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          
          {/* Section Header */}
          <div className="text-left max-w-2xl space-y-3">
            <span className="text-xs font-mono font-semibold text-primary uppercase tracking-wider">FLUXO CONTINUO DE TRABALHO</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-display text-ink-strong">
              Sincronia total entre pensar e fazer
            </h2>
            <p className="text-ink-muted text-sm sm:text-base leading-relaxed">
              Metas, hábitos e tarefas deixam de ser módulos isolados em aplicativos diferentes. No Organiza Hub, cada ação diária realimenta o seu progresso geral.
            </p>
          </div>

          {/* Asymmetric Layout: 2 Main Text-to-Preview Blocks */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            {/* Block 1: Kanban & Metas (Text + Visual Interactive Preview) */}
            <div className="lg:col-span-7 bg-surface p-6 sm:p-8 rounded-xl border border-default flex flex-col justify-between space-y-6 shadow-xs">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-primary-softer border border-[color:var(--color-primary)]/30 flex items-center justify-center text-primary">
                  <LayoutDashboard className="w-5 h-5" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold font-display text-ink-strong">
                  1. Kanban de Alta Performance & Metas
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Transforme suas metas estratégicas de longo prazo em quadros Kanban operacionais claros. Organize prioridades, visualize estados de execução em tempo real e elimine a paralisia por excesso de escolhas.
                </p>
              </div>

              {/* Integrated Visual Snippet inside Block 1 */}
              <div className="p-4 bg-canvas rounded-lg border border-default space-y-2.5 font-mono text-xs">
                <div className="flex justify-between items-center text-ink-muted text-micro">
                  <span>VÍNCULO ESTRATÉGICO</span>
                  <span className="text-success font-bold">100% ALINHADO</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-surface rounded border border-default">
                  <span className="text-ink truncate">Meta: Lançar MVP do Módulo</span>
                  <span className="text-primary font-bold shrink-0">Kanban → 5/5 Tasks</span>
                </div>
              </div>
            </div>

            {/* Block 2: Mapa de Consistência & Hábitos */}
            <div className="lg:col-span-5 bg-surface p-6 sm:p-8 rounded-xl border border-default flex flex-col justify-between space-y-6 shadow-xs">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-warning-soft border border-[color:var(--color-warning)]/30 flex items-center justify-center text-warning">
                  <Flame className="w-5 h-5" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold font-display text-ink-strong">
                  2. Mapa de Consistência
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Acompanhe seus hábitos diários com métricas visuais contínuas. Mantenha sequências de dias e transforme repetição em identidade produtiva sem esforço cognitivo desnecessário.
                </p>
              </div>

              <div className="p-4 bg-canvas rounded-lg border border-default space-y-2 font-mono text-xs">
                <div className="flex justify-between text-ink-muted text-micro">
                  <span>SEQUÊNCIA ATUAL</span>
                  <span className="text-warning font-bold">14 DIAS SEGUIDOS</span>
                </div>
                <div className="flex gap-1 pt-1">
                  {[1,2,3,4,5,6,7,8,9,10,11,12,13,14].map((day) => (
                    <div key={day} className="h-4 flex-1 bg-warning rounded-[2px]" title={`Dia ${day}`} />
                  ))}
                </div>
              </div>
            </div>

          </div>

          {/* Standout Isolated Banner: Point 3 - Revisão Semanal com IA */}
          <div className="bg-surface p-6 sm:p-8 rounded-xl border border-default flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 bg-primary-softer border border-[color:var(--color-primary)]/30 rounded text-micro font-mono text-primary font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>3. LOOP FECHADO COM IA</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold font-display text-ink-strong">
                Revisão Semanal Inteligente com Gemini
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                Ao final de cada ciclo, o assistente Gemini analisa o seu volume de entregas no Kanban e sua taxa no Mapa de Consistência, gerando diagnósticos objetivos para refinar sua próxima semana.
              </p>
            </div>

            <button
              onClick={() => navigateToLogin('register')}
              className="btn btn-sm btn-primary shrink-0 transition-all cursor-pointer"
            >
              Experimentar Revisão
            </button>
          </div>

        </div>
      </section>

      {/* CONTEXTUAL AI BLOCK (Gemini IA Terminal) */}
      <section className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-16">
        <div className="bg-surface border border-default rounded-xl p-6 sm:p-10 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-default pb-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary-softer flex items-center justify-center text-primary border border-[color:var(--color-primary)]/30">
                <BrainCircuit className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-display text-ink-strong">Assistente Gemini Conectado</h3>
                <span className="text-xs font-mono text-ink-muted">ANÁLISE CONTEXTUAL DO WORKSPACE REAL</span>
              </div>
            </div>
            <span className="text-xs font-mono text-primary bg-primary-softer px-2.5 py-1 rounded border border-[color:var(--color-primary)]/30 self-start sm:self-auto font-semibold">
              GEMINI IA
            </span>
          </div>

          {/* Simulated AI Markdown/JSON Output Card (JetBrains Mono) */}
          <div className="bg-canvas p-5 rounded-lg border border-default font-mono text-xs sm:text-sm text-ink space-y-3 leading-relaxed">
            <div className="text-primary font-bold text-xs flex items-center gap-2">
              <span>[REVISÃO SEMANAL — INSIGHT AUTOMÁTICO]</span>
            </div>
            <p className="text-ink font-mono">
              "Analisando sua última semana no Organiza Hub: você atingiu <strong className="text-success">88% de conclusão no Kanban</strong> e manteve o hábito <strong className="text-warning">'Foco Profundo'</strong> por 14 dias seguidos. Notamos uma desaceleração nas tarefas de Quinta-feira. Recomendação: redistribua 2 tarefas de alta carga para a Terça-feira matinal."
            </p>
            <div className="flex items-center justify-between text-micro text-ink-muted pt-2 border-t border-default">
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
          <span className="text-xs font-mono font-semibold text-primary uppercase tracking-wider">FERRAMENTAS ESSENCIAIS</span>
          <h2 className="text-2xl sm:text-4xl font-extrabold font-display text-ink-strong">
            Projetado para quem produz de verdade
          </h2>
          <p className="text-ink-muted text-sm sm:text-base leading-relaxed">
            Sem excesso de botões irrelevantes. Cada módulo do Organiza cumpre um papel direto na sua rotina.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Card 1: Planejamento & Kanban */}
          <div className="bg-surface p-6 rounded-xl border border-default hover:border-[color:var(--color-primary)]/30 transition-colors flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-primary-softer flex items-center justify-center text-primary">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-display text-ink-strong">Planejamento Diário & Kanban</h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                Organize seu dia definindo focos prioritários. Arraste e execute tarefas com clareza visual absoluta.
              </p>
            </div>
            <div className="text-micro font-mono text-ink-soft font-bold uppercase">MÓDULO OPERACIONAL</div>
          </div>

          {/* Card 2: Metas Estratégicas (Uses Flag icon - Preserves Target logo) */}
          <div className="bg-surface p-6 rounded-xl border border-default hover:border-[color:var(--color-primary)]/30 transition-colors flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-success-soft flex items-center justify-center text-success">
                <Flag className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-display text-ink-strong">Metas Estratégicas</h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                Mapeie seus grandes objetivos e veja barras de progresso avançarem matematicamente conforme executa suas tarefas.
              </p>
            </div>
            <div className="text-micro font-mono text-ink-soft font-bold uppercase">VISÃO ESTRATÉGICA</div>
          </div>

          {/* Card 3: Mapa de Consistência */}
          <div className="bg-surface p-6 rounded-xl border border-default hover:border-[color:var(--color-primary)]/30 transition-colors flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-warning-soft flex items-center justify-center text-warning">
                <Flame className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-display text-ink-strong">Mapa de Consistência</h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                Construa hábitos sustentáveis com o visual de mapa de calor de contribuições ativas.
              </p>
            </div>
            <div className="text-micro font-mono text-ink-soft font-bold uppercase">COMPORTAMENTO</div>
          </div>

          {/* Card 4: Revisão Semanal Gemini (Col Span 2 on Desktop) */}
          <div className="bg-surface p-6 rounded-xl border border-default hover:border-[color:var(--color-primary)]/30 transition-colors md:col-span-2 flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-primary-softer flex items-center justify-center text-primary">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-display text-ink-strong">Revisão Semanal Inteligente</h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                Nosso motor inteligente alimentado pelo Gemini lê as métricas reais da sua semana no Supabase para entregar conselhos personalizados sem expor seus arquivos.
              </p>
            </div>
            <div className="flex justify-between items-center text-micro font-mono text-ink-soft font-bold uppercase">
              <span>IA INTEGRADA</span>
              <span className="text-primary">RETROSPECTIVA AUTOMÁTICA</span>
            </div>
          </div>

          {/* Card 5: Histórico & Automação */}
          <div className="bg-surface p-6 rounded-xl border border-default hover:border-[color:var(--color-primary)]/30 transition-colors flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-info-soft flex items-center justify-center text-info">
                <Workflow className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold font-display text-ink-strong">Histórico & Automação</h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                Consulte registros passados e automatize rotinas recorrentes de planejamento com um clique.
              </p>
            </div>
            <div className="text-micro font-mono text-ink-soft font-bold uppercase">SISTEMA</div>
          </div>

        </div>
      </section>

      {/* FILOSOFIA & ARQUITETURA TÉCNICA */}
      <section 
        id="filosofia"
        ref={sectionRefs.details}
        data-section-id="details"
        className={`relative z-10 bg-surface-sunken py-20 border-t border-default transition-all duration-700 ${
          revealedSections.details ? 'reveal-active' : 'opacity-0 translate-y-4'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          <div className="space-y-6">
            <span className="text-xs font-mono font-semibold text-success uppercase tracking-wider">FILOSOFIA DO PRODUTO</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-display text-ink-strong leading-tight">
              Engenharia voltada ao trabalho profundo
            </h2>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-normal">
              Softwares de produtividade modernos se tornaram redes sociais disfarçadas, repletos de notificações barulhentas e recursos cosméticos.
            </p>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-normal">
              O Organiza Hub adota o minimalismo funcional: velocidade imediata, zero propaganda, sem gamificação vazia e com rigor técnico na proteção dos seus dados.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-success shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-ink">
                  <strong className="font-semibold text-ink-strong">Dados Isolados por Conta:</strong> Criptografia e Row-Level Security (RLS) via Supabase Postgres.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Zap className="w-5 h-5 text-success shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-ink">
                  <strong className="font-semibold text-ink-strong">Zero Latência:</strong> Resposta reativa instantânea para cadastrar e reorganizar tarefas no Kanban.
                </span>
              </div>
            </div>
          </div>

          <div className="bg-surface p-6 sm:p-8 rounded-xl border border-default space-y-5 font-mono text-xs shadow-xs">
            <div className="flex items-center justify-between border-b border-default pb-3">
              <span className="text-ink-muted font-bold uppercase">ARQUITETURA DE DADOS</span>
              <span className="text-success font-bold">STATUS: PROTEGIDO</span>
            </div>
            
            <div className="space-y-3 text-ink">
              <div className="p-2.5 bg-surface-sunken rounded border border-default">
                <span className="text-primary font-bold block mb-0.5">AUTH & PERMISSÕES</span>
                <span>Sessões gerenciadas por Token com isolamento estrito por `user_id`.</span>
              </div>
              <div className="p-2.5 bg-surface-sunken rounded border border-default">
                <span className="text-success font-bold block mb-0.5">POSTGRES RLS ENGINE</span>
                <span>Políticas de tabela aplicadas na camada do banco de dados.</span>
              </div>
              <div className="p-2.5 bg-surface-sunken rounded border border-default">
                <span className="text-warning font-bold block mb-0.5">MODELO DE IA PRIVADO</span>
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
        <div className="bg-primary p-8 sm:p-14 rounded-xl border border-[color:var(--color-primary)]/40 text-center space-y-6 shadow-xl">
          
          <div className="space-y-3 max-w-2xl mx-auto">
            <span className="text-xs font-mono font-bold text-on-primary uppercase tracking-wider">PRONTO PARA TRANSFORMAR SEU FLUXO?</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-display text-on-primary">
              Assuma o controle da sua produtividade hoje
            </h2>
            <p className="text-on-primary text-sm sm:text-base leading-relaxed">
              Junte-se à bancada de trabalho pensada para quem busca clareza mental e execução diária com o Organiza Hub.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              id="btn-landing-cta-start"
              onClick={() => navigateToLogin('register')}
              className="btn btn-md btn-secondary transition-all cursor-pointer w-full sm:w-auto"
            >
              Começar Agora — É Grátis
            </button>
            <button
              onClick={() => navigateToLogin('login')}
              className="px-8 py-3.5 text-sm font-semibold text-on-primary border border-[color:var(--color-on-primary)]/20 hover-bg-surface rounded-lg transition-all cursor-pointer w-full sm:w-auto"
            >
              Já Tenho uma Conta
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-on-primary font-mono pt-4 border-t border-[color:var(--color-on-primary)]/40 max-w-md mx-auto">
            <span>✓ Supabase RLS</span>
            <span>✓ Sem Custos Ocultos</span>
            <span>✓ Setup Rápido</span>
          </div>

        </div>
      </section>

      {/* FOOTER (Section 9 of DESIGN.md) */}
      <footer className="relative z-20 border-t border-default bg-surface mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-6 text-sm">
          
          {/* Logo & Copyright */}
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center text-on-primary">
              <Target className="w-3.5 h-3.5" />
            </div>
            <span className="font-display font-bold text-sm tracking-tight text-ink-strong">
              Organiza Hub © 2026
            </span>
          </div>

          {/* Technical Specs */}
          <div className="flex items-center gap-6 text-ink-muted font-mono text-xs">
            <span>React 19</span>
            <span>•</span>
            <span>TypeScript</span>
            <span>•</span>
            <span>Supabase RLS</span>
          </div>

          {/* Links */}
          <div className="flex items-center gap-6 text-ink-muted text-xs">
            <button 
              onClick={() => navigateToLogin('login')} 
              className="hover-text-ink-strong transition-colors cursor-pointer font-medium"
            >
              Acessar o App
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
}
