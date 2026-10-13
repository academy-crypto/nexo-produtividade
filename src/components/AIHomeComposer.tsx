import React, { useState, useEffect, useRef } from 'react';
import { Send, Sparkles } from 'lucide-react';

const CYCLING_PHRASES = [
  'Cria uma meta para organizar minhas finanças em 3 meses...',
  'Resuma minhas tarefas atrasadas desta semana...',
  'O que mudou nos meus hábitos essa semana?',
  'Reagenda minhas tarefas vencidas para amanhã...',
  'Monte um planejamento para hoje...',
];

interface AIHomeComposerProps {
  onSend: (text: string) => void;
}

export default function AIHomeComposer({ onSend }: AIHomeComposerProps) {
  const [input, setInput] = useState('');
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [fade, setFade] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setPhraseIndex(prev => (prev + 1) % CYCLING_PHRASES.length);
        setFade(true);
      }, 200);
    }, 4000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const handleSend = () => {
    if (!input.trim()) return;
    onSend(input);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto relative">
      {/* Badge "NEXO AI POWERED" flutuante */}
      <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-surface px-4 py-1.5 rounded-full border border-[color:var(--color-primary)]/40 flex items-center gap-2 z-10 ai-glow">
        <Sparkles className="w-3.5 h-3.5 text-primary" />
        <span className="text-micro font-bold text-primary tracking-widest uppercase">
          NEXO AI Powered
        </span>
      </div>

      {/* AI Command Bar */}
      <div className="ai-glass rounded-2xl p-4 border-2 border-default focus-within:border-[color:var(--color-primary)] shadow-xl shadow-[color:var(--color-primary)]/5 transition-all">
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <textarea aria-label="Mensagem para o assistente"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={fade ? CYCLING_PHRASES[phraseIndex] : ''}
              rows={1}
              className="textarea w-full resize-none"
              style={{ scrollbarWidth: 'none' }}
            />
            <div className="flex items-center gap-4 mt-1.5">
              <span className="text-micro text-ink-muted flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded border border-default font-mono text-micro">⏎</kbd>
                Enter para enviar
              </span>
              <span className="text-micro text-ink-muted flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded border border-default font-mono text-micro">⇧⏎</kbd>
                Shift+Enter para nova linha
              </span>
            </div>
          </div>
          <button aria-label="Enviar mensagem"
            onClick={handleSend}
            disabled={!input.trim()}
            className="w-12 h-12 rounded-xl bg-primary hover-bg-primary disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center shadow-lg shadow-[color:var(--color-primary)]/25 transition-all active:scale-95 shrink-0"
          >
            <Send className="w-4.5 h-4.5 text-on-primary" />
          </button>
        </div>
      </div>
    </div>
  );
}
