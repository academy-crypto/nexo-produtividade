/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import LandingView from './components/LandingView';
import AuthView from './components/AuthView';
import { AIChatProvider } from './components/AIChatProvider';
import AIAssistant from './components/AIAssistant';
import AppRouter from './components/AppRouter';
import ConfirmDialog from './components/ConfirmDialog';
import ToastUndo from './components/ToastUndo';
import QuickCaptureModal from './components/QuickCaptureModal';
import PrivacyPolicyPage from './components/PrivacyPolicyPage';
import TermsOfServicePage from './components/TermsOfServicePage';

import { ActiveTab, Attachment } from './types';
import { todayLocalStr } from './data/dateUtils';
import { prefs } from './data/repository';

import { useAppAuth } from './hooks/useAppAuth';
import { useAppData } from './hooks/useAppData';
import { useCalendarSync } from './hooks/useCalendarSync';
import { useAutomationEngine } from './hooks/useAutomationEngine';
import { useDataHandlers } from './hooks/useDataHandlers';
import { useAIHandlers } from './hooks/useAIHandlers';

export default function App() {
  const todayStr = todayLocalStr();

  // 1. Auth Hook
  const {
    currentPath,
    session,
    authLoading,
    authMode,
    enterApp,
    userName,
    setUserName,
    userEmail,
    setUserEmail,
    handleLogout,
    handleOfflineLogin,
  } = useAppAuth();

  // 2. Data Hook
  const {
    isDataLoaded,
    saveStatus,
    tasks, setTasks,
    goals, setGoals,
    habits, setHabits,
    planning, setPlanning,
    reviews, setReviews,
    plans, setPlans,
    notes, setNotes,
    taskTemplates, setTaskTemplates,
    attachments, setAttachments,
    automationRules, setAutomationRules,
    aiSettings, setAiSettings,
    notificationPrefs, setNotificationPrefs,
    recentPlanningEntries,
    activityLog, setActivityLog,
    activityLogLoading,
    recordActivity,
    handleLoadMoreHistory,
  } = useAppData({ session });

  // 3. App UI Local State
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => (prefs.getActiveTab<ActiveTab>() || 'dashboard'));
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [prefillGoalId, setPrefillGoalId] = useState<string | null>(null);

  const handleCreateTaskForGoal = (goalId: string) => {
    setPrefillGoalId(goalId);
    setActiveTab('tasks');
  };

  const [darkMode, setDarkMode] = useState<boolean>(() => prefs.getDarkMode());
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => prefs.getSidebarCollapsed());

  useEffect(() => {
    prefs.setActiveTab(activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    prefs.setDarkMode(darkMode);
  }, [darkMode]);

  useEffect(() => { prefs.setSidebarCollapsed(isSidebarCollapsed); }, [isSidebarCollapsed]);

  const [undoToast, setUndoToast] = useState<{ open: boolean; message: string; onUndo: () => void } | null>(null);

  const [attachmentConfirmState, setAttachmentConfirmState] = useState<{
    open: boolean;
    linked: Attachment[];
    resolve?: (wantsDelete: boolean) => void;
  }>({ open: false, linked: [] });

  const [showQuickCapture, setShowQuickCapture] = useState(false);
  // Painel flutuante NEXO controlado pelo App (para fechar quando outro modal abre)
  const [assistantOpen, setAssistantOpen] = useState(false);
  const openQuickCapture = () => {
    setAssistantOpen(false);
    setShowQuickCapture(true);
  };
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openQuickCapture();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // 4. Calendar Sync Hook
  const { calendarLinks, calendarSyncErrors, retryCalendarSync } = useCalendarSync({
    tasks,
    session,
    isDataLoaded,
  });

  // 5. Automation Engine Hook
  const {
    handleCreateRule,
    handleCreateAutomationRuleFromAI,
    handleToggleRule,
    handleUpdateRule,
    handleDeleteRule,
  } = useAutomationEngine({
    tasks,
    automationRules,
    activityLog,
    activityLogLoading,
    isDataLoaded,
    todayStr,
    session,
    setTasks,
    setAutomationRules,
    recordActivity,
  });

  // 6. Data Handlers Hook
  const {
    toggleTaskStatus,
    updateTaskStatus,
    toggleHabitForDate,
    handleCreateQuickTask,
    handleLoadExampleData,
    handleClearAllData,
    handleUploadAttachment,
    handleDeleteAttachment,
    handleDeleteGoal,
    handleDeleteTask,
    handleCreateTaskWithSource,
    handleDeleteNote,
    handleSaveNotificationPrefs,
    handleExportData,
    handleExportCSV,
    handleImportData,
  } = useDataHandlers({
    session,
    todayStr,
    tasks,
    setTasks,
    goals,
    setGoals,
    habits,
    setHabits,
    setPlanning,
    setReviews,
    setPlans,
    notes,
    setNotes,
    taskTemplates,
    setTaskTemplates,
    attachments,
    setAttachments,
    setActivityLog,
    setAutomationRules,
    setNotificationPrefs,
    recordActivity,
    setAttachmentConfirmState,
    setUndoToast,
    userName,
    userEmail,
  });

  // 7. AI Handlers Hook
  const {
    handleCreateGoalWithTasks,
    handleSaveReviewDraft,
    handleQuickCreateTaskFromAI,
    handleCompleteTaskFromAI,
    handleRescheduleTaskFromAI,
    handleLinkTaskToGoalFromAI,
    handleCreateHabitFromAI,
    handleCreateNoteFromAI,
    handleRescheduleBatchFromAI,
    handleCompleteBatchFromAI,
    handleRestoreTaskStatus,
  } = useAIHandlers({
    todayStr,
    tasks,
    setTasks,
    goals,
    setGoals,
    setHabits,
    setNotes,
    setReviews,
    setActiveTab,
    recordActivity,
    toggleTaskStatus,
  });

  // Páginas públicas (acessíveis sem autenticação)
  if (currentPath === '/privacy-policy' || currentPath === '/politica-privacidade') {
    return <PrivacyPolicyPage />;
  }
  if (currentPath === '/terms-of-service' || currentPath === '/termos-servico') {
    return <TermsOfServicePage />;
  }

  // Rota "/" sempre mostra a landing page pública
  if (currentPath === '/') {
    // Se o usuário já está autenticado, redireciona para o dashboard
    if (!authLoading && session) {
      window.history.replaceState({}, '', '/dashboard');
      window.location.pathname = '/dashboard';
      return <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-zinc-500">Redirecionando...</div>;
    }
    // Caso contrário, mostra a landing page
    return <LandingView onEnterApp={enterApp} />;
  }

  // Rota "/entrar" ou "/login" mostra a tela de autenticação
  if (currentPath === '/entrar' || currentPath === '/login') {
    // Se já está autenticado, redireciona para o dashboard
    if (!authLoading && session) {
      window.history.replaceState({}, '', '/dashboard');
      window.location.pathname = '/dashboard';
      return <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-zinc-500">Redirecionando...</div>;
    }
    // Mostra a tela de login
    if (authLoading) {
      return <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-zinc-500">Carregando...</div>;
    }
    return <AuthView initialMode={authMode} onOfflineLogin={handleOfflineLogin} />;
  }

  // Todas as outras rotas requerem autenticação
  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-zinc-500">Carregando...</div>;
  }

  if (!session) {
    // Redireciona para a tela de login se não estiver autenticado
    window.history.replaceState({}, '', '/entrar');
    window.location.pathname = '/entrar';
    return <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-zinc-500">Redirecionando...</div>;
  }

  return (
    <AIChatProvider
      tasks={tasks}
      goals={goals}
      habits={habits}
      notes={notes}
      plans={plans}
      attachments={attachments}
      taskTemplates={taskTemplates}
      planning={planning ? [planning] : []}
      reviews={reviews}
      activityLog={activityLog}
      aiSettings={aiSettings}
      onUpdateAiSettings={setAiSettings}
      userId={session?.user?.id}
      userName={userName}
      activeTab={activeTab}
      onCompleteTask={handleCompleteTaskFromAI}
      onRescheduleTask={handleRescheduleTaskFromAI}
      onLinkTaskToGoal={handleLinkTaskToGoalFromAI}
      onRescheduleBatch={handleRescheduleBatchFromAI}
      onCompleteBatch={handleCompleteBatchFromAI}
      onCreateHabit={handleCreateHabitFromAI}
      onCreateNote={handleCreateNoteFromAI}
      onRestoreTaskStatus={handleRestoreTaskStatus}
      onCreateAutomationRule={handleCreateAutomationRuleFromAI}
    >
      <div id="app-root-container" className="flex h-screen bg-[#F8F9FA] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans antialiased">
        {/* Sidebar */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          userName={userName}
          isOpen={isSidebarOpen}
          setIsOpen={setIsSidebarOpen}
          tasks={tasks}
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
          onLogout={handleLogout}
        />

        {/* Main Viewport */}
        <div id="main-viewport" className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
          <Header
            darkMode={darkMode}
            setDarkMode={setDarkMode}
            onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)}
            tasks={tasks}
            goals={goals}
            habits={habits}
            notes={notes}
            plans={plans}
            attachments={attachments}
            taskTemplates={taskTemplates}
            setActiveTab={setActiveTab}
            setSelectedTaskId={setSelectedTaskId}
            saveStatus={saveStatus}
            onOpenQuickCapture={openQuickCapture}
          />

          <main id="view-scroller" className={`flex-1 ${activeTab === 'ai_hub' ? 'overflow-hidden p-0' : 'overflow-y-auto px-4 py-6 md:px-8 md:py-8'}`}>
            <div className={`h-full ${activeTab === 'ai_hub' ? 'w-full' : 'max-w-7xl mx-auto'}`}>
              <AppRouter
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                tasks={tasks}
                setTasks={setTasks}
                goals={goals}
                setGoals={setGoals}
                habits={habits}
                setHabits={setHabits}
                planning={planning}
                setPlanning={setPlanning}
                reviews={reviews}
                setReviews={setReviews}
                plans={plans}
                setPlans={setPlans}
                notes={notes}
                setNotes={setNotes}
                taskTemplates={taskTemplates}
                setTaskTemplates={setTaskTemplates}
                attachments={attachments}
                setAttachments={setAttachments}
                activityLog={activityLog}
                activityLogLoading={activityLogLoading}
                automationRules={automationRules}
                aiSettings={aiSettings}
                setAiSettings={setAiSettings}
                notificationPrefs={notificationPrefs}
                recentPlanningEntries={recentPlanningEntries}
                selectedTaskId={selectedTaskId}
                setSelectedTaskId={setSelectedTaskId}
                prefillGoalId={prefillGoalId}
                setPrefillGoalId={setPrefillGoalId}
                calendarLinks={calendarLinks}
                calendarSyncErrors={calendarSyncErrors}
                retryCalendarSync={retryCalendarSync}
                userId={session?.user?.id}
                userName={userName}
                setUserName={setUserName}
                userEmail={userEmail}
                setUserEmail={setUserEmail}
                handleLogout={handleLogout}
                toggleTaskStatus={toggleTaskStatus}
                updateTaskStatus={updateTaskStatus}
                toggleHabitForDate={toggleHabitForDate}
                handleCreateQuickTask={handleCreateQuickTask}
                handleCreateGoalWithTasks={handleCreateGoalWithTasks}
                handleSaveReviewDraft={handleSaveReviewDraft}
                handleQuickCreateTaskFromAI={handleQuickCreateTaskFromAI}
                handleCreateTaskForGoal={handleCreateTaskForGoal}
                handleCreateTaskWithSource={handleCreateTaskWithSource}
                handleDeleteGoal={handleDeleteGoal}
                handleDeleteTask={handleDeleteTask}
                handleDeleteNote={handleDeleteNote}
                handleUploadAttachment={handleUploadAttachment}
                handleDeleteAttachment={handleDeleteAttachment}
                handleLoadMoreHistory={handleLoadMoreHistory}
                handleCreateRule={handleCreateRule}
                handleUpdateRule={handleUpdateRule}
                handleToggleRule={handleToggleRule}
                handleDeleteRule={handleDeleteRule}
                handleSaveNotificationPrefs={handleSaveNotificationPrefs}
                handleClearAllData={handleClearAllData}
                handleLoadExampleData={handleLoadExampleData}
                handleExportData={handleExportData}
                handleExportCSV={handleExportCSV}
                handleImportData={handleImportData}
                recordActivity={recordActivity}
                todayStr={todayStr}
              />
            </div>
          </main>
        </div>

        {/* AIAssistant Modal Flutuante */}
        {activeTab !== 'ai_hub' && (
          <AIAssistant
            open={assistantOpen}
            onOpenChange={setAssistantOpen}
            onNavigateTab={setActiveTab}
            onQuickCreateTask={handleQuickCreateTaskFromAI}
            onSaveReview={handleSaveReviewDraft}
          />
        )}

        {/* Modal de confirmação de anexos */}
        <ConfirmDialog
          open={attachmentConfirmState.open}
          title="Anexos Vinculados"
          message={`Esta entidade tem ${attachmentConfirmState.linked.length} anexo(s) vinculado(s). Deseja apagar o(s) anexo(s) definitivamente do armazenamento?`}
          confirmLabel="Apagar Anexo(s)"
          cancelLabel="Apenas Desvincular"
          variant="danger"
          onConfirm={() => {
            attachmentConfirmState.resolve?.(true);
            setAttachmentConfirmState({ open: false, linked: [] });
          }}
          onCancel={() => {
            attachmentConfirmState.resolve?.(false);
            setAttachmentConfirmState({ open: false, linked: [] });
          }}
        />

        {/* Captura rápida */}
        <QuickCaptureModal
          open={showQuickCapture}
          onClose={() => setShowQuickCapture(false)}
          onSubmit={(title, priority, category) => {
            handleCreateQuickTask(title, priority, category);
            setShowQuickCapture(false);
          }}
        />

        {/* Toast Desfazer */}
        {undoToast && undoToast.open && (
          <ToastUndo
            message={undoToast.message}
            onUndo={undoToast.onUndo}
            onClose={() => setUndoToast(null)}
          />
        )}
      </div>
    </AIChatProvider>
  );
}