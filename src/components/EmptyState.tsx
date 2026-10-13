/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({ icon: Icon, title, subtitle, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="empty-state py-24 px-8 select-none" role="status">
      <div className="w-16 h-16 radius-lg bg-surface-sunken border border-default flex items-center justify-center">
        <Icon className="icon-lg text-ink-soft" aria-hidden="true" />
      </div>
      <h3 className="empty-state-title">{title}</h3>
      {subtitle && (
        <p className="text-body-sm text-ink-muted max-w-xs">{subtitle}</p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn btn-md btn-primary"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
