/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import Tooltip from './Tooltip';
import {
  Target,
  LayoutDashboard,
  CheckSquare,
  Kanban,
  NotebookPen,
  CalendarDays,
  FileText,
  Flame,
  ClipboardCheck,
  History,
  Zap,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  LogOut,
  Flag,
} from 'lucide-react';
import { ActiveTab, Task, WeeklyReview } from '../types';
import { toLocalDateStr, isBeforeDay, isSameDay } from '../data/dateUtils';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  tasks: Task[];
  reviews?: WeeklyReview[];
  userName?: string;
  onLogout: () => void | Promise<void>;
}

function mondayOfCurrentWeekStr(): string {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  const monday = new Date(now);
  monday.setDate(now.getDate() - diffToMonday);
  return toLocalDateStr(monday);
}

// Item 1 (Auditoria) — Sub-componente NavButtonContent extraido do renderNavButton
// SRP: renderizar apenas o conteudo do botao de navegacao
function NavButtonContent({ item, isActive, isCollapsed, Icon, onClick, setActiveTab, setIsOpen }: {
  item: { id: ActiveTab; label: string; icon: typeof LayoutDashboard; badge?: number | 'dot' };
  isActive: boolean;
  isCollapsed: boolean;
  Icon: typeof LayoutDashboard;
  onClick: () => void;
  setActiveTab: (tab: ActiveTab) => void;
  setIsOpen: (open: boolean) => void;
}) {
  return (
    <button
      id={`sidebar-tab-${item.id}`}
      aria-current={isActive ? 'page' : undefined}
      onClick={() => { setActiveTab(item.id); setIsOpen(false); }}
      className={`relative w-full flex items-center py-2.5 min-h-[44px] text-xs sm:text-sm font-medium transition-all cursor-pointer rounded-lg ${isCollapsed ? 'justify-center px-0' : 'gap-3 px-3'
        } ${isActive
          ? 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 font-semibold'
          : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
        }`}
    >
      <span className="relative shrink-0">
        <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-400 dark:text-zinc-500'}`} />
        {isCollapsed && item.badge !== undefined && (
          <span className={`absolute -top-1 -right-1 rounded-full bg-red-500 ${item.badge === 'dot' ? 'w-2 h-2' : 'min-w-[14px] h-[14px] px-[3px] text-[11px] leading-[14px] text-white font-bold text-center'}`}>
            {item.badge !== 'dot' && (item.badge > 99 ? '99+' : item.badge)}
          </span>
        )}
      </span>
      {!isCollapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
      {!isCollapsed && item.badge !== undefined && (
        <span className={`shrink-0 rounded-full bg-red-500 text-white font-bold text-center ${item.badge === 'dot' ? 'w-2 h-2' : 'min-w-[18px] h-[18px] px-1.5 text-[11px] leading-[18px]'}`}>
          {item.badge !== 'dot' && (item.badge > 99 ? '99+' : item.badge)}
        </span>
      )}
    </button>
  );
}

export default function Sidebar({
  activeTab, setActiveTab, isOpen, setIsOpen,
  isCollapsed, setIsCollapsed, tasks, reviews = [],
  userName = 'Usuario', onLogout,
}: SidebarProps) {

  const handleToggleCollapse = () => { setIsCollapsed(!isCollapsed); };

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, setIsOpen]);

  const asideRef = useFocusTrap(isOpen);

  // T1 (auditoria Rodada 2): contagem normalizada — antes usava
  // `t.dueDate <= todayStr` (comparação de string) que falhava com dueDate
  // timestamptz (hora embutida). Agora normaliza via helpers de dateUtils.
  const todayStr = toLocalDateStr(new Date());
  const pendingTodayOrOverdueCount = tasks.filter(
    t => t.status !== 'completed' && !!t.dueDate && (isBeforeDay(t.dueDate, todayStr) || isSameDay(t.dueDate, todayStr))
  ).length;

  const dayOfWeek = new Date().getDay();
  const isReviewWindow = dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0;
  const monday = mondayOfCurrentWeekStr();
  const hasReviewThisWeek = reviews.some(
    r => (r as WeeklyReview & { periodStart?: string }).periodStart
      ? (r as WeeklyReview & { periodStart?: string }).periodStart! >= monday
      : false
  );
  const reviewPending = isReviewWindow && !hasReviewThisWeek;

  const initials = userName.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase() || 'UP';

  const topDashboardItem = { id: 'dashboard' as ActiveTab, label: 'Dashboard', icon: LayoutDashboard };
  const aiHubItem = { id: 'ai_hub' as ActiveTab, label: 'Assistente IA', icon: Sparkles };

  const menuGroups: { label: string; items: { id: ActiveTab; label: string; icon: typeof LayoutDashboard; badge?: number | 'dot' }[] }[] = [
    {
      label: 'Operacional',
      items: [
        { id: 'tasks', label: 'Tarefas', icon: CheckSquare, badge: pendingTodayOrOverdueCount > 0 ? pendingTodayOrOverdueCount : undefined },
        { id: 'kanban', label: 'Kanban', icon: Kanban },
        { id: 'planning', label: 'Planejamento', icon: NotebookPen },
        { id: 'calendar', label: 'Calendário', icon: CalendarDays },
        { id: 'notes', label: 'Notas', icon: FileText },
      ],
    },
    {
      label: 'Estratégico',
      items: [
        { id: 'goals', label: 'Metas', icon: Flag },
        { id: 'habits', label: 'Hábitos', icon: Flame },
        { id: 'review', label: 'Revisão Semanal', icon: ClipboardCheck, badge: reviewPending ? 'dot' : undefined },
      ],
    },
    {
      label: 'Sistema',
      items: [
        { id: 'history', label: 'Histórico', icon: History },
        { id: 'automation', label: 'Automação', icon: Zap },
      ],
    },
  ];

  const renderNavButton = (item: { id: ActiveTab; label: string; icon: typeof LayoutDashboard; badge?: number | 'dot' }) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    const buttonEl = (
      <NavButtonContent
        item={item} isActive={isActive} isCollapsed={isCollapsed} Icon={Icon}
        onClick={() => { }} setActiveTab={setActiveTab} setIsOpen={setIsOpen}
      />
    );

    return (
      <div key={item.id} className="relative my-1">
        <span className={`absolute left-0 top-1/2 -translate-y-1/2 h-6 w-[3px] rounded-r-md bg-indigo-600 dark:bg-indigo-500 transition-all duration-200 ${isActive ? 'opacity-100 scale-y-100' : 'opacity-0 scale-y-50'}`} />
        {/* Item 1 (Auditoria): Tooltip customizado substitui title nativo no modo colapsado */}
        {isCollapsed ? (
          <Tooltip content={item.label} position="right">
            <NavButtonContent
              item={item} isActive={isActive} isCollapsed={true} Icon={Icon}
              onClick={() => { }} setActiveTab={setActiveTab} setIsOpen={setIsOpen}
            />
          </Tooltip>
        ) : (
          <NavButtonContent
            item={item} isActive={isActive} isCollapsed={false} Icon={Icon}
            onClick={() => { }} setActiveTab={setActiveTab} setIsOpen={setIsOpen}
          />
        )}
      </div>
    );
  };

  return (
    <>
      {isOpen && (
        <div id="sidebar-backdrop" className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-200" onClick={() => setIsOpen(false)} />
      )}

      <aside
        ref={asideRef}
        id="app-sidebar"
        role="navigation"
        aria-label="Navegacao principal"
        {...(isOpen ? { role: 'dialog', 'aria-modal': true, 'aria-label': 'Menu de navegacao' } : {})}
        className={`fixed inset-y-0 left-0 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex flex-col z-50 transition-all duration-300 ease-in-out lg:translate-x-0 lg:static lg:h-screen font-dmsans ${isOpen ? 'translate-x-0 w-[260px]' : '-translate-x-full lg:translate-x-0'} ${isCollapsed ? 'lg:w-[64px]' : 'lg:w-[260px]'}`}
      >
        {/* Header */}
        <div className={`h-16 flex items-center border-b border-zinc-200 dark:border-zinc-800 px-4 ${isCollapsed ? 'justify-center' : 'justify-between px-5'}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold shadow-sm shrink-0">
              <Target className="w-4.5 h-4.5 text-white stroke-[2]" />
            </div>
            {!isCollapsed && (
              <div className="overflow-hidden whitespace-nowrap">
                <h1 className="font-syne font-bold text-base tracking-tight text-zinc-900 dark:text-white leading-none">
                  Organiza <span className="text-indigo-600 dark:text-indigo-400">Hub</span>
                </h1>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-sans tracking-tight block mt-0.5">Personal Productivity</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={handleToggleCollapse} title={isCollapsed ? "Expandir menu" : "Recolher menu"} className="hidden lg:flex p-2 min-h-[44px] min-w-[44px] items-center justify-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-colors cursor-pointer" aria-label={isCollapsed ? "Expandir menu" : "Recolher menu"}>
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <button id="close-sidebar-btn" className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 lg:hidden cursor-pointer" onClick={() => setIsOpen(false)} aria-label="Fechar menu">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-3 space-y-3 overflow-y-auto overflow-x-hidden" aria-label="Modulos">
          <div className="space-y-1">
            {renderNavButton(topDashboardItem)}
            {renderNavButton(aiHubItem)}
          </div>
          <div className="border-t border-zinc-200 dark:border-zinc-800/80 my-2" />
          {menuGroups.map((group, gIdx) => (
            <div key={group.label}>
              {!isCollapsed && <p className="px-3 mb-1 text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 font-mono">{group.label}</p>}
              <div>{group.items.map(renderNavButton)}</div>
              {gIdx < menuGroups.length - 1 && <div className="border-t border-zinc-200 dark:border-zinc-800/80 my-2" />}
            </div>
          ))}
        </nav>

        {/* DEV Only */}
        {import.meta.env.DEV && (
          <div className={`px-3 py-1.5 border-t border-zinc-200/60 dark:border-zinc-800/60 ${isCollapsed ? 'flex justify-center' : ''}`}>
            <button id="sidebar-link-landing" title={isCollapsed ? 'Ver Landing Page (DEV)' : undefined}
              onClick={() => { window.history.pushState({}, '', '/landing'); setIsOpen(false); }}
              className={`w-full flex items-center min-h-[44px] py-1 rounded-md text-[11px] font-medium text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 transition-all cursor-pointer ${isCollapsed ? 'justify-center px-0' : 'gap-2 px-2.5'}`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-indigo-400" />
              {!isCollapsed && <span className="truncate">Landing Page [DEV]</span>}
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="border-t border-zinc-200 dark:border-zinc-800 p-2 space-y-1 bg-zinc-50/50 dark:bg-zinc-950/40">
          <div className={`flex items-center rounded-lg px-1 py-1 ${isCollapsed ? 'flex-col gap-1.5' : 'gap-2'}`}>
            {isCollapsed ? (
              <Tooltip content={userName} position="right">
                <div className="w-7 h-7 shrink-0 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase">{initials}</div>
              </Tooltip>
            ) : (
              <div className="w-7 h-7 shrink-0 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase">{initials}</div>
            )}
            {!isCollapsed && <span className="flex-1 min-w-0 text-xs font-semibold text-zinc-700 dark:text-zinc-200 truncate">{userName}</span>}
            {isCollapsed ? (
              <Tooltip content="Sair da conta" position="right">
                <button id="sidebar-logout-btn" aria-label="Sair da conta" onClick={() => onLogout()} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-red-500 dark:text-zinc-500 dark:hover:text-red-400 transition-colors cursor-pointer shrink-0">
                  <LogOut className="w-4 h-4" />
                </button>
              </Tooltip>
            ) : (
              <button id="sidebar-logout-btn" title="Sair da conta" aria-label="Sair da conta" onClick={() => onLogout()} className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-red-500 dark:text-zinc-500 dark:hover:text-red-400 transition-colors cursor-pointer shrink-0">
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
          {renderNavButton({ id: 'settings', label: 'Configurações', icon: Settings })}
        </div>
      </aside>
    </>
  );
}