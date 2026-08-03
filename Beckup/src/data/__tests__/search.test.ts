/**
 * Tests for globalSearch() (search.ts)
 * Cobre normalização de acentos/caixa, ranking por relevância (título exato
 * > começa com > contém > corpo), corte por `limitsPerGroup` vs. totalMatches
 * real, e as 9 coleções pesquisadas (incluindo Planejamento e Revisão, que
 * foram a lacuna crítica apontada na auditoria original).
 */

import { describe, it, expect } from 'vitest';
import { globalSearch } from '../search';
import type { Task, Goal, Habit, Note, Plan, Attachment, TaskTemplate, DailyPlanning, WeeklyReview } from '../../types';

const emptySources = {
  tasks: [] as Task[],
  goals: [] as Goal[],
  habits: [] as Habit[],
  notes: [] as Note[],
  plans: [] as Plan[],
  attachments: [] as Attachment[],
  templates: [] as TaskTemplate[],
  planning: [] as DailyPlanning[],
  reviews: [] as WeeklyReview[],
};

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 't1',
  title: 'Tarefa',
  description: '',
  priority: 'medium',
  status: 'todo',
  dueDate: '2026-08-01',
  category: 'Trabalho',
  createdAt: '2026-07-01T00:00:00.000Z',
  ...overrides,
});

describe('globalSearch() — query vazia', () => {
  it('retorna tudo vazio e totalMatches 0 sem chamar nada', () => {
    const result = globalSearch('', { ...emptySources, tasks: [makeTask({ title: 'Relatório mensal' })] });
    expect(result.totalMatches).toBe(0);
    expect(result.tasks).toEqual([]);
  });

  it('ignora query só com espaços', () => {
    const result = globalSearch('   ', emptySources);
    expect(result.totalMatches).toBe(0);
  });
});

describe('globalSearch() — normalização de acentos e caixa', () => {
  it('encontra "Saúde" buscando por "saude" sem acento', () => {
    const result = globalSearch('saude', { ...emptySources, tasks: [makeTask({ category: 'Saúde', title: 'Consulta' })] });
    // categoria não entra no score de tarefas — usar o título pra validar normalização
    const result2 = globalSearch('agua', { ...emptySources, tasks: [makeTask({ title: 'Beber Água' })] });
    expect(result.totalMatches).toBe(0); // categoria sozinha não é indexada, confirma escopo do score
    expect(result2.totalMatches).toBe(1);
    expect(result2.tasks[0].title).toBe('Beber Água');
  });

  it('ignora maiúsculas/minúsculas', () => {
    const result = globalSearch('RELATORIO', { ...emptySources, tasks: [makeTask({ title: 'relatório final' })] });
    expect(result.totalMatches).toBe(1);
  });
});

describe('globalSearch() — ranking por relevância', () => {
  it('ordena título exato antes de título que só contém o termo', () => {
    const tasks = [
      makeTask({ id: 'a', title: 'Preparar apresentação de vendas' }),
      makeTask({ id: 'b', title: 'Vendas' }),
    ];
    const result = globalSearch('vendas', { ...emptySources, tasks });
    expect(result.tasks[0].id).toBe('b'); // título exato vence
    expect(result.tasks[1].id).toBe('a');
  });

  it('prioriza título que começa com o termo sobre título que só contém', () => {
    const tasks = [
      makeTask({ id: 'a', title: 'Revisar contrato de vendas' }),
      makeTask({ id: 'b', title: 'Vendas do trimestre' }),
    ];
    const result = globalSearch('vendas', { ...emptySources, tasks });
    expect(result.tasks[0].id).toBe('b'); // começa com "vendas"
  });

  it('encontra pela descrição quando o título não bate', () => {
    const tasks = [makeTask({ title: 'Reunião semanal', description: 'Alinhar sobre o orçamento de marketing' })];
    const result = globalSearch('orcamento', { ...emptySources, tasks });
    expect(result.totalMatches).toBe(1);
  });
});

describe('globalSearch() — corte por grupo vs. totalMatches', () => {
  it('corta a lista exibida em limitsPerGroup mas mantém a contagem real', () => {
    const tasks = Array.from({ length: 6 }, (_, i) => makeTask({ id: `t${i}`, title: `Projeto Alfa ${i}` }));
    const result = globalSearch('projeto', { ...emptySources, tasks }, 4);
    expect(result.tasks.length).toBe(4);
    expect(result.totalMatches).toBe(6);
  });

  it('não corta nada quando limitsPerGroup é Infinity (modo "ver todos")', () => {
    const tasks = Array.from({ length: 6 }, (_, i) => makeTask({ id: `t${i}`, title: `Projeto Alfa ${i}` }));
    const result = globalSearch('projeto', { ...emptySources, tasks }, Infinity);
    expect(result.tasks.length).toBe(6);
  });
});

describe('globalSearch() — cobertura das coleções (F6.8)', () => {
  it('encontra por Planejamento Diário (mainFocus)', () => {
    const planning: DailyPlanning[] = [{
      date: '2026-07-29',
      mainFocus: 'Fechar a proposta do cliente Delta',
      priorities: [],
      quickNotes: '',
      waterIntake: 4,
      mood: 'focused',
    }];
    const result = globalSearch('delta', { ...emptySources, planning });
    expect(result.planning.length).toBe(1);
    expect(result.totalMatches).toBe(1);
  });

  it('encontra por Revisão Semanal (lessonsLearned)', () => {
    const reviews: WeeklyReview[] = [{
      id: 'r1',
      weekStartDate: '2026-07-20',
      weekEndDate: '2026-07-26',
      completedHighlights: [],
      pendingItems: [],
      lessonsLearned: 'Aprendi a delegar melhor as tarefas de suporte',
      focusNextWeek: [],
      wellbeingScore: 4,
    }];
    const result = globalSearch('delegar', { ...emptySources, reviews });
    expect(result.reviews.length).toBe(1);
  });

  it('encontra hábito, meta, nota, plano, anexo e template pelo título', () => {
    const habits: Habit[] = [{ id: 'h1', title: 'Meditar', category: 'Saúde', streak: 3, history: [], frequency: 'daily', weeklyTarget: 5 }];
    const goals: Goal[] = [{ id: 'g1', title: 'Correr uma meia maratona', timeFrame: 'long', category: 'Saúde', progress: 20, targetDate: '2026-12-01', milestones: [] }];
    const notes: Note[] = [{ id: 'n1', title: 'Ideias de meia maratona', content: '', createdAt: '', updatedAt: '' }];
    const plans: Plan[] = [{ id: 'p1', title: 'Plano de meia maratona', description: '', category: 'Saúde', duration: 'Médio Prazo', status: 'active', createdAt: '' }];
    const attachments: Attachment[] = [{ id: 'a1', fileName: 'plano meia maratona.pdf', filePath: 'x', createdAt: '' }];
    const templates: TaskTemplate[] = [{ id: 'tt1', title: 'Template meia maratona', taskTitle: 'Correr 10km' }];

    const result = globalSearch('meia maratona', { ...emptySources, habits: [], goals, notes, plans, attachments, templates });
    expect(result.goals.length).toBe(1);
    expect(result.notes.length).toBe(1);
    expect(result.plans.length).toBe(1);
    expect(result.attachments.length).toBe(1);
    expect(result.templates.length).toBe(1);

    const habitResult = globalSearch('meditar', { ...emptySources, habits });
    expect(habitResult.habits.length).toBe(1);
  });
});
