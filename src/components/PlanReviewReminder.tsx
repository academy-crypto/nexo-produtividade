/**
 * FASE 3.4 — Lembretes de Revisao de Planos.
 * Exibe planos ativos criados ha mais de X dias, sugerindo revisao periodica.
 * Single Level Responsibility: so identifica planos estagnados e sugere revisao.
 */
import React from 'react';
import { Plan } from '../types';
import { Bell, CalendarDays, ExternalLink, Clock } from 'lucide-react';

interface PlanReviewReminderProps {
    plans: Plan[];
    staleDays?: number;
    onNavigateToPlans?: () => void;
}

function daysSince(dateStr: string): number {
    const d = new Date(dateStr + 'T12:00:00');
    const now = new Date();
    return Math.floor((now.getTime() - d.getTime()) / 86_400_000);
}

export default function PlanReviewReminder({
    plans,
    staleDays = 90,
    onNavigateToPlans,
}: PlanReviewReminderProps) {
    const stalePlans = plans
        .filter(p => p.status === 'active')
        .filter(p => daysSince(p.createdAt) >= staleDays)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 3);

    if (stalePlans.length === 0) return null;

    return (
        <div className="bg-warning-soft border border-[color:var(--color-warning)]/30 rounded-xl p-4 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-warning" />
                <h3 className="text-xs font-bold text-warning uppercase tracking-wider font-sans">
                    Planos para Revisar
                </h3>
                <span className="text-micro text-warning font-mono ml-auto">
                    {stalePlans.length} plano{stalePlans.length > 1 ? 's' : ''}
                </span>
            </div>

            <div className="space-y-2">
                {stalePlans.map(plan => {
                    const daysOld = daysSince(plan.createdAt);
                    return (
                        <div
                            key={plan.id}
                            className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--color-surface)]/70 border border-[color:var(--color-warning)]/30"
                        >
                            <div className="min-w-0 flex-1">
                                <span className="text-xs font-semibold text-ink block truncate">
                                    {plan.title}
                                </span>
                                <span className="text-micro text-ink-muted font-mono flex items-center gap-1">
                                    <CalendarDays className="w-3 h-3 shrink-0" />
                                    Criado ha {daysOld} dias • {plan.category}
                                </span>
                            </div>
                            <span className="badge badge-warning shrink-0 ml-2">
                                Revisar
                            </span>
                        </div>
                    );
                })}
            </div>

            {onNavigateToPlans && (
                <button
                    onClick={onNavigateToPlans}
                    className="w-full text-center text-micro font-semibold text-warning hover:underline flex items-center justify-center gap-1 mt-1 cursor-pointer"
                >
                    <ExternalLink className="w-3 h-3" />
                    Ir para Planos
                </button>
            )}

            <p className="text-micro text-ink-soft font-mono">
                Planos sem revisao ha {staleDays}+ dias podem estar desatualizados. Reserve 5 min para avaliar o progresso.
            </p>
        </div>
    );
}