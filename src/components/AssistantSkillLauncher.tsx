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
    <div className="flex-1 p-6 md:p-8 bg-surface-sunken text-ink-strong overflow-y-auto custom-scrollbar select-none">
      <div className="max-w-4xl mx-auto">

        {/* ── Skill Execution View ── */}
        {selectedSkill ? (
          <div className="space-y-6">
            <button
              onClick={handleBack}
              className="text-xs text-ink-muted hover-text-ink-strong flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para Galeria de Skills
            </button>

            {/* Skill Header */}
            <div className="bg-surface border border-default rounded-2xl p-6 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-surface-sunken border border-default flex items-center justify-center flex-shrink-0">
                {getSkillIcon(selectedSkill.icon, 'w-6 h-6')}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-xl font-bold text-ink-strong">{selectedSkill.name}</h2>
                  <span className="badge badge-primary uppercase">
                    Funcionalidade Ativa
                  </span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">{selectedSkill.description}</p>
              </div>
            </div>

            {/* Success feedback */}
            {executedSuccess && (
              <div className="p-4 bg-success-soft border border-[color:var(--color-success)]/30 rounded-2xl text-xs text-success flex items-center gap-2">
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
              <div className="bg-surface border border-default rounded-2xl p-6 space-y-4">
                <div className="p-4 bg-surface-sunken border border-default rounded-xl text-xs space-y-2">
                  <span className="font-semibold text-info block">Instruções do Skill:</span>
                  <pre className="text-micro text-ink font-mono whitespace-pre-wrap leading-relaxed">
                    {selectedSkill.systemPrompt}
                  </pre>
                </div>
                <button
                  onClick={executeGenericSkill}
                  className="w-full bg-info-soft hover:bg-[var(--color-info-soft)] text-info text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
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
                <div className="w-10 h-10 rounded-xl bg-primary-soft border border-[color:var(--color-primary)]/30 flex items-center justify-center flex-shrink-0">
                  <Compass className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <h2 className="text-xl font-bold text-ink-strong">Galeria de Skills da IA</h2>
                    <span className="badge badge-primary uppercase">
                      Padrão TDD
                    </span>
                  </div>
                  <p className="text-sm text-ink-muted">
                    Skills especializadas com instruções e contexto controlado para o assistente.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsCreatingSkill(true)}
                className="bg-surface hover-bg-sunken text-ink-strong text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer flex-shrink-0"
              >
                <Plus className="w-4 h-4" />
                Criar Nova Skill
              </button>
            </div>

            {executedSuccess && (
              <div className="mb-6 p-4 bg-success-soft border border-[color:var(--color-success)]/30 rounded-2xl text-xs text-success flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{executedSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allSkills.map((skill) => (
                <div
                  key={skill.id}
                  onClick={() => setSelectedSkill(skill)}
                  className="bg-surface border border-default hover-border-strong rounded-2xl p-5 flex flex-col justify-between transition-all group cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-surface-sunken border border-default flex items-center justify-center flex-shrink-0 group-hover:border-[color:var(--color-info)]/30 transition-colors">
                        {getSkillIcon(skill.icon)}
                      </div>
                      <ArrowRight className="w-4 h-4 text-ink-soft group-hover:text-[color:var(--color-info-ink)] group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <h3 className="text-sm font-semibold text-ink-strong group-hover:text-[color:var(--color-info-ink)] transition-colors mb-1">
                      {skill.name}
                    </h3>
                    <p className="text-xs text-ink-muted leading-relaxed line-clamp-2">{skill.description}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-default flex items-center justify-between">
                    <span className="text-micro font-medium text-info group-hover:underline">
                      Abrir Skill →
                    </span>
                    <span className="badge badge-success">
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
