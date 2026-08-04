/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * FASE 3 — Refatoração SLR: PlanningView agora é apenas o orquestrador de tabs.
 * Delega para DailyPlanningSection, PlansSection, WellbeingTrends,
 * PlanningHeatmap e WeeklyFocusBanner.
 */
import React, { useState } from 'react';
import {
  Calendar,
  Smile,
  Briefcase,
} from 'lucide-react';
import { DailyPlanning, Task, Plan, Goal, WeeklyReview } from '../types';
import DailyPlanningSection from './planning/DailyPlanningSection';
import PlansSection from './planning/PlansSection';
import WellbeingTrends from './WellbeingTrends';
import WeeklyFocusBanner from './WeeklyFocusBanner';
import PlanningHeatmap from './PlanningHeatmap';
import WellbeingProductivityInsight from './WellbeingProductivityInsight';
import DailyTimeBlockView from './DailyTimeBlockView';

type InternalTab = 'daily' | 'plans' | 'trends';

interface PlanningViewProps {
  planning: DailyPlanning;
  setPlanning: React.Dispatch<React.SetStateAction<DailyPlanning>>;
  tasks: Task[];
  plans?: Plan[];
  setPlans?: React.Dispatch<React.SetStateAction<Plan[]>>;
  goals?: Goal[];
  recentPlanningEntries?: { date: string; waterIntake: number; mood: DailyPlanning['mood'] }[];
  reviews?: WeeklyReview[];
  initialTab?: InternalTab;
}

export default function PlanningView({
  planning,
  setPlanning,
  tasks,
  plans = [],
  setPlans = () => { },
  goals = [],
  recentPlanningEntries = [],
  reviews = [],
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
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${internalTab === 'daily'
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
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${internalTab === 'plans'
                ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              Planos
            </button>
            <button
              id="tab-trends"
              onClick={() => setInternalTab('trends')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${internalTab === 'trends'
                ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                }`}
            >
              <Smile className="w-3.5 h-3.5" />
              Tendências
            </button>
          </div>
        </div>
      </div>

      {/* Aba de Tendências */}
      {internalTab === 'trends' && (
        <div className="space-y-6">
          <WellbeingTrends entries={recentPlanningEntries} />
          <PlanningHeatmap plannedDates={recentPlanningEntries.map(e => e.date)} />
          <WellbeingProductivityInsight recentPlanningEntries={recentPlanningEntries} reviews={reviews} />
        </div>
      )}

      {/* Banner de Focos da Semana (aba Diário) */}
      {internalTab === 'daily' && <WeeklyFocusBanner reviews={reviews} />}

      {/* Conteúdo da tab */}
      {internalTab === 'daily' ? (
        <div className="space-y-6">
          <DailyPlanningSection
            planning={planning}
            setPlanning={setPlanning}
            tasks={tasks}
            plans={plans}
            goals={goals}
          />
          {/* FASE 3.3 — Time Blocking: só aparece quando já existe planejamento */}
          {planning.mainFocus.trim() && (
            <DailyTimeBlockView
              planning={planning}
              tasks={tasks}
              onAddTimeSlot={(idx, time) => {
                setPlanning(prev => ({
                  ...prev,
                  priorities: prev.priorities.map((p, i) =>
                    i === idx ? { ...p, timeSlot: time } : p
                  ),
                }));
              }}
              onRemoveTimeSlot={(idx) => {
                setPlanning(prev => ({
                  ...prev,
                  priorities: prev.priorities.map((p, i) =>
                    i === idx ? { ...p, timeSlot: undefined } : p
                  ),
                }));
              }}
            />
          )}
        </div>
      ) : internalTab === 'plans' ? (
        <PlansSection
          plans={plans}
          setPlans={setPlans}
          goals={goals}
        />
      ) : null}
    </div>
  );
}