/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AISkill, Task, Goal, Habit, CompositeReviewAction } from '../types';
import { useCustomSkills } from '../hooks/useCustomSkills';
import { useSkillExecutor } from '../hooks/useSkillExecutor';
import CreateSkillModal from './CreateSkillModal';
import WeeklyReviewWorkflow from './skills/WeeklyReviewWorkflow';
import GuidedGoalWorkflow from './skills/GuidedGoalWorkflow';
import PatternDetectionWorkflow from './skills/PatternDetectionWorkflow';
import { getSkillIcon } from './skills/SkillIcon';
import { todayLocalStr } from '../data/dateUtils';
import {
  Compass,
  ArrowRight,
  Plus,
  Play,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';

interface AssistantSkillLauncherProps {
  onLaunchSkillPrompt: (promptText: string) => void;
  tasks?: Task[];
  goals?: Goal[];
  habits?: Habit[];
  onQuickCreateTask?: (title: string, priority?: string, category?: string, dueDate?: string, goalId?: string) => void;
  onSaveReviewDraft?: (action: CompositeReviewAction) => void;
  onCreateGoalWithTasks?: (goal: any, tasks: any[]) => void;
}

export default function AssistantSkillLauncher({
  onLaunchSkillPrompt,
  tasks = [],
  goals = [],
  habits = [],
  onQuickCreateTask,
  onSaveReviewDraft,
  onCreateGoalWithTasks,
}: AssistantSkillLauncherProps) {
  const { allSkills, addCustomSkill } = useCustomSkills();
  const [selectedSkill, setSelectedSkill] = useState<AISkill | null>(null);
  const [executedSuccess, setExecutedSuccess] = useState<string | null>(null);
  const [isCreatingSkill, setIsCreatingSkill] = useState(false);

  const today = todayLocalStr();

  const { executeWeeklyReview, executeGuidedGoal, executePatternDetection, executeGenericSkill } =
    useSkillExecutor({
      tasks,
      goals,
      habits,
      selectedSkill,
      onLaunchSkillPrompt,
      onQuickCreateTask,
      onSaveReviewDraft,
      onCreateGoalWithTasks,
      onSuccess: setExecutedSuccess,
    });

  const handleCreateCustomSkill = (skillData: {
    name: string;
    description: string;
    systemPrompt: string;
    defaultContextScope: string;
  }) => {
    const created = addCustomSkill(skillData);
    setExecutedSuccess(`Skill "${created.name}" criada com sucesso!`);
  };

  const handleBack = () => {
    setSelectedSkill(null);
    setExecutedSuccess(null);
  };

  return (
    <div className="flex-1 p-6 md:p-8 bg-zinc-50 dark:bg-[#111317] text-zinc-900 dark:text-[#e2e2e8] overflow-y-auto custom-scrollbar select-none">
      <div className="max-w-4xl mx-auto">

        {/* ── Skill Execution View ── */}
        {selectedSkill ? (
          <div className="space-y-6">
            <button
              onClick={handleBack}
              className="text-xs text-zinc-600 dark:text-[#8c90a0] hover:text-zinc-900 dark:hover:text-[#e2e2e8] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para Galeria de Skills
            </button>

            {/* Skill Header */}
            <div className="bg-white dark:bg-[#1e2024] border border-zinc-200 dark:border-[#282a2e] rounded-2xl p-6 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-zinc-100 dark:bg-[#282a2e] border border-zinc-200 dark:border-[#424754]/40 flex items-center justify-center flex-shrink-0">
                {getSkillIcon(selectedSkill.icon, 'w-6 h-6')}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-xl font-bold text-zinc-900 dark:text-[#e2e2e8]">{selectedSkill.name}</h2>
                  <span className="text-[10px] font-bold bg-purple-100 dark:bg-[#5417be]/40 text-purple-700 dark:text-[#d0bcff] border border-purple-200 dark:border-[#5417be]/40 px-2 py-0.5 rounded uppercase">
                    Funcionalidade Ativa
                  </span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-[#8c90a0] leading-relaxed">{selectedSkill.description}</p>
              </div>
            </div>

            {/* Success feedback */}
            {executedSuccess && (
              <div className="p-4 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{executedSuccess}</span>
              </div>
            )}

            {/* Workflow por slug */}
            {selectedSkill.slug === 'weekly-review' && (
              <WeeklyReviewWorkflow
                tasks={tasks}
                goals={goals}
                habits={habits}
                today={today}
                onSaveReviewDraft={executeWeeklyReview}
                onLaunchSkillPrompt={onLaunchSkillPrompt}
              />
            )}

            {selectedSkill.slug === 'guided-goal' && (
              <GuidedGoalWorkflow
                onCreateGoal={executeGuidedGoal}
                onLaunchSkillPrompt={onLaunchSkillPrompt}
              />
            )}

            {selectedSkill.slug === 'pattern-detection' && (
              <PatternDetectionWorkflow
                tasks={tasks}
                habits={habits}
                today={today}
                onExecute={executePatternDetection}
              />
            )}

            {/* Fallback para skills personalizadas */}
            {!['weekly-review', 'guided-goal', 'pattern-detection'].includes(selectedSkill.slug) && (
              <div className="bg-white dark:bg-[#1e2024] border border-zinc-200 dark:border-[#282a2e] rounded-2xl p-6 space-y-4">
                <div className="p-4 bg-zinc-50 dark:bg-[#111317] border border-zinc-200 dark:border-[#282a2e] rounded-xl text-xs space-y-2">
                  <span className="font-semibold text-blue-600 dark:text-[#afc6ff] block">Instruções do Skill:</span>
                  <pre className="text-[11px] text-zinc-700 dark:text-[#c2c6d7] font-mono whitespace-pre-wrap leading-relaxed">
                    {selectedSkill.systemPrompt}
                  </pre>
                </div>
                <button
                  onClick={executeGenericSkill}
                  className="w-full bg-blue-600 dark:bg-[#528dff] hover:bg-blue-700 dark:hover:bg-[#6ba3ff] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Executar Skill com o Assistente
                </button>
              </div>
            )}
          </div>

        ) : (
          /* ── Catálogo Principal ── */
          <div>
            <div className="flex items-start justify-between gap-4 mb-8">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-[#5417be]/20 border border-purple-200 dark:border-[#5417be]/30 flex items-center justify-center flex-shrink-0">
                  <Compass className="w-5 h-5 text-purple-600 dark:text-[#d0bcff]" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <h2 className="text-xl font-bold text-zinc-900 dark:text-[#e2e2e8]">Galeria de Skills da IA</h2>
                    <span className="text-[10px] font-bold bg-purple-100 dark:bg-[#5417be]/40 text-purple-700 dark:text-[#d0bcff] border border-purple-200 dark:border-[#5417be]/40 px-2 py-0.5 rounded uppercase">
                      Padrão TDD
                    </span>
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-[#8c90a0]">
                    Skills especializadas com instruções e contexto controlado para o assistente.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsCreatingSkill(true)}
                className="bg-white hover:bg-zinc-100 dark:bg-white dark:hover:bg-zinc-100 text-zinc-900 text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer flex-shrink-0"
              >
                <Plus className="w-4 h-4" />
                Criar Nova Skill
              </button>
            </div>

            {executedSuccess && (
              <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{executedSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allSkills.map((skill) => (
                <div
                  key={skill.id}
                  onClick={() => setSelectedSkill(skill)}
                  className="bg-white dark:bg-[#1e2024] border border-zinc-200 dark:border-[#282a2e] hover:border-zinc-300 dark:hover:border-[#424754] rounded-2xl p-5 flex flex-col justify-between transition-all group cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-[#282a2e] border border-zinc-200 dark:border-[#424754]/40 flex items-center justify-center flex-shrink-0 group-hover:border-blue-300 dark:group-hover:border-[#afc6ff]/30 transition-colors">
                        {getSkillIcon(skill.icon)}
                      </div>
                      <ArrowRight className="w-4 h-4 text-zinc-400 dark:text-[#8c90a0] group-hover:text-blue-600 dark:group-hover:text-[#afc6ff] group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#e2e2e8] group-hover:text-blue-600 dark:group-hover:text-[#afc6ff] transition-colors mb-1">
                      {skill.name}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-[#8c90a0] leading-relaxed line-clamp-2">{skill.description}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-zinc-200 dark:border-[#282a2e] flex items-center justify-between">
                    <span className="text-[11px] font-medium text-blue-600 dark:text-[#afc6ff] group-hover:underline">
                      Abrir Skill →
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-400/10 border border-emerald-200 dark:border-emerald-400/20 px-2 py-0.5 rounded-full">
                      {skill.id.startsWith('custom_') ? 'Personalizada' : 'Nativa'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <CreateSkillModal
        open={isCreatingSkill}
        onClose={() => setIsCreatingSkill(false)}
        onCreateSkill={handleCreateCustomSkill}
      />
    </div>
  );
}
