import React, { useState, useCallback } from 'react';
import { Loader2, RotateCcw, ArrowLeft, TrendingUp, Flame, Play } from 'lucide-react';
import { Habit } from '../types';
import { Card } from './Card';
import { useAIChatContext } from './AIChatProvider';

interface PatternInsight {
  habitId: string;
  habitTitle: string;
  text: string;
}

interface AIPatternsFlowProps {
  onNavigateTab?: (tab: string) => void;
  onBack: () => void;
}

export default function AIPatternsFlow({ onNavigateTab, onBack }: AIPatternsFlowProps) {
  const { habits, aiSettings } = useAIChatContext();

  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [insights, setInsights] = useState<PatternInsight[]>([]);
  const [generalRecommendations, setGeneralRecommendations] = useState('');
  const [hasResult, setHasResult] = useState(false);
  const [generatedAt, setGeneratedAt] = useState<number | null>(null);

  const generate = useCallback(async (currentHabits: Habit[]) => {
    setIsGenerating(true);
    setGenError(null);
    try {
      const response = await fetch('/api/gemini/detect-patterns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          habits: currentHabits,
          userApiKey: aiSettings.provider !== 'integrated' ? aiSettings.apiKey : undefined,
          userProvider: aiSettings.provider !== 'integrated' ? aiSettings.provider : undefined,
          userModel: aiSettings.model || undefined,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        setInsights(Array.isArray(data.insights) ? data.insights : []);
        setGeneralRecommendations(data.generalRecommendations || '');
        setHasResult(true);
        setGeneratedAt(Date.now());
      } else {
        setGenError(data.error || 'Não consegui analisar seus hábitos agora. Tente de novo.');
      }
    } catch (e) {
      console.error(e);
      setGenError('Erro na conexão com o servidor de IA.');
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const handleGenerate = () => {
    setHasResult(false);
    generate(habits);
  };

  const minutesSinceGenerated = generatedAt
    ? Math.floor((Date.now() - generatedAt) / 60000)
    : null;

  return (
    <div className="max-w-lg mx-auto py-8 px-4" id="ai-patterns-flow">
      <div className="flex items-center gap-2.5 mb-6">
        <button
          type="button"
          onClick={onBack}
          title="Voltar ao Hub de IA"
          className="text-ink-muted hover-text-ink p-1.5 -ml-1.5 rounded-lg hover-bg-sunken transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h2 className="text-base font-semibold text-ink leading-none">Padrões dos seus hábitos</h2>
      </div>

      {habits.length === 0 && (
        <div className="text-center py-14">
          <p className="text-sm text-ink-muted mb-4 max-w-xs mx-auto leading-relaxed">
            Você ainda não tem hábitos cadastrados — sem histórico, não tem padrão pra encontrar.
          </p>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('habits')}
              className="btn btn-md btn-primary"
            >
              <Flame className="w-4 h-4" />
              Criar meu primeiro hábito
            </button>
          )}
        </div>
      )}

      {habits.length > 0 && !hasResult && !isGenerating && !genError && (
        <div className="text-center py-14">
          <p className="text-sm text-ink-muted mb-6 max-w-xs mx-auto leading-relaxed">
            Detecte padrões no histórico dos seus hábitos e receba recomendações personalizadas.
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            className="btn btn-md btn-primary"
          >
            <Play className="w-4 h-4" />
            Detectar padrões
          </button>
        </div>
      )}

      {habits.length > 0 && isGenerating && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Loader2 className="w-6 h-6 text-primary animate-spin mb-3" />
          <p className="text-sm text-ink-muted">Cruzando o histórico dos seus hábitos...</p>
        </div>
      )}

      {!isGenerating && genError && (
        <div className="text-center py-10">
          <p className="text-sm text-error mb-4">{genError}</p>
          <button
            type="button"
            onClick={handleGenerate}
            className="btn btn-md btn-primary"
          >
            <RotateCcw className="w-4 h-4" />
            Tentar de novo
          </button>
        </div>
      )}

      {!isGenerating && !genError && hasResult && (
        <>
          {minutesSinceGenerated !== null && minutesSinceGenerated > 0 && (
            <p className="text-micro text-ink-soft text-center mb-3 font-mono">
              gerado há {minutesSinceGenerated < 60 ? `${minutesSinceGenerated}min` : `${Math.floor(minutesSinceGenerated / 60)}h`}
            </p>
          )}

          {insights.length === 0 && !generalRecommendations && (
            <p className="text-sm text-ink-muted text-center py-10">
              Ainda não há histórico suficiente pra encontrar um padrão claro. Volte aqui daqui a uma ou duas semanas.
            </p>
          )}

          <div className="space-y-2.5 mb-4">
            {insights.map((insight, i) => (
              <Card key={i} className="p-3.5">
                <div className="flex items-start gap-2.5">
                  <TrendingUp className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-ink mb-0.5">{insight.habitTitle}</p>
                    <p className="text-sm text-ink-muted leading-relaxed">{insight.text}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {generalRecommendations && (
            <Card className="p-4 bg-primary-soft border-[color:var(--color-primary)]/30 mb-5">
              <p className="text-xs font-semibold text-primary mb-1">Recomendação geral</p>
              <p className="text-sm text-ink leading-relaxed">{generalRecommendations}</p>
            </Card>
          )}

          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('habits')}
              className="btn btn-md btn-secondary w-full"
            >
              <Flame className="w-4 h-4" />
              Ver Hábitos
            </button>
          )}

          <button
            type="button"
            onClick={handleGenerate}
            className="w-full mt-2 inline-flex items-center justify-center gap-1.5 text-xs text-ink-soft hover-text-ink-muted transition-colors cursor-pointer py-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Atualizar
          </button>
        </>
      )}
    </div>
  );
}
