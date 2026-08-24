/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/ai-conversations.repository.ts
 *
 * AI Conversations persistence repository (C1).
 * Handles storage of AI chat conversation history.
 */

import { supabase } from '../../supabaseClient';

/**
 * Fetches the AI conversation history for a user.
 * Returns an array of messages (limited to last 30 for performance).
 */
export async function fetchAIConversation(userId: string): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('ai_conversations')
      .select('messages')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('[ai-conversations] Error fetching AI conversation:', error);
    }
    return data?.messages || [];
  } catch {
    return [];
  }
}

/**
 * Saves the AI conversation history for a user.
 * Automatically limits to last 30 messages for performance (C3).
 */
export async function saveAIConversation(userId: string, messages: any[]): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('ai_conversations')
      .upsert({
        user_id: userId,
        messages: messages.slice(-30), // Limita às últimas 30 mensagens para performance (C3)
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' }); // Usa constraint user_unique

    if (error) {
      console.error('[ai-conversations] Error saving AI conversation:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[ai-conversations] Exception saving AI conversation:', err);
    return false;
  }
}
