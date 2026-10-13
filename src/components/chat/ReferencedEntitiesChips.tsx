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
    task: { icon: CheckSquare, tab: 'tasks', cls: 'bg-primary-softer text-primary border-[color:var(--color-primary)]/30' },
    goal: { icon: Target, tab: 'goals', cls: 'bg-success-soft text-success border-[color:var(--color-success)]/30' },
    habit: { icon: Flame, tab: 'habits', cls: 'bg-warning-soft text-warning border-[color:var(--color-warning)]/30' },
    note: { icon: FileText, tab: 'notes', cls: 'bg-warning-soft text-warning border-[color:var(--color-warning)]/30' },
    plan: { icon: Layers, tab: 'plans', cls: 'bg-success-soft text-success border-[color:var(--color-success)]/30' },
};

export default function ReferencedEntitiesChips({ entities, setActiveTab, setSelectedTaskId, setPrefillGoalId }: ReferencedEntitiesChipsProps) {
    if (!entities || entities.length === 0) return null;

    return (
        <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-soft">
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
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-micro font-semibold border transition-colors hover:opacity-80 cursor-pointer ${cfg.cls}`}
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