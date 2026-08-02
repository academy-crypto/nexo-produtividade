/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Category, Priority, TimeFrame, CompositeReviewAction } from '../types';
import { useAIChatContext } from './AIChatProvider';
import AssistantWorkspacePage from './AssistantWorkspacePage';

interface OnboardingGoalDraft {
  title: string;
  category: Category;
  timeFrame: TimeFrame;
  targetDate: string;
  milestones?: string[];
}

interface OnboardingTaskDraft {
  title: string;
  priority: Priority;
  category: Category;
  dueDate: string;
}

interface AIHubViewProps {
  onCreateGoalWithTasks: (goal: OnboardingGoalDraft, tasks: OnboardingTaskDraft[]) => void;
  onSaveReviewDraft: (action: CompositeReviewAction) => void;
  onQuickCreateTask?: (title: string, priority?: string, category?: string) => void;
  onNavigateTab?: (tab: string) => void;
}

export default function AIHubView({
  onCreateGoalWithTasks,
  onSaveReviewDraft,
  onQuickCreateTask,
  onNavigateTab,
}: AIHubViewProps) {
  const { aiSettings, onUpdateAiSettings, userId, goals } = useAIChatContext();

  return (
    <div className="h-[calc(100vh-5rem)] w-full flex flex-col -m-4 md:-m-8">
      <AssistantWorkspacePage
        userId={userId}
        aiSettings={aiSettings}
        onUpdateAiSettings={onUpdateAiSettings || (() => {})}
        goals={goals}
        onQuickCreateTask={onQuickCreateTask}
        onSaveReviewDraft={onSaveReviewDraft}
        onNavigateTab={onNavigateTab}
      />
    </div>
  );
}
