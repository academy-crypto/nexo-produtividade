/**
 * Tests for useAIChat.parseMentions (Fase 5.3)
 * Verifica que menções "@Título" ancoram entidades reais no contexto,
 * independentemente do corte por relevância.
 */

import { describe, it, expect } from 'vitest';
import { parseMentions } from '../../data/mentionUtils';
import type { Task, Goal, Note } from '../../types';

const tasks: Task[] = [
  { id: 't1', title: 'Revisar orçamento', priority: 'high', status: 'todo', dueDate: '2026-08-05', category: 'Finanças', createdAt: '2026-07-01' },
  { id: 't2', title: 'Lavar o carro', priority: 'low', status: 'completed', dueDate: '2026-07-20', category: 'Pessoal', createdAt: '2026-07-01' },
];

const goals: Goal[] = [
  { id: 'g1', title: 'Meta de finanças', progress: 20, status: 'active', category: 'Finanças', timeFrame: 'medium', targetDate: '2026-10-01', milestones: [] },
  { id: 'g2', title: 'Correr 5km', progress: 100, status: 'completed', category: 'Saúde', timeFrame: 'short', targetDate: '2026-08-01', milestones: [] },
];

const notes: Note[] = [
  { id: 'n1', title: 'Ideias de projeto', content: '...', createdAt: '2026-07-01', updatedAt: '2026-07-01' },
  { id: 'n2', title: 'Lista de compras', content: '...', createdAt: '2026-07-01', updatedAt: '2026-07-01' },
];

describe('parseMentions()', () => {
  it('ancora uma tarefa mencionada com @', () => {
    const result = parseMentions('quero concluir @Revisar orçamento hoje', tasks, goals, notes);
    expect(result.anchoredTasks.map(t => t.id)).toEqual(['t1']);
    expect(result.anchoredGoals).toHaveLength(0);
    expect(result.anchoredNotes).toHaveLength(0);
  });

  it('ancora uma meta mencionada com @', () => {
    const result = parseMentions('como anda a @Meta de finanças?', tasks, goals, notes);
    expect(result.anchoredGoals.map(g => g.id)).toEqual(['g1']);
  });

  it('ancora uma nota mencionada com @', () => {
    const result = parseMentions('resume a @Ideias de projeto', tasks, goals, notes);
    expect(result.anchoredNotes.map(n => n.id)).toEqual(['n1']);
  });

  it('ancora múltiplas entidades de tipos diferentes', () => {
    const result = parseMentions(
      'liga @Revisar orçamento à @Meta de finanças e vê a @Lista de compras',
      tasks, goals, notes
    );
    expect(result.anchoredTasks.map(t => t.id)).toEqual(['t1']);
    expect(result.anchoredGoals.map(g => g.id)).toEqual(['g1']);
    expect(result.anchoredNotes.map(n => n.id)).toEqual(['n2']);
  });

  it('não ancora nada quando não há menção', () => {
    const result = parseMentions('como estou esta semana?', tasks, goals, notes);
    expect(result.anchoredTasks).toHaveLength(0);
    expect(result.anchoredGoals).toHaveLength(0);
    expect(result.anchoredNotes).toHaveLength(0);
  });

  it('é case-insensitive no título', () => {
    const result = parseMentions('concluir @revisar ORÇAMENTO', tasks, goals, notes);
    expect(result.anchoredTasks.map(t => t.id)).toEqual(['t1']);
  });

  it('não duplica entidades repetidas na mesma mensagem', () => {
    const result = parseMentions('fala da @Meta de finanças e de novo da @Meta de finanças', tasks, goals, notes);
    expect(result.anchoredGoals).toHaveLength(1);
  });
});
