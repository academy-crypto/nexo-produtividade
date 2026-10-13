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
        <div className="bg-surface border border-default rounded-lg p-3 shadow-sm space-y-3">
            {/* Header: toggle + presets + reset */}
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                    <button
                        onClick={onToggleEdit}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${editing
                            ? 'bg-primary-soft text-primary'
                            : 'bg-surface-sunken text-ink-muted hover-bg-border'
                            }`}
                    >
                        <Settings2 className="w-3.5 h-3.5" />
                        {editing ? 'Concluir edicao' : 'Editar Dashboard'}
                    </button>

                    {editing && (
                        <>
                            <span className="text-micro font-mono text-ink-soft">Presets:</span>
                            {(Object.keys(PRESET_LABELS) as Array<keyof typeof PRESETS>).map(k => (
                                <button
                                    key={k}
                                    onClick={() => onApplyPreset(k)}
                                    className="text-micro font-mono font-bold px-2 py-1 rounded-full bg-surface-sunken text-ink-muted hover-bg-border transition-colors cursor-pointer"
                                >
                                    {PRESET_LABELS[k]}
                                </button>
                            ))}
                            <button
                                onClick={onReset}
                                className="text-micro font-mono text-ink-soft hover-text-error transition-colors cursor-pointer ml-1"
                            >
                                Reset
                            </button>
                        </>
                    )}
                </div>

                {editing && (
                    <span className="text-micro font-mono text-ink-soft">
                        {visibleWidgets.length} / {ALL_WIDGETS.length} widgets
                    </span>
                )}
            </div>

            {/* Hidden widgets (adicionar) */}
            {editing && hiddenWidgets.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                    <Plus className="w-3 h-3 text-ink-soft shrink-0" />
                    {hiddenWidgets.map(id => (
                        <button
                            key={id}
                            onClick={() => onShowWidget(id)}
                            className="text-micro font-mono px-2 py-0.5 rounded-full bg-surface-sunken text-ink-muted hover-bg-border transition-colors cursor-pointer flex items-center gap-1"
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
                    <LayoutGrid className="w-3 h-3 text-ink-soft shrink-0" />
                    {ALL_WIDGETS.filter(id => visibleWidgets.includes(id)).map(id => (
                        <button
                            key={id}
                            onClick={() => onHideWidget(id)}
                            className="text-micro font-mono px-2 py-0.5 rounded-full bg-surface-sunken text-ink-muted hover-bg-error-soft hover-text-error transition-colors cursor-pointer flex items-center gap-1"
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