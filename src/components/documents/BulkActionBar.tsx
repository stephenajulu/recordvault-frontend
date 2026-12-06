import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Combine,
  Download,
  RotateCw,
  Tag as TagIcon,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BulkEditRequest,
  Correspondent,
  DocumentType,
  Tag,
} from '../../api/types';
import { ErrorBanner } from '../ui/StateBlocks';

interface BulkActionBarProps {
  selectedIds: number[];
  tags: Tag[];
  correspondents: Correspondent[];
  documentTypes: DocumentType[];
  isRunning: boolean;
  isDownloading: boolean;
  error: unknown;
  statusMessage: string | null;
  onRunBulkEdit: (request: BulkEditRequest) => Promise<void>;
  onDownloadZip: () => Promise<void>;
  onClearSelection: () => void;
}

type ActivePanel =
  | null
  | 'tags'
  | 'correspondent'
  | 'document_type'
  | 'rotate'
  | 'merge'
  | 'delete';

export function BulkActionBar({
  selectedIds,
  tags,
  correspondents,
  documentTypes,
  isRunning,
  isDownloading,
  error,
  statusMessage,
  onRunBulkEdit,
  onDownloadZip,
  onClearSelection,
}: BulkActionBarProps) {
  const [panel, setPanel] = useState<ActivePanel>(null);
  const [tagId, setTagId] = useState<string>('');
  const [tagMode, setTagMode] = useState<'add' | 'remove'>('add');
  const [correspondentId, setCorrespondentId] = useState<string>('');
  const [documentTypeId, setDocumentTypeId] = useState<string>('');
  const [rotateDegrees, setRotateDegrees] = useState<number>(90);
  const [deleteOriginalsOnMerge, setDeleteOriginalsOnMerge] = useState(false);

  if (selectedIds.length === 0) return null;

  const busy = isRunning || isDownloading;

  async function applyTagChange() {
    if (!tagId) return;
    const numericId = Number(tagId);
    await onRunBulkEdit({
      documents: selectedIds,
      method: 'modify_tags',
      parameters:
        tagMode === 'add'
          ? { add_tags: [numericId], remove_tags: [] }
          : { add_tags: [], remove_tags: [numericId] },
    });
    setPanel(null);
  }

  async function applyCorrespondent() {
    await onRunBulkEdit({
      documents: selectedIds,
      method: 'set_correspondent',
      parameters: {
        correspondent: correspondentId ? Number(correspondentId) : null,
      },
    });
    setPanel(null);
  }

  async function applyDocumentType() {
    await onRunBulkEdit({
      documents: selectedIds,
      method: 'set_document_type',
      parameters: {
        document_type: documentTypeId ? Number(documentTypeId) : null,
      },
    });
    setPanel(null);
  }

  async function applyRotate() {
    await onRunBulkEdit({
      documents: selectedIds,
      method: 'rotate',
      parameters: { degrees: rotateDegrees },
    });
    setPanel(null);
  }

  async function applyMerge() {
    if (selectedIds.length < 2) return;
    await onRunBulkEdit({
      documents: selectedIds,
      method: 'merge',
      parameters: {
        delete_originals: deleteOriginalsOnMerge,
      },
    });
    setPanel(null);
  }

  async function applyDelete() {
    await onRunBulkEdit({
      documents: selectedIds,
      method: 'delete',
      parameters: {},
    });
    setPanel(null);
  }

  return (
    <section
      aria-label="Bulk actions"
      className="mb-4 rounded border border-primary/40 bg-surface-elevated p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="mono-meta rounded-sm bg-primary-tint px-2.5 py-1 text-[11px] font-medium text-[var(--brand-accent-text)]">
            {selectedIds.length} selected
          </span>
          <button
            type="button"
            onClick={onClearSelection}
            disabled={busy}
            className="inline-flex min-h-[36px] items-center gap-1 text-xs text-muted hover:text-fg"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => setPanel((p) => (p === 'tags' ? null : 'tags'))}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg disabled:opacity-50"
          >
            <TagIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tags</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              setPanel((p) => (p === 'correspondent' ? null : 'correspondent'))
            }
            className="min-h-[40px] rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg disabled:opacity-50"
          >
            Correspondent
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              setPanel((p) => (p === 'document_type' ? null : 'document_type'))
            }
            className="min-h-[40px] rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg disabled:opacity-50"
          >
            Type
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => setPanel((p) => (p === 'rotate' ? null : 'rotate'))}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg disabled:opacity-50"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Rotate</span>
          </button>

          <button
            type="button"
            disabled={busy || selectedIds.length < 2}
            onClick={() => setPanel((p) => (p === 'merge' ? null : 'merge'))}
            title={
              selectedIds.length < 2
                ? 'Select at least 2 documents to merge'
                : 'Merge selected PDFs'
            }
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg disabled:opacity-45"
          >
            <Combine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Merge</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void onDownloadZip()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isDownloading ? 'Preparing ZIP…' : 'Download ZIP'}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => setPanel((p) => (p === 'delete' ? null : 'delete'))}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-danger/40 bg-danger/10 px-3 text-xs font-medium text-danger hover:bg-danger/20 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {panel === 'tags' ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <select
            aria-label="Tag operation"
            value={tagMode}
            onChange={(e) => setTagMode(e.target.value as 'add' | 'remove')}
            className="min-h-[40px] rounded-sm border border-input-border bg-bg px-2.5 text-xs text-fg"
          >
            <option value="add">Add tag</option>
            <option value="remove">Remove tag</option>
          </select>
          <select
            aria-label="Choose tag"
            value={tagId}
            onChange={(e) => setTagId(e.target.value)}
            className="min-h-[40px] min-w-[180px] rounded-sm border border-input-border bg-bg px-2.5 text-xs text-fg"
          >
            <option value="">Select tag…</option>
            {tags.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy || !tagId}
            onClick={() => void applyTagChange()}
            className="min-h-[40px] rounded-sm bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            Apply
          </button>
        </div>
      ) : null}

      {panel === 'correspondent' ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <select
            aria-label="Choose correspondent"
            value={correspondentId}
            onChange={(e) => setCorrespondentId(e.target.value)}
            className="min-h-[40px] min-w-[200px] rounded-sm border border-input-border bg-bg px-2.5 text-xs text-fg"
          >
            <option value="">Clear correspondent</option>
            {correspondents.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={() => void applyCorrespondent()}
            className="min-h-[40px] rounded-sm bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            Apply correspondent
          </button>
        </div>
      ) : null}

      {panel === 'document_type' ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <select
            aria-label="Choose document type"
            value={documentTypeId}
            onChange={(e) => setDocumentTypeId(e.target.value)}
            className="min-h-[40px] min-w-[200px] rounded-sm border border-input-border bg-bg px-2.5 text-xs text-fg"
          >
            <option value="">Clear document type</option>
            {documentTypes.map((dt) => (
              <option key={dt.id} value={dt.id}>
                {dt.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={() => void applyDocumentType()}
            className="min-h-[40px] rounded-sm bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            Apply type
          </button>
        </div>
      ) : null}

      {panel === 'rotate' ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <select
            aria-label="Rotation angle"
            value={rotateDegrees}
            onChange={(e) => setRotateDegrees(Number(e.target.value))}
            className="min-h-[40px] rounded-sm border border-input-border bg-bg px-2.5 text-xs text-fg"
          >
            <option value={90}>90° clockwise</option>
            <option value={180}>180°</option>
            <option value={270}>270° clockwise</option>
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={() => void applyRotate()}
            className="min-h-[40px] rounded-sm bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            Rotate {selectedIds.length} record{selectedIds.length === 1 ? '' : 's'}
          </button>
        </div>
      ) : null}

      {panel === 'merge' ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-fg">
              Combine {selectedIds.length} selected records into a single PDF
            </p>
            <label className="flex items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={deleteOriginalsOnMerge}
                onChange={(e) => setDeleteOriginalsOnMerge(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              <span>Delete original source documents after merging</span>
            </label>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void applyMerge()}
            className="min-h-[40px] rounded-sm bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            Confirm merge
          </button>
        </div>
      ) : null}

      {panel === 'delete' ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <p className="text-xs font-medium text-danger">
            Move {selectedIds.length} selected record
            {selectedIds.length === 1 ? '' : 's'} to trash?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => setPanel(null)}
              className="min-h-[40px] rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void applyDelete()}
              className="min-h-[40px] rounded-sm bg-danger px-4 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              Confirm delete
            </button>
          </div>
        </div>
      ) : null}

      {statusMessage ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-success">
          <span>{statusMessage}</span>
          {statusMessage.includes('delete') ? (
            <Link
              to="/manage?tab=trash"
              className="font-medium text-[var(--brand-accent-text)] underline"
            >
              Open Trash
            </Link>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <div className="mt-3">
          <ErrorBanner error={error} title="Bulk operation failed" />
        </div>
      ) : null}
    </section>
  );
}
