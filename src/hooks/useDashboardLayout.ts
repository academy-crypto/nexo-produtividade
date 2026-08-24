/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * useDashboardLayout.ts — Item 12 da Auditoria.
 * SRP: logica pura de estado do layout do dashboard (ordem, visibilidade, persistencia).
 */

import { useState, useCallback, useMemo } from 'react';

export type WidgetId =
    | 'dailyBriefing' | 'timeline' | 'wellbeing' | 'overdue'
    | 'priorities' | 'habits' | 'tasksToday' | 'aiHabits'
    | 'criticalNext' | 'goalsInProgress' | 'weekNumbers'
    | 'recentNotes' | 'activePlans' | 'recentAttachments'
    | 'executionChain';

interface WidgetEntry { id: WidgetId; visible: boolean; order: number }

interface Layout { widgets: WidgetEntry[]; version: 1 }

export const PRESETS: Record<string, WidgetId[]> = {
    foco: ['priorities', 'tasksToday', 'criticalNext', 'overdue', 'timeline'],
    bemestar: ['habits', 'wellbeing', 'aiHabits', 'weekNumbers'],
    completo: [
        'dailyBriefing', 'timeline', 'wellbeing', 'overdue',
        'priorities', 'habits', 'tasksToday', 'aiHabits',
        'criticalNext', 'goalsInProgress', 'weekNumbers',
        'recentNotes', 'activePlans', 'recentAttachments',
        'executionChain',
    ],
};

export const ALL_WIDGETS: WidgetId[] = [
    'dailyBriefing', 'timeline', 'wellbeing', 'overdue',
    'priorities', 'habits', 'tasksToday', 'aiHabits',
    'criticalNext', 'goalsInProgress', 'weekNumbers',
    'recentNotes', 'activePlans', 'recentAttachments',
    // C3 (auditoria Rodada 2): o ExecutionChainCard era renderizado no
    // DashboardView mas não constava de ALL_WIDGETS — invisível na edição de
    // layout, nem podia ser reordenado/ocultado. Agora é um widget de verdade.
    'executionChain',
];

const KEY = 'orga_app_dashboard_layout_v1';

function def(): Layout {
    return { version: 1, widgets: ALL_WIDGETS.map((id, i) => ({ id, visible: true, order: i })) };
}

function load(): Layout {
    try { const r = localStorage.getItem(KEY); if (r) { const p = JSON.parse(r); if (p?.version === 1) return p; } } catch { /* */ }
    return def();
}

function save(l: Layout) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* */ } }

export function useDashboardLayout() {
    const [layout, setLayout] = useState<Layout>(load);
    const [editing, setEditing] = useState(false);

    const visible = useMemo(() => layout.widgets.filter(w => w.visible).sort((a, b) => a.order - b.order).map(w => w.id), [layout]);
    const hidden = useMemo(() => layout.widgets.filter(w => !w.visible).map(w => w.id), [layout]);

    const toggleEdit = useCallback(() => setEditing(e => !e), []);

    const hide = useCallback((id: WidgetId) => {
        setLayout(p => { const n = { ...p, widgets: p.widgets.map(w => w.id === id ? { ...w, visible: false } : w) }; save(n); return n; });
    }, []);

    const show = useCallback((id: WidgetId) => {
        setLayout(p => {
            const max = Math.max(...p.widgets.map(w => w.order), -1);
            const n = { ...p, widgets: p.widgets.map(w => w.id === id ? { ...w, visible: true, order: max + 1 } : w) };
            save(n); return n;
        });
    }, []);

    const reorder = useCallback((ids: WidgetId[]) => {
        setLayout(p => {
            const n = { ...p, widgets: p.widgets.map(w => { const i = ids.indexOf(w.id); return i >= 0 ? { ...w, order: i } : w; }) };
            save(n); return n;
        });
    }, []);

    const applyPreset = useCallback((k: keyof typeof PRESETS) => {
        const ids = PRESETS[k];
        setLayout(p => {
            const n = { ...p, widgets: p.widgets.map(w => ({ ...w, visible: ids.includes(w.id), order: ids.includes(w.id) ? ids.indexOf(w.id) : w.order })) };
            save(n); return n;
        });
        setEditing(false);
    }, []);

    const reset = useCallback(() => { const d = def(); setLayout(d); save(d); }, []);

    return { layout, editing, visible, hidden, toggleEdit, hide, show, reorder, applyPreset, reset };
}