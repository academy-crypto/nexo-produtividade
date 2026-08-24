/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ActiveTab, Task, Goal, Habit, DailyPlanning, WeeklyReview, Plan, AISettings,
  Note, TaskTemplate, Attachment, ActivityLogEntry, AutomationRule, NotificationPreferences,
  CompositeReviewAction, Category, TaskStatus,
} from '../types';

import DashboardView from './DashboardView';
import TasksView from './TasksView';
import GoalsView from './GoalsView';
import HabitsView from './HabitsView';
import PlanningView from './PlanningView';
import ReviewView from './ReviewView';
import SettingsView from './SettingsView';
import CalendarView from './CalendarView';
import NotesView from './NotesView';
import KanbanView from './KanbanView';
import HistoryView from './HistoryView';
import AutomationView from './AutomationView';
import AIHubView from './AIHubView';
import AttachmentsView from './AttachmentsView';

interface AppRouterProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;

  // Domain data
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  goals: Goal[];
  setGoals: React.Dispatch<React.SetStateAction<Goal[]>>;
  habits: Habit[];
  setHabits: React.Dispatch<React.SetStateAction<Habit[]>>;
  planning: DailyPlanning;
  setPlanning: React.Dispatch<React.SetStateAction<DailyPlanning>>;
  reviews: WeeklyReview[];
  setReviews: React.Dispatch<React.SetStateAction<WeeklyReview[]>>;
  plans: Plan[];
  setPlans: React.Dispatch<React.SetStateAction<Plan[]>>;
  notes: Note[];
  setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
  taskTemplates: TaskTemplate[];
  setTaskTemplates: React.Dispatch<React.SetStateAction<TaskTemplate[]>>;
  attachments: Attachment[];
  setAttachments: React.Dispatch<React.SetStateAction<Attachment[]>>;
  activityLog: ActivityLogEntry[];
  activityLogLoading: boolean;
  automationRules: AutomationRule[];
  aiSettings: AISettings;
  setAiSettings: React.Dispatch<React.SetStateAction<AISettings>>;
  notificationPrefs: NotificationPreferences;
  recentPlanningEntries: { date: string; waterIntake: number; mood: DailyPlanning['mood'] }[];

  // Task selection & prefill
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
  prefillGoalId: string | null;
  setPrefillGoalId: (id: string | null) => void;

  // Calendar sync
  calendarLinks: Record<string, string>;
  calendarSyncErrors: Record<string, string>;
  retryCalendarSync: (task: { id: string; title: string; description?: string; dueDate: string }) => void;

  // App & User handlers
  userId?: string;
  userName: string;
  setUserName: (name: string) => void;
  userEmail: string;
  setUserEmail: (email: string) => void;
  handleLogout: () => void;

  // Actions
  toggleTaskStatus: (id: string, source?: 'user' | 'assistant') => void;
  updateTaskStatus: (taskId: string, newStatus: TaskStatus) => void;
  toggleHabitForDate: (habitId: string, dateStr: string) => void;
  handleCreateQuickTask: (title: string, priority: Task['priority'], category: Task['category']) => void;
  handleCreateGoalWithTasks: (goalDraft: any, taskDrafts: any[]) => void;
  handleSaveReviewDraft: (action: CompositeReviewAction) => void;
  handleQuickCreateTaskFromAI: (title: string, priority?: string, category?: string, dueDate?: string, goalId?: string) => void;
  handleCreateTaskForGoal: (goalId: string) => void;
  handleCreateTaskWithSource: (t: { title: string; priority: string; category: string; dueDate?: string; sourceNoteId: string }) => void;
  handleDeleteGoal: (goalId: string) => void;
  handleDeleteTask: (taskId: string) => void;
  handleDeleteNote: (noteId: string) => void;
  handleUploadAttachment: (file: File, linked: { taskId?: string; noteId?: string; goalId?: string }) => Promise<Attachment | undefined>;
  handleDeleteAttachment: (attachment: Attachment) => Promise<boolean>;
  handleLoadMoreHistory: () => void;
  handleCreateRule: (rule: any) => void;
  handleUpdateRule: (ruleId: string, updates: Partial<AutomationRule>) => void;
  handleToggleRule: (ruleId: string, enabled: boolean) => void;
  handleDeleteRule: (ruleId: string) => void;
  handleSaveNotificationPrefs: (updated: NotificationPreferences) => void;
  handleClearAllData: () => void;
  handleLoadExampleData: () => void;
  handleExportData: () => string;
  handleExportCSV: () => string;
  handleImportData: (jsonData: string) => boolean;
  recordActivity: (entityType: any, entityId: string, entityTitle: string, action: any, details?: string) => void;
  todayStr: string;
}

export default function AppRouter({
  activeTab,
  setActiveTab,
  tasks,
  setTasks,
  goals,
  setGoals,
  habits,
  setHabits,
  planning,
  setPlanning,
  reviews,
  setReviews,
  plans,
  setPlans,
  notes,
  setNotes,
  taskTemplates,
  setTaskTemplates,
  attachments,
  setAttachments,
  activityLog,
  activityLogLoading,
  automationRules,
  aiSettings,
  setAiSettings,
  notificationPrefs,
  recentPlanningEntries,
  selectedTaskId,
  setSelectedTaskId,
  prefillGoalId,
  setPrefillGoalId,
  calendarLinks,
  calendarSyncErrors,
  retryCalendarSync,
  userId,
  userName,
  setUserName,
  userEmail,
  setUserEmail,
  handleLogout,
  toggleTaskStatus,
  updateTaskStatus,
  toggleHabitForDate,
  handleCreateQuickTask,
  handleCreateGoalWithTasks,
  handleSaveReviewDraft,
  handleQuickCreateTaskFromAI,
  handleCreateTaskForGoal,
  handleCreateTaskWithSource,
  handleDeleteGoal,
  handleDeleteTask,
  handleDeleteNote,
  handleUploadAttachment,
  handleDeleteAttachment,
  handleLoadMoreHistory,
  handleCreateRule,
  handleUpdateRule,
  handleToggleRule,
  handleDeleteRule,
  handleSaveNotificationPrefs,
  handleClearAllData,
  handleLoadExampleData,
  handleExportData,
  handleExportCSV,
  handleImportData,
  recordActivity,
  todayStr,
}: AppRouterProps) {

  switch (activeTab) {
    case 'ai_hub':
      return (
        <AIHubView
          onCreateGoalWithTasks={handleCreateGoalWithTasks}
          onSaveReviewDraft={handleSaveReviewDraft}
          onQuickCreateTask={handleQuickCreateTaskFromAI}
          onNavigateTab={(tab) => setActiveTab(tab as ActiveTab)}
        />
      );
    case 'dashboard':
      return (
        <DashboardView
          tasks={tasks}
          goals={goals}
          habits={habits}
          notes={notes}
          plans={plans}
          attachments={attachments}
          planning={planning}
          setPlanning={setPlanning}
          reviews={reviews}
          setActiveTab={setActiveTab}
          toggleTaskStatus={toggleTaskStatus}
          toggleHabitForDate={toggleHabitForDate}
          onCreateQuickTask={handleCreateQuickTask}
          userId={userId}
          aiSettings={aiSettings}
          onRescheduleTask={(id, newDate) => {
            setTasks(prev => prev.map(t => t.id === id ? { ...t, dueDate: newDate } : t));
          }}
        />
      );
    case 'tasks':
      return (
        <TasksView
          tasks={tasks}
          setTasks={setTasks}
          goals={goals}
          plans={plans}
          taskTemplates={taskTemplates}
          setTaskTemplates={setTaskTemplates}
          selectedTaskId={selectedTaskId}
          setSelectedTaskId={setSelectedTaskId}
          notes={notes}
          setNotes={setNotes}
          attachments={attachments}
          onUploadAttachment={handleUploadAttachment}
          onDeleteAttachment={handleDeleteAttachment}
          onDeleteTask={handleDeleteTask}
          onDeleteNote={handleDeleteNote}
          onToggleTaskStatus={toggleTaskStatus}
          recordActivity={recordActivity}
          calendarLinks={calendarLinks}
          calendarSyncErrors={calendarSyncErrors}
          onRetryCalendarSync={retryCalendarSync}
          prefillGoalId={prefillGoalId}
          setPrefillGoalId={setPrefillGoalId}
        />
      );
    case 'kanban':
      return (
        <KanbanView
          tasks={tasks}
          goals={goals}
          onMoveTask={updateTaskStatus}
          onOpenTask={(taskId) => {
            setSelectedTaskId(taskId);
            setActiveTab('tasks');
          }}
          onDeleteTask={handleDeleteTask}
        />
      );
    case 'goals':
      return (
        <GoalsView
          goals={goals}
          setGoals={setGoals}
          notes={notes}
          setNotes={setNotes}
          tasks={tasks}
          plans={plans}
          setActiveTab={setActiveTab}
          onDeleteGoal={handleDeleteGoal}
          onDeleteNote={handleDeleteNote}
          attachments={attachments}
          onUploadAttachment={handleUploadAttachment}
          onDeleteAttachment={handleDeleteAttachment}
          onCreateTaskForGoal={handleCreateTaskForGoal}
        />
      );
    case 'habits':
      return (
        <HabitsView
          habits={habits}
          setHabits={setHabits}
          toggleHabitForDate={toggleHabitForDate}
          goals={goals}
        />
      );
    case 'planning':
      return (
        <PlanningView
          planning={planning}
          setPlanning={setPlanning}
          tasks={tasks}
          plans={plans}
          setPlans={setPlans}
          goals={goals}
          recentPlanningEntries={recentPlanningEntries}
          reviews={reviews}
          initialTab="daily"
        />
      );
    case 'calendar':
      return (
        <CalendarView
          tasks={tasks}
          setTasks={setTasks}
          toggleTaskStatus={toggleTaskStatus}
          onDeleteTask={handleDeleteTask}
          habits={habits}
          toggleHabitForDate={toggleHabitForDate}
          currentPlanning={planning}
          setCurrentPlanning={setPlanning}
        />
      );
    case 'review':
      return (
        <ReviewView
          reviews={reviews}
          setReviews={setReviews}
          tasks={tasks}
          setTasks={setTasks}
          goals={goals}
          habits={habits}
          recentPlanningEntries={recentPlanningEntries}
        />
      );
    case 'plans':
      return (
        <PlanningView
          planning={planning}
          setPlanning={setPlanning}
          tasks={tasks}
          plans={plans}
          setPlans={setPlans}
          goals={goals}
          initialTab="plans"
        />
      );
    case 'notes':
      return (
        <NotesView
          notes={notes}
          setNotes={setNotes}
          tasks={tasks}
          goals={goals}
          attachments={attachments}
          onUploadAttachment={handleUploadAttachment}
          onDeleteAttachment={handleDeleteAttachment}
          onDeleteNote={handleDeleteNote}
          onCreateTaskWithSource={handleCreateTaskWithSource}
          aiSettings={aiSettings}
          onCreateTaskViaAI={(t) => {
            const newTask: Task = {
              id: 't_ai_' + Math.random().toString(36).substr(2, 9),
              title: t.title,
              priority: t.priority as Task['priority'],
              status: 'todo',
              dueDate: t.dueDate || todayStr,
              category: t.category as Task['category'],
              createdAt: new Date().toISOString(),
            };
            setTasks(prev => [newTask, ...prev]);
            recordActivity('task', newTask.id, newTask.title, 'created', 'Extraída de nota por IA');
          }}
        />
      );
    case 'history':
      return (
        <HistoryView
          entries={activityLog}
          loading={activityLogLoading}
          onLoadMore={handleLoadMoreHistory}
          hasMore={activityLog.length >= 50}
        />
      );
    case 'automation':
      return (
        <AutomationView
          rules={automationRules}
          tasks={tasks}
          onCreateRule={handleCreateRule}
          onUpdateRule={handleUpdateRule}
          onToggleRule={handleToggleRule}
          onDeleteRule={handleDeleteRule}
        />
      );
    case 'settings':
      return (
        <SettingsView
          userName={userName}
          setUserName={setUserName}
          userEmail={userEmail}
          setUserEmail={setUserEmail}
          onClearAllData={handleClearAllData}
          onLoadExampleData={handleLoadExampleData}
          onExportData={handleExportData}
          onExportCSV={handleExportCSV}
          onImportData={handleImportData}
          aiSettings={aiSettings}
          setAiSettings={setAiSettings}
          notificationPrefs={notificationPrefs}
          onSaveNotificationPrefs={handleSaveNotificationPrefs}
          tasks={tasks}
          habits={habits}
          notes={notes}
          setActiveTab={setActiveTab}
          onLogout={handleLogout}
        />
      );
    case 'attachments':
      return (
        <AttachmentsView
          attachments={attachments}
          setAttachments={setAttachments}
          setActiveTab={setActiveTab}
        />
      );
    default:
      return null;
  }
}
