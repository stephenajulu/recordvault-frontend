import { useState, type FormEvent } from 'react';
import { Edit3, ExternalLink, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SavedView } from '../../api/types';
import { savedViewToArchiveFilters } from '../../utils/savedViews';
import { ErrorBanner } from '../ui/StateBlocks';

interface SavedViewsPanelProps {
  views: SavedView[];
  isLoading: boolean;
  error: unknown;
  onUpdate: (
    id: number,
    payload: { name: string; page_size: number | null; sort_reverse: boolean },
  ) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

function buildArchiveHref(view: SavedView): string {
  const mapped = savedViewToArchiveFilters(view);
  const params = new URLSearchParams();
  if (mapped.query) params.set('q', mapped.query);
  if (mapped.documentTypeId !== undefined) {
    params.set('type', String(mapped.documentTypeId));
  }
  if (mapped.correspondentId !== undefined) {
    params.set('correspondent', String(mapped.correspondentId));
  }
  if (mapped.tagIds.length > 0) params.set('tags', mapped.tagIds.join(','));
  if (mapped.createdFrom) params.set('from', mapped.createdFrom);
  if (mapped.createdTo) params.set('to', mapped.createdTo);
  if (mapped.ordering) params.set('sort', mapped.ordering);
  const qs = params.toString();
  return qs ? `/?${qs}` : '/';
}

export function SavedViewsPanel({
  views,
  isLoading,
  error,
  onUpdate,
  onDelete,
}: SavedViewsPanelProps) {
  const [editingView, setEditingView] = useState<SavedView | null>(null);
  const [name, setName] = useState('');
  const [pageSize, setPageSize] = useState<string>('');
  const [sortReverse, setSortReverse] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [mutationError, setMutationError] = useState<unknown>(null);

  function startEdit(view: SavedView) {
    setEditingView(view);
    setName(view.name);
    setPageSize(view.page_size !== null ? String(view.page_size) : '');
    setSortReverse(view.sort_reverse);
    setMutationError(null);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingView || !name.trim()) return;
    setSubmitting(true);
    setMutationError(null);
    try {
      await onUpdate(editingView.id, {
        name: name.trim(),
        page_size: pageSize ? Number(pageSize) : null,
        sort_reverse: sortReverse,
      });
      setEditingView(null);
    } catch (err) {
      setMutationError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted">
        Manage saved filter presets created from the Archive filter drawer.
      </p>

      {error ? (
        <ErrorBanner error={error} title="Unable to load saved views" />
      ) : null}

      {mutationError ? (
        <ErrorBanner
          error={mutationError}
          title="Saved view update failed"
        />
      ) : null}

      {editingView ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded border border-primary/40 bg-surface p-5"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="font-display text-base font-semibold text-fg">
              Edit Saved View
            </h3>
            <button
              type="button"
              aria-label="Close form"
              onClick={() => setEditingView(null)}
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm text-muted hover:text-fg"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sv-name"
                className="mono-meta mb-1 block text-[10px] text-muted"
              >
                View Name
              </label>
              <input
                id="sv-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
              />
            </div>

            <div>
              <label
                htmlFor="sv-pagesize"
                className="mono-meta mb-1 block text-[10px] text-muted"
              >
                Default Page Size
              </label>
              <select
                id="sv-pagesize"
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value)}
                className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
              >
                <option value="">Default (25)</option>
                <option value="25">25</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </select>
            </div>
          </div>

          <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-fg">
            <input
              type="checkbox"
              checked={sortReverse}
              onChange={(e) => setSortReverse(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            <span>Descending sort order</span>
          </label>

          <div className="flex items-center gap-2 border-t border-border pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded bg-primary px-5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {submitting ? 'Saving…' : 'Update View'}
            </button>
            <button
              type="button"
              onClick={() => setEditingView(null)}
              className="min-h-[44px] rounded border border-border bg-surface-elevated px-4 text-xs font-medium text-fg"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {isLoading ? (
        <div className="h-24 animate-pulse rounded border border-border bg-surface" />
      ) : views.length === 0 ? (
        <div className="rounded border border-border bg-surface px-4 py-12 text-center text-sm text-muted">
          No saved views created yet.
        </div>
      ) : (
        <div className="divide-y divide-border rounded border border-border bg-surface-elevated">
          {views.map((view) => (
            <div
              key={view.id}
              className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-display text-sm font-semibold text-fg">
                  {view.name}
                </p>
                <p className="mono-meta mt-0.5 text-[11px] text-muted">
                  {view.filter_rules.length} rule
                  {view.filter_rules.length === 1 ? '' : 's'} · Sort:{' '}
                  {view.sort_reverse ? '-' : ''}
                  {view.sort_field || 'created'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={buildArchiveHref(view)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-[var(--brand-accent-text)] hover:bg-bg"
                >
                  <span>Open</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                {confirmDeleteId === view.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        void onDelete(view.id).then(() =>
                          setConfirmDeleteId(null),
                        );
                      }}
                      className="min-h-[40px] rounded-sm bg-danger px-3 text-xs font-medium text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[40px] rounded-sm border border-border bg-surface px-3 text-xs text-fg"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => startEdit(view)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(view.id)}
                      aria-label={`Delete ${view.name}`}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-sm border border-border bg-surface text-muted hover:border-danger/40 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
