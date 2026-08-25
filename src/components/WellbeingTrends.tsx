/**
 * FASE 2.4 — Painel de tendências de bem-estar (hidratação + humor).
 * Single Level Responsibility: só visualização de dados de bem-estar,
 * sem depender de templates, IA ou planos.
 */
import React from 'react';
import { DailyPlanning } from '../types';
import { Droplet, Smile, TrendingUp } from 'lucide-react';

interface WellbeingTrendsProps {
    /** Últimos N dias de dados de planejamento (água + humor). */
    entries: { date: string; waterIntake: number; mood: DailyPlanning['mood'] }[];
}

const MOOD_EMOJI: Record<DailyPlanning['mood'], string> = {
    productive: '⚡',
    focused: '🎯',
    balanced: '🍃',
    tired: '💤',
    stressed: '🤯',
    happy: '☀️',
};

const MOOD_COLOR: Record<DailyPlanning['mood'], string> = {
    productive: 'bg-emerald-500',
    focused: 'bg-indigo-500',
    balanced: 'bg-cyan-500',
    tired: 'bg-amber-500',
    stressed: 'bg-red-500',
    happy: 'bg-orange-500',
};

export default function WellbeingTrends({ entries }: WellbeingTrendsProps) {
    if (entries.length === 0) {
        return (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 text-center shadow-sm">
                <TrendingUp className="w-10 h-10 text-zinc-300 dark:text-zinc-600 mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mb-1">Sem dados de bem-estar</h3>
                <p className="text-xs text-zinc-400">Registe sua hidratação e humor no planejamento diário para ver tendências aqui.</p>
            </div>
        );
    }

    const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
    const last30 = sorted.slice(-30);

    // Estatísticas
    const avgWater = Math.round((last30.reduce((s, e) => s + e.waterIntake, 0) / last30.length) * 10) / 10;
    const daysWithWater = last30.filter(e => e.waterIntake > 0).length;
    const moodCounts: Record<string, number> = {};
    last30.forEach(e => {
        moodCounts[e.mood] = (moodCounts[e.mood] || 0) + 1;
    });
    const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0];

    // Insights automáticos
    const insights: string[] = [];
    if (avgWater < 4) insights.push(`💧 Sua média de hidratação está baixa (${avgWater}/10 copos). Tente beber mais água!`);
    else if (avgWater >= 7) insights.push(`💧 Excelente hidratação! Média de ${avgWater}/10 copos por dia.`);
    if (topMood && topMood[1] > last30.length * 0.5) insights.push(`😊 Seu humor mais frequente foi "${topMood[0]}" (${topMood[1]} dias).`);
    if (daysWithWater < last30.length * 0.3) insights.push('📊 Você registrou hidratação em poucos dias. Que tal tornar isso um hábito?');

    return (
        <div className="space-y-4">
            {/* Cards de resumo */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 text-center">
                    <Droplet className="w-4 h-4 text-blue-500 mx-auto mb-1" />
                    <p className="text-lg font-bold text-zinc-900 dark:text-white tabular-nums">{avgWater}</p>
                    <p className="text-[11px] text-zinc-400 font-mono uppercase">Média água/dia</p>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 text-center">
                    <Smile className="w-4 h-4 text-amber-500 mx-auto mb-1" />
                    <p className="text-lg font-bold text-zinc-900 dark:text-white">{topMood ? MOOD_EMOJI[topMood[0] as DailyPlanning['mood']] || '' : '—'}</p>
                    <p className="text-[11px] text-zinc-400 font-mono uppercase">Humor mais frequente</p>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 text-center">
                    <TrendingUp className="w-4 h-4 text-emerald-500 mx-auto mb-1" />
                    <p className="text-lg font-bold text-zinc-900 dark:text-white tabular-nums">{daysWithWater}</p>
                    <p className="text-[11px] text-zinc-400 font-mono uppercase">Dias registrados</p>
                </div>
            </div>

            {/* Gráfico de barras de hidratação (últimos 30 dias) */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
                <h4 className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-sans mb-3 flex items-center gap-2">
                    <Droplet className="w-3.5 h-3.5 text-blue-500" />
                    Hidratação — Últimos 30 Dias
                </h4>
                <div className="flex items-end gap-0.5 h-24">
                    {last30.map((entry, i) => {
                        const pct = (entry.waterIntake / 10) * 100;
                        const hasData = entry.waterIntake > 0;
                        return (
                            <div key={i} className="flex-1 flex flex-col items-center gap-1 group" title={`${entry.date}: ${entry.waterIntake}/10 copos`}>
                                <div
                                    className={`w-full rounded-t-sm transition-all ${hasData ? 'bg-blue-500 hover:bg-blue-400' : 'bg-zinc-200 dark:bg-zinc-700'}`}
                                    style={{ height: `${Math.max(pct, 2)}%` }}
                                />
                                {i % 7 === 0 && (
                                    <span className="text-[11px] text-zinc-400 font-mono mt-0.5">
                                        {new Date(entry.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Calendário de humor (heatmap simplificado) */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
                <h4 className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-sans mb-3 flex items-center gap-2">
                    <Smile className="w-3.5 h-3.5 text-amber-500" />
                    Humor — Últimos 30 Dias
                </h4>
                <div className="flex flex-wrap gap-1">
                    {last30.map((entry, i) => {
                        const mood = entry.mood || 'balanced';
                        return (
                            <div
                                key={i}
                                className={`w-6 h-6 rounded-sm ${MOOD_COLOR[mood] || 'bg-zinc-300'} opacity-80 hover:opacity-100 transition-opacity flex items-center justify-center text-[11px]`}
                                title={`${entry.date}: ${mood}`}
                            >
                                {MOOD_EMOJI[mood] || '•'}
                            </div>
                        );
                    })}
                </div>
                <div className="flex flex-wrap gap-3 mt-3 text-[11px] text-zinc-400 font-mono">
                    {Object.entries(MOOD_EMOJI).map(([key, emoji]) => (
                        <span key={key} className="flex items-center gap-1">
                            <span className={`w-2.5 h-2.5 rounded-sm ${MOOD_COLOR[key as DailyPlanning['mood']]}`} />
                            {emoji} {key}
                        </span>
                    ))}
                </div>
            </div>

            {/* Insights */}
            {insights.length > 0 && (
                <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/30 rounded-lg p-4">
                    <h4 className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider font-sans mb-2">
                        Insights Automáticos
                    </h4>
                    <div className="space-y-1.5">
                        {insights.map((insight, i) => (
                            <p key={i} className="text-xs text-zinc-600 dark:text-zinc-400">{insight}</p>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}