/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/attachments.repository.ts
 *
 * Attachments and Storage repository (Fase 5.2).
 * Handles file uploads, downloads, and metadata management.
 * 
 * Operations are immediate (not part of saveUserData/fetchUserData cycle).
 */

import { supabase } from '../../supabaseClient';
import type { Attachment } from '../../types';

const ATTACHMENTS_BUCKET = 'attachments';

/**
 * Busca todos os anexos do utilizador (metadados). Chamado uma vez no load
 * inicial; o App.tsx mantém a lista em estado e a atualiza após cada
 * upload/exclusão, sem precisar rebuscar tudo de novo.
 */
export async function fetchAttachments(userId: string): Promise<Attachment[]> {
  if (userId === 'offline-dev-admin') return [];

  const { data, error } = await supabase
    .from('attachments')
    .select('*')
    .eq('user_id', userId);

  if (error) {
    console.error('[attachments] fetchAttachments error:', error);
    return [];
  }

  return (data || []).map(a => ({
    id: a.id,
    fileName: a.file_name,
    filePath: a.file_path,
    fileSize: a.file_size || undefined,
    mimeType: a.mime_type || undefined,
    linkedTaskId: a.linked_task_id || undefined,
    linkedNoteId: a.linked_note_id || undefined,
    linkedGoalId: a.linked_goal_id || undefined,
    createdAt: a.created_at || new Date().toISOString(),
  }));
}

/**
 * Faz upload de um ficheiro para o bucket privado e regista os metadados.
 * Path adotado: "{userId}/{uuid}-{nomeOriginal}" — necessário para a política
 * de Storage RLS (compara o primeiro segmento do path com auth.uid()).
 */
export async function uploadAttachment(
  userId: string,
  file: File,
  linked: { taskId?: string; noteId?: string; goalId?: string }
): Promise<Attachment | null> {
  try {
    const uniquePrefix = Math.random().toString(36).substring(2, 10);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `${userId}/${uniquePrefix}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from(ATTACHMENTS_BUCKET)
      .upload(filePath, file, { cacheControl: '3600', upsert: false });

    if (uploadError) {
      console.error('[attachments] uploadAttachment storage error:', uploadError);
      return null;
    }

    const { data, error: insertError } = await supabase
      .from('attachments')
      .insert({
        user_id: userId,
        linked_task_id: linked.taskId || null,
        linked_note_id: linked.noteId || null,
        linked_goal_id: linked.goalId || null,
        file_name: file.name,
        file_path: filePath,
        file_size: file.size,
        mime_type: file.type || null,
      })
      .select()
      .single();

    if (insertError || !data) {
      console.error('[attachments] uploadAttachment insert error:', insertError);
      // Ficheiro já subiu mas o registo falhou — remove o órfão do Storage
      await supabase.storage.from(ATTACHMENTS_BUCKET).remove([filePath]);
      return null;
    }

    return {
      id: data.id,
      fileName: data.file_name,
      filePath: data.file_path,
      fileSize: data.file_size || undefined,
      mimeType: data.mime_type || undefined,
      linkedTaskId: data.linked_task_id || undefined,
      linkedNoteId: data.linked_note_id || undefined,
      linkedGoalId: data.linked_goal_id || undefined,
      createdAt: data.created_at || new Date().toISOString(),
    };
  } catch (err) {
    console.error('[attachments] uploadAttachment exception:', err);
    return null;
  }
}

/** Remove o ficheiro do Storage e o registo de metadados. */
export async function deleteAttachmentFile(attachment: Attachment): Promise<boolean> {
  try {
    await supabase.storage.from(ATTACHMENTS_BUCKET).remove([attachment.filePath]);
    const { error } = await supabase.from('attachments').delete().eq('id', attachment.id);
    if (error) {
      console.error('[attachments] deleteAttachmentFile db error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[attachments] deleteAttachmentFile exception:', err);
    return false;
  }
}

/**
 * Fase 6.2 — Desvincula um anexo de uma tarefa/nota sem apagar o ficheiro.
 * Usado quando o usuário exclui a tarefa/nota mas escolhe manter o anexo
 * (fica sem vínculo, mas não é perdido do Storage nem da tabela).
 */
export async function unlinkAttachment(attachmentId: string): Promise<boolean> {
  const { error } = await supabase
    .from('attachments')
    .update({ linked_task_id: null, linked_note_id: null, linked_goal_id: null })
    .eq('id', attachmentId);

  if (error) {
    console.error('[attachments] unlinkAttachment error:', error);
    return false;
  }
  return true;
}

/** Gera uma URL assinada temporária (60 min) para pré-visualizar/baixar o ficheiro privado. */
export async function getAttachmentSignedUrl(filePath: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(ATTACHMENTS_BUCKET)
    .createSignedUrl(filePath, 60 * 60);

  if (error || !data) {
    console.error('[attachments] getAttachmentSignedUrl error:', error);
    return null;
  }
  return data.signedUrl;
}
