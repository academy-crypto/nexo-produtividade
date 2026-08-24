import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Send, Square, Pencil, Sparkles } from 'lucide-react';

export interface MentionEntity {
  id: string;
  title: string;
  type: 'task' | 'goal' | 'note';
}

interface AIChatComposerProps {
  input: string;
  setInput: (v: string) => void;
  onSend: (text: string) => void;
  /** F4.2: usado quando o utilizador edita a última mensagem e reenvia */
  onEditSend?: (text: string) => void;
  isLoading: boolean;
  onStop?: () => void;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
  placeholder?: string;
  onEditLastMessage?: () => string;
  /** F5.2: Sugestões dinâmicas persistentes */
  suggestions?: string[];
  /** F5.3: Entidades para @menção */
  entities?: MentionEntity[];
}

function extractMentionQuery(text: string, cursorPos: number): { query: string; start: number } | null {
  const before = text.slice(0, cursorPos);
  const atIdx = before.lastIndexOf('@');
  if (atIdx === -1) return null;
  const afterAt = before.slice(atIdx + 1);
  if (afterAt.includes(' ')) return null;
  return { query: afterAt.toLowerCase(), start: atIdx };
}

export default function AIChatComposer({
  input, setInput, onSend, onEditSend, isLoading, onStop,
  inputRef, placeholder, onEditLastMessage, suggestions = [],
  entities = [],
}: AIChatComposerProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionIdx, setMentionIdx] = useState(0);
  const mentionStartRef = useRef(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);

  const mentionQuery = mentionOpen ? extractMentionQuery(input, input.length)?.query || '' : '';
  const filtered = mentionOpen
    ? entities.filter(e => e.title.toLowerCase().includes(mentionQuery))
    : [];

  const closeMention = useCallback(() => {
    setMentionOpen(false);
    setMentionIdx(0);
  }, []);

  useEffect(() => {
    if (!input.trim() && isEditing) setIsEditing(false);
  }, [input, isEditing]);

  useEffect(() => {
    if (!mentionOpen) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        closeMention();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [mentionOpen, closeMention]);

  const insertMention = (entity: MentionEntity) => {
    const pos = mentionStartRef.current;
    const before = input.slice(0, pos);
    const after = input.slice(pos);
    const afterMatch = after.match(/^@\S*/);
    const rest = afterMatch ? after.slice(afterMatch[0].length) : after;
    const inserted = `@${entity.title}`;
    const newInput = before + inserted + rest;
    setInput(newInput);
    closeMention();
    if (inputRef?.current) {
      const newPos = before.length + inserted.length;
      inputRef.current.setSelectionRange(newPos, newPos);
      inputRef.current.focus();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInput(val);
    const cursor = e.target.selectionStart;
    const result = extractMentionQuery(val, cursor);
    if (result && entities.length > 0) {
      mentionStartRef.current = result.start;
      setMentionOpen(true);
      setMentionIdx(0);
    } else {
      closeMention();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionOpen && filtered.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionIdx(i => Math.min(i + 1, filtered.length - 1));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionIdx(i => Math.max(i - 1, 0));
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        insertMention(filtered[mentionIdx]);
        return;
      }
      if (e.key === 'Escape') {
        closeMention();
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      closeMention();
      if (isEditing && onEditSend) {
        setIsEditing(false);
        onEditSend(input);
      } else {
        onSend(input);
      }
    }
    if (e.key === 'ArrowUp' && !input.trim() && !isLoading && onEditLastMessage) {
      const lastMsg = onEditLastMessage();
      if (lastMsg) {
        e.preventDefault();
        setInput(lastMsg);
        setIsEditing(true);
      }
    }
  };

  const handleSend = () => {
    closeMention();
    if (isEditing && onEditSend) {
      setIsEditing(false);
      onEditSend(input);
    } else {
      onSend(input);
    }
  };

  return (
    <div ref={composerRef} className="relative">
      {/* F5.2: Sugestões dinâmicas persistentes */}
      {suggestions.length > 0 && !isLoading && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onSend(s)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-700/50 text-[10px] text-zinc-500 dark:text-zinc-400 hover:border-violet-400 dark:hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 transition-all cursor-pointer"
            >
              <Sparkles className="w-2.5 h-2.5" />
              {s}
            </button>
          ))}
        </div>
      )}

      {/* F5.3: @mention dropdown */}
      {mentionOpen && filtered.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute bottom-full left-0 right-0 mb-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg max-h-32 overflow-y-auto z-10"
        >
          {filtered.map((entity, i) => (
            <button
              key={entity.id}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); insertMention(entity); }}
              className={`w-full text-left px-3 py-1.5 text-[11px] flex items-center gap-2 transition-colors cursor-pointer ${i === mentionIdx ? 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300' : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                }`}
            >
              <span className="text-[11px] font-mono uppercase text-zinc-400 w-8 shrink-0">
                {entity.type === 'task' ? '📋' : entity.type === 'goal' ? '🎯' : '📝'}
              </span>
              <span className="truncate">{entity.title}</span>
            </button>
          ))}
        </div>
      )}

      <div className="flex items-end gap-2 ai-glass rounded-2xl px-4 py-2.5 focus-within:border-violet-500/70 focus-within:ring-2 focus-within:ring-violet-500/20 transition-all">
        <textarea
          ref={inputRef}
          value={input}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || 'Mensagem para o NEXO AI...'}
          rows={1}
          className="flex-1 bg-transparent text-base md:text-sm text-zinc-900 dark:text-zinc-200 placeholder-zinc-400 dark:placeholder-zinc-600 resize-none focus:outline-none max-h-24"
          style={{ scrollbarWidth: 'none' }}
        />
        {isLoading && onStop ? (
          <button
            onClick={onStop}
            title="Parar resposta"
            className="w-8 h-8 rounded-lg bg-red-600 hover:bg-red-500 flex items-center justify-center transition-colors shrink-0"
          >
            <Square className="w-3.5 h-3.5 text-white" />
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-violet-700 hover:from-violet-500 hover:to-violet-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all shrink-0 ai-glow"
          >
            {isEditing ? <Pencil className="w-3.5 h-3.5 text-white" /> : <Send className="w-3.5 h-3.5 text-white" />}
          </button>
        )}
      </div>
      <p className="text-xs text-zinc-500 text-center mt-2">
        Enter para enviar · Shift+Enter para nova linha
        {onEditLastMessage && !isLoading && ' · ↑ para editar última mensagem'}
        {entities.length > 0 && ' · @ para mencionar'}
      </p>
    </div>
  );
}