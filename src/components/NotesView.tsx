/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Wrapper do módulo Notas e Documentos.
 * Interface NotesViewProps preservada (Restrição 2).
 * Delega toda a renderização para NotesShell.
 */

import React from 'react';
import { Note, Task, Goal, Attachment, AISettings, NoteTemplate } from '../types';
import NotesShell from './notes/NotesShell';

interface NotesViewProps {
  notes: Note[];
  setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
  tasks: Task[];
  goals: Goal[];
  attachments: Attachment[];
  onUploadAttachment: (file: File, linked: { taskId?: string; noteId?: string }) => Promise<Attachment | null | undefined>;
  onDeleteAttachment: (attachment: Attachment) => Promise<boolean | undefined>;
  onDeleteNote: (id: string) => void | Promise<void>;
  onRestoreNote?: (id: string) => void;
  onCreateTaskWithSource?: (task: { title: string; priority: string; category: string; dueDate?: string; sourceNoteId: string }) => void;
  onAIContextualSearch?: (query: string, noteId: string) => Promise<string | null>;
  aiSettings?: AISettings;
  onCreateTaskViaAI?: (task: { title: string; priority: string; category: string; dueDate?: string }) => void;
  noteTemplates?: NoteTemplate[];
}

export default function NotesView(props: NotesViewProps) {
  return <NotesShell {...props} />;
}