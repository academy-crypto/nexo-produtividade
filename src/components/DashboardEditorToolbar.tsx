/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * DashboardEditorToolbar.tsx — Item 12 da Auditoria.
 * SRP: renderizar a barra de ferramentas de edicao do dashboard
 * (toggle edicao, presets, adicionar/esconder widgets).
 * Toda logica de estado vem do hook useDashboardLayout.
 */

import { Settings2, Plus, X, LayoutGrid, Eye, EyeOff } from 'lucide-react';
import { WidgetId, PRESETS, ALL_WIDGETS } from '../hooks/useDashboardLayout';

interface DashboardEditorToolbarProps {
    editing: boolean;
    onToggleEdit: () => void;
    hiddenWidgets: WidgetId[];
    visibleWidgets: WidgetId[];
    onShowWidget: (id: WidgetId) => void;
    onHideWidget: (id: WidgetId) => void;
    onApplyPreset: (k: keyof typeof PRESETS) => void;
    onReset: () => void;
}

const WIDGET_LABELS: Record<WidgetId, string> = {
    dailyBriefing: 'Briefing Diario',
    timeline: 'Timeline',
    wellbeing: 'Bem-estar',
    overdue: 'Atrasadas',
    priorities: 'Prioridades',
    habits: 'Habitos Diarios',
    tasksToday: 'Tarefas de Hoje',
    aiHabits: 'Analise IA de Habitos',
    criticalNext: 'Proximos Passos',
    goalsInProgress: 'Metas em Progresso',
    weekNumbers: 'Sua Semana em Numeros',
    recentNotes: 'Notas Recentes',
    activePlans: 'Planos Ativos',
    recentAttachments: 'Anexos Recentes',
    executionChain: 'Cadeia de Execução',
};

const PRESET_LABELS: Record<string, string> = {
    foco: 'Foco',
    bemestar: 'Bem-estar',
    completo: 'Completo',
};

export default function DashboardEditorToolbar({
    editing, onToggleEdit, hiddenWidgets, visibleWidgets,
    onShowWidget, onHideWidget, onApplyPreset, onReset,
}: DashboardEditorToolbarProps) {
    return (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 shadow-sm space-y-3">
            {/* Header: toggle + presets + reset */}
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                    <button
                        onClick={onToggleEdit}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${editing
                            ? 'bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                            }`}
                    >
                        <Settings2 className="w-3.5 h-3.5" />
                        {editing ? 'Concluir edicao' : 'Editar Dashboard'}
                    </button>

                    {editing && (
                        <>
                            <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">Presets:</span>
                            {(Object.keys(PRESET_LABELS) as Array<keyof typeof PRESETS>).map(k => (
                                <button
                                    key={k}
                                    onClick={() => onApplyPreset(k)}
                                    className="text-[10px] font-mono font-bold px-2 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                                >
                                    {PRESET_LABELS[k]}
                                </button>
                            ))}
                            <button
                                onClick={onReset}
                                className="text-[10px] font-mono text-zinc-400 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer ml-1"
                            >
                                Reset
                            </button>
                        </>
                    )}
                </div>

                {editing && (
                    <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                        {visibleWidgets.length} / {ALL_WIDGETS.length} widgets
                    </span>
                )}
            </div>

            {/* Hidden widgets (adicionar) */}
            {editing && hiddenWidgets.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                    <Plus className="w-3 h-3 text-zinc-400 dark:text-zinc-500 shrink-0" />
                    {hiddenWidgets.map(id => (
                        <button
                            key={id}
                            onClick={() => onShowWidget(id)}
                            className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer flex items-center gap-1"
                            title={`Adicionar widget: ${WIDGET_LABELS[id]}`}
                        >
                            <Eye className="w-3 h-3" />
                            {WIDGET_LABELS[id]}
                        </button>
                    ))}
                </div>
            )}

            {/* Widgets visiveis (rapido esconder) */}
            {editing && (
                <div className="flex items-center gap-1.5 flex-wrap">
                    <LayoutGrid className="w-3 h-3 text-zinc-400 dark:text-zinc-500 shrink-0" />
                    {ALL_WIDGETS.filter(id => visibleWidgets.includes(id)).map(id => (
                        <button
                            key={id}
                            onClick={() => onHideWidget(id)}
                            className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer flex items-center gap-1"
                            title={`Esconder widget: ${WIDGET_LABELS[id]}`}
                        >
                            <EyeOff className="w-3 h-3" />
                            {WIDGET_LABELS[id]}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}