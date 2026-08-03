/**
 * Tests for normalizePriorities() (priorityUtils.ts)
 * Verifica a normalização de dados legados (string) para o formato
 * actual ({text, taskId?}) sem perda de dados.
 */

import { describe, it, expect } from 'vitest';
import { normalizePriorities } from '../priorityUtils';

describe('normalizePriorities()', () => {
  it('returns [] when input is not an array', () => {
    expect(normalizePriorities(null)).toEqual([]);
    expect(normalizePriorities(undefined)).toEqual([]);
    expect(normalizePriorities({})).toEqual([]);
    expect(normalizePriorities('string')).toEqual([]);
    expect(normalizePriorities(42)).toEqual([]);
  });

  it('returns [] for an empty array', () => {
    expect(normalizePriorities([])).toEqual([]);
  });

  it('normalises legacy string items to { text }', () => {
    const result = normalizePriorities(['Terminar relatório', 'Revisar PR']);
    expect(result).toEqual([
      { text: 'Terminar relatório' },
      { text: 'Revisar PR' },
    ]);
  });

  it('trims whitespace from string items', () => {
    const result = normalizePriorities(['  Reunião  ']);
    expect(result).toEqual([{ text: 'Reunião' }]);
  });

  it('filters out empty string items', () => {
    const result = normalizePriorities(['', '  ', 'Válido']);
    expect(result).toEqual([{ text: 'Válido' }]);
  });

  it('passes through well-formed { text, taskId } objects', () => {
    const input = [{ text: 'Tarefa ligada', taskId: 't_abc123' }];
    expect(normalizePriorities(input)).toEqual([
      { text: 'Tarefa ligada', taskId: 't_abc123' },
    ]);
  });

  it('passes through { text } without taskId', () => {
    const input = [{ text: 'Sem tarefa' }];
    expect(normalizePriorities(input)).toEqual([{ text: 'Sem tarefa' }]);
  });

  it('filters out objects with empty text', () => {
    const result = normalizePriorities([{ text: '' }, { text: '  ' }]);
    expect(result).toEqual([]);
  });

  it('handles mixed legacy strings and new objects in the same array', () => {
    const input = [
      'String antiga',
      { text: 'Objecto novo', taskId: 't_1' },
      '',
      { text: 'Objecto sem task' },
    ];
    expect(normalizePriorities(input)).toEqual([
      { text: 'String antiga' },
      { text: 'Objecto novo', taskId: 't_1' },
      { text: 'Objecto sem task' },
    ]);
  });

  it('ignores null/undefined/number items within the array', () => {
    const result = normalizePriorities([null, undefined, 42, 'Válido']);
    expect(result).toEqual([{ text: 'Válido' }]);
  });
});
