/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Card de anexos: lista, download, exclusão com confirmação, upload.
 */

import React from 'react';
import { Attachment } from '../../types';

interface NoteAttachmentsCardProps {
    attachments: Attachment[];
    isUploading: boolean;
    downloadingId: string | null;
    uploadFeedback: string | null;
    onDownload: (attachment: Attachment) => void;
    onDeleteConfirm: (attachment: Attachment) => void;
    onFileSelected: (e: React.ChangeEvent<HTMLInputElement>) => void;
    formatFileSize: (bytes?: number) => string;
}

export default function NoteAttachmentsCard({
    attachments,
    isUploading,
    downloadingId,
    uploadFeedback,
    onDownload,
    onDeleteConfirm,
    onFileSelected,
    formatFileSize,
}: NoteAttachmentsCardProps) {
    return (
        <div className="space-y-2 pt-2 border-t notes-divider">
            <h4
                className="font-display text-micro font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
            >
                Anexos ({attachments.length})
            </h4>

            {/* Lista de anexos */}
            <div className="space-y-1">
                {attachments.map(a => (
                    <div
                        key={a.id}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded text-micro"
                        style={{
                            backgroundColor: 'var(--bg-elevated)',
                            border: '1px solid var(--border-subtle)',
                        }}
                    >
                        <div className="min-w-0 flex-1">
                            <p
                                className="truncate font-mono"
                                style={{ color: 'var(--text-primary)' }}
                            >
                                {a.fileName}
                            </p>
                            {a.fileSize !== undefined && (
                                <p className="text-micro" style={{ color: 'var(--text-muted)' }}>
                                    {formatFileSize(a.fileSize)}
                                </p>
                            )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            <button
                                onClick={() => onDownload(a)}
                                disabled={downloadingId === a.id}
                                className="p-1 rounded hover-bg-sunken transition-colors disabled:opacity-40"
                                style={{ color: 'var(--text-muted)' }}
                                title="Download"
                            >
                                ↓
                            </button>
                            <button
                                onClick={() => onDeleteConfirm(a)}
                                className="p-1 rounded hover-bg-error-soft transition-colors"
                                style={{ color: 'var(--danger)' }}
                                title="Excluir anexo"
                            >
                                ✕
                            </button>
                        </div>
                    </div>
                ))}
                {attachments.length === 0 && (
                    <p
                        className="text-micro italic py-1"
                        style={{ color: 'var(--text-muted)' }}
                    >
                        Nenhum anexo.
                    </p>
                )}
            </div>

            {/* Upload */}
            <label
                className="block w-full text-center px-3 py-1.5 rounded-lg text-micro font-semibold cursor-pointer transition-colors"
                style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-ink)',
                    border: '1px solid color-mix(in srgb, var(--color-primary) 20%, transparent)',
                }}
            >
                {isUploading ? 'Enviando...' : '📎 Upload'}
                <input
                    type="file"
                    onChange={onFileSelected}
                    className="hidden"
                    disabled={isUploading}
                />
            </label>

            {uploadFeedback && (
                <p
                    className="text-micro"
                    style={{
                        color: uploadFeedback.includes('sucesso') ? 'var(--success)' : 'var(--danger)',
                    }}
                >
                    {uploadFeedback}
                </p>
            )}
        </div>
    );
}