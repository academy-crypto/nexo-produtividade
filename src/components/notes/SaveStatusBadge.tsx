/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Badge de status de salvamento do editor.
 * Estados: idle (salvo), dirty (não salvo), saving (salvando), saved (confirmado), error (falha).
 */

import React from 'react';
import type { SaveStatus } from './notesTypes';

interface SaveStatusBadgeProps {
    status: SaveStatus;
}

const STATUS_CONFIG: Record<SaveStatus, { label: string; dotClass: string }> = {
    idle: { label: 'Salvo', dotClass: 'bg-border-strong' },
    dirty: { label: 'Não salvo', dotClass: 'bg-warning' },
    saving: { label: 'Salvando...', dotClass: 'pulse-dot bg-warning' },
    saved: { label: 'Salvo', dotClass: 'bg-success' },
    error: { label: 'Erro ao salvar', dotClass: 'bg-error' },
};

export default function SaveStatusBadge({ status }: SaveStatusBadgeProps) {
    const config = STATUS_CONFIG[status];

    return (
        <span
            className="inline-flex items-center gap-1.5 text-micro font-mono select-none"
            style={{ color: 'var(--text-muted)' }}
            title={config.label}
        >
            {/* Dot indicador */}
            <span
                className={`w-1.5 h-1.5 rounded-full ${config.dotClass}`}
                style={{ flexShrink: 0 }}
            />
            {/* Label */}
            <span className="hidden sm:inline">{config.label}</span>
        </span>
    );
}