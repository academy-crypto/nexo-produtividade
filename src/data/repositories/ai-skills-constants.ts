/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/ai-skills-constants.ts
 *
 * AI Skills and Agents constants.
 * Defines native skills and preset agents for the AI assistant.
 */

import type { AISkill, AIAgent } from '../../types';

/**
 * Native skills available in the AI assistant.
 * These are built-in skills that come with the application.
 */
export const NATIVE_SKILLS: AISkill[] = [
  {
    id: 'skill_revisao_semanal',
    slug: 'revisao-semanal',
    name: 'Revisão Semanal',
    description: 'Analisa o que foi feito na semana, extrai lições e gera o plano de foco da próxima semana.',
    icon: 'summarize',
    systemPrompt: 'Você é um facilitador de revisão semanal. Analise as tarefas concluídas, hábitos e metas do usuário para estruturar um balanço semanal produtivo com lições aprendidas e prioridades.',
    enabled: true,
  },
  {
    id: 'skill_meta_guiada',
    slug: 'meta-guiada',
    name: 'Meta Guiada com Marcos',
    description: 'Transforma um objetivo amplo em uma meta estruturada com 3-5 marcos e tarefas iniciais.',
    icon: 'flag',
    systemPrompt: 'Você é um estrategista de metas. Ajude o usuário a decompor um objetivo em marcos mensuráveis e tarefas acionáveis com prazos realistas.',
    enabled: true,
  },
  {
    id: 'skill_detectar_padroes',
    slug: 'detectar-padroes',
    name: 'Detectar Padrões e Gargalos',
    description: 'Identifica hábitos interrompidos, tarefas frequentemente adiadas e sugere correções de fluxo.',
    icon: 'monitoring',
    systemPrompt: 'Você é um cientista de dados de produtividade pessoal. Identifique gargalos e padrões no histórico do usuário e apresente diagnósticos precisos.',
    enabled: true,
    isBeta: true,
  },
  {
    id: 'skill_planejar_dia',
    slug: 'planejar-dia',
    name: 'Planejar o Dia de Hoje',
    description: 'Filtra as tarefas urgentes do dia, sugere o foco principal e metas de hidratação e hábitos.',
    icon: 'today',
    systemPrompt: 'Você é um assistente de planejamento diário. Ajude o usuário a escolher no máximo 3 prioridades essenciais para o dia de hoje com base nos prazos.',
    enabled: true,
  },
  {
    id: 'skill_resumo_contexto',
    slug: 'resumo-contexto',
    name: 'Resumir Estado do Workspace',
    description: 'Gera um panorama instantâneo de tarefas pendentes, metas ativas e status geral.',
    icon: 'auto_stories',
    systemPrompt: 'Você é o sintetizador do workspace. Apresente um resumo claro e conciso da situação atual das tarefas, metas e projetos do usuário.',
    enabled: true,
  },
  {
    id: 'skill_criar_automacao',
    slug: 'criar-automacao',
    name: 'Propor Automação Inteligente',
    description: 'Transforma rotinas manuais repetitivas em regras de automação ativadas por atraso ou estagnação.',
    icon: 'bolt',
    systemPrompt: 'Você é um especialista em automações de produtividade. Ajude o usuário a criar regras automatizadas para elevação de prioridade e transição de status.',
    enabled: true,
  },
];

/**
 * Preset agents available in the AI assistant.
 * These are pre-configured agents with specific goals and capabilities.
 */
export const PRESET_AGENTS: AIAgent[] = [
  {
    id: 'agent_planejamento_estrategico',
    name: 'Superagente de Planejamento',
    description: 'Especialista em alinhar as tarefas do dia a dia com as metas de médio e longo prazo.',
    goal: 'Assegurar que todas as tarefas diárias contribuam diretamente para as metas estratégicas ativas.',
    systemPrompt: 'Você atua como um Agente de Planejamento Estratégico. Priorize tarefas que tenham vínculo com metas e alerte quando o usuário estiver focado apenas em urgências sem impacto estratégico.',
    allowedActions: ['suggest_task', 'link_task_goal', 'create_goal'],
    defaultModel: 'gemini-1.5-flash',
    status: 'active',
    icon: 'strategy',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'agent_triagem_organizacao',
    name: 'Superagente de Triagem e Limpeza',
    description: 'Detecta tarefas acumuladas, sugere adiamentos realistas e reorganiza prazos sobrecarregados.',
    goal: 'Eliminar a sobrecarga mental reorganizando e reagendando tarefas atrasadas em lotes equilibrados.',
    systemPrompt: 'Você é o Agente de Triagem. Identifique acúmulos de tarefas no mesmo dia e proponha redistribuições em lote para evitar burnout.',
    allowedActions: ['reschedule_batch', 'complete_batch', 'set_priority'],
    defaultModel: 'llama-3.1-8b-instant',
    status: 'active',
    icon: 'cleaning_services',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'agent_auditoria_performance',
    name: 'Superagente de Performance e Hábitos',
    description: 'Monitora sequências de hábitos (streaks), identifica risco de quebra e oferece reforço positivo.',
    goal: 'Manter a consistência de hábitos essenciais do usuário com alertas preventivos.',
    systemPrompt: 'Você é o Agente de Performance. Acompanhe a evolução dos hábitos e ofereça orientações acionáveis para evitar a perda de sequências.',
    allowedActions: ['create_habit', 'log_habit', 'propose_automation'],
    defaultModel: 'gemini-1.5-flash',
    status: 'active',
    icon: 'flame',
    createdAt: new Date().toISOString(),
  },
];
