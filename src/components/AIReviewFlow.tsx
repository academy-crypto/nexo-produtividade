import React, { useState, useCallback, useRef } from 'react';
import { Loader2, ClipboardCheck, ArrowLeft, RotateCcw, CheckCircle2, Play } from 'lucide-react';
import { Task, Goal, Habit, CompositeReviewAction } from '../types';
import { Card } from './Card';
import { getCurrentWeekBoundsStr } from '../data/dateUtils';
import { getAuthHeaders } from '../supabaseClient';
import { useAIChatContext } from './AIChatProvider';

interface AIReviewFlowProps {
  onSave: (action: CompositeReviewAction) => void;
  onBack: () => void;
}

function formatDatePt(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

export default function AIReviewFlow({ onSave, onBack }: AIReviewFlowProps) {
  const { start, end } = getCurrentWeekBoundsStr();

  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [hasDraft, setHasDraft] = useState(false);
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [p3, setP3] = useState('');
  const [wellbeingScore, setWellbeingScore] = useState(4);
  const [generatedAt, setGeneratedAt] = useState<number | null>(null);

  const { tasks, goals, habits, aiSettings } = useAIChatContext();

  const generate = useCallback(async (currentTasks: Task[], currentGoals: Goal[], currentHabits: Habit[]) => {
    setIsGenerating(true);
    setGenError(null);
    try {
      const authHeaders = await getAuthHeaders();
      const response = await fetch('/api/gemini/generate-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          tasks: currentTasks, goals: currentGoals, habits: currentHabits,
          userApiKey: aiSettings.provider !== 'integrated' ? aiSettings.apiKey : undefined,
          userProvider: aiSettings.provider !== 'integrated' ? aiSettings.provider : undefined,
          userModel: aiSettings.model || undefined,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        setLessonsLearned(data.lessonsLearned || '');
        setP1(data.p1 || '');
        setP2(data.p2 || '');
        setP3(data.p3 || '');
        setHasDraft(true);
        setGeneratedAt(Date.now());
      } else {
        setGenError(data.error || 'Não consegui gerar o rascunho agora. Tente de novo.');
      }
    } catch (e) {
      console.error(e);
      setGenError('Erro na conexão com o servidor de IA.');
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const handleGenerate = () => {
    setHasDraft(false);
    generate(tasks, goals, habits);
  };

  const handleSave = () => {
    const focusNextWeek = [p1, p2, p3].filter(t => t.trim()).map(text => ({ text: text.trim() }));
    onSave({
      type: 'save_weekly_review',
      weekStartDate: start,
      weekEndDate: end,
      lessonsLearned,
      wellbeingScore,
      focusNextWeek,
    });
  };

  const minutesSinceGenerated = generatedAt
    ? Math.floor((Date.now() - generatedAt) / 60000)
    : null;

  return (
    <div className="max-w-lg mx-auto py-8 px-4" id="ai-review-flow">
      <div className="flex items-center gap-2.5 mb-6">
        <button
          type="button"
          onClick={onBack}
          title="Voltar ao Hub de IA"
          className="text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 p-1.5 -ml-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h2 className="text-base font-semibold text-zinc-800 dark:text-zinc-100 leading-none">Revisar minha semana</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{formatDatePt(start)} – {formatDatePt(end)}</p>
        </div>
      </div>

      {!hasDraft && !isGenerating && !genError && (
        <div className="text-center py-14">
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6 max-w-xs mx-auto leading-relaxed">
            Analise seus dados da semana e gere um rascunho de revisão para ajustar e salvar.
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Analisar minha semana
          </button>
        </div>
      )}

      {isGenerating && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Loader2 className="w-6 h-6 text-violet-500 animate-spin mb-3" />
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Analisando sua semana...</p>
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

      {!isGenerating && !genError && hasDraft && (
        <>
          {minutesSinceGenerated !== null && minutesSinceGenerated > 0 && (
            <p className="text-[10px] text-zinc-400 dark:text-zinc-600 text-center mb-3 font-mono">
              gerado há {minutesSinceGenerated < 60 ? `${minutesSinceGenerated}min` : `${Math.floor(minutesSinceGenerated / 60)}h`}
            </p>
          )}

          <Card className="p-4 mb-3">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">Principais aprendizados</label>
            <textarea
              value={lessonsLearned}
              onChange={e => setLessonsLearned(e.target.value)}
              rows={3}
              className="w-full px-2.5 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none text-zinc-800 dark:text-zinc-100"
            />
          </Card>

          <Card className="p-4 mb-3 space-y-2">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">Focos para a próxima semana</label>
            {[[p1, setP1], [p2, setP2], [p3, setP3]].map(([value, setter], i) => (
              <input
                key={i}
                type="text"
                value={value as string}
                onChange={e => (setter as React.Dispatch<React.SetStateAction<string>>)(e.target.value)}
                placeholder={`Foco ${i + 1}`}
                className="w-full px-2.5 py-1.5 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 text-zinc-800 dark:text-zinc-100"
              />
            ))}
          </Card>

          <Card className="p-4 mb-5">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-2">Bem-estar / energia da semana</label>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map(score => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setWellbeingScore(score)}
                  className={`w-9 h-9 rounded-md border text-xs font-bold transition-all cursor-pointer ${
                    wellbeingScore === score
                      ? 'bg-violet-600 text-white border-violet-600'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>
          </Card>

          <button
            type="button"
            onClick={handleSave}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            Salvar revisão da semana
          </button>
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
