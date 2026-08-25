/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import {
  Sun,
  Moon,
  Search,
  Bell,
  Menu,
  X,
  CheckSquare,
  Target,
  Flame,
  ArrowRight,
  StickyNote,
  Paperclip,
  ClipboardList,
  Layers,
  User,
  CheckCircle2,
  Calendar,
  CalendarDays,
  FileText,
  History,
  Zap,
  Kanban,
  Flag,
  Clock,
  Filter,
  Trash2,
  Sparkles,
  Loader2
} from 'lucide-react';
import { Task, Goal, Habit, Note, ActiveTab, Plan, Attachment, TaskTemplate } from '../types';
import { globalSearch } from '../data/search';
import { prefs } from '../data/repository';
import { todayLocalStr } from '../data/dateUtils';

interface HeaderProps {
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  onMenuToggle: () => void;
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  notes: Note[];
  plans: Plan[];
  attachments: Attachment[];
  taskTemplates: TaskTemplate[];
  setActiveTab: (tab: ActiveTab) => void;
  setSelectedTaskId?: (id: string | null) => void;
  saveStatus?: 'idle' | 'saving' | 'saved' | 'error';
  /** F5: abre o modal de captura rápida de tarefa (⌘⇧K) */
  onOpenQuickCapture?: () => void;
}

export default function Header({
  darkMode,
  setDarkMode,
  onMenuToggle,
  tasks,
  goals,
  habits,
  notes,
  plans,
  attachments,
  taskTemplates,
  setActiveTab,
  setSelectedTaskId,
  saveStatus = 'idle',
  onOpenQuickCapture,
}: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showResults, setShowResults] = useState(false);
  // F4: modo "ver todos os resultados" — troca a lista compacta por uma expandida,
  // sem corte por grupo e cobrindo TODOS os tipos (antes Planos/Anexos/Modelos
  // entravam no total mas nunca apareciam em lugar nenhum).
  const [showAllResults, setShowAllResults] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Sync theme with prefs repository
  const [currentDarkMode, setCurrentDarkMode] = useState<boolean>(() => prefs.getDarkMode());

  useEffect(() => {
    setCurrentDarkMode(darkMode);
  }, [darkMode]);

  const handleToggleTheme = () => {
    const nextMode = !currentDarkMode;
    setCurrentDarkMode(nextMode);
    prefs.setDarkMode(nextMode);
    setDarkMode(nextMode);
    if (nextMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('read_notification_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('read_notification_ids', JSON.stringify(readNotifIds));
  }, [readNotifIds]);

  const [showNotifications, setShowNotifications] = useState(false);

  // Itens 7+8 (auditoria): buscas recentes e filtro de tipo na busca
  const [recentSearches, setRecentSearches] = useState<string[]>(() => prefs.getRecentSearches());
  const [searchFilter, setSearchFilter] = useState<'all' | 'tasks' | 'goals' | 'habits' | 'notes' | 'plans'>('all');
  // Item 10 (auditoria): toggle de busca semantica
  const [semanticMode, setSemanticMode] = useState(false);
  const [isSearchingSemantic, setIsSearchingSemantic] = useState(false);
  const [semanticResults, setSemanticResults] = useState<{ type: string; id: string; title: string; snippet: string }[]>([]);

  // Chamada ao endpoint de busca semantica (SRP: funcao isolada)
  const handleSemanticSearch = async () => {
    if (!searchQuery.trim()) return;
    // Se já está ativo com resultados, desliga (toggle off)
    if (semanticMode && semanticResults.length > 0) {
      setSemanticMode(false);
      setSemanticResults([]);
      return;
    }
    // Se já está ativo sem resultados ou pesquisando, sai
    if (semanticMode) return;
    setSemanticMode(true);
    setIsSearchingSemantic(true);
    setSemanticResults([]);
    try {
      const items = [
        ...tasks.map(t => ({ type: 'task' as const, id: t.id, title: t.title, snippet: t.description || '' })),
        ...goals.map(g => ({ type: 'goal' as const, id: g.id, title: g.title, snippet: g.description || '' })),
        ...notes.map(n => ({ type: 'note' as const, id: n.id, title: n.title, snippet: n.content.slice(0, 200) })),
        ...habits.map(h => ({ type: 'habit' as const, id: h.id, title: h.title, snippet: `Sequencia: ${h.streak}d` })),
        ...plans.map(p => ({ type: 'plan' as const, id: p.id, title: p.title, snippet: p.description || '' })),
      ];
      const res = await fetch('/api/ai/semantic-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery, items }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          setSemanticResults(data.results);
          prefs.addRecentSearch(searchQuery);
          setRecentSearches(prefs.getRecentSearches());
        } else {
          setSemanticResults([]);
        }
      }
    } catch { /* fallback silencioso para busca literal */ }
    finally { setIsSearchingSemantic(false); }
  };

  // Recarrega buscas recentes do prefs sempre que a busca abrir
  useEffect(() => {
    if (showResults) setRecentSearches(prefs.getRecentSearches());
  }, [showResults]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      prefs.addRecentSearch(searchQuery);
      setRecentSearches(prefs.getRecentSearches());
    }
  };

  const handleRecentSearchClick = (query: string) => {
    setSearchQuery(query);
    // Re-adiciona ao topo da lista
    prefs.addRecentSearch(query);
    setRecentSearches(prefs.getRecentSearches());
  };

  const handleClearRecentSearches = () => {
    prefs.clearRecentSearches();
    setRecentSearches([]);
  };

  // Fecha dropdown ao submeter (Enter) no input de busca
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      prefs.addRecentSearch(searchQuery);
      setRecentSearches(prefs.getRecentSearches());
    }
  };

  // Close search results or notifications when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
        setShowAllResults(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global search unified via src/data/search.ts
  const searchSources = { tasks, goals, habits, notes, plans, attachments, templates: taskTemplates };
  const {
    tasks: matchedTasks,
    goals: matchedGoals,
    habits: matchedHabits,
    notes: matchedNotes,
    plans: matchedPlans,
    attachments: matchedAttachments,
    templates: matchedTemplates,
    totalMatches,
  } = globalSearch(searchQuery, searchSources);

  // F4: só computa a busca sem corte quando o modo expandido está de fato aberto
  const fullResults = showAllResults ? globalSearch(searchQuery, searchSources, Infinity) : null;

  // F4: normaliza os 7 tipos em linhas genéricas pro modo "ver todos os resultados",
  // incluindo Planos/Anexos/Modelos — que contavam pro total mas nunca apareciam.
  const expandedGroups = fullResults ? [
    {
      key: 'tasks', label: 'Tarefas',
      rows: fullResults.tasks.map(t => ({ id: t.id, title: t.title, meta: t.status, metaClass: 'text-indigo-600 dark:text-indigo-400 uppercase font-semibold', onClick: () => handleResultClick('tasks', t.id) })),
    },
    {
      key: 'goals', label: 'Metas',
      rows: fullResults.goals.map(g => ({ id: g.id, title: g.title, meta: `${g.progress}%`, metaClass: 'text-emerald-600 dark:text-emerald-400 font-bold', onClick: () => handleResultClick('goals') })),
    },
    {
      key: 'habits', label: 'Hábitos',
      rows: fullResults.habits.map(h => ({ id: h.id, title: h.title, meta: `🔥 ${h.streak}d`, metaClass: 'text-amber-600 dark:text-amber-400 font-bold', onClick: () => handleResultClick('habits') })),
    },
    {
      key: 'notes', label: 'Notas & Documentos',
      rows: fullResults.notes.map(n => ({ id: n.id, title: n.title, meta: 'Nota', metaClass: 'text-zinc-400', onClick: () => handleResultClick('notes') })),
    },
    {
      key: 'plans', label: 'Planos',
      rows: fullResults.plans.map(p => ({ id: p.id, title: p.title, meta: 'Plano', metaClass: 'text-zinc-400', onClick: () => handleResultClick('plans') })),
    },
    {
      key: 'attachments', label: 'Anexos',
      rows: fullResults.attachments.map(a => ({ id: a.id, title: a.fileName, meta: 'Anexo', metaClass: 'text-zinc-400', onClick: () => handleAttachmentClick(a) })),
    },
    {
      key: 'templates', label: 'Modelos de Tarefa',
      rows: fullResults.templates.map(tp => ({ id: tp.id, title: tp.title, meta: 'Modelo', metaClass: 'text-zinc-400', onClick: () => handleResultClick('tasks') })),
    },
  ] : [];

  // Cmd+K (Mac) / Ctrl+K (Windows) shortcut to focus search input
  // (sem Shift — Cmd/Ctrl+Shift+K é o atalho de captura rápida, tratado no App.tsx)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const isModifierPressed = event.metaKey || event.ctrlKey;
      if (isModifierPressed && !event.shiftKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsMobileSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
        setShowResults(true);
      }
      if (event.key === 'Escape') {
        setShowResults(false);
        setShowAllResults(false);
        setIsMobileSearchOpen(false);
        searchInputRef.current?.blur();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleResultClick = (tab: ActiveTab, entityId?: string) => {
    setActiveTab(tab);
    setSearchQuery('');
    setShowResults(false);
    setShowAllResults(false);
    setIsMobileSearchOpen(false);
    if (tab === 'tasks' && entityId && setSelectedTaskId) {
      setSelectedTaskId(entityId);
    }
  };

  const handleAttachmentClick = (attachment: Attachment) => {
    if (attachment.linkedTaskId) {
      handleResultClick('tasks', attachment.linkedTaskId);
    } else if (attachment.linkedNoteId) {
      handleResultClick('notes');
    } else if (attachment.linkedGoalId) {
      handleResultClick('goals');
    }
  };

  // Derive notifications from workspace data
  const derivedNotifications = (() => {
    const list: { id: string; text: string; time: string }[] = [];
    const todayStr = todayLocalStr();

    tasks.forEach(task => {
      if (task.priority === 'critical' && task.status !== 'completed' && task.dueDate === todayStr) {
        list.push({
          id: `task_crit_${task.id}`,
          text: `Sua tarefa crítica "${task.title}" vence hoje.`,
          time: 'Urgente'
        });
      }
    });

    const milestoneStreaks = [3, 7, 14, 21, 30, 45, 60, 90, 100, 365];
    habits.forEach(habit => {
      if (habit.streak && (milestoneStreaks.includes(habit.streak) || (habit.streak > 30 && habit.streak % 30 === 0))) {
        list.push({
          id: `habit_streak_${habit.id}_${habit.streak}`,
          text: `Você atingiu ${habit.streak} dias de sequência no hábito "${habit.title}".`,
          time: 'Conquista'
        });
      }
    });

    goals.forEach(goal => {
      if (goal.progress >= 80) {
        list.push({
          id: `goal_prog_${goal.id}_80`,
          text: `Sua meta "${goal.title}" atingiu ${goal.progress}% de progresso.`,
          time: 'Progresso'
        });
      }
    });

    if (list.length === 0) {
      list.push({
        id: 'system_welcome',
        text: 'Bem-vindo ao Organiza Hub! Defina seu foco e prioridades hoje.',
        time: 'Sistema'
      });
    }

    return list.map(item => ({
      ...item,
      read: readNotifIds.includes(item.id)
    }));
  })();

  const markAllNotificationsAsRead = () => {
    const allIds = derivedNotifications.map(n => n.id);
    setReadNotifIds(allIds);
  };

  const unreadCount = derivedNotifications.filter(n => !n.read).length;

  const userName = prefs.getUserName() || 'Usuário';
  const userInitials = userName
    ? userName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
    : 'OH';

  return (
    <header className="h-16 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-4 md:px-6 flex items-center justify-between sticky top-0 z-30 font-dmsans">

      {/* Left side: Hamburger (Mobile) + Global Search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        {/* Mobile Hamburger Button */}
        <button
          id="mobile-menu-toggle"
          onClick={onMenuToggle}
          className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-zinc-200/60 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 lg:hidden shrink-0 cursor-pointer"
          aria-label="Abrir menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Global Search Bar (Desktop / Expanded Mobile) */}
        <div className="relative flex-1" ref={searchRef}>
          {/* Mobile search toggle button when collapsed */}
          {!isMobileSearchOpen && (
            <button
              onClick={() => {
                setIsMobileSearchOpen(true);
                setTimeout(() => searchInputRef.current?.focus(), 50);
              }}
              className="md:hidden p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-zinc-200/60 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 cursor-pointer"
              aria-label="Abrir busca"
            >
              <Search className="w-5 h-5" />
            </button>
          )}

          {/* Search Input Box */}
          <div className={`${isMobileSearchOpen ? 'flex absolute inset-x-0 -top-4 z-50 bg-zinc-50 dark:bg-zinc-950 p-2 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg' : 'hidden md:flex'} relative items-center`}>
            <Search className="absolute left-3 w-4 h-4 text-zinc-400 dark:text-zinc-500 pointer-events-none" />
            <input
              id="global-search-input"
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowResults(true);
                setShowAllResults(false);
                // Nova consulta invalida resultados semânticos antigos
                if (semanticResults.length > 0) setSemanticResults([]);
                if (semanticMode) setSemanticMode(false);
              }}
              onFocus={() => setShowResults(true)}
              placeholder="Buscar tarefas, metas ou documentos..."
              className="w-full pl-9 pr-14 py-2 text-base md:text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
            />
            {isMobileSearchOpen ? (
              <button
                onClick={() => setIsMobileSearchOpen(false)}
                className="absolute right-2 p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-block absolute right-3 text-[11px] font-mono text-zinc-400 dark:text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
                ⌘K
              </kbd>
            )}
          </div>

          {/* Item 7 (auditoria): buscas recentes quando campo está vazio e dropdown aberto */}
          {showResults && searchQuery.trim().length === 0 && recentSearches.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-xl overflow-hidden z-50 font-dmsans">
              <div className="p-2">
                <div className="flex items-center justify-between px-2 py-1">
                  <span className="text-[11px] font-bold font-mono uppercase text-zinc-400 dark:text-zinc-500">
                    Pesquisas recentes
                  </span>
                  <button
                    onClick={handleClearRecentSearches}
                    className="text-[11px] text-zinc-400 hover:text-red-500 dark:hover:text-red-400 font-mono flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Limpar
                  </button>
                </div>
                <div className="space-y-0.5">
                  {recentSearches.map((query, i) => (
                    <button
                      key={`${query}-${i}`}
                      onClick={() => handleRecentSearchClick(query)}
                      className="w-full text-left p-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800/60 flex items-center gap-2 text-xs cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 shrink-0" />
                      <span className="text-zinc-700 dark:text-zinc-300 truncate">{query}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Grouped Search Results Dropdown */}
          {showResults && searchQuery.trim().length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-xl overflow-hidden z-50 max-h-[70vh] overflow-y-auto font-dmsans">
              {/* Item 8 (auditoria): chips de filtro por tipo */}
              <div className="px-2 pt-2 flex items-center gap-1 flex-wrap border-b border-zinc-100 dark:border-zinc-800 pb-2">
                <Filter className="w-3 h-3 text-zinc-400 dark:text-zinc-500 shrink-0" />
                {/* Item 10 (Auditoria): toggle busca semantica */}
                <button
                  onClick={handleSemanticSearch}
                  disabled={isSearchingSemantic}
                  className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full transition-colors cursor-pointer flex items-center gap-1 ${semanticMode
                      ? 'bg-violet-100 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300'
                      : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  title="Busca Inteligente (IA)"
                >
                  {isSearchingSemantic ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  IA
                </button>
                {(['all', 'tasks', 'goals', 'habits', 'notes', 'plans'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setSearchFilter(type)}
                    className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full transition-colors cursor-pointer ${searchFilter === type
                      ? 'bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                      : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                  >
                    {type === 'all' ? 'Tudo' : type === 'tasks' ? 'Tarefas' : type === 'goals' ? 'Metas' : type === 'habits' ? 'Hábitos' : type === 'notes' ? 'Notas' : 'Planos'}
                  </button>
                ))}
              </div>

              {/* C7-01 (Auditoria Anti-Slop): resultados da busca semântica exibidos de fato */}
              {semanticMode && isSearchingSemantic && (
                <div className="p-4 text-center text-xs text-zinc-500 dark:text-zinc-400 font-mono flex items-center justify-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Buscando com IA...
                </div>
              )}
              {semanticMode && !isSearchingSemantic && semanticResults.length === 0 && totalMatches === 0 && (
                <div className="p-4 text-center text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                  Nenhum resultado semântico encontrado para "{searchQuery}".
                </div>
              )}
              {semanticMode && semanticResults.length > 0 && (
                <div className="p-2 border-b border-violet-100 dark:border-violet-950/40 bg-violet-50/40 dark:bg-violet-950/20">
                  <div className="px-2 py-1 text-[11px] font-bold font-mono uppercase text-violet-600 dark:text-violet-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Busca inteligente (IA) — {semanticResults.length} resultado{semanticResults.length !== 1 ? 's' : ''}
                  </div>
                  <div className="space-y-1">
                    {semanticResults.map((r, i) => (
                      <button
                        key={`${r.type}-${r.id}-${i}`}
                        onClick={() => {
                          const tab = r.type as ActiveTab;
                          handleResultClick(tab, r.id);
                        }}
                        className="w-full text-left p-2 rounded-md hover:bg-white dark:hover:bg-zinc-800/70 flex items-center justify-between gap-2 text-xs cursor-pointer"
                      >
                        <span className="text-zinc-800 dark:text-zinc-200 truncate">{r.title}</span>
                        <span className="text-[11px] font-mono uppercase text-violet-500 dark:text-violet-400 shrink-0">{r.type}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {totalMatches === 0 ? (
                <div className="p-4 text-center text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                  Nenhum resultado encontrado para "{searchQuery}"
                </div>
              ) : showAllResults ? (
                /* F4: modo expandido — todos os grupos, sem corte, incluindo Planos/Anexos/Modelos */
                <div className="p-2 space-y-3">
                  <button
                    type="button"
                    onClick={() => setShowAllResults(false)}
                    className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 font-medium px-1 cursor-pointer"
                  >
                    ← Voltar
                  </button>
                  {expandedGroups.map((group) => group.rows.length > 0 && (
                    <div key={group.key}>
                      <div className="px-2 py-1 text-[11px] font-bold font-mono uppercase text-zinc-400 dark:text-zinc-500">
                        {group.label} ({group.rows.length})
                      </div>
                      <div className="space-y-1">
                        {group.rows.map((row) => (
                          <button
                            key={row.id}
                            onClick={row.onClick}
                            className="w-full text-left p-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800/60 flex items-center justify-between text-xs cursor-pointer"
                          >
                            <span className="text-zinc-800 dark:text-zinc-200 truncate">{row.title}</span>
                            <span className={`text-[11px] font-mono shrink-0 ${row.metaClass}`}>{row.meta}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-2 space-y-3">

                  {/* Matched Tasks */}
                  {matchedTasks.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-bold font-mono uppercase text-zinc-400 dark:text-zinc-500">
                        Tarefas ({matchedTasks.length})
                      </div>
                      <div className="space-y-1">
                        {matchedTasks.slice(0, 4).map((t) => (
                          <button
                            key={t.id}
                            onClick={() => handleResultClick('tasks', t.id)}
                            className="w-full text-left p-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800/60 flex items-center justify-between text-xs cursor-pointer"
                          >
                            <span className="text-zinc-800 dark:text-zinc-200 truncate">{t.title}</span>
                            <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 uppercase shrink-0 font-semibold">{t.status}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matched Goals */}
                  {matchedGoals.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-bold font-mono uppercase text-zinc-400 dark:text-zinc-500">
                        Metas ({matchedGoals.length})
                      </div>
                      <div className="space-y-1">
                        {matchedGoals.slice(0, 3).map((g) => (
                          <button
                            key={g.id}
                            onClick={() => handleResultClick('goals')}
                            className="w-full text-left p-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800/60 flex items-center justify-between text-xs cursor-pointer"
                          >
                            <span className="text-zinc-800 dark:text-zinc-200 truncate">{g.title}</span>
                            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold shrink-0">{g.progress}%</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matched Habits */}
                  {matchedHabits.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-bold font-mono uppercase text-zinc-400 dark:text-zinc-500">
                        Hábitos ({matchedHabits.length})
                      </div>
                      <div className="space-y-1">
                        {matchedHabits.slice(0, 3).map((h) => (
                          <button
                            key={h.id}
                            onClick={() => handleResultClick('habits')}
                            className="w-full text-left p-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800/60 flex items-center justify-between text-xs cursor-pointer"
                          >
                            <span className="text-zinc-800 dark:text-zinc-200 truncate">{h.title}</span>
                            <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400 font-bold shrink-0">🔥 {h.streak}d</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matched Notes */}
                  {matchedNotes.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-bold font-mono uppercase text-zinc-400 dark:text-zinc-500">
                        Notas & Documentos ({matchedNotes.length})
                      </div>
                      <div className="space-y-1">
                        {matchedNotes.slice(0, 3).map((n) => (
                          <button
                            key={n.id}
                            onClick={() => handleResultClick('notes')}
                            className="w-full text-left p-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800/60 flex items-center justify-between text-xs cursor-pointer"
                          >
                            <span className="text-zinc-800 dark:text-zinc-200 truncate">{n.title}</span>
                            <span className="text-[11px] font-mono text-zinc-400 shrink-0">Nota</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* F4: Botão Ver Todos os Resultados — agora abre o modo expandido em vez de navegar e perder a busca */}
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 text-center">
                    <button
                      type="button"
                      onClick={() => setShowAllResults(true)}
                      className="w-full text-center py-1 text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline cursor-pointer"
                    >
                      Ver todos os resultados ({totalMatches}) →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* F5: Captura rápida de tarefa — botão + atalho ⌘⇧K, funciona em qualquer aba */}
        {onOpenQuickCapture && (
          <button
            type="button"
            onClick={onOpenQuickCapture}
            title="Captura rápida de tarefa (⌘⇧K)"
            aria-label="Captura rápida de tarefa"
            className="hidden md:flex items-center gap-1.5 shrink-0 px-2.5 py-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            <kbd className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
              ⌘⇧K
            </kbd>
          </button>
        )}
      </div>

      {/* Right side IN EXACT ORDER (Secção 7 DESIGN.md): 0. Save indicator, 1. Theme toggle, 2. Notifications bell, 3. User avatar */}
      <div className="flex items-center gap-3">

        {/* 0. Discrete Save Status Indicator (E6/Q6) */}
        {saveStatus !== 'idle' && (
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono border transition-all duration-200">
            {saveStatus === 'saving' && (
              <span className="text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                A guardar...
              </span>
            )}
            {saveStatus === 'saved' && (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Guardado ✓
              </span>
            )}
            {saveStatus === 'error' && (
              <span className="text-red-600 dark:text-red-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                Erro ao guardar
              </span>
            )}
          </div>
        )}

        {/* 1. Theme Toggle (Sun/Moon icon, reading/writing prefs) */}
        <button
          id="btn-header-theme-toggle"
          onClick={handleToggleTheme}
          className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
          title={currentDarkMode ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
          aria-label="Alternar tema"
        >
          {currentDarkMode ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-zinc-700" />
          )}
        </button>

        {/* 2. Notification Bell (with conditional red dot for unread count) */}
        <div className="relative" ref={notifRef}>
          <button
            id="btn-header-notifications"
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer relative"
            title="Notificações"
            aria-label="Notificações"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-xl overflow-hidden z-50 font-dmsans">
              <div className="p-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-950">
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 font-syne">Notificações</span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllNotificationsAsRead}
                    className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Marcar lidas
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/60">
                {derivedNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-3 text-xs flex items-start gap-2.5 transition-colors ${notif.read ? 'bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400' : 'bg-indigo-50/50 dark:bg-indigo-950/30 text-zinc-900 dark:text-zinc-200 font-medium'
                      }`}
                  >
                    <div className="w-2 h-2 rounded-full bg-indigo-500 shrink-0 mt-1.5" />
                    <div className="flex-1 min-w-0">
                      <p className="leading-snug">{notif.text}</p>
                      <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 mt-1 block">{notif.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 3. User Avatar & Name Block (Clickable to Settings) */}
        <button
          id="btn-header-profile"
          onClick={() => setActiveTab('settings')}
          className="flex items-center gap-2.5 p-1 sm:px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          title="Ver perfil e configurações"
        >
          <div className="w-7 h-7 rounded-md bg-indigo-600 flex items-center justify-center text-xs font-bold text-white font-mono shrink-0">
            {userInitials}
          </div>
          <div className="hidden sm:block text-left pr-1">
            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 block truncate max-w-[110px]">
              {userName}
            </span>
            <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 block leading-none">
              {/* C1 (auditoria Rodada 2): "Pro Account" hard-coded sem sistema de
                  billing enganava o usuário. Substituído por placeholder genérico. */}
              Produtividade
            </span>
          </div>
        </button>

      </div>

    </header>
  );
}
