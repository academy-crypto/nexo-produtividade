/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Fase 2.4 — Exportar a conversa antes de limpar o histórico.
 *
 * Gera um ficheiro `.md` legível da conversa e dispara o download no browser.
 * Usado nos dois surfaces (balão flutuante e painel do Hub) antes de apagar o
 * histórico, para o utilizador nunca perder o conteúdo por limpar por engano.
 */

import { ChatMessage } from '../types';
import { stripMarkdownForPlainText } from './cleanText';

function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function conversationToMarkdown(messages: ChatMessage[]): string {
  const lines: string[] = ['# Conversa NEXO AI', ''];
  for (const m of messages) {
    const when = new Date(m.timestamp).toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
    const who = m.role === 'user' ? 'Utilizador' : 'NEXO AI';
    const provider = m.role === 'assistant' && m.provider ? ` · via ${m.provider}` : '';
    lines.push(`## ${who} — ${when}${provider}`, '', stripMarkdownForPlainText(m.content), '');
  }
  return lines.join('\n');
}

/** Descarrega a conversa como `.md`. Não faz nada se não houver mensagens. */
export function exportConversationAsMarkdown(messages: ChatMessage[]): void {
  if (messages.length === 0) return;
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  downloadTextFile(`nexo-ai-conversa-${stamp}.md`, conversationToMarkdown(messages), 'text/markdown');
}
