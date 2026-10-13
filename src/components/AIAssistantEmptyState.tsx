/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sparkles } from 'lucide-react';
import { QUICK_PROMPTS } from '../constants/aiQuickPrompts';

interface AIAssistantEmptyStateProps {
  onSendMessage: (text: string) => void;
}

export default function AIAssistantEmptyState({ onSendMessage }: AIAssistantEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center pb-4">
      <div className="w-24 h-24 rounded-full bg-primary-soft border border-[color:var(--color-primary)]/20 flex items-center justify-center mb-5 ai-glow">
        <Sparkles className="w-10 h-10 text-primary" />
      </div>
      <p className="text-sm text-ink-muted mb-6 max-w-xs leading-relaxed">
        Pergunte sobre produtividade, peça análises ou use os atalhos abaixo.
      </p>

      <div className="grid grid-cols-2 gap-2 w-full max-w-xs">
        {QUICK_PROMPTS.map((p) => {
          const Icon = p.icon;
          return (
            <button
              key={p.label}
              onClick={() => onSendMessage(p.text)}
              className="flex flex-col items-start gap-2 p-3 rounded-xl border border-default bg-surface-sunken hover-bg-sunken hover:border-[color:var(--color-primary)]/60 hover:shadow-lg hover:shadow-[color:var(--color-primary)]/10 text-left transition-all group cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <Icon className="w-3.5 h-3.5 text-primary" />
                <span className="text-micro font-bold text-primary tracking-wider">{p.label}</span>
              </div>
              <p className="text-micro text-ink-muted group-hover:text-[color:var(--color-ink-strong)] leading-tight line-clamp-2">
                {p.text}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
