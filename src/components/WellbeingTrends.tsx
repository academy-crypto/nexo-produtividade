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
    productive: 'bg-success',
    focused: 'bg-primary',
    balanced: 'bg-info',
    tired: 'bg-warning',
    stressed: 'bg-error',
    happy: 'bg-warning',
};

export default function WellbeingTrends({ entries }: WellbeingTrendsProps) {
    if (entries.length === 0) {
        return (
            <div className="bg-surface border border-default rounded-xl p-8 text-center shadow-sm">
                <TrendingUp className="w-10 h-10 text-ink-soft mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-ink-muted mb-1">Sem dados de bem-estar</h3>
                <p className="text-xs text-ink-soft">Registe sua hidratação e humor no planejamento diário para ver tendências aqui.</p>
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
                <div className="bg-surface border border-default rounded-lg p-3 text-center">
                    <Droplet className="w-4 h-4 text-info mx-auto mb-1" />
                    <p className="text-lg font-bold text-ink-strong tabular-nums">{avgWater}</p>
                    <p className="text-micro text-ink-soft font-mono uppercase">Média água/dia</p>
                </div>
                <div className="bg-surface border border-default rounded-lg p-3 text-center">
                    <Smile className="w-4 h-4 text-warning mx-auto mb-1" />
                    <p className="text-lg font-bold text-ink-strong">{topMood ? MOOD_EMOJI[topMood[0] as DailyPlanning['mood']] || '' : '—'}</p>
                    <p className="text-micro text-ink-soft font-mono uppercase">Humor mais frequente</p>
                </div>
                <div className="bg-surface border border-default rounded-lg p-3 text-center">
                    <TrendingUp className="w-4 h-4 text-success mx-auto mb-1" />
                    <p className="text-lg font-bold text-ink-strong tabular-nums">{daysWithWater}</p>
                    <p className="text-micro text-ink-soft font-mono uppercase">Dias registrados</p>
                </div>
            </div>

            {/* Gráfico de barras de hidratação (últimos 30 dias) */}
            <div className="bg-surface border border-default rounded-lg p-4">
                <h4 className="text-micro font-bold text-ink-muted uppercase tracking-wider font-sans mb-3 flex items-center gap-2">
                    <Droplet className="w-3.5 h-3.5 text-info" />
                    Hidratação — Últimos 30 Dias
                </h4>
                <div className="flex items-end gap-0.5 h-24">
                    {last30.map((entry, i) => {
                        const pct = (entry.waterIntake / 10) * 100;
                        const hasData = entry.waterIntake > 0;
                        return (
                            <div key={i} className="flex-1 flex flex-col items-center gap-1 group" title={`${entry.date}: ${entry.waterIntake}/10 copos`}>
                                <div
                                    className={`w-full rounded-t-sm transition-all ${hasData ? 'bg-info hover:bg-[var(--color-info)]' : 'bg-border'}`}
                                    style={{ height: `${Math.max(pct, 2)}%` }}
                                />
                                {i % 7 === 0 && (
                                    <span className="text-micro text-ink-soft font-mono mt-0.5">
                                        {new Date(entry.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Calendário de humor (heatmap simplificado) */}
            <div className="bg-surface border border-default rounded-lg p-4">
                <h4 className="text-micro font-bold text-ink-muted uppercase tracking-wider font-sans mb-3 flex items-center gap-2">
                    <Smile className="w-3.5 h-3.5 text-warning" />
                    Humor — Últimos 30 Dias
                </h4>
                <div className="flex flex-wrap gap-1">
                    {last30.map((entry, i) => {
                        const mood = entry.mood || 'balanced';
                        return (
                            <div
                                key={i}
                                className={`w-6 h-6 rounded-sm ${MOOD_COLOR[mood] || 'bg-border-strong'} opacity-80 hover:opacity-100 transition-opacity flex items-center justify-center text-micro`}
                                title={`${entry.date}: ${mood}`}
                            >
                                {MOOD_EMOJI[mood] || '•'}
                            </div>
                        );
                    })}
                </div>
                <div className="flex flex-wrap gap-3 mt-3 text-micro text-ink-soft font-mono">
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
                <div className="bg-primary-soft border border-[color:var(--color-primary)]/30 rounded-lg p-4">
                    <h4 className="text-micro font-bold text-primary uppercase tracking-wider font-sans mb-2">
                        Insights Automáticos
                    </h4>
                    <div className="space-y-1.5">
                        {insights.map((insight, i) => (
                            <p key={i} className="text-xs text-ink-muted">{insight}</p>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}