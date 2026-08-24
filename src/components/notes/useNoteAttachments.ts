/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Hook de estado de anexos.
 * Portado do NotesView.tsx original (Restrição 3).
 * Responsabilidades: upload, download, exclusão de anexos.
 */

import { useState, useCallback } from 'react';
import { Attachment } from '../../types';
import { getAttachmentSignedUrl } from '../../data/repository';

interface UseNoteAttachmentsProps {
    onUploadAttachment: (file: File, linked: { taskId?: string; noteId?: string }) => Promise<Attachment | null | undefined>;
    onDeleteAttachment: (attachment: Attachment) => Promise<boolean | undefined>;
}

export function useNoteAttachments({ onUploadAttachment, onDeleteAttachment }: UseNoteAttachmentsProps) {
    // ── Estado ────────────────────────────────────────────────────
    const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
    const [downloadingAttachmentId, setDownloadingAttachmentId] = useState<string | null>(null);
    const [deletingAttachmentId, setDeletingAttachmentId] = useState<string | null>(null);
    const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);

    // ── Handlers ──────────────────────────────────────────────────

    const handleFileSelected = useCallback(
        async (e: React.ChangeEvent<HTMLInputElement>, selectedNoteId: string | null) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file || !selectedNoteId) return;

            setIsUploadingAttachment(true);
            setUploadFeedback(null);
            try {
                const result = await onUploadAttachment(file, { noteId: selectedNoteId });
                if (result) {
                    setUploadFeedback('Ficheiro enviado com sucesso!');
                } else {
                    setUploadFeedback('Falha ao enviar ficheiro.');
                }
            } catch {
                setUploadFeedback('Erro ao enviar ficheiro.');
            } finally {
                setIsUploadingAttachment(false);
                if (uploadFeedback) setTimeout(() => setUploadFeedback(null), 3000);
            }
        },
        [onUploadAttachment, uploadFeedback],
    );

    const handleDownloadAttachment = useCallback(async (attachment: Attachment) => {
        setDownloadingAttachmentId(attachment.id);
        try {
            const url = await getAttachmentSignedUrl(attachment.filePath);
            if (url) {
                const a = document.createElement('a');
                a.href = url;
                a.download = attachment.fileName;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                a.click();
            }
        } finally {
            setDownloadingAttachmentId(null);
        }
    }, []);

    const formatFileSize = (bytes?: number): string => {
        if (!bytes) return '';
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const handleDeleteAttachmentConfirm = (attachment: Attachment) => {
        setDeletingAttachmentId(attachment.id);
    };

    const handleDeleteAttachment = useCallback(
        async (attachmentId: string | null, onDeleteAttachmentProp: (attachment: Attachment) => Promise<boolean | undefined>) => {
            if (!attachmentId) return;
            // O attachment original precisa ser passado de fora
            // A lógica completa fica no NotesShell que tem acesso a attachments[]
            setDeletingAttachmentId(null);
        },
        [],
    );

    return {
        // Estado
        isUploadingAttachment,
        downloadingAttachmentId,
        setDownloadingAttachmentId,
        deletingAttachmentId,
        setDeletingAttachmentId,
        uploadFeedback,
        setUploadFeedback,
        // Handlers
        handleFileSelected,
        handleDownloadAttachment,
        formatFileSize,
        handleDeleteAttachmentConfirm,
    };
}