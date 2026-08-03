/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback } from 'react';
import { Task, Goal, Habit, CompositeReviewAction, AISkill } from '../types';
import { todayLocalStr } from '../data/dateUtils';

interface UseSkillExecutorOptions {
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  selectedSkill: AISkill | null;
  onLaunchSkillPrompt: (text: string) => void;
  onQuickCreateTask?: (title: string, priority?: string, category?: string, dueDate?: string, goalId?: string) => void;
  onSaveReviewDraft?: (action: CompositeReviewAction) => void;
  onCreateGoalWithTasks?: (goal: any, tasks: any[]) => void;
  onSuccess: (msg: string) => void;
}

export function useSkillExecutor({
  tasks,
  selectedSkill,
  onLaunchSkillPrompt,
  onQuickCreateTask,
  onSaveReviewDraft,
  onCreateGoalWithTasks,
  onSuccess,
}: UseSkillExecutorOptions) {
  const today = todayLocalStr();

  /** Executa a revisão semanal — salva o rascunho no sistema */
  const executeWeeklyReview = useCallback(() => {
    if (!onSaveReviewDraft) return;
    onSaveReviewDraft({
      type: 'save_weekly_review',
      weekStartDate: new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0],
      weekEndDate: today,
      lessonsLearned: 'Semana focada em organização de tarefas e acompanhamento de metas.',
      wellbeingScore: 8,
      focusNextWeek: [
        { text: 'Concluir tarefas de alta prioridade' },
        { text: 'Revisar progresso das metas mensais' },
      ],
    });
    onSuccess('Revisão Semanal salva com sucesso no sistema!');
  }, [onSaveReviewDraft, today, onSuccess]);

  /** Cria uma meta guiada com tarefas associadas */
  const executeGuidedGoal = useCallback((goalTitle: string, goalCategory: string) => {
    if (!goalTitle.trim()) {
      onLaunchSkillPrompt(`Quero criar uma meta guiada com o título: Nova Meta`);
      return;
    }
    if (onCreateGoalWithTasks) {
      onCreateGoalWithTasks(
        {
          title: goalTitle.trim(),
          category: goalCategory,
          timeFrame: 'quarterly',
          targetDate: new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0],
          milestones: ['Definir escopo do projeto', 'Executar fase inicial', 'Validar resultados'],
        },
        [
          { title: `Iniciar ${goalTitle.trim()}`, priority: 'high', category: goalCategory, dueDate: today },
          { title: `Revisão de marcos de ${goalTitle.trim()}`, priority: 'medium', category: goalCategory, dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0] },
        ]
      );
      onSuccess(`Meta "${goalTitle.trim()}" e tarefas criadas no workspace!`);
    } else {
      onLaunchSkillPrompt(`Quero criar uma meta guiada com o título: ${goalTitle}`);
    }
  }, [onCreateGoalWithTasks, onLaunchSkillPrompt, today, onSuccess]);

  /** Executa a detecção de padrões e cria tarefa de ajuste se houver atrasos */
  const executePatternDetection = useCallback(() => {
    const overdueTasks = tasks.filter((t) => t.status !== 'completed' && t.dueDate && t.dueDate < today);
    if (overdueTasks.length > 0 && onQuickCreateTask) {
      onQuickCreateTask('Reorganizar tarefas atrasadas identificadas no diagnóstico', 'high', 'Trabalho');
      onSuccess(`Diagnóstico concluído! Tarefa de ajuste criada para ${overdueTasks.length} itens atrasados.`);
    } else {
      onSuccess('Nenhum gargalo crítico detectado. Workspace está em dia!');
    }
  }, [tasks, today, onQuickCreateTask, onSuccess]);

  /** Executa uma skill genérica/personalizada via prompt no chat */
  const executeGenericSkill = useCallback(() => {
    if (!selectedSkill) return;
    const promptText = selectedSkill.systemPrompt || `Executar skill ${selectedSkill.name}: ${selectedSkill.description}`;
    onLaunchSkillPrompt(promptText);
  }, [selectedSkill, onLaunchSkillPrompt]);

  /** Cria tarefa de foco diário */
  const executeDailyPlanner = useCallback(() => {
    if (onQuickCreateTask) {
      onQuickCreateTask('Foco Principal do Dia — Definido via IA', 'high', 'Trabalho');
      onSuccess('Tarefa de Foco Diário criada com sucesso!');
    }
  }, [onQuickCreateTask, onSuccess]);

  return {
    executeWeeklyReview,
    executeGuidedGoal,
    executePatternDetection,
    executeGenericSkill,
    executeDailyPlanner,
  };
}
