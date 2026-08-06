/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AISession, ChatMessage, CompositeReviewAction, Goal, AISettings, AIAgent, AISkill, ConfirmableAIAction } from '../types';
import { logAIActivity } from '../data/repository';
import AssistantSidebar from './AssistantSidebar';
import AssistantHome from './AssistantHome';
import AssistantChatView from './AssistantChatView';
import AssistantSkillLauncher from './AssistantSkillLauncher';
import AssistantAgentView from './AssistantAgentView';
import AssistantConnectionsView from './AssistantConnectionsView';
import AssistantActivityView from './AssistantActivityView';
import ActionReviewDrawer from './ActionReviewDrawer';
import { useAISessionManager } from '../hooks/useAISessionManager';
import { useCustomSkills } from '../hooks/useCustomSkills';

interface AssistantWorkspacePageProps {
  userId?: string;
  aiSettings: AISettings;
  onUpdateAiSettings: (settings: AISettings) => void;
  goals?: Goal[];
  onQuickCreateTask?: (title: string, priority?: string, category?: string, dueDate?: string, goalId?: string) => void;
  onSaveReviewDraft?: (action: CompositeReviewAction) => void;
  onNavigateTab?: (tab: string) => void;
}

type ChatMode = 'idle' | 'chatting';

export default function AssistantWorkspacePage({
  userId = 'offline-dev-admin',
  aiSettings,
  onUpdateAiSettings,
  goals = [],
  onQuickCreateTask,
  onSaveReviewDraft,
  onNavigateTab,
}: AssistantWorkspacePageProps) {
  const [activeSection, setActiveSection] = useState<string>('home');
  const [chatMode, setChatMode] = useState<ChatMode>('idle');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Ação pendente para o ActionReviewDrawer
  const [pendingReviewAction, setPendingReviewAction] = useState<ConfirmableAIAction | null>(null);
  const [pendingReviewMsg, setPendingReviewMsg] = useState<ChatMessage | null>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  // Hook centralizado para gestão de skills personalizadas (localStorage)
  const { allSkills } = useCustomSkills();

  // Hook centralizado para ciclo de vida de sessões e histórico no BD
  const {
    sessions,
    currentSessionId,
    messages,
    agents,
    isLoading,
    streamingMessageId,
    chatContext,
    handleNewChat,
    handleSelectSession: selectSession,
    handleDeleteSession: deleteSession,
    handleRenameSession,
    startSessionFromPrompt,
    startSessionFromSkill,
    startSessionFromAgent,
    handleCreateAgent,
    handleDeleteAgent,
  } = useAISessionManager(userId, aiSettings);

  // Handlers para ações e roteamento interno
  const onNewChatClick = () => {
    handleNewChat();
    setChatMode('idle');
    setActiveSection('home');
  };

  const onSelectSessionClick = (sessionId: string) => {
    selectSession(sessionId);
    setChatMode('chatting');
    setActiveSection('home');
  };

  const onDeleteSessionClick = async (sessionId: string, e?: React.MouseEvent) => {
    await deleteSession(sessionId, e);
    if (currentSessionId === sessionId) {
      onNewChatClick();
    }
  };

  const onSendPromptFromHomeClick = async (promptText: string, attachedSkill?: AISkill) => {
    setChatMode('chatting');
    await startSessionFromPrompt(promptText, attachedSkill);
  };

  const onLaunchSkillClick = async (skill: AISkill) => {
    setActiveSection('home');
    setChatMode('chatting');
    await startSessionFromSkill(skill);
  };

  const onRunAgentClick = async (agent: AIAgent) => {
    setActiveSection('home');
    setChatMode('chatting');
    await startSessionFromAgent(agent);
  };

  const onCreateAgentClick = async (agentData: Partial<AIAgent>) => {
    await handleCreateAgent(agentData);
    setActiveSection('all_agents');
  };

  // IA-01 Fix: Guarda a mensagem da ação para ser confirmada e executada de fato no BD!
  const handleConfirmAction = (msg: ChatMessage) => {
    if (msg.confirmableAction) {
      setPendingReviewAction(msg.confirmableAction);
      setPendingReviewMsg(msg);
      setIsReviewOpen(true);
    }
  };

  // IA-01 Fix: Executa a mutação REAL no banco de dados via chatContext.handleConfirmAction
  const handleExecutePendingReview = () => {
    if (!pendingReviewAction) return;

    if (pendingReviewMsg) {
      chatContext.handleConfirmAction(pendingReviewMsg);
    }

    logAIActivity(userId, {
      activityType: 'action_executed',
      title: `Ação executada da IA: ${pendingReviewAction.type}`,
      details: JSON.stringify(pendingReviewAction),
      provider: aiSettings.provider,
    });

    setPendingReviewAction(null);
    setPendingReviewMsg(null);
    setIsReviewOpen(false);
  };

  // --------------------------------------------------------------------------
  // renderMainView — decisão de renderização da visualização principal
  // --------------------------------------------------------------------------
  const renderMainView = () => {
    if (chatMode === 'chatting' && currentSessionId) {
      const activeSession = sessions.find((s) => s.id === currentSessionId) || {
        id: currentSessionId,
        userId,
        title: 'Conversa Ativa',
        mode: 'ask' as const,
        lastMessageAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };

      return (
        <AssistantChatView
          session={activeSession}
          messages={messages}
          isLoading={isLoading}
          streamingMessageId={streamingMessageId}
          confirmedActionIds={chatContext.confirmedActionIds}
          onSendMessage={(text, skillSystemPrompt) => chatContext.sendMessage(text, undefined, {
            historyOverride: messages,
            persistToThread: false,
            skillSystemPrompt,
          })}
          onQuickCreateTask={onQuickCreateTask}
          onSaveReview={onSaveReviewDraft}
          onConfirmAction={handleConfirmAction}
          goals={goals}
          aiSettings={aiSettings}
          onUpdateAiSettings={onUpdateAiSettings}
          onRenameSession={handleRenameSession}
          onDeleteSession={(id) => onDeleteSessionClick(id)}
          availableSkills={allSkills}
        />
      );
    }

    switch (activeSection) {
      case 'skills':
        return (
          <AssistantSkillLauncher
            onLaunchSkillPrompt={(prompt) => onSendPromptFromHomeClick(prompt)}
            tasks={chatContext.tasks}
            goals={chatContext.goals}
            habits={chatContext.habits}
            onQuickCreateTask={onQuickCreateTask}
            onSaveReviewDraft={onSaveReviewDraft}
          />
        );

      case 'connections':
        return (
          <AssistantConnectionsView
            aiSettings={aiSettings}
            onUpdateAiSettings={onUpdateAiSettings}
          />
        );

      case 'activity':
        return <AssistantActivityView />;

      case 'all_agents':
      case 'my_agents':
      case 'create_agent':
        return (
          <AssistantAgentView
            agents={agents}
            activeFilter={activeSection as 'all_agents' | 'my_agents' | 'create_agent'}
            onRunAgent={onRunAgentClick}
            onCreateAgent={onCreateAgentClick}
            onDeleteAgent={handleDeleteAgent}
          />
        );

      case 'home':
      default:
        return (
          <AssistantHome
            onSendPrompt={(prompt, skill) => onSendPromptFromHomeClick(prompt, skill)}
            aiSettings={aiSettings}
            onUpdateAiSettings={onUpdateAiSettings}
            onOpenSkills={() => setActiveSection('skills')}
            onSelectAgentTab={() => setActiveSection('all_agents')}
            availableSkills={allSkills}
          />
        );
    }
  };

  return (
    <div className="flex h-full w-full bg-zinc-50 dark:bg-[#111317] overflow-hidden">
      {/* Sidebar Secundária da IA */}
      <AssistantSidebar
        activeSection={activeSection}
        setActiveSection={(sec) => {
          setActiveSection(sec);
          if (sec !== 'home') {
            setChatMode('idle');
          }
        }}
        sessions={sessions}
        currentSessionId={chatMode === 'chatting' ? currentSessionId : null}
        onSelectSession={onSelectSessionClick}
        onNewChat={onNewChatClick}
        onDeleteSession={(id, e) => onDeleteSessionClick(id, e)}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Área Central de Conteúdo */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Mobile toggle bar — visível apenas em telas pequenas */}
        <div className="flex items-center gap-3 px-4 py-2 bg-zinc-100 dark:bg-[#16161a] border-b border-zinc-200 dark:border-[#2a2a2a] md:hidden flex-shrink-0">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="flex items-center gap-2 text-zinc-700 dark:text-[#c2c6d7] hover:text-zinc-900 dark:hover:text-[#e2e2e8] transition-colors min-h-[44px] min-w-[44px] justify-center"
            aria-label="Abrir menu IA"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="text-sm font-semibold text-zinc-900 dark:text-[#e2e2e8] tracking-tight">IA</span>
          <span className="text-xs text-zinc-600 dark:text-[#8c90a0] ml-auto capitalize">
            {activeSection === 'home' ? 'Assistente' : activeSection.replace('_', ' ')}
          </span>
        </div>
        {renderMainView()}
      </div>

      {/* Drawer de Revisão e Confirmação de Ações */}
      <ActionReviewDrawer
        open={isReviewOpen}
        action={pendingReviewAction}
        onClose={() => setIsReviewOpen(false)}
        onConfirm={handleExecutePendingReview}
      />
    </div>
  );
}
