/**
 * FASE 3.1 — Visão Semanal do Planejamento.
 * Banner que exibe os focos da semana atual, extraídos da última revisão semanal.
 * Single Level Responsibility: só lê `reviews` e renderiza os focusNextWeek da semana corrente.
 */
import React from 'react';
import { WeeklyReview, PriorityItem } from '../types';
import { Target, CalendarDays } from 'lucide-react';

interface WeeklyFocusBannerProps {
    reviews: WeeklyReview[];
}

/** Retorna a data de início da semana (segunda-feira) para uma data YYYY-MM-DD. */
function getMondayOf(dateStr: string): string {
    const d = new Date(dateStr + 'T12:00:00');
    const day = d.getDay(); // 0=Dom … 6=Sáb
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return d.toLocaleDateString('sv-SE');
}

export default function WeeklyFocusBanner({ reviews }: WeeklyFocusBannerProps) {
    const todayStr = new Date().toLocaleDateString('sv-SE');
    const mondayOfThisWeek = getMondayOf(todayStr);

    // Procura a revisão cujo weekStartDate cai nesta semana (ou a mais recente anterior)
    const thisWeekReview = reviews
        .filter(r => r.weekStartDate <= todayStr)
        .sort((a, b) => b.weekStartDate.localeCompare(a.weekStartDate))[0];

    // Só mostra se a revisão é desta semana (weekStartDate >= segunda desta semana)
    const isCurrentWeek = thisWeekReview && thisWeekReview.weekStartDate >= mondayOfThisWeek;
    const foci = thisWeekReview?.focusNextWeek || [];

    if (!isCurrentWeek || foci.length === 0) {
        return null; // Sem revisão esta semana ou sem focos definidos — não ocupa espaço
    }

    return (
        <div className="bg-gradient-to-r from-[var(--color-warning)]/30 via-[var(--color-surface)] to-[var(--color-warning)]/30 border border-[color:var(--color-warning)]/20 rounded-xl p-4 shadow-sm animate-fade-in">
            <div className="flex items-center gap-2 mb-3">
                <div className="p-1 bg-warning-soft rounded-md text-warning shrink-0">
                    <Target className="w-4 h-4" />
                </div>
                <div>
                    <h3 className="text-xs font-bold text-warning uppercase tracking-wider font-mono">
                        Focos da Semana
                    </h3>
                    <p className="text-micro text-ink-muted font-mono flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        Definidos na revisão de {new Date(thisWeekReview.weekStartDate + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap gap-2">
                {foci.map((focus, idx) => (
                    <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-warning-soft border border-[color:var(--color-warning)]/20 rounded-lg text-xs text-warning font-medium"
                    >
                        <span className="w-5 h-5 rounded-full bg-warning-soft text-warning font-mono text-micro font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                        </span>
                        {focus.text}
                    </span>
                ))}
            </div>

            <p className="text-micro text-ink-muted mt-2 font-mono">
                Use estes focos como guia ao definir suas prioridades diárias.
            </p>
        </div>
    );
}