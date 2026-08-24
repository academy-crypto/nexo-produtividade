/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * ReferencedEntitiesChips.tsx — Item 9 da Auditoria.
 *
 * Responsabilidade UNICA: renderizar chips clicaveis para entidades
 * referenciadas pela IA. SRP isolado do AIChatMessages.
 */

import { CheckSquare, Target, Flame, FileText, Layers } from 'lucide-react';
import { ActiveTab, ReferencedEntity } from '../../types';

interface ReferencedEntitiesChipsProps {
    entities: ReferencedEntity[];
    setActiveTab: (tab: ActiveTab) => void;
    setSelectedTaskId?: (id: string | null) => void;
    setPrefillGoalId?: (id: string | null) => void;
}

const ENTITY_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; tab: ActiveTab; cls: string }> = {
    task: { icon: CheckSquare, tab: 'tasks', cls: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900/50' },
    goal: { icon: Target, tab: 'goals', cls: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50' },
    habit: { icon: Flame, tab: 'habits', cls: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/50' },
    note: { icon: FileText, tab: 'notes', cls: 'bg-amber-50 dark:bg-amber-950/40 text-amber-500 dark:text-amber-400 border-amber-200 dark:border-amber-900/50' },
    plan: { icon: Layers, tab: 'plans', cls: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50' },
};

export default function ReferencedEntitiesChips({ entities, setActiveTab, setSelectedTaskId, setPrefillGoalId }: ReferencedEntitiesChipsProps) {
    if (!entities || entities.length === 0) return null;

    return (
        <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
            {entities.map((e) => {
                const cfg = ENTITY_CONFIG[e.type];
                if (!cfg) return null;
                const Icon = cfg.icon;
                return (
                    <button
                        key={`${e.type}-${e.id}`}
                        onClick={() => {
                            setActiveTab(cfg.tab);
                            if (e.type === 'task') setSelectedTaskId?.(e.id);
                            if (e.type === 'goal') setPrefillGoalId?.(e.id);
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold border transition-colors hover:opacity-80 cursor-pointer ${cfg.cls}`}
                        title={`Ir para ${e.title}`}
                    >
                        <Icon className="w-3 h-3" />
                        <span className="truncate max-w-[150px]">{e.title}</span>
                    </button>
                );
            })}
        </div>
    );
}