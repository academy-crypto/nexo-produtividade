/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Task, Goal, Habit, DailyPlanning, WeeklyReview, Plan } from '../types';

export const INITIAL_TASKS: Task[] = [
  {
    id: 't1',
    title: 'Revisar relatório trimestral de desempenho da equipe',
    description: 'Analisar os indicadores-chave de performance (KPIs) de cada colaborador e consolidar no template corporativo para apresentação à diretoria.',
    priority: 'high',
    status: 'completed',
    dueDate: '2026-07-17',
    category: 'Trabalho',
    createdAt: '2026-07-15T09:00:00Z',
  },
  {
    id: 't2',
    title: 'Planejar cronograma e arquitetura do novo projeto SaaS',
    description: 'Definir as principais tecnologias (React 19, TypeScript), marcos de desenvolvimento, datas de entrega e distribuição de tarefas.',
    priority: 'critical',
    status: 'in_progress',
    dueDate: '2026-07-18',
    category: 'Trabalho',
    createdAt: '2026-07-16T14:30:00Z',
  },
  {
    id: 't3',
    title: 'Treino de corrida ao ar livre - 5km',
    description: 'Corrida rítmica mantendo batimentos cardíacos na zona de resistência aeróbica. Monitorar pelo smartwatch.',
    priority: 'medium',
    status: 'completed',
    dueDate: '2026-07-18',
    category: 'Saúde',
    createdAt: '2026-07-17T18:00:00Z',
  },
  {
    id: 't4',
    title: 'Organizar planilha e fluxo de orçamento doméstico',
    description: 'Atualizar os gastos do mês, categorizar despesas de cartão de crédito e planejar aportes para investimentos.',
    priority: 'low',
    status: 'todo',
    dueDate: '2026-07-19',
    category: 'Finanças',
    createdAt: '2026-07-17T10:00:00Z',
  },
  {
    id: 't5',
    title: 'Estudar módulo 4 do curso de TypeScript Avançado',
    description: 'Estudo aprofundado de Advanced Types: Utility Types, Conditional Types, Template Literal Types e Generics complexos.',
    priority: 'medium',
    status: 'todo',
    dueDate: '2026-07-18',
    category: 'Estudos',
    createdAt: '2026-07-17T15:00:00Z',
  },
  {
    id: 't6',
    title: 'Consulta preventiva anual com cardiologista',
    description: 'Levar exames de sangue recentes e ecocardiograma realizado no mês passado.',
    priority: 'high',
    status: 'todo',
    dueDate: '2026-07-21',
    category: 'Saúde',
    createdAt: '2026-07-15T11:00:00Z',
  },
  {
    id: 't7',
    title: 'Comprar presente de aniversário para mãe',
    description: 'Verificar lista de livros desejados por ela ou optar por um arranjo de flores com cartão personalizado.',
    priority: 'low',
    status: 'postponed',
    dueDate: '2026-07-16',
    category: 'Pessoal',
    createdAt: '2026-07-14T08:00:00Z',
  },
];

export const INITIAL_GOALS: Goal[] = [
  {
    id: 'g1',
    title: 'Concluir Especialização em Desenvolvimento Frontend',
    description: 'Alcançar um nível de senioridade técnica sólida, dominando as melhores práticas do ecossistema moderno do React, TypeScript e web performance.',
    timeFrame: 'medium',
    category: 'Estudos',
    progress: 50,
    targetDate: '2026-12-15',
    milestones: [
      { id: 'm1_1', title: 'Completar Fundamentos de React 19 e novas APIs', completed: true },
      { id: 'm1_2', title: 'Estudo aprofundado de Web Performance e Otimização', completed: true },
      { id: 'm1_3', title: 'Desenvolver aplicação prática e modular de alta fidelidade', completed: false },
      { id: 'm1_4', title: 'Escrever artigo técnico de conclusão sobre arquitetura de software', completed: false },
    ],
  },
  {
    id: 'g2',
    title: 'Correr Meia Maratona (21km) em Ritmo Confortável',
    description: 'Treinar consistentemente para completar a prova sem lesões, mantendo um pace médio abaixo de 5:45 min/km.',
    timeFrame: 'long',
    category: 'Saúde',
    progress: 33,
    targetDate: '2027-04-10',
    milestones: [
      { id: 'm2_1', title: 'Completar prova de 10km abaixo de 55 minutos', completed: true },
      { id: 'm2_2', title: 'Aumentar o volume semanal de corrida para 35km constantes', completed: false },
      { id: 'm2_3', title: 'Concluir treino longo de 18km sem paradas', completed: false },
    ],
  },
  {
    id: 'g3',
    title: 'Elevar Reserva de Emergência para 6 Meses de Custo Fixo',
    description: 'Garantir estabilidade e segurança financeira para a família, permitindo tomadas de decisão de carreira mais tranquilas.',
    timeFrame: 'short',
    category: 'Finanças',
    progress: 80,
    targetDate: '2026-09-30',
    milestones: [
      { id: 'm3_1', title: 'Quitar todas as parcelas e financiamentos em andamento', completed: true },
      { id: 'm3_2', title: 'Alocar 20% do orçamento mensal diretamente no tesouro selic', completed: false },
    ],
  },
];

export const INITIAL_HABITS: Habit[] = [
  {
    id: 'h1',
    title: 'Beber 2.5 Litros de Água',
    category: 'Saúde',
    streak: 6,
    history: ['2026-07-13', '2026-07-14', '2026-07-15', '2026-07-16', '2026-07-17', '2026-07-18'],
    frequency: 'daily',
    weeklyTarget: 7,
  },
  {
    id: 'h2',
    title: 'Atividade Física (mínimo 30 min)',
    category: 'Saúde',
    streak: 3,
    history: ['2026-07-13', '2026-07-15', '2026-07-16', '2026-07-17', '2026-07-18'],
    frequency: 'daily',
    weeklyTarget: 5,
  },
  {
    id: 'h3',
    title: 'Ler 15 Páginas de Livro Técnico/Produtividade',
    category: 'Estudos',
    streak: 1,
    history: ['2026-07-14', '2026-07-15', '2026-07-17', '2026-07-18'],
    frequency: 'daily',
    weeklyTarget: 6,
  },
  {
    id: 'h4',
    title: 'Revisão Financeira Semanal',
    category: 'Finanças',
    streak: 1,
    history: ['2026-07-12'], // Sunday
    frequency: 'weekly',
    weeklyTarget: 1,
  },
];

export const INITIAL_DAILY_PLANNING: DailyPlanning = {
  date: '2026-07-18', // Today (Saturday)
  mainFocus: 'Finalizar o escopo do novo projeto SaaS, realizar o treino de corrida de 5km e descansar com a família.',
  priorities: [
    { text: 'Aprovar a especificação de arquitetura do novo projeto' },
    { text: 'Realizar treino aeróbico de corrida (5km)' },
    { text: 'Estudar o Módulo 4 de TypeScript Avançado' },
  ],
  quickNotes: 'A consulta com o cardiologista está agendada para terça-feira às 14h. Não esquecer de levar a pasta com exames antigos!',
  waterIntake: 6, // glasses
  mood: 'focused',
};

export const INITIAL_WEEKLY_REVIEWS: WeeklyReview[] = [
  {
    id: 'r1',
    weekStartDate: '2026-07-06',
    weekEndDate: '2026-07-12',
    completedHighlights: [
      'Entrega bem-sucedida do protótipo de UI do cliente principal.',
      'Realização completa de todos os exames de sangue laboratoriais.',
      'Sessão de mentoria técnica de 2 horas realizada com a equipe.',
    ],
    pendingItems: [
      'Organizar fisicamente a mesa de trabalho e gaveteiros.',
      'Finalizar leitura do capítulo sobre Experiência do Usuário (UX).',
    ],
    lessonsLearned: 'Alocar tarefas altamente analíticas e criativas no período da manhã reduziu pela metade o tempo de execução e aumentou a qualidade. Manter o celular em outro cômodo foi fundamental.',
    focusNextWeek: [
      { text: 'Iniciar o escopo técnico do novo projeto SaaS.' },
      { text: 'Manter a consistência de exercícios físicos mesmo nos dias de chuva.' },
      { text: 'Ajustar o aporte financeiro mensal planejado.' },
    ],
    wellbeingScore: 4,
  },
];

export const INITIAL_PLANS: Plan[] = [
  {
    id: 'p1',
    title: 'Transição de Carreira para Engenharia de Software',
    description: 'Plano estruturado para evoluir de um cargo júnior para pleno/sênior em desenvolvimento web focado em React e Node.js.',
    category: 'Profissional',
    duration: 'Médio Prazo',
    status: 'active',
    createdAt: '2026-07-01T10:00:00Z',
  },
  {
    id: 'p2',
    title: 'Viagem de Férias em Família',
    description: 'Planejamento para as férias de fim de ano. Inclui pesquisa de destinos, orçamento e hospedagem.',
    category: 'Familiar',
    duration: 'Curto Prazo',
    status: 'active',
    createdAt: '2026-07-10T15:30:00Z',
  }
];
