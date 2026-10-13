/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState, FormEvent } from 'react';
import { Zap } from 'lucide-react';
import { Category, Priority } from '../types';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface QuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (title: string, priority: Priority, category: Category) => void;
}

const CATEGORIES: Category[] = ['Trabalho', 'Pessoal', 'Saúde', 'Finanças', 'Estudos'];
const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'critical'];
const PRIORITY_LABELS: Record<Priority, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
  critical: 'Crítica',
};

/**
 * F5: atalho global (⌘⇧K / Ctrl+Shift+K) pra criar uma tarefa sem sair da tela
 * onde o usuário está. Antes o atalho existente só trocava de aba — não criava
 * nada. Título é o único campo obrigatório; prioridade e categoria já vêm com
 * um padrão sensato e dá pra ajustar sem tirar a mão do teclado.
 */
export default function QuickCaptureModal({ open, onClose, onSubmit }: QuickCaptureModalProps) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [category, setCategory] = useState<Category>('Pessoal');
  const inputRef = useRef<HTMLInputElement>(null);
  // Trap de foco: enquanto o modal está aberto, Tab não escapa pro resto da
  // página por trás do overlay, e o foco volta pro elemento que abriu o
  // modal quando ele fecha.
  const formRef = useFocusTrap<HTMLFormElement>(open);

  useEffect(() => {
    if (open) {
      setTitle('');
      setPriority('medium');
      setCategory('Pessoal');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onSubmit(trimmed, priority, category);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] p-4 bg-overlay backdrop-blur-[2px]"
      onClick={onClose}
      role="presentation"
    >
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-surface border border-default rounded-2xl shadow-2xl p-5 space-y-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-capture-title"
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 shrink-0 rounded-full bg-primary-softer text-primary flex items-center justify-center">
            <Zap className="w-4 h-4" />
          </div>
          <h3 id="quick-capture-title" className="text-sm font-bold text-ink-strong">
            Captura rápida de tarefa
          </h3>
        </div>

        <input aria-label="O que precisa ser feito?"
          ref={inputRef}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="O que precisa ser feito?"
          className="input w-full"
        />

        <div className="flex gap-2">
          <select aria-label="Prioridade"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
            className="select flex-1"
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
            ))}
          </select>
          <select aria-label="Categoria"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className="select flex-1"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-micro font-mono text-ink-soft">
            Esc pra fechar · Enter pra criar
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm btn-ghost"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="btn btn-sm btn-primary"
            >
              Criar tarefa
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
