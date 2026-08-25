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
      <div className="w-24 h-24 rounded-full bg-violet-600/10 border border-violet-500/20 flex items-center justify-center mb-5 ai-glow">
        <Sparkles className="w-10 h-10 text-violet-400" />
      </div>
      <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6 max-w-xs leading-relaxed">
        Pergunte sobre produtividade, peça análises ou use os atalhos abaixo.
      </p>

      <div className="grid grid-cols-2 gap-2 w-full max-w-xs">
        {QUICK_PROMPTS.map((p) => {
          const Icon = p.icon;
          return (
            <button
              key={p.label}
              onClick={() => onSendMessage(p.text)}
              className="flex flex-col items-start gap-2 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 hover:border-violet-400/60 dark:hover:border-violet-500/60 hover:shadow-lg hover:shadow-violet-500/10 text-left transition-all group cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <Icon className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
                <span className="text-[11px] font-bold text-violet-500 dark:text-violet-400 tracking-wider">{p.label}</span>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-300 leading-tight line-clamp-2">
                {p.text}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
