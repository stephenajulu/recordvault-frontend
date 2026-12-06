import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import type { Document } from '../../api/types';
import { formatDateTime } from '../../utils/records';
import { ErrorBanner } from '../ui/StateBlocks';

interface TrashPanelProps {
  documents: Document[];
  totalCount: number;
  isLoading: boolean;
  error: unknown;
  isMutating: boolean;
  onRestore: (ids: number[]) => Promise<void>;
  onEmptySelected: (ids: number[]) => Promise<void>;
  onEmptyAll: () => Promise<void>;
  onRetry: () => void;
}

export function TrashPanel({
  documents,
  totalCount,
  isLoading,
  error,
  isMutating,
  onRestore,
  onEmptySelected,
  onEmptyAll,
  onRetry,
}: TrashPanelProps) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [confirmEmptyAll, setConfirmEmptyAll] = useState(false);
  const [confirmPurgeId, setConfirmPurgeId] = useState<number | null>(null);
  const [mutationError, setMutationError] = useState<unknown>(null);

  const selectedList = Array.from(selectedIds);

  function toggle(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleAction(fn: () => Promise<void>, clearSelection = true) {
    setMutationError(null);
    try {
      await fn();
      if (clearSelection) setSelectedIds(new Set());
      setConfirmEmptyAll(false);
      setConfirmPurgeId(null);
    } catch (err) {
      setMutationError(err);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-xs text-muted">
          Deleted records remain recoverable here until permanently purged ({totalCount} in trash).
        </p>

        {documents.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {selectedList.length > 0 ? (
              <>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void handleAction(() => onRestore(selectedList))}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm bg-primary px-3.5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restore ({selectedList.length})</span>
                </button>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() =>
                    void handleAction(() => onEmptySelected(selectedList))
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-danger/40 bg-danger/10 px-3.5 text-xs font-medium text-danger hover:bg-danger/20 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete forever ({selectedList.length})</span>
                </button>
              </>
            ) : null}

            {confirmEmptyAll ? (
              <>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void handleAction(onEmptyAll)}
                  className="min-h-[40px] rounded-sm bg-danger px-3.5 text-xs font-medium text-white disabled:opacity-50"
                >
                  Confirm empty all
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEmptyAll(false)}
                  className="min-h-[40px] rounded-sm border border-border bg-surface px-3 text-xs text-fg"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={isMutating}
                onClick={() => setConfirmEmptyAll(true)}
                className="min-h-[40px] rounded-sm border border-border bg-surface-elevated px-3.5 text-xs font-medium text-muted hover:text-danger disabled:opacity-50"
              >
                Empty trash
              </button>
            )}
          </div>
        ) : null}
      </div>

      {error ? (
        <ErrorBanner
          error={error}
          title="Unable to load trash"
          onRetry={onRetry}
        />
      ) : null}

      {mutationError ? (
        <ErrorBanner error={mutationError} title="Trash action failed" />
      ) : null}

      {isLoading ? (
        <div className="h-24 animate-pulse rounded border border-border bg-surface" />
      ) : documents.length === 0 ? (
        <div className="rounded border border-border bg-surface px-4 py-12 text-center text-sm text-muted">
          Trash is empty.
        </div>
      ) : (
        <div className="divide-y divide-border rounded border border-border bg-surface-elevated">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <input
                  type="checkbox"
                  aria-label={`Select ${doc.title || `Record #${doc.id}`}`}
                  checked={selectedIds.has(doc.id)}
                  onChange={() => toggle(doc.id)}
                  className="h-4 w-4 shrink-0 rounded-sm border border-input-border accent-primary"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-semibold text-fg">
                    {doc.title ||
                      doc.original_file_name ||
                      `Record #${doc.id}`}
                  </p>
                  <p className="mono-meta mt-0.5 text-[11px] text-muted">
                    Deleted: {formatDateTime(doc.deleted_at)} · DOC-{doc.id}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() =>
                    void handleAction(() => onRestore([doc.id]), false)
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restore</span>
                </button>
                {confirmPurgeId === doc.id ? (
                  <>
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() =>
                        void handleAction(
                          () => onEmptySelected([doc.id]),
                          false,
                        )
                      }
                      className="min-h-[38px] rounded-sm bg-danger px-3 text-xs font-medium text-white"
                    >
                      Confirm purge
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmPurgeId(null)}
                      className="min-h-[38px] rounded-sm border border-border bg-surface px-3 text-xs text-fg"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={isMutating}
                    onClick={() => setConfirmPurgeId(doc.id)}
                    aria-label={`Permanently delete ${doc.title || doc.id}`}
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-sm border border-border bg-surface text-muted hover:border-danger/40 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
