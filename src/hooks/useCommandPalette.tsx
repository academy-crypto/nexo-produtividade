/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
    LayoutDashboard, CheckSquare, Target, Flame, NotebookPen,
    CalendarDays, FileText, Flag, ClipboardCheck, History, Zap,
    Search, Sparkles, Plus, StickyNote, MessageSquare, Clock, Kanban,
} from 'lucide-react';
import { ActiveTab } from '../types';
import { globalSearch, GlobalSearchSources } from '../data/search';
import { useFocusTrap } from './useFocusTrap';

export interface RecentItem {
    type: 'tab' | 'task' | 'goal';
    id: string;
    title: string;
    tab?: ActiveTab;
    timestamp: number;
}

export interface CommandItem {
    id: string;
    section: 'navigation' | 'actions' | 'recent' | 'search';
    label: string;
    subtitle?: string;
    icon: React.ReactNode;
    iconBg?: string;
    onSelect: () => void;
}

interface UseCommandPaletteOptions {
    activeTab: ActiveTab;
    setActiveTab: (tab: ActiveTab) => void;
    setSelectedTaskId?: (id: string | null) => void;
    onOpenQuickCapture?: () => void;
    onOpenAIAssistant?: () => void;
    searchSources: GlobalSearchSources;
    onClose: () => void;
}

type NavItemDef = {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    group: string;
};

const NAV_ITEMS: NavItemDef[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Principal' },
    { id: 'ai_hub', label: 'Assistente IA', icon: Sparkles, group: 'Principal' },
    { id: 'tasks', label: 'Tarefas', icon: CheckSquare, group: 'Operacional' },
    { id: 'kanban', label: 'Kanban', icon: Kanban, group: 'Operacional' },
    { id: 'planning', label: 'Planejamento', icon: NotebookPen, group: 'Operacional' },
    { id: 'calendar', label: 'Calendario', icon: CalendarDays, group: 'Operacional' },
    { id: 'notes', label: 'Notas', icon: FileText, group: 'Operacional' },
    { id: 'goals', label: 'Metas', icon: Flag, group: 'Estrategico' },
    { id: 'habits', label: 'Habitos', icon: Flame, group: 'Estrategico' },
    { id: 'review', label: 'Revisao Semanal', icon: ClipboardCheck, group: 'Estrategico' },
    { id: 'history', label: 'Historico', icon: History, group: 'Sistema' },
    { id: 'automation', label: 'Automacao', icon: Zap, group: 'Sistema' },
    { id: 'settings', label: 'Configuracoes', icon: Search, group: 'Sistema' },
];

const MAX_RECENT = 5;
const STORAGE_KEY = 'orga_app_command_palette_recent';

const BG_NAV_ACTIVE = 'bg-indigo-100 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400';
const BG_NAV = 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400';
const BG_RECENT = 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400';
const BG_TASK = 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400';
const BG_NOTE = 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400';
const BG_AI = 'bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400';
const BG_SEARCH_TASK = 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400';
const BG_SEARCH_GOAL = 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400';
const BG_SEARCH_NOTE = 'bg-amber-50 dark:bg-amber-950/30 text-amber-500 dark:text-amber-400';

// ─── Logica pura (testavel) ──────────────────────────────────────────────────

function buildItems(p: {
    q: string;
    activeTab: ActiveTab;
    recentItems: RecentItem[];
    searchResults: ReturnType<typeof globalSearch> | null;
    onNav: (nav: NavItemDef) => void;
    onRecent: (r: RecentItem) => void;
    onTask: (t: { id: string; title: string; category: string }) => void;
    onGoal: (g: { id: string; title: string; progress: number }) => void;
    onNote: () => void;
    onQC: () => void;
    onAI: () => void;
}): CommandItem[] {
    const list: CommandItem[] = [];

    if (!p.q) {
        for (const nav of NAV_ITEMS) {
            const isActive = nav.id === p.activeTab;
            list.push({
                id: `nav-${nav.id}`, section: 'navigation', label: nav.label,
                subtitle: nav.group,
                icon: <nav.icon className="w-4 h-4" />,
                iconBg: isActive ? BG_NAV_ACTIVE : BG_NAV,
                onSelect: () => p.onNav(nav),
            });
        }
        for (const r of p.recentItems) {
            const kind = r.type === 'tab' ? 'Modulo' : r.type === 'task' ? 'Tarefa' : 'Meta';
            list.push({
                id: `recent-${r.type}-${r.id}`, section: 'recent', label: r.title,
                subtitle: kind,
                icon: <Clock className="w-4 h-4" />,
                iconBg: BG_RECENT,
                onSelect: () => p.onRecent(r),
            });
        }
        list.push(
            {
                id: 'a-task', section: 'actions', label: 'Criar tarefa rapida', subtitle: 'Ctrl+Shift+K',
                icon: <Plus className="w-4 h-4" />, iconBg: BG_TASK, onSelect: p.onQC
            },
            {
                id: 'a-note', section: 'actions', label: 'Criar nota', subtitle: 'Nova nota',
                icon: <StickyNote className="w-4 h-4" />, iconBg: BG_NOTE,
                onSelect: () => p.onNav(NAV_ITEMS.find(n => n.id === 'notes')!)
            },
            {
                id: 'a-ai', section: 'actions', label: 'Perguntar a IA', subtitle: 'NEXO AI',
                icon: <MessageSquare className="w-4 h-4" />, iconBg: BG_AI, onSelect: p.onAI
            },
        );
    } else {
        const sr = p.searchResults;
        if (sr) {
            for (const t of sr.tasks) list.push({
                id: `s-t-${t.id}`, section: 'search', label: t.title,
                subtitle: `Tarefa | ${t.category}`,
                icon: <CheckSquare className="w-4 h-4" />, iconBg: BG_SEARCH_TASK,
                onSelect: () => p.onTask(t),
            });
            for (const g of sr.goals) list.push({
                id: `s-g-${g.id}`, section: 'search', label: g.title,
                subtitle: `Meta | ${g.progress}%`,
                icon: <Target className="w-4 h-4" />, iconBg: BG_SEARCH_GOAL,
                onSelect: () => p.onGoal(g),
            });
            for (const n of sr.notes) list.push({
                id: `s-n-${n.id}`, section: 'search',
                label: n.title || '(sem titulo)', subtitle: 'Nota',
                icon: <FileText className="w-4 h-4" />, iconBg: BG_SEARCH_NOTE,
                onSelect: p.onNote,
            });
        }
        if (list.length < 8) {
            list.push(
                {
                    id: 'q-t', section: 'actions', label: `Criar tarefa "${p.q}"`,
                    subtitle: 'Captura rapida',
                    icon: <Plus className="w-4 h-4" />, iconBg: BG_TASK, onSelect: p.onQC
                },
                {
                    id: 'q-ai', section: 'actions', label: `Perguntar a IA sobre "${p.q}"`,
                    subtitle: 'NEXO AI',
                    icon: <Sparkles className="w-4 h-4" />, iconBg: BG_AI, onSelect: p.onAI
                },
            );
        }
    }
    return list;
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useCommandPalette({
    activeTab, setActiveTab, setSelectedTaskId,
    onOpenQuickCapture, onOpenAIAssistant, searchSources, onClose,
}: UseCommandPaletteOptions) {
    const [query, setQuery] = useState('');
    const [sel, setSel] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const panelRef = useFocusTrap<HTMLDivElement>(true);

    const recentItems = useMemo<RecentItem[]>(() => {
        try { const r = localStorage.getItem(STORAGE_KEY); return r ? JSON.parse(r) : []; }
        catch { return []; }
    }, []);

    const addRecent = useCallback((item: Omit<RecentItem, 'timestamp'>) => {
        try {
            const cur = recentItems.filter(r => r.id !== item.id || r.type !== item.type);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(
                [{ ...item, timestamp: Date.now() }, ...cur].slice(0, MAX_RECENT)
            ));
        } catch { /* noop */ }
    }, [recentItems]);

    const searchResults = useMemo(() => {
        if (!query.trim()) return null;
        return globalSearch(query, searchSources, 3);
    }, [query, searchSources]);

    const handleNav = useCallback((nav: NavItemDef) => {
        addRecent({ type: 'tab', id: nav.id, title: nav.label, tab: nav.id });
        setActiveTab(nav.id); onClose();
    }, [addRecent, setActiveTab, onClose]);

    const handleRecent = useCallback((r: RecentItem) => {
        if (r.tab) { setActiveTab(r.tab); if (r.type === 'task') setSelectedTaskId?.(r.id); }
        onClose();
    }, [setActiveTab, setSelectedTaskId, onClose]);

    const handleTask = useCallback((t: { id: string; title: string; category: string }) => {
        addRecent({ type: 'task', id: t.id, title: t.title, tab: 'tasks' });
        setActiveTab('tasks'); setSelectedTaskId?.(t.id); onClose();
    }, [addRecent, setActiveTab, setSelectedTaskId, onClose]);

    const handleGoal = useCallback((g: { id: string; title: string; progress: number }) => {
        addRecent({ type: 'goal', id: g.id, title: g.title, tab: 'goals' });
        setActiveTab('goals'); onClose();
    }, [addRecent, setActiveTab, onClose]);

    const handleNote = useCallback(() => { setActiveTab('notes'); onClose(); }, [setActiveTab, onClose]);
    const handleQC = useCallback(() => { onOpenQuickCapture?.(); onClose(); }, [onOpenQuickCapture, onClose]);
    const handleAI = useCallback(() => { onOpenAIAssistant?.(); onClose(); }, [onOpenAIAssistant, onClose]);

    const items = useMemo(() => buildItems({
        q: query.trim(), activeTab, recentItems, searchResults,
        onNav: handleNav, onRecent: handleRecent, onTask: handleTask,
        onGoal: handleGoal, onNote: handleNote, onQC: handleQC, onAI: handleAI,
    }), [query, activeTab, recentItems, searchResults, handleNav, handleRecent, handleTask, handleGoal, handleNote, handleQC, handleAI]);

    const safe = Math.max(0, Math.min(sel, items.length - 1));

    useEffect(() => {
        const h = (e: KeyboardEvent) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel(i => Math.min(i + 1, items.length - 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(i => Math.max(i - 1, 0)); }
            else if (e.key === 'Enter') { e.preventDefault(); items[safe]?.onSelect(); }
            else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
        };
        document.addEventListener('keydown', h);
        return () => document.removeEventListener('keydown', h);
    }, [items, safe, onClose]);

    useEffect(() => {
        const el = listRef.current?.children[safe] as HTMLElement | undefined;
        el?.scrollIntoView({ block: 'nearest' });
    }, [safe]);

    const sections = useMemo(() => {
        const L: Record<string, string> = { navigation: 'Navegacao', recent: 'Recentes', search: 'Resultados', actions: 'Acoes' };
        return items.reduce<{ s: string; label: string; items: CommandItem[] }[]>((acc, item) => {
            const last = acc[acc.length - 1];
            if (last && last.s === item.section) last.items.push(item);
            else acc.push({ s: item.section, label: L[item.section] || item.section, items: [item] });
            return acc;
        }, []);
    }, [items]);

    return { query, setQuery, sel, setSel, safe, items, sections, inputRef, listRef, panelRef };
}