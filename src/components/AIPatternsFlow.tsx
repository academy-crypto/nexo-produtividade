import React, { useState, useCallback } from 'react';
import { Loader2, RotateCcw, ArrowLeft, TrendingUp, Flame, Play } from 'lucide-react';
import { Habit } from '../types';
import { Card } from './Card';
import { getAuthHeaders } from '../supabaseClient';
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
      const authHeaders = await getAuthHeaders();
      const response = await fetch('/api/gemini/detect-patterns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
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
          className="text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 p-1.5 -ml-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h2 className="text-base font-semibold text-zinc-800 dark:text-zinc-100 leading-none">Padrões dos seus hábitos</h2>
      </div>

      {habits.length === 0 && (
        <div className="text-center py-14">
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4 max-w-xs mx-auto leading-relaxed">
            Você ainda não tem hábitos cadastrados — sem histórico, não tem padrão pra encontrar.
          </p>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('habits')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              Criar meu primeiro hábito
            </button>
          )}
        </div>
      )}

      {habits.length > 0 && !hasResult && !isGenerating && !genError && (
        <div className="text-center py-14">
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6 max-w-xs mx-auto leading-relaxed">
            Detecte padrões no histórico dos seus hábitos e receba recomendações personalizadas.
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Detectar padrões
          </button>
        </div>
      )}

      {habits.length > 0 && isGenerating && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Loader2 className="w-6 h-6 text-violet-500 animate-spin mb-3" />
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Cruzando o histórico dos seus hábitos...</p>
        </div>
      )}

      {!isGenerating && genError && (
        <div className="text-center py-10">
          <p className="text-sm text-red-600 dark:text-red-400 mb-4">{genError}</p>
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Tentar de novo
          </button>
        </div>
      )}

      {!isGenerating && !genError && hasResult && (
        <>
          {minutesSinceGenerated !== null && minutesSinceGenerated > 0 && (
            <p className="text-[10px] text-zinc-400 dark:text-zinc-600 text-center mb-3 font-mono">
              gerado há {minutesSinceGenerated < 60 ? `${minutesSinceGenerated}min` : `${Math.floor(minutesSinceGenerated / 60)}h`}
            </p>
          )}

          {insights.length === 0 && !generalRecommendations && (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 text-center py-10">
              Ainda não há histórico suficiente pra encontrar um padrão claro. Volte aqui daqui a uma ou duas semanas.
            </p>
          )}

          <div className="space-y-2.5 mb-4">
            {insights.map((insight, i) => (
              <Card key={i} className="p-3.5">
                <div className="flex items-start gap-2.5">
                  <TrendingUp className="w-4 h-4 text-violet-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-0.5">{insight.habitTitle}</p>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{insight.text}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {generalRecommendations && (
            <Card className="p-4 bg-violet-50/60 dark:bg-violet-950/20 border-violet-200 dark:border-violet-900 mb-5">
              <p className="text-xs font-semibold text-violet-700 dark:text-violet-400 mb-1">Recomendação geral</p>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{generalRecommendations}</p>
            </Card>
          )}

          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('habits')}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              Ver Hábitos
            </button>
          )}

          <button
            type="button"
            onClick={handleGenerate}
            className="w-full mt-2 inline-flex items-center justify-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors cursor-pointer py-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Atualizar
          </button>
        </>
      )}
    </div>
  );
}
