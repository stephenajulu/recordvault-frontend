import { useState, type FormEvent } from 'react';
import { Bookmark, BookmarkPlus, Trash2, X } from 'lucide-react';
import type {
  Correspondent,
  DocumentType,
  SavedView,
  Tag,
} from '../../api/types';
import type { ArchiveFilterState } from '../../utils/savedViews';
import { ErrorBanner } from '../ui/StateBlocks';

interface FilterDrawerProps {
  open: boolean;
  filters: ArchiveFilterState;
  documentTypes: DocumentType[];
  correspondents: Correspondent[];
  tags: Tag[];
  savedViews: SavedView[];
  savedViewsLoading: boolean;
  savedViewsError: unknown;
  isSavingView: boolean;
  saveViewError: unknown;
  onClose: () => void;
  onUpdateFilters: (patch: Partial<ArchiveFilterState>) => void;
  onApplySavedView: (view: SavedView) => void;
  onCreateSavedView: (name: string) => Promise<void>;
  onDeleteSavedView: (id: number) => Promise<void>;
  onClearAll: () => void;
}

export function FilterDrawer({
  open,
  filters,
  documentTypes,
  correspondents,
  tags,
  savedViews,
  savedViewsLoading,
  savedViewsError,
  isSavingView,
  saveViewError,
  onClose,
  onUpdateFilters,
  onApplySavedView,
  onCreateSavedView,
  onDeleteSavedView,
  onClearAll,
}: FilterDrawerProps) {
  const [newViewName, setNewViewName] = useState('');
  const [deletingViewId, setDeletingViewId] = useState<number | null>(null);

  if (!open) return null;

  function toggleTag(tagId: number) {
    const exists = filters.tagIds.includes(tagId);
    const next = exists
      ? filters.tagIds.filter((id) => id !== tagId)
      : [...filters.tagIds, tagId];
    onUpdateFilters({ tagIds: next });
  }

  async function handleCreateView(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = newViewName.trim();
    if (!trimmed) return;
    await onCreateSavedView(trimmed);
    setNewViewName('');
  }

  async function handleDeleteView(id: number) {
    setDeletingViewId(id);
    try {
      await onDeleteSavedView(id);
    } finally {
      setDeletingViewId(null);
    }
  }

  return (
    <aside
      id="archive-filter-drawer"
      aria-label="Archive filters and saved views"
      className="rounded border border-border bg-surface p-5"
    >
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div>
          <h2 className="mono-meta text-[11px] font-medium text-fg">
            Filters &amp; Saved Views
          </h2>
          <p className="text-xs text-muted">
            Narrow records by classification, dates, or saved presets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClearAll}
            className="mono-meta min-h-[36px] px-2 text-[10px] text-[var(--brand-accent-text)] hover:underline"
          >
            Reset all
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filter drawer"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm border border-border bg-surface-elevated text-fg hover:bg-bg"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label
            htmlFor="drawer-doc-type"
            className="mono-meta mb-1 block text-[10px] text-muted"
          >
            Document Type
          </label>
          <select
            id="drawer-doc-type"
            value={filters.documentTypeId ?? ''}
            onChange={(e) =>
              onUpdateFilters({
                documentTypeId: e.target.value
                  ? Number(e.target.value)
                  : undefined,
              })
            }
            className="min-h-[44px] w-full rounded border border-input-border bg-surface-elevated px-2.5 text-sm text-fg focus:border-primary focus:outline-none"
          >
            <option value="">All types</option>
            {documentTypes.map((dt) => (
              <option key={dt.id} value={dt.id}>
                {dt.name} ({dt.document_count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="drawer-correspondent"
            className="mono-meta mb-1 block text-[10px] text-muted"
          >
            Correspondent
          </label>
          <select
            id="drawer-correspondent"
            value={filters.correspondentId ?? ''}
            onChange={(e) =>
              onUpdateFilters({
                correspondentId: e.target.value
                  ? Number(e.target.value)
                  : undefined,
              })
            }
            className="min-h-[44px] w-full rounded border border-input-border bg-surface-elevated px-2.5 text-sm text-fg focus:border-primary focus:outline-none"
          >
            <option value="">All correspondents</option>
            {correspondents.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.document_count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="drawer-created-from"
            className="mono-meta mb-1 block text-[10px] text-muted"
          >
            Created From
          </label>
          <input
            id="drawer-created-from"
            type="date"
            value={filters.createdFrom}
            onChange={(e) => onUpdateFilters({ createdFrom: e.target.value })}
            className="min-h-[44px] w-full rounded border border-input-border bg-surface-elevated px-2.5 text-sm text-fg focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="drawer-created-to"
            className="mono-meta mb-1 block text-[10px] text-muted"
          >
            Created To
          </label>
          <input
            id="drawer-created-to"
            type="date"
            value={filters.createdTo}
            onChange={(e) => onUpdateFilters({ createdTo: e.target.value })}
            className="min-h-[44px] w-full rounded border border-input-border bg-surface-elevated px-2.5 text-sm text-fg focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="drawer-sort"
            className="mono-meta mb-1 block text-[10px] text-muted"
          >
            Sort Order
          </label>
          <select
            id="drawer-sort"
            value={filters.ordering}
            onChange={(e) => onUpdateFilters({ ordering: e.target.value })}
            className="min-h-[44px] w-full rounded border border-input-border bg-surface-elevated px-2.5 text-sm text-fg focus:border-primary focus:outline-none"
          >
            {filters.query.trim().length > 0 ? (
              <option value="score">Best match</option>
            ) : null}
            <option value="-created">Date created (newest)</option>
            <option value="created">Date created (oldest)</option>
            <option value="-added">Recently added</option>
            <option value="-modified">Recently modified</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>
      </div>

      {tags.length > 0 ? (
        <div className="mt-4 border-t border-border pt-4">
          <span className="mono-meta mb-2 block text-[10px] text-muted">
            Tags (Match all selected)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => {
              const active = filters.tagIds.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTag(tag.id)}
                  className={[
                    'mono-meta min-h-[34px] rounded-sm border px-2.5 text-[11px] transition-colors',
                    active
                      ? 'border-primary bg-primary-tint font-medium text-[var(--brand-accent-text)]'
                      : 'border-border bg-surface-elevated text-muted hover:text-fg',
                  ].join(' ')}
                >
                  {tag.name} ({tag.document_count})
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="mt-4 border-t border-border pt-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <span className="mono-meta inline-flex items-center gap-1.5 text-[10px] text-muted">
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            Saved Views
          </span>

          <form
            onSubmit={handleCreateView}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              aria-label="New saved view name"
              value={newViewName}
              onChange={(e) => setNewViewName(e.target.value)}
              placeholder="Save current view as…"
              className="min-h-[38px] rounded-sm border border-input-border bg-surface-elevated px-2.5 text-xs text-fg placeholder:text-muted focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSavingView || newViewName.trim().length === 0}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-border bg-surface-elevated px-3 text-xs font-medium text-fg hover:bg-bg disabled:opacity-50"
            >
              <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isSavingView ? 'Saving…' : 'Save view'}</span>
            </button>
          </form>
        </div>

        {saveViewError ? (
          <div className="mt-3">
            <ErrorBanner error={saveViewError} title="Unable to save view" />
          </div>
        ) : null}

        {savedViewsError ? (
          <div className="mt-3">
            <ErrorBanner
              error={savedViewsError}
              title="Unable to load saved views"
            />
          </div>
        ) : savedViewsLoading ? (
          <div className="mt-3 h-9 w-48 animate-pulse rounded-sm bg-surface-elevated" />
        ) : savedViews.length === 0 ? (
          <p className="mt-2 text-xs text-muted">
            No saved views yet. Apply filters above and save a preset for quick access.
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {savedViews.map((view) => (
              <div
                key={view.id}
                className="inline-flex items-center overflow-hidden rounded-sm border border-border bg-surface-elevated"
              >
                <button
                  type="button"
                  onClick={() => onApplySavedView(view)}
                  className="min-h-[36px] px-3 text-xs font-medium text-fg hover:bg-bg hover:text-[var(--brand-accent-text)]"
                >
                  {view.name}
                </button>
                <button
                  type="button"
                  aria-label={`Delete saved view ${view.name}`}
                  disabled={deletingViewId === view.id}
                  onClick={() => void handleDeleteView(view.id)}
                  className="inline-flex min-h-[36px] min-w-[32px] items-center justify-center border-l border-border text-muted hover:bg-danger/10 hover:text-danger disabled:opacity-45"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
