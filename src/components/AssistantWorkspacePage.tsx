/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AISession, ChatMessage, CompositeReviewAction, Goal, AISettings, AIAgent, AISkill, ConfirmableAIAction } from '../types';
import {
  fetchAISessions,
  createAISession,
  updateAISession,
  deleteAISession,
  fetchAISessionMessages,
  saveAISessionMessage,
  fetchAIAgents,
  createAIAgent,
  deleteAIAgent,
  logAIActivity,
  NATIVE_SKILLS,
} from '../data/repository';
import AssistantSidebar from './AssistantSidebar';
import AssistantHome from './AssistantHome';
import AssistantChatView from './AssistantChatView';
import AssistantSkillLauncher from './AssistantSkillLauncher';
import AssistantAgentView from './AssistantAgentView';
import AssistantConnectionsView from './AssistantConnectionsView';
import AssistantActivityView from './AssistantActivityView';
import ActionReviewDrawer from './ActionReviewDrawer';
import { useAIChatContext } from './AIChatProvider';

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
  const [sessions, setSessions] = useState<AISession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [localSessionMessages, setLocalSessionMessages] = useState<ChatMessage[]>([]);
  const [agents, setAgents] = useState<AIAgent[]>([]);
  
  // Ação pendente para o ActionReviewDrawer
  const [pendingReviewAction, setPendingReviewAction] = useState<ConfirmableAIAction | null>(null);
  const [pendingReviewMsg, setPendingReviewMsg] = useState<ChatMessage | null>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  // Skills state — lista de skills disponíveis (nativas + personalizadas)
  const [allSkills] = useState<AISkill[]>(() => {
    try {
      const saved = localStorage.getItem('custom_ai_skills');
      if (saved) return [...NATIVE_SKILLS, ...JSON.parse(saved)];
    } catch { /* ignore */ }
    return NATIVE_SKILLS;
  });

  // Consume AI Chat Context
  const chatContext = useAIChatContext();
  const isLoading = chatContext.isLoading;
  const streamingMessageId = chatContext.streamingMessageId;
  const sendMessage = chatContext.sendMessage;

  // IA-05 Fix: Isolamento de mensagens por sessão. Nunca cair em fallback para thread global!
  // Se streaming está ativo, mesclamos a mensagem em transmissão do chatContext na sessão local
  const messages = React.useMemo(() => {
    if (!currentSessionId) return [];
    if (streamingMessageId && chatContext.messages.length > 0) {
      const streamingMsg = chatContext.messages.find(m => m.id === streamingMessageId || m.role === 'assistant');
      if (streamingMsg && !localSessionMessages.some(m => m.id === streamingMsg.id)) {
        return [...localSessionMessages, streamingMsg];
      }
    }
    return localSessionMessages;
  }, [currentSessionId, localSessionMessages, streamingMessageId, chatContext.messages]);

  // Carregar sessões e agentes iniciais
  useEffect(() => {
    fetchAISessions(userId).then(setSessions);
    fetchAIAgents(userId).then(setAgents);
  }, [userId]);

  // Sincronizar mensagens da sessão selecionada a partir do banco de dados
  useEffect(() => {
    if (currentSessionId) {
      fetchAISessionMessages(currentSessionId).then((msgs) => {
        if (msgs.length > 0) {
          const chatMsgs: ChatMessage[] = msgs.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            timestamp: m.createdAt,
            suggestedTask: m.suggestedTask,
            compositeAction: m.compositeAction,
            confirmableAction: m.confirmableAction,
            proposedAutomation: m.proposedAutomation,
            sources: m.sources,
            provider: m.provider,
          }));
          setLocalSessionMessages(chatMsgs);
          setChatMode('chatting');
        } else {
          setLocalSessionMessages([]);
          setChatMode('chatting');
        }
      });
    } else {
      setLocalSessionMessages([]);
      setChatMode('idle');
    }
  }, [currentSessionId]);

  // IA-04 Fix: Persistir a resposta da IA no banco de dados da sessão quando a transmissão SSE termina
  const prevStreamingRef = useRef<string | null>(null);
  useEffect(() => {
    if (prevStreamingRef.current && !streamingMessageId && currentSessionId) {
      const lastAssistantMsg = chatContext.messages.filter((m) => m.role === 'assistant').pop();
      if (lastAssistantMsg) {
        saveAISessionMessage({
          id: lastAssistantMsg.id,
          sessionId: currentSessionId,
          role: 'assistant',
          content: lastAssistantMsg.content,
          suggestedTask: lastAssistantMsg.suggestedTask,
          compositeAction: lastAssistantMsg.compositeAction,
          confirmableAction: lastAssistantMsg.confirmableAction,
          proposedAutomation: lastAssistantMsg.proposedAutomation,
          createdAt: lastAssistantMsg.timestamp || new Date().toISOString(),
        }).then(() => {
          // Atualiza o estado local para conter a mensagem da resposta
          setLocalSessionMessages(prev => {
            if (prev.some(m => m.id === lastAssistantMsg.id)) return prev;
            return [...prev, lastAssistantMsg];
          });
        });
      }
    }
    prevStreamingRef.current = streamingMessageId;
  }, [streamingMessageId, currentSessionId, chatContext.messages]);

  // --------------------------------------------------------------------------
  // handleNewChat — botão "Criar": sempre reinicia para Home limpa
  // --------------------------------------------------------------------------
  const handleNewChat = useCallback(() => {
    setCurrentSessionId(null);
    setLocalSessionMessages([]);
    setChatMode('idle');
    setActiveSection('home');
  }, []);

  const handleSelectSession = (sessionId: string) => {
    setCurrentSessionId(sessionId);
    setActiveSection('home');
  };

  const handleDeleteSession = async (sessionId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    await deleteAISession(sessionId, userId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (currentSessionId === sessionId) {
      handleNewChat();
    }
  };

  const handleRenameSession = async (sessionId: string, newTitle: string) => {
    await updateAISession(sessionId, { title: newTitle }, userId);
    setSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, title: newTitle } : s)));
  };

  // --------------------------------------------------------------------------
  // handleSendPromptFromHome — envio a partir da Home ou do chat
  // Sempre cria uma nova sessão com título derivado do assunto.
  // --------------------------------------------------------------------------
  const handleSendPromptFromHome = async (promptText: string, attachedSkill?: AISkill) => {
    const cleanTitle = promptText.trim().replace(/^(por favor|poderia|quero|como|faça|crie)\s+/i, '');
    const titleSnippet = cleanTitle.length > 36 ? cleanTitle.substring(0, 36).trim() + '...' : cleanTitle;
    const sessionTitle = (titleSnippet.charAt(0).toUpperCase() + titleSnippet.slice(1)) || 'Nova conversa';

    const newSess = await createAISession(userId, {
      title: sessionTitle,
      mode: attachedSkill ? 'skill' : 'ask',
      skillId: attachedSkill?.id,
      provider: aiSettings.provider,
      model: aiSettings.model,
    });

    const userMsg: ChatMessage = {
      id: 'msg_' + Math.random().toString(36).substring(2, 9),
      role: 'user',
      content: promptText,
      timestamp: new Date().toISOString(),
    };

    setSessions((prev) => [newSess, ...prev]);
    setCurrentSessionId(newSess.id);
    setLocalSessionMessages([userMsg]);
    setChatMode('chatting');

    await saveAISessionMessage({
      id: userMsg.id,
      sessionId: newSess.id,
      role: 'user',
      content: promptText,
      createdAt: userMsg.timestamp,
    });

    // IA-08: a skill agora viaja como system prompt (backend), não mais
    // prefixada na mensagem de usuário. Fase 2.2: histórico isolado por sessão.
    await sendMessage(promptText, undefined, {
      historyOverride: [],
      persistToThread: false,
      skillSystemPrompt: attachedSkill?.systemPrompt,
    });
  };

  const handleLaunchSkill = async (skill: AISkill) => {
    const newSess = await createAISession(userId, {
      title: `Skill: ${skill.name}`,
      mode: 'skill',
      skillId: skill.id,
      provider: aiSettings.provider,
      model: aiSettings.model,
    });

    const userMsg: ChatMessage = {
      id: 'msg_' + Math.random().toString(36).substring(2, 9),
      role: 'user',
      content: `Ativar skill "${skill.name}": ${skill.description}`,
      timestamp: new Date().toISOString(),
    };

    setSessions((prev) => [newSess, ...prev]);
    setCurrentSessionId(newSess.id);
    setActiveSection('home');
    setLocalSessionMessages([userMsg]);
    setChatMode('chatting');

    await saveAISessionMessage({
      id: userMsg.id,
      sessionId: newSess.id,
      role: 'user',
      content: userMsg.content,
      createdAt: userMsg.timestamp,
    });

    await sendMessage(userMsg.content, undefined, {
      historyOverride: [],
      persistToThread: false,
      skillSystemPrompt: skill.systemPrompt,
    });

    logAIActivity(userId, {
      activityType: 'skill_used',
      title: `Skill ativado: ${skill.name}`,
      details: skill.description,
      provider: aiSettings.provider,
      sessionId: newSess.id,
    });
  };

  const handleRunAgent = async (agent: AIAgent) => {
    const newSess = await createAISession(userId, {
      title: `Agente: ${agent.name}`,
      mode: 'agent',
      agentId: agent.id,
      provider: aiSettings.provider,
      model: agent.defaultModel || aiSettings.model,
    });

    const userMsg: ChatMessage = {
      id: 'msg_' + Math.random().toString(36).substring(2, 9),
      role: 'user',
      content: `Iniciar sessão com o superagente "${agent.name}"`,
      timestamp: new Date().toISOString(),
    };

    setSessions((prev) => [newSess, ...prev]);
    setCurrentSessionId(newSess.id);
    setActiveSection('home');
    setLocalSessionMessages([userMsg]);
    setChatMode('chatting');

    await saveAISessionMessage({
      id: userMsg.id,
      sessionId: newSess.id,
      role: 'user',
      content: userMsg.content,
      createdAt: userMsg.timestamp,
    });

    // IA-07: o agente (persona + allowedActions) vai ao backend, que impõe o escopo.
    await sendMessage(userMsg.content, undefined, {
      historyOverride: [],
      persistToThread: false,
      agent: {
        id: agent.id,
        name: agent.name,
        systemPrompt: agent.systemPrompt,
        allowedActions: agent.allowedActions,
      },
    });

    logAIActivity(userId, {
      activityType: 'agent_run',
      title: `Superagente iniciado: ${agent.name}`,
      details: agent.goal,
      provider: aiSettings.provider,
      sessionId: newSess.id,
    });
  };

  const handleCreateAgent = async (agentData: Partial<AIAgent>) => {
    const newAgent = await createAIAgent(userId, agentData);
    setAgents((prev) => [newAgent, ...prev]);
    setActiveSection('all_agents');
  };

  const handleDeleteAgent = async (agentId: string) => {
    await deleteAIAgent(agentId, userId);
    setAgents((prev) => prev.filter((a) => a.id !== agentId));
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
  // renderMainView — decisão de renderização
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
          onSendMessage={(text, skillSystemPrompt) => sendMessage(text, undefined, {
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
          onDeleteSession={(id) => handleDeleteSession(id)}
          availableSkills={allSkills}
        />
      );
    }

    switch (activeSection) {
      case 'skills':
        return (
          <AssistantSkillLauncher
            onLaunchSkillPrompt={(prompt) => handleSendPromptFromHome(prompt)}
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
            onRunAgent={handleRunAgent}
            onCreateAgent={handleCreateAgent}
            onDeleteAgent={handleDeleteAgent}
          />
        );

      case 'home':
      default:
        return (
          <AssistantHome
            onSendPrompt={(prompt, skill) => handleSendPromptFromHome(prompt, skill)}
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
    <div className="flex h-full w-full bg-[#111317] overflow-hidden">
      {/* Sidebar Secundária da IA */}
      <AssistantSidebar
        activeSection={activeSection}
        setActiveSection={(sec) => {
          setActiveSection(sec);
          if (sec !== 'home') {
            setChatMode('idle');
            setCurrentSessionId(null);
          }
        }}
        sessions={sessions}
        currentSessionId={chatMode === 'chatting' ? currentSessionId : null}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        onDeleteSession={(id, e) => handleDeleteSession(id, e)}
      />

      {/* Área Central de Conteúdo */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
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
