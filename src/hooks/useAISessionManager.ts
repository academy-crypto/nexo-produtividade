/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { AISession, ChatMessage, AIAgent, AISkill, AISettings } from '../types';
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
} from '../data/repository';
import { useAIChatContext } from '../components/AIChatProvider';

export function useAISessionManager(userId: string, aiSettings: AISettings) {
  const [sessions, setSessions] = useState<AISession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [localSessionMessages, setLocalSessionMessages] = useState<ChatMessage[]>([]);
  const [agents, setAgents] = useState<AIAgent[]>([]);

  const chatContext = useAIChatContext();
  const isLoading = chatContext.isLoading;
  const streamingMessageId = chatContext.streamingMessageId;
  const sendMessage = chatContext.sendMessage;

  // IA-05 Fix: Sincronização e isolamento de mensagens por sessão com suporte a streaming
  const messages = useMemo(() => {
    if (!currentSessionId) return [];
    if (streamingMessageId && chatContext.messages.length > 0) {
      const streamingMsg = chatContext.messages.find(
        (m) => m.id === streamingMessageId || m.role === 'assistant'
      );
      if (streamingMsg && !localSessionMessages.some((m) => m.id === streamingMsg.id)) {
        return [...localSessionMessages, streamingMsg];
      }
    }
    return localSessionMessages;
  }, [currentSessionId, localSessionMessages, streamingMessageId, chatContext.messages]);

  // Carregar sessões e agentes do utilizador
  useEffect(() => {
    fetchAISessions(userId).then(setSessions);
    fetchAIAgents(userId).then(setAgents);
  }, [userId]);

  // Sincronizar histórico da sessão selecionada a partir do repositório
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
        } else {
          setLocalSessionMessages([]);
        }
      });
    } else {
      setLocalSessionMessages([]);
    }
  }, [currentSessionId]);

  // IA-04 Fix: Persistir a resposta da IA no banco de dados da sessão quando o streaming SSE conclui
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
          setLocalSessionMessages((prev) => {
            if (prev.some((m) => m.id === lastAssistantMsg.id)) return prev;
            return [...prev, lastAssistantMsg];
          });
        });
      }
    }
    prevStreamingRef.current = streamingMessageId;
  }, [streamingMessageId, currentSessionId, chatContext.messages]);

  // Handlers para gestão de conversa
  const handleNewChat = useCallback(() => {
    setCurrentSessionId(null);
    setLocalSessionMessages([]);
  }, []);

  const handleSelectSession = useCallback((sessionId: string) => {
    setCurrentSessionId(sessionId);
  }, []);

  const handleDeleteSession = useCallback(
    async (sessionId: string, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      await deleteAISession(sessionId, userId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (currentSessionId === sessionId) {
        handleNewChat();
      }
    },
    [userId, currentSessionId, handleNewChat]
  );

  const handleRenameSession = useCallback(
    async (sessionId: string, newTitle: string) => {
      await updateAISession(sessionId, { title: newTitle }, userId);
      setSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, title: newTitle } : s)));
    },
    [userId]
  );

  // Helper privado para inicializar sessão com a primeira mensagem
  const initSessionWithMessage = async (
    title: string,
    mode: 'ask' | 'skill' | 'agent',
    content: string,
    options: {
      skillId?: string;
      agentId?: string;
      skillSystemPrompt?: string;
      agent?: { id: string; name: string; systemPrompt: string; allowedActions?: string[] };
    } = {}
  ) => {
    const newSess = await createAISession(userId, {
      title,
      mode,
      skillId: options.skillId,
      agentId: options.agentId,
      provider: aiSettings.provider,
      model: aiSettings.model,
    });

    const userMsg: ChatMessage = {
      id: 'msg_' + Math.random().toString(36).substring(2, 9),
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };

    setSessions((prev) => [newSess, ...prev]);
    setCurrentSessionId(newSess.id);
    setLocalSessionMessages([userMsg]);

    await saveAISessionMessage({
      id: userMsg.id,
      sessionId: newSess.id,
      role: 'user',
      content,
      createdAt: userMsg.timestamp,
    });

    await sendMessage(content, undefined, {
      historyOverride: [],
      persistToThread: false,
      skillSystemPrompt: options.skillSystemPrompt,
      agent: options.agent,
    });

    return newSess;
  };

  const startSessionFromPrompt = async (promptText: string, attachedSkill?: AISkill) => {
    const cleanTitle = promptText.trim().replace(/^(por favor|poderia|quero|como|faça|crie)\s+/i, '');
    const titleSnippet = cleanTitle.length > 36 ? cleanTitle.substring(0, 36).trim() + '...' : cleanTitle;
    const sessionTitle = (titleSnippet.charAt(0).toUpperCase() + titleSnippet.slice(1)) || 'Nova conversa';

    await initSessionWithMessage(sessionTitle, attachedSkill ? 'skill' : 'ask', promptText, {
      skillId: attachedSkill?.id,
      skillSystemPrompt: attachedSkill?.systemPrompt,
    });
  };

  const startSessionFromSkill = async (skill: AISkill) => {
    const promptText = `Ativar skill "${skill.name}": ${skill.description}`;
    const sess = await initSessionWithMessage(`Skill: ${skill.name}`, 'skill', promptText, {
      skillId: skill.id,
      skillSystemPrompt: skill.systemPrompt,
    });

    logAIActivity(userId, {
      activityType: 'skill_used',
      title: `Skill ativado: ${skill.name}`,
      details: skill.description,
      provider: aiSettings.provider,
      sessionId: sess.id,
    });
  };

  const startSessionFromAgent = async (agent: AIAgent) => {
    const promptText = `Iniciar sessão com o superagente "${agent.name}"`;
    const sess = await initSessionWithMessage(`Agente: ${agent.name}`, 'agent', promptText, {
      agentId: agent.id,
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
      sessionId: sess.id,
    });
  };

  const handleCreateAgent = async (agentData: Partial<AIAgent>) => {
    const newAgent = await createAIAgent(userId, agentData);
    setAgents((prev) => [newAgent, ...prev]);
    return newAgent;
  };

  const handleDeleteAgent = async (agentId: string) => {
    await deleteAIAgent(agentId, userId);
    setAgents((prev) => prev.filter((a) => a.id !== agentId));
  };

  return {
    sessions,
    currentSessionId,
    messages,
    agents,
    isLoading,
    streamingMessageId,
    chatContext,
    handleNewChat,
    handleSelectSession,
    handleDeleteSession,
    handleRenameSession,
    startSessionFromPrompt,
    startSessionFromSkill,
    startSessionFromAgent,
    handleCreateAgent,
    handleDeleteAgent,
  };
}
