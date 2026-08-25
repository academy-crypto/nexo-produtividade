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

// T6 (auditoria Rodada 2): antes `dateStr + 'T12:00:00'` era aplicado mesmo em
// timestamps ISO completos (com 'T' interno), gerando data inválida (NaN) e
// fazendo o reminder nunca disparar. Agora normaliza para YYYY-MM-DD primeiro.
function daysSince(dateStr: string): number {
    const d = new Date(dateStr.includes('T') ? dateStr.slice(0, 10) : dateStr + 'T12:00:00');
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
        <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl p-4 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-xs font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider font-sans">
                    Planos para Revisar
                </h3>
                <span className="text-[11px] text-amber-600 dark:text-amber-400 font-mono ml-auto">
                    {stalePlans.length} plano{stalePlans.length > 1 ? 's' : ''}
                </span>
            </div>

            <div className="space-y-2">
                {stalePlans.map(plan => {
                    const daysOld = daysSince(plan.createdAt);
                    return (
                        <div
                            key={plan.id}
                            className="flex items-center justify-between p-2.5 rounded-lg bg-white/70 dark:bg-zinc-900/50 border border-amber-100 dark:border-amber-900/30"
                        >
                            <div className="min-w-0 flex-1">
                                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 block truncate">
                                    {plan.title}
                                </span>
                                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono flex items-center gap-1">
                                    <CalendarDays className="w-3 h-3 shrink-0" />
                                    Criado ha {daysOld} dias • {plan.category}
                                </span>
                            </div>
                            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-500/10 px-2 py-0.5 rounded-full shrink-0 ml-2">
                                Revisar
                            </span>
                        </div>
                    );
                })}
            </div>

            {onNavigateToPlans && (
                <button
                    onClick={onNavigateToPlans}
                    className="w-full text-center text-[11px] font-semibold text-amber-700 dark:text-amber-400 hover:underline flex items-center justify-center gap-1 mt-1 cursor-pointer"
                >
                    <ExternalLink className="w-3 h-3" />
                    Ir para Planos
                </button>
            )}

            <p className="text-[11px] text-zinc-400 font-mono">
                Planos sem revisao ha {staleDays}+ dias podem estar desatualizados. Reserve 5 min para avaliar o progresso.
            </p>
        </div>
    );
}