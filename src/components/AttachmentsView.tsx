import React, { useState, useMemo } from 'react';
import {
  Paperclip,
  Download,
  Trash2,
  Unlink,
  Search,
  ListFilter,
  Loader2,
  ExternalLink,
  FileText,
  CheckSquare,
  Flag,
  HardDrive,
  AlertCircle,
} from 'lucide-react';
import { Attachment, ActiveTab } from '../types';
import { getAttachmentSignedUrl, deleteAttachmentFile, unlinkAttachment } from '../data/repository';
import ConfirmDialog from './ConfirmDialog';

interface AttachmentsViewProps {
  attachments: Attachment[];
  setAttachments: React.Dispatch<React.SetStateAction<Attachment[]>>;
  setActiveTab: (tab: ActiveTab) => void;
}

type AttachmentFilter = 'all' | 'task' | 'note' | 'goal' | 'orphan';

const FILTER_LABEL: Record<AttachmentFilter, string> = {
  all: 'Todos',
  task: 'Vinculados a Tarefas',
  note: 'Vinculados a Notas',
  goal: 'Vinculados a Metas',
  orphan: 'Sem vínculo',
};

const FILTER_ICON: Record<AttachmentFilter, typeof Paperclip> = {
  all: Paperclip,
  task: CheckSquare,
  note: FileText,
  goal: Flag,
  orphan: AlertCircle,
};

function formatFileSize(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function getLinkedEntityLabel(att: Attachment): { label: string; tab: ActiveTab } | null {
  if (att.linkedTaskId) return { label: 'Tarefa', tab: 'tasks' };
  if (att.linkedNoteId) return { label: 'Nota', tab: 'notes' };
  if (att.linkedGoalId) return { label: 'Meta', tab: 'goals' };
  return null;
}

export default function AttachmentsView({
  attachments,
  setAttachments,
  setActiveTab,
}: AttachmentsViewProps) {
  const [filter, setFilter] = useState<AttachmentFilter>('all');
  const [search, setSearch] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmUnlinkId, setConfirmUnlinkId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = [...attachments];

    if (filter === 'task') list = list.filter(a => a.linkedTaskId);
    else if (filter === 'note') list = list.filter(a => a.linkedNoteId);
    else if (filter === 'goal') list = list.filter(a => a.linkedGoalId);
    else if (filter === 'orphan') list = list.filter(a => !a.linkedTaskId && !a.linkedNoteId && !a.linkedGoalId);

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(a => a.fileName.toLowerCase().includes(q));
    }

    return list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [attachments, filter, search]);

  const handleDownload = async (att: Attachment) => {
    setDownloadingId(att.id);
    try {
      const url = await getAttachmentSignedUrl(att.filePath);
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    const att = attachments.find(a => a.id === id);
    if (!att) return;
    const ok = await deleteAttachmentFile(att);
    if (ok) setAttachments(prev => prev.filter(a => a.id !== id));
    setConfirmDeleteId(null);
  };

  const handleUnlink = async (id: string) => {
    const ok = await unlinkAttachment(id);
    if (ok) {
      setAttachments(prev => prev.map(a =>
        a.id === id ? { ...a, linkedTaskId: undefined, linkedNoteId: undefined, linkedGoalId: undefined } : a
      ));
    }
    setConfirmUnlinkId(null);
  };

  const FilterIcon = FILTER_ICON[filter];

  return (
    <div className="space-y-5" id="attachments-view">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink-strong">Anexos</h2>
          <p className="text-sm text-ink-muted mt-0.5">
            Ficheiros enviados — {attachments.length} no total
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Search className="w-4 h-4 text-ink-soft shrink-0" />
          <input aria-label="Buscar por nome"
            type="text"
            placeholder="Buscar por nome..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input w-40 sm:w-48"
          />
          <ListFilter className="w-4 h-4 text-ink-soft shrink-0 ml-1" />
          <select aria-label="Filtrar anexos"
            value={filter}
            onChange={e => setFilter(e.target.value as AttachmentFilter)}
            className="select"
          >
            {(Object.keys(FILTER_LABEL) as AttachmentFilter[]).map(k => (
              <option key={k} value={k}>{FILTER_LABEL[k]}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-surface border border-default rounded-xl divide-y divide-soft">
        {filtered.length === 0 && (
          <div className="flex flex-col items-center py-14 text-center px-4">
            <HardDrive className="w-8 h-8 text-ink-soft mb-2" />
            <p className="text-sm text-ink-muted">
              {attachments.length === 0
                ? 'Nenhum anexo enviado ainda.'
                : 'Nenhum anexo corresponde ao filtro atual.'}
            </p>
          </div>
        )}

        {filtered.map(att => {
          const linked = getLinkedEntityLabel(att);
          return (
            <div key={att.id} className="flex items-center gap-3 px-4 py-3">
              <div className="w-8 h-8 rounded-lg bg-info-soft flex items-center justify-center shrink-0">
                <Paperclip className="w-4 h-4 text-info" />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-ink truncate">
                  {att.fileName}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-micro text-ink-soft">
                    {formatFileSize(att.fileSize)}
                  </span>
                  {att.mimeType && (
                    <>
                      <span className="text-ink-soft">·</span>
                      <span className="text-micro text-ink-soft truncate max-w-[120px]">
                        {att.mimeType}
                      </span>
                    </>
                  )}
                  <span className="text-ink-soft">·</span>
                  <span className="text-micro text-ink-soft">
                    {formatDate(att.createdAt)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {linked && (
                  <button
                    onClick={() => setActiveTab(linked.tab)}
                    title={`Ir para ${linked.label}`}
                    className="p-1.5 rounded-lg hover-bg-sunken text-ink-soft hover-text-primary transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}

                {linked && (
                  <button
                    onClick={() => setConfirmUnlinkId(att.id)}
                    title="Desvincular"
                    className="p-1.5 rounded-lg hover-bg-sunken text-ink-soft hover:text-[color:var(--color-warning-ink)] transition-colors"
                  >
                    <Unlink className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  onClick={() => handleDownload(att)}
                  disabled={downloadingId === att.id}
                  title="Transferir"
                  className="p-1.5 rounded-lg hover-bg-sunken text-ink-soft hover-text-success transition-colors disabled:opacity-50"
                >
                  {downloadingId === att.id
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    : <Download className="w-3.5 h-3.5" />
                  }
                </button>

                <button
                  onClick={() => setConfirmDeleteId(att.id)}
                  title="Apagar definitivamente"
                  className="p-1.5 rounded-lg hover-bg-sunken text-ink-soft hover-text-error transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={confirmDeleteId !== null}
        title="Apagar Anexo"
        message="Este anexo será apagado permanentemente do armazenamento. Esta ação não pode ser desfeita."
        confirmLabel="Apagar"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={() => confirmDeleteId && handleDelete(confirmDeleteId)}
        onCancel={() => setConfirmDeleteId(null)}
      />

      <ConfirmDialog
        open={confirmUnlinkId !== null}
        title="Desvincular Anexo"
        message="O anexo será desvinculado da entidade, mas o ficheiro permanecerá no armazenamento."
        confirmLabel="Desvincular"
        cancelLabel="Cancelar"
        variant="default"
        onConfirm={() => confirmUnlinkId && handleUnlink(confirmUnlinkId)}
        onCancel={() => setConfirmUnlinkId(null)}
      />
    </div>
  );
}
