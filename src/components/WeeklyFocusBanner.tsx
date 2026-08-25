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
        <div className="bg-gradient-to-r from-amber-900/30 via-zinc-900 to-amber-950/30 border border-amber-500/20 rounded-xl p-4 shadow-sm animate-fade-in">
            <div className="flex items-center gap-2 mb-3">
                <div className="p-1 bg-amber-500/20 rounded-md text-amber-400 shrink-0">
                    <Target className="w-4 h-4" />
                </div>
                <div>
                    <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider font-mono">
                        Focos da Semana
                    </h3>
                    <p className="text-[11px] text-zinc-500 font-mono flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        Definidos na revisão de {new Date(thisWeekReview.weekStartDate + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap gap-2">
                {foci.map((focus, idx) => (
                    <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-200 font-medium"
                    >
                        <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                        </span>
                        {focus.text}
                    </span>
                ))}
            </div>

            <p className="text-[11px] text-zinc-500 mt-2 font-mono">
                Use estes focos como guia ao definir suas prioridades diárias.
            </p>
        </div>
    );
}