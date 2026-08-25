/**
 * FASE 3.6 — Heatmap de Consistência de Planejamento.
 * Grid de 18 semanas mostrando dias em que o planejamento diário foi preenchido.
 * Reforça o hábito de planejar — mesma mecânica do heatmap de hábitos.
 */
import React from 'react';
import { CalendarDays } from 'lucide-react';

interface PlanningHeatmapProps {
    plannedDates: string[];
}

function getLast18WeeksDates(): string[] {
    const dates: string[] = [];
    const today = new Date();
    for (let i = 125; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        dates.push(d.toLocaleDateString('sv-SE'));
    }
    return dates;
}

function toHeatmapGrid(dates18Weeks: string[], plannedSet: Set<string>) {
    const weeks: { date: string; filled: boolean; isToday: boolean }[][] = [];
    const todayStr = new Date().toLocaleDateString('sv-SE');
    let currentWeek: { date: string; filled: boolean; isToday: boolean }[] = [];

    dates18Weeks.forEach((dateStr, idx) => {
        const d = new Date(dateStr + 'T12:00:00');
        currentWeek.push({
            date: dateStr,
            filled: plannedSet.has(dateStr),
            isToday: dateStr === todayStr,
        });
        if (d.getDay() === 0 || idx === dates18Weeks.length - 1) {
            weeks.push(currentWeek);
            currentWeek = [];
        }
    });
    if (currentWeek.length > 0) weeks.push(currentWeek);
    return weeks;
}

const DAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'];

export default function PlanningHeatmap({ plannedDates }: PlanningHeatmapProps) {
    const dates18Weeks = getLast18WeeksDates();
    const plannedSet = new Set(plannedDates);
    const weeks = toHeatmapGrid(dates18Weeks, plannedSet);

    const totalDays = dates18Weeks.length;
    const filledDays = dates18Weeks.filter(d => plannedSet.has(d)).length;
    const pct = Math.round((filledDays / totalDays) * 100);

    let streak = 0;
    const todayStr = new Date().toLocaleDateString('sv-SE');
    const check = new Date(todayStr + 'T12:00:00');
    for (let i = 0; i < 366; i++) {
        const ds = check.toLocaleDateString('sv-SE');
        if (plannedSet.has(ds)) {
            streak++;
            check.setDate(check.getDate() - 1);
        } else if (ds === todayStr) {
            check.setDate(check.getDate() - 1);
        } else {
            break;
        }
    }

    return (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-emerald-500" />
                    <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
                        Consistencia de Planejamento
                    </h3>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-500">
                    <span>{filledDays}/{totalDays} dias</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{pct}%</span>
                    <span className="text-indigo-500">{streak} dias seguidos 🔥</span>
                </div>
            </div>

            <div className="overflow-x-auto">
                <div className="flex gap-0.5 min-w-[576px]">
                    <div className="flex flex-col gap-0.5 mr-1 shrink-0">
                        {DAY_LABELS.map(label => (
                            <div key={label} className="w-6 h-3 flex items-center text-[11px] text-zinc-400 font-mono leading-none">
                                {label}
                            </div>
                        ))}
                    </div>
                    {weeks.map((week, wi) => (
                        <div key={wi} className="flex flex-col gap-0.5">
                            {week.map((cell, di) => (
                                <div
                                    key={di}
                                    className={`w-3 h-3 rounded-sm transition-all ${cell.isToday
                                        ? 'ring-1 ring-indigo-400 ring-offset-1 ring-offset-transparent'
                                        : ''
                                        } ${cell.filled
                                            ? 'bg-emerald-500 hover:bg-emerald-400'
                                            : 'bg-zinc-200 dark:bg-zinc-700'
                                        }`}
                                    title={`${cell.date}: ${cell.filled ? 'Planejado ✅' : 'Nao planejado'}`}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex items-center gap-4 text-[11px] text-zinc-400 font-mono">
                <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Planejado
                </span>
                <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-zinc-200 dark:bg-zinc-700 inline-block" /> Nao planejado
                </span>
                <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm ring-1 ring-indigo-400 inline-block" /> Hoje
                </span>
                <span className="ml-auto font-bold">
                    {pct >= 80 ? '🏆 Excelente consistencia!' : pct >= 50 ? '📈 Bom progresso!' : '🌱 Comece a construir o habito!'}
                </span>
            </div>
        </div>
    );
}