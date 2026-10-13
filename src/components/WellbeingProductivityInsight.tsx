/**
 * FASE 3.5 — Correlação IA: bem-estar × produtividade.
 * Analisa dados de hidratação, humor e revisões semanais para gerar
 * insights correlacionados automaticamente, sem chamada de API externa.
 * Single Level Responsibility: só lê dados e calcula correlações locais.
 */
import React from 'react';
import { DailyPlanning, WeeklyReview } from '../types';
import { Sparkles, TrendingUp, Droplet, Smile, CheckSquare } from 'lucide-react';

interface WellbeingProductivityInsightProps {
    recentPlanningEntries: { date: string; waterIntake: number; mood: DailyPlanning['mood'] }[];
    reviews: WeeklyReview[];
    tasksCompletedLast30Days?: number;
}

interface CorrelatedInsight {
    type: 'water_productivity' | 'mood_productivity' | 'water_mood' | 'consistency';
    title: string;
    value: string;
    detail: string;
    icon: 'droplet' | 'smile' | 'trending' | 'check';
}

const MOOD_LABELS: Record<DailyPlanning['mood'], string> = {
    productive: 'Produtivo', focused: 'Focado', balanced: 'Equilibrado',
    tired: 'Cansado', stressed: 'Estressado', happy: 'Alegre',
};

function computeInsights(
    entries: { date: string; waterIntake: number; mood: DailyPlanning['mood'] }[],
    reviews: WeeklyReview[],
): CorrelatedInsight[] {
    const insights: CorrelatedInsight[] = [];

    if (entries.length >= 7) {
        const highWaterDays = entries.filter(e => e.waterIntake >= 7);
        const lowWaterDays = entries.filter(e => e.waterIntake > 0 && e.waterIntake < 4);

        if (highWaterDays.length >= 3) {
            const pct = Math.round((highWaterDays.filter(e => e.mood === 'productive' || e.mood === 'focused').length / highWaterDays.length) * 100);
            insights.push({ type: 'water_mood', title: 'Hidratação alta → Foco', value: `${pct}%`, detail: `Em ${highWaterDays.length} dias com 7+ copos, ${pct}% tiveram humor produtivo/focado.`, icon: 'droplet' });
        }

        if (lowWaterDays.length >= 3) {
            const tired = lowWaterDays.filter(e => e.mood === 'tired' || e.mood === 'stressed').length;
            if (tired >= 2) {
                insights.push({ type: 'water_mood', title: 'Baixa hidratação → Cansaço', value: `${tired}/${lowWaterDays.length} dias`, detail: `Nos dias com menos de 4 copos, sentiu-se cansado/estressado em ${tired} de ${lowWaterDays.length} dias.`, icon: 'droplet' });
            }
        }

        const avgWater = Math.round((entries.reduce((s, e) => s + e.waterIntake, 0) / entries.length) * 10) / 10;
        if (avgWater < 4) {
            insights.push({ type: 'water_productivity', title: 'Hidratação abaixo do ideal', value: `${avgWater}/10`, detail: `Média de hidratação nos últimos ${entries.length} dias está baixa. 7+ copos pode melhorar o foco.`, icon: 'droplet' });
        }
    }

    if (reviews.length >= 2) {
        const highWellbeing = reviews.filter(r => (r.wellbeingScore ?? 0) >= 4);
        if (highWellbeing.length >= 2) {
            const avgHigh = Math.round(highWellbeing.reduce((s, r) => s + (r.completedHighlights?.length ?? 0), 0) / highWellbeing.length);
            const avgAll = Math.round(reviews.reduce((s, r) => s + (r.completedHighlights?.length ?? 0), 0) / reviews.length);
            if (avgHigh > avgAll) {
                const delta = Math.round(((avgHigh - avgAll) / Math.max(avgAll, 1)) * 100);
                insights.push({ type: 'mood_productivity', title: 'Bem-estar → +Produtividade', value: `+${delta}%`, detail: `Semanas com bem-estar ≥4: média de ${avgHigh} itens concluídos vs. ${avgAll} na média geral.`, icon: 'smile' });
            }
        }
    }

    const moods: Record<string, number> = {};
    entries.forEach(e => { moods[e.mood] = (moods[e.mood] || 0) + 1; });
    const topMood = Object.entries(moods).sort((a, b) => b[1] - a[1])[0];
    if (topMood && topMood[1] > entries.length * 0.4 && entries.length >= 5) {
        insights.push({ type: 'consistency', title: 'Humor predominante', value: MOOD_LABELS[topMood[0] as DailyPlanning['mood']] || topMood[0], detail: `Humor mais frequente nos últimos ${entries.length} dias: "${MOOD_LABELS[topMood[0] as DailyPlanning['mood']] || topMood[0]}" (${topMood[1]} dias).`, icon: 'smile' });
    }

    return insights.slice(0, 4);
}

const ICON_MAP: Record<CorrelatedInsight['icon'], React.ReactNode> = {
    droplet: <Droplet className="w-4 h-4 text-info" />,
    smile: <Smile className="w-4 h-4 text-warning" />,
    trending: <TrendingUp className="w-4 h-4 text-success" />,
    check: <CheckSquare className="w-4 h-4 text-primary" />,
};

const BORDER_MAP: Record<CorrelatedInsight['type'], string> = {
    water_productivity: 'border-[color:var(--color-info)]/30',
    water_mood: 'border-[color:var(--color-info)]/30',
    mood_productivity: 'border-[color:var(--color-primary)]/30',
    consistency: 'border-[color:var(--color-warning)]/30',
};

const BG_MAP: Record<CorrelatedInsight['type'], string> = {
    water_productivity: 'bg-info-soft',
    water_mood: 'bg-info-soft',
    mood_productivity: 'bg-primary-soft',
    consistency: 'bg-warning-soft',
};

export default function WellbeingProductivityInsight({ recentPlanningEntries, reviews }: WellbeingProductivityInsightProps) {
    const insights = computeInsights(recentPlanningEntries.slice(0, 30), reviews);
    if (insights.length === 0) return null;

    return (
        <div className="bg-surface border border-default rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-warning" />
                <h3 className="text-xs font-bold text-ink uppercase tracking-wide">
                    Correlações IA: Bem-estar × Produtividade
                </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {insights.map((insight, idx) => (
                    <div key={idx} className={`p-3 rounded-lg border ${BORDER_MAP[insight.type]} ${BG_MAP[insight.type]} space-y-1.5`}>
                        <div className="flex items-center gap-2">
                            {ICON_MAP[insight.icon]}
                            <span className="text-xs font-bold text-ink">{insight.title}</span>
                            <span className="ml-auto text-sm font-bold text-primary tabular-nums">{insight.value}</span>
                        </div>
                        <p className="text-micro text-ink-muted leading-relaxed">{insight.detail}</p>
                    </div>
                ))}
            </div>
            <p className="text-micro text-ink-soft font-mono text-right">Análise local • sem envio externo</p>
        </div>
    );
}