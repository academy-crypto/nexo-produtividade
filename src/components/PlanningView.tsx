/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  CheckSquare, 
  Calendar, 
  Droplet, 
  Smile, 
  AlertCircle, 
  FileText,
  Save,
  Check,
  Plus, 
  Trash2, 
  Edit3, 
  Briefcase,
  X,
  Target,
  CalendarDays,
  Bot,
  Sparkles,
  Compass,
  ArrowRight
} from 'lucide-react';
import { DailyPlanning, PriorityItem, Task, Plan, PlanCategory, PlanDuration, PlanStatus, Goal } from '../types';
import ConfirmDialog from './ConfirmDialog';

type InternalTab = 'daily' | 'plans';

interface PlanningViewProps {
  planning: DailyPlanning;
  setPlanning: React.Dispatch<React.SetStateAction<DailyPlanning>>;
  tasks: Task[];
  plans?: Plan[];
  setPlans?: React.Dispatch<React.SetStateAction<Plan[]>>;
  goals?: Goal[];
  initialTab?: InternalTab;
}

export default function PlanningView({
  planning,
  setPlanning,
  tasks,
  plans = [],
  setPlans = () => {},
  goals = [],
  initialTab = 'daily',
}: PlanningViewProps) {
  const [internalTab, setInternalTab] = useState<InternalTab>(initialTab);

  return (
    <div className="space-y-6">
      {/* Top Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-950 dark:text-white leading-none">
            {internalTab === 'daily' ? 'Planejamento Diário Consciente' : 'Gestão de Planos'}
          </h2>
          <p className="text-xs text-zinc-500 mt-1.5">
            {internalTab === 'daily'
              ? 'Defina suas intenções diárias, prioridades inegociáveis e monitore sua hidratação e bem-estar.'
              : 'Planeje seu futuro em diferentes áreas da vida a curto, médio e longo prazo.'}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-lg gap-0.5">
            <button
              id="tab-daily"
              onClick={() => setInternalTab('daily')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                internalTab === 'daily'
                  ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Diário
            </button>
            <button
              id="tab-plans"
              onClick={() => setInternalTab('plans')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                internalTab === 'plans'
                  ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              Planos
            </button>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {internalTab === 'daily' ? (
        <DailyPlanningSection
          planning={planning}
          setPlanning={setPlanning}
          tasks={tasks}
        />
      ) : (
        <PlansSection
          plans={plans}
          setPlans={setPlans}
          goals={goals}
        />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// DAILY PLANNING SECTION
// ═══════════════════════════════════════════════════════════════════════════════

interface DailyPlanningProps {
  planning: DailyPlanning;
  setPlanning: React.Dispatch<React.SetStateAction<DailyPlanning>>;
  tasks: Task[];
}

function DailyPlanningSection({ planning, setPlanning, tasks }: DailyPlanningProps) {
  const [mainFocus, setMainFocus] = useState(planning.mainFocus);
  const [p1, setP1] = useState<PriorityItem>(planning.priorities[0] || { text: '' });
  const [p2, setP2] = useState<PriorityItem>(planning.priorities[1] || { text: '' });
  const [p3, setP3] = useState<PriorityItem>(planning.priorities[2] || { text: '' });
  const [quickNotes, setQuickNotes] = useState(planning.quickNotes || '');
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);

  // Estado para alternar entre o Hub Executivo (leitura/execução) e o Formulário de Ajuste
  const hasPlanningForToday = Boolean(planning.mainFocus.trim() || planning.priorities.some(p => p.text.trim()));
  const [isEditing, setIsEditing] = useState(!hasPlanningForToday);

  React.useEffect(() => {
    setMainFocus(planning.mainFocus);
    setP1(planning.priorities[0] || { text: '' });
    setP2(planning.priorities[1] || { text: '' });
    setP3(planning.priorities[2] || { text: '' });
    setQuickNotes(planning.quickNotes || '');
    if (planning.mainFocus.trim() || planning.priorities.some(p => p.text.trim())) {
      setIsEditing(false);
    }
  }, [planning]);

  const pendingTasks = tasks.filter(t => t.status !== 'completed').slice(0, 50);

  const handleLinkTask = (setter: React.Dispatch<React.SetStateAction<PriorityItem>>, taskId: string) => {
    if (!taskId) {
      setter(prev => ({ text: prev.text, taskId: undefined }));
      return;
    }
    const task = tasks.find(t => t.id === taskId);
    setter({ text: task ? task.title : '', taskId });
  };

  const handleSave = () => {
    const localDate = new Date().toLocaleDateString('sv-SE');
    setPlanning({
      date: localDate,
      mainFocus,
      priorities: [p1, p2, p3]
        .map(p => ({ text: p.text.trim(), taskId: p.taskId }))
        .filter(p => p.text.length > 0),
      quickNotes,
      waterIntake: planning.waterIntake,
      mood: planning.mood,
    });
    setShowSavedFeedback(true);
    setIsEditing(false);
    setTimeout(() => setShowSavedFeedback(false), 2500);
  };

  const handleWaterChange = (amount: number) => {
    const updated = Math.min(Math.max(0, amount), 10);
    setPlanning(prev => ({ ...prev, waterIntake: updated }));
  };

  const handleMoodSelect = (mood: DailyPlanning['mood']) => {
    setPlanning(prev => ({ ...prev, mood }));
  };

  const moodLabels: Record<DailyPlanning['mood'], { label: string; emoji: string; style: string }> = {
    productive: { label: 'Produtivo', emoji: '⚡', style: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300' },
    focused:    { label: 'Focado',    emoji: '🎯', style: 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:text-zinc-950' },
    balanced:   { label: 'Equilibrado', emoji: '🍃', style: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300' },
    tired:      { label: 'Cansado',   emoji: '💤', style: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300' },
    stressed:   { label: 'Estressado', emoji: '🤯', style: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/70 dark:text-red-200' },
    happy:      { label: 'Alegre',    emoji: '☀️', style: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300' },
  };

  // 1. Caso sem Planejamento preenchido: EXIBIR O ASSISTENTE VIRTUAL DE IA
  if (!hasPlanningForToday && !isEditing) {
    return (
      <div className="bg-gradient-to-br from-indigo-900/40 via-zinc-900 to-purple-950/30 border border-indigo-500/30 rounded-2xl p-8 text-center shadow-xl space-y-6 animate-fade-in relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="w-16 h-16 bg-indigo-600/20 border border-indigo-500/40 rounded-2xl flex items-center justify-center mx-auto text-indigo-400 shadow-inner">
          <Bot className="w-8 h-8 text-indigo-400 animate-bounce" />
        </div>

        <div className="max-w-xl mx-auto space-y-2">
          <h3 className="text-xl font-syne font-bold text-white flex items-center justify-center gap-2">
            Assistente Virtual Organiza
            <Sparkles className="w-4 h-4 text-amber-400" />
          </h3>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Olá! Notei que ainda não definiste a tua intenção e as prioridades inegociáveis para o dia de hoje.
            Um dia sem intenção clara consome energia em tarefas dispersas. Vamos planejar o teu dia em menos de 1 minuto?
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => setIsEditing(true)}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg hover:shadow-indigo-500/25 cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            Iniciar Planejamento Diário
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // 2. Caso exista Planejamento preenchido e NÃO estejamos em modo de edição: EXIBIR O DASHBOARD EXECUTIVO
  if (hasPlanningForToday && !isEditing) {
    return (
      <div className="space-y-6 animate-fade-in">
        {/* Banner com Foco Executivo e botão de Edição */}
        <div className="bg-gradient-to-r from-indigo-900/60 via-zinc-900 to-indigo-950/80 border border-indigo-500/30 rounded-xl p-5 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider font-mono">
                Intenção Executiva do Dia
              </span>
            </div>
            <h3 className="text-base font-bold text-white leading-snug">
              {planning.mainFocus || 'Intenção do dia não especificada.'}
            </h3>
          </div>

          <button
            onClick={() => setIsEditing(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Ajustar Planejamento
          </button>
        </div>

        {/* Grid de Execução Diária */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Prioridades Inegociáveis (Checagem) */}
          <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-5 shadow-sm space-y-4">
            <h4 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-indigo-500" />
              As 3 Prioridades Inegociáveis do Dia
            </h4>

            <div className="space-y-2.5">
              {planning.priorities.map((priority, index) => {
                if (!priority.text) return null;
                const linkedTask = priority.taskId ? tasks.find(t => t.id === priority.taskId) : null;
                const isCompleted = linkedTask?.status === 'completed';

                return (
                  <div 
                    key={index}
                    className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                      isCompleted 
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/40 text-zinc-400' 
                        : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-md bg-indigo-600/20 text-indigo-400 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                        {index + 1}
                      </span>
                      <span className={`text-xs font-bold ${isCompleted ? 'line-through opacity-60' : ''}`}>
                        {priority.text}
                      </span>
                    </div>

                    {linkedTask && (
                      <span className={`text-[9px] font-mono font-semibold px-2 py-0.5 rounded-full ${
                        isCompleted ? 'bg-emerald-500/20 text-emerald-400' : 'bg-indigo-500/20 text-indigo-300'
                      }`}>
                        {isCompleted ? 'Concluída' : 'Em andamento'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Quick Notes View */}
            {planning.quickNotes && (
              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono">
                  Anotações Rápidas do Dia:
                </span>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-950/60 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 italic">
                  "{planning.quickNotes}"
                </p>
              </div>
            )}
          </div>

          {/* Estado Físico & Bem-estar */}
          <div className="space-y-6">
            {/* Mood Card */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
                  Estado de Espírito
                </span>
                <span className="text-sm">
                  {moodLabels[planning.mood]?.emoji} {moodLabels[planning.mood]?.label}
                </span>
              </div>
            </div>

            {/* Water Tracker */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <Droplet className="w-4 h-4 text-blue-500 fill-blue-500/10" />
                  <span className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
                    Hidratação
                  </span>
                </div>
                <span className="text-xs font-bold font-mono text-blue-500">
                  {planning.waterIntake} / 8 Copos
                </span>
              </div>

              <div className="flex flex-wrap gap-2 justify-center py-1">
                {Array.from({ length: 8 }).map((_, idx) => {
                  const isFilled = idx < planning.waterIntake;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleWaterChange(isFilled ? idx : idx + 1)}
                      className={`w-7 h-10 border rounded-b-lg rounded-t-sm flex flex-col justify-end overflow-hidden transition-all focus:outline-none cursor-pointer relative ${
                        isFilled
                          ? 'border-indigo-500 bg-indigo-50/40'
                          : 'border-zinc-300 dark:border-zinc-700 hover:border-indigo-500 bg-transparent'
                      }`}
                    >
                      {isFilled && (
                        <div className="w-full bg-indigo-600 h-2/3 animate-pulse shrink-0 relative" />
                      )}
                      <div className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-zinc-400 select-none">
                        {idx + 1}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Caso em Modo de Edição / Formulário
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        {hasPlanningForToday && (
          <button
            onClick={() => setIsEditing(false)}
            className="px-3 py-1.5 border border-zinc-200 dark:border-zinc-800 rounded-md text-xs text-zinc-600 dark:text-zinc-400 font-semibold"
          >
            ← Voltar para a Visão Geral
          </button>
        )}
        <button
          id="btn-save-planning"
          onClick={handleSave}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-md text-xs transition-all shadow-sm cursor-pointer ml-auto"
        >
          {showSavedFeedback ? (
            <>
              <Check className="w-4 h-4 text-white" />
              Planejamento Salvo!
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Salvar Planejamento
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-4 shadow-sm space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-md text-indigo-600 dark:text-indigo-400 shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider font-sans">
                Foco Principal do Dia
              </h3>
            </div>
            <input
              id="planning-focus-input"
              type="text"
              value={mainFocus}
              onChange={(e) => setMainFocus(e.target.value)}
              placeholder="Qual é a única coisa que tornará o dia de hoje um sucesso?"
              className="w-full px-3 py-2 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
            />
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-4 shadow-sm space-y-3.5">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <div className="p-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-md text-indigo-600 dark:text-indigo-400 shrink-0">
                <CheckSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider font-sans">
                  As 3 Prioridades Inegociáveis
                </h3>
                <span className="text-[10px] text-zinc-400 mt-0.5 block font-medium">
                  Bloqueie tempo na sua agenda para focar exclusivamente nestes 3 itens de alto impacto hoje.
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex gap-2.5 items-center">
                <div className="w-5.5 h-5.5 rounded bg-indigo-600 text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">1</div>
                <input id="planning-p1-input" type="text" value={p1.text}
                  onChange={(e) => setP1(prev => ({ ...prev, text: e.target.value }))}
                  placeholder="Primeira prioridade..."
                  className="flex-1 px-2.5 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <select id="planning-p1-link" value={p1.taskId || ''} onChange={(e) => handleLinkTask(setP1, e.target.value)}
                  title="Vincular a uma tarefa"
                  className="shrink-0 w-9 px-1 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-[10px] text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">🔗</option>
                  {pendingTasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
                </select>
              </div>

              <div className="flex gap-2.5 items-center">
                <div className="w-5.5 h-5.5 rounded bg-zinc-500 text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">2</div>
                <input id="planning-p2-input" type="text" value={p2.text}
                  onChange={(e) => setP2(prev => ({ ...prev, text: e.target.value }))}
                  placeholder="Segunda prioridade..."
                  className="flex-1 px-2.5 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <select id="planning-p2-link" value={p2.taskId || ''} onChange={(e) => handleLinkTask(setP2, e.target.value)}
                  title="Vincular a uma tarefa"
                  className="shrink-0 w-9 px-1 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-[10px] text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">🔗</option>
                  {pendingTasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
                </select>
              </div>

              <div className="flex gap-2.5 items-center">
                <div className="w-5.5 h-5.5 rounded bg-stone-200 text-stone-800 dark:bg-stone-800 dark:text-stone-200 font-mono text-xs font-bold flex items-center justify-center shrink-0">3</div>
                <input id="planning-p3-input" type="text" value={p3.text}
                  onChange={(e) => setP3(prev => ({ ...prev, text: e.target.value }))}
                  placeholder="Terceira prioridade..."
                  className="flex-1 px-2.5 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <select id="planning-p3-link" value={p3.taskId || ''} onChange={(e) => handleLinkTask(setP3, e.target.value)}
                  title="Vincular a uma tarefa"
                  className="shrink-0 w-9 px-1 py-1.5 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-[10px] text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">🔗</option>
                  {pendingTasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-4 shadow-sm space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-md text-indigo-600 dark:text-indigo-400 shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider font-sans">
                Anotações e Insights Rápidos
              </h3>
            </div>
            <textarea
              id="planning-notes-input"
              rows={4}
              value={quickNotes}
              onChange={(e) => setQuickNotes(e.target.value)}
              placeholder="Idéias, telefones rápidos, lembretes de amanhã ou notas mentais..."
              className="w-full px-3 py-2 bg-[#F8F9FA] dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md text-xs text-zinc-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-4 shadow-sm space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <div className="p-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-md text-indigo-600 dark:text-indigo-400 shrink-0">
                <Smile className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider font-sans">
                Estado de Espírito (Mood)
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(moodLabels) as Array<DailyPlanning['mood']>).map((mKey) => {
                const config = moodLabels[mKey];
                const isSelected = planning.mood === mKey;
                return (
                  <button
                    key={mKey}
                    id={`mood-btn-${mKey}`}
                    type="button"
                    onClick={() => handleMoodSelect(mKey)}
                    className={`flex items-center gap-2 p-2 rounded-md border text-xs font-medium transition-all focus:outline-none cursor-pointer ${
                      isSelected
                        ? config.style + ' shadow-inner ring-1 ring-current'
                        : 'border-stone-300 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/30 text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <span className="text-sm">{config.emoji}</span>
                    <span>{config.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-md text-indigo-600 dark:text-indigo-400 shrink-0">
                  <Droplet className="w-4 h-4 text-blue-500 fill-blue-500/10" />
                </div>
                <h3 className="text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider font-sans">
                  Controle de Hidratação
                </h3>
              </div>
              <span className="text-xs font-bold font-mono text-blue-600 dark:text-blue-400">
                {planning.waterIntake} / 8 Copos
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 leading-normal">
              Beba pelo menos 2 litros (8 copos) de água diariamente para manter o cérebro afiado e o corpo saudável.
            </p>
            <div className="flex flex-wrap gap-2 justify-center py-1">
              {Array.from({ length: 8 }).map((_, idx) => {
                const isFilled = idx < planning.waterIntake;
                return (
                  <button
                    key={idx}
                    id={`water-cup-${idx}`}
                    type="button"
                    onClick={() => handleWaterChange(isFilled ? idx : idx + 1)}
                    className={`w-7 h-10 border rounded-b-lg rounded-t-sm flex flex-col justify-end overflow-hidden transition-all focus:outline-none cursor-pointer relative ${
                      isFilled
                        ? 'border-indigo-500 bg-indigo-50/40'
                        : 'border-zinc-300 dark:border-zinc-700 hover:border-indigo-500 bg-transparent'
                    }`}
                  >
                    {isFilled && (
                      <div className="w-full bg-indigo-600 h-2/3 animate-pulse shrink-0 relative">
                        <div className="absolute inset-0 bg-indigo-450/50 mix-blend-overlay" />
                      </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-zinc-400 select-none">
                      {idx + 1}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-between items-center gap-2 pt-1">
              <button id="btn-sub-water" type="button" onClick={() => handleWaterChange(planning.waterIntake - 1)}
                className="px-2.5 py-1 text-[10px] font-bold border border-zinc-200 dark:border-zinc-800 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 dark:text-zinc-300 transition-colors"
              >
                - Copo
              </button>
              <button id="btn-add-water" type="button" onClick={() => handleWaterChange(planning.waterIntake + 1)}
                className="px-2.5 py-1 text-[10px] font-bold bg-indigo-600 text-white dark:bg-indigo-600 rounded-md hover:bg-indigo-750 transition-colors"
              >
                + Copo
              </button>
            </div>
          </div>

          {!showSavedFeedback && (
            <div className="bg-[#F8F9FA] rounded-lg p-3 border border-gray-200 dark:border-zinc-800/80 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-zinc-550 shrink-0 mt-0.5" />
              <p className="text-[10px] text-zinc-500 leading-normal">
                <strong>Dica de Produtividade:</strong> Lembre-se de clicar em <strong>Salvar Planejamento</strong> no topo para persistir suas prioridades e notas. Seus copos de água e estado de humor são salvos instantaneamente.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PLANS SECTION
// ═══════════════════════════════════════════════════════════════════════════════

interface PlansSectionProps {
  plans: Plan[];
  setPlans: React.Dispatch<React.SetStateAction<Plan[]>>;
  goals: Goal[];
}

function PlansSection({ plans, setPlans, goals }: PlansSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<PlanCategory>('Profissional');
  const [duration, setDuration] = useState<PlanDuration>('Médio Prazo');
  const [status, setStatus] = useState<PlanStatus>('active');
  const [goalId, setGoalId] = useState<string>('');

  const handleOpenCreateModal = () => {
    setEditingPlan(null);
    setTitle(''); setDescription(''); setCategory('Profissional');
    setDuration('Médio Prazo'); setStatus('active'); setGoalId('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (plan: Plan) => {
    setEditingPlan(plan);
    setTitle(plan.title); setDescription(plan.description);
    setCategory(plan.category); setDuration(plan.duration);
    setStatus(plan.status); setGoalId(plan.goalId || '');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => { setIsModalOpen(false); setEditingPlan(null); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingPlan) {
      setPlans(prev => prev.map(p => p.id === editingPlan.id ? {
        ...p, title, description, category, duration, status, goalId: goalId || undefined,
      } : p));
    } else {
      const newPlan: Plan = {
        id: 'p_' + Math.random().toString(36).substr(2, 9),
        title, description, category, duration, status,
        goalId: goalId || undefined,
        createdAt: new Date().toISOString(),
      };
      setPlans(prev => [newPlan, ...prev]);
    }
    handleCloseModal();
  };

  const handleDelete = (id: string) => {
    setDeletingPlanId(id);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          id="btn-new-plan"
          onClick={handleOpenCreateModal}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Novo Plano
        </button>
      </div>

      {plans.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center mx-auto mb-4">
            <Briefcase className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-2">Nenhum plano cadastrado</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto mb-6">
            Comece a organizar suas ideias e projetos de longo prazo criando seu primeiro plano.
          </p>
          <button onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Criar meu primeiro plano
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {plans.map(plan => (
            <div key={plan.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col group">
              <div className="flex justify-between items-start mb-3">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400">
                  {plan.category}
                </span>
                <div className="flex items-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleOpenEditModal(plan)}
                    className="p-1.5 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    title="Editar plano"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(plan.id)}
                    className="p-1.5 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    title="Excluir plano"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-2 leading-tight">{plan.title}</h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-3 mb-4 flex-1">
                {plan.description || <span className="italic opacity-50">Sem descrição...</span>}
              </p>

              {plan.goalId && (
                <div className="flex items-center gap-1.5 text-[11px] text-indigo-600 dark:text-indigo-400 font-medium mb-3 -mt-2">
                  <Target className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{goals.find(g => g.id === plan.goalId)?.title || 'Meta removida'}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                  <CalendarDays className="w-3.5 h-3.5" />
                  {plan.duration}
                </div>
                <div className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md ${
                  plan.status === 'completed' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' :
                  plan.status === 'archived'  ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400' :
                  'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400'
                }`}>
                  {plan.status === 'completed' ? 'Concluído' : plan.status === 'archived' ? 'Arquivado' : 'Em Andamento'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-zinc-100 dark:border-zinc-800">
              <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                {editingPlan ? 'Editar Plano' : 'Novo Plano'}
              </h3>
              <button onClick={handleCloseModal}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Título do Plano <span className="text-red-500">*</span>
                </label>
                <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Transição de Carreira..."
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Descrição e Objetivos
                </label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalhe o que você quer alcançar com este plano..."
                  rows={3}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow resize-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Categoria</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value as PlanCategory)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Pessoal">Pessoal</option>
                    <option value="Familiar">Familiar</option>
                    <option value="Profissional">Profissional</option>
                    <option value="Financeiro">Financeiro</option>
                    <option value="Saúde">Saúde</option>
                    <option value="Estudos">Estudos</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Prazo</label>
                  <select value={duration} onChange={(e) => setDuration(e.target.value as PlanDuration)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Curto Prazo">Curto Prazo</option>
                    <option value="Médio Prazo">Médio Prazo</option>
                    <option value="Longo Prazo">Longo Prazo</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Meta Vinculada (opcional)</label>
                <select value={goalId} onChange={(e) => setGoalId(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Nenhuma</option>
                  {goals.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as PlanStatus)}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="active">Em Andamento</option>
                  <option value="completed">Concluído</option>
                  <option value="archived">Arquivado</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800 mt-2">
                <button type="button" onClick={handleCloseModal}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={!title.trim()}
                  className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                  {editingPlan ? 'Salvar Alterações' : 'Criar Plano'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal de confirmação de exclusão */}
      <ConfirmDialog
        open={!!deletingPlanId}
        title="Excluir Plano Estratégico"
        message="Tem certeza de que deseja excluir este plano? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        variant="danger"
        onConfirm={() => {
          if (deletingPlanId) {
            setPlans(prev => prev.filter(p => p.id !== deletingPlanId));
          }
          setDeletingPlanId(null);
        }}
        onCancel={() => setDeletingPlanId(null)}
      />
    </div>
  );
}
