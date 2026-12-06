import { useState, type FormEvent } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import type { MatchingAlgorithm } from '../../api/types';
import { ErrorBanner } from '../ui/StateBlocks';

export const MATCHING_ALGORITHMS: Array<{
  value: MatchingAlgorithm;
  label: string;
}> = [
  { value: 0, label: 'None' },
  { value: 1, label: 'Any word' },
  { value: 2, label: 'All words' },
  { value: 3, label: 'Exact match' },
  { value: 4, label: 'Regular expression' },
  { value: 5, label: 'Fuzzy word' },
  { value: 6, label: 'Automatic (ML)' },
];

export interface MatchingItem {
  id: number;
  name: string;
  match: string;
  matching_algorithm: MatchingAlgorithm;
  is_insensitive: boolean;
  document_count: number;
  color?: string;
  is_inbox_tag?: boolean;
  path?: string;
}

export interface MatchingFormValues {
  name: string;
  match: string;
  matching_algorithm: MatchingAlgorithm;
  is_insensitive: boolean;
  color: string;
  is_inbox_tag: boolean;
  path: string;
}

interface MatchingTaxonomyPanelProps {
  singularLabel: string;
  pluralLabel: string;
  items: MatchingItem[];
  isLoading: boolean;
  mode: 'tag' | 'storage_path' | 'standard';
  onCreate: (values: MatchingFormValues) => Promise<void>;
  onUpdate: (id: number, values: MatchingFormValues) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const DEFAULT_FORM: MatchingFormValues = {
  name: '',
  match: '',
  matching_algorithm: 1,
  is_insensitive: true,
  color: '#1D4ED8',
  is_inbox_tag: false,
  path: '',
};

export function MatchingTaxonomyPanel({
  singularLabel,
  pluralLabel,
  items,
  isLoading,
  mode,
  onCreate,
  onUpdate,
  onDelete,
}: MatchingTaxonomyPanelProps) {
  const [filterText, setFilterText] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<MatchingFormValues>(DEFAULT_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);

  const filtered = items.filter((item) =>
    item.name.toLowerCase().includes(filterText.trim().toLowerCase()),
  );

  function openCreate() {
    setEditingId(null);
    setForm(DEFAULT_FORM);
    setError(null);
    setShowForm(true);
  }

  function openEdit(item: MatchingItem) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      match: item.match ?? '',
      matching_algorithm: item.matching_algorithm ?? 0,
      is_insensitive: item.is_insensitive ?? true,
      color: item.color ?? '#1D4ED8',
      is_inbox_tag: Boolean(item.is_inbox_tag),
      path: item.path ?? '',
    });
    setError(null);
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError(new Error(`${singularLabel} name is required.`));
      return;
    }
    if (mode === 'storage_path' && !form.path.trim()) {
      setError(new Error('Storage path template is required.'));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (editingId !== null) {
        await onUpdate(editingId, { ...form, name: form.name.trim() });
      } else {
        await onCreate({ ...form, name: form.name.trim() });
      }
      setShowForm(false);
      setEditingId(null);
      setForm(DEFAULT_FORM);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    setError(null);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          aria-label={`Filter ${pluralLabel.toLowerCase()}`}
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder={`Filter ${pluralLabel.toLowerCase()}…`}
          className="min-h-[44px] w-full max-w-xs rounded border border-input-border bg-bg px-3 text-sm text-fg placeholder:text-muted focus:border-primary focus:outline-none"
        />
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New {singularLabel}</span>
        </button>
      </div>

      {error ? (
        <ErrorBanner
          error={error}
          title={`${singularLabel} operation failed`}
        />
      ) : null}

      {showForm ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded border border-primary/40 bg-surface p-5"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="font-display text-base font-semibold text-fg">
              {editingId !== null
                ? `Edit ${singularLabel}`
                : `Create ${singularLabel}`}
            </h3>
            <button
              type="button"
              aria-label="Close form"
              onClick={() => setShowForm(false)}
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm text-muted hover:text-fg"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tax-name"
                className="mono-meta mb-1 block text-[10px] text-muted"
              >
                Name
              </label>
              <input
                id="tax-name"
                type="text"
                required
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none"
              />
            </div>

            {mode === 'tag' ? (
              <div>
                <label
                  htmlFor="tag-color"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Badge Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="tag-color"
                    type="color"
                    value={form.color}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, color: e.target.value }))
                    }
                    className="h-[44px] w-14 cursor-pointer rounded border border-input-border bg-bg p-1"
                  />
                  <input
                    type="text"
                    aria-label="Color hex value"
                    value={form.color}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, color: e.target.value }))
                    }
                    className="min-h-[44px] flex-1 rounded border border-input-border bg-bg px-3 font-mono text-sm text-fg"
                  />
                </div>
              </div>
            ) : mode === 'storage_path' ? (
              <div>
                <label
                  htmlFor="sp-path"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Path Template
                </label>
                <input
                  id="sp-path"
                  type="text"
                  required
                  value={form.path}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, path: e.target.value }))
                  }
                  placeholder="e.g. {correspondent}/{created_year}/{title}"
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 font-mono text-xs text-fg focus:border-primary focus:outline-none"
                />
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tax-algo"
                className="mono-meta mb-1 block text-[10px] text-muted"
              >
                Matching Algorithm
              </label>
              <select
                id="tax-algo"
                value={form.matching_algorithm}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    matching_algorithm: Number(
                      e.target.value,
                    ) as MatchingAlgorithm,
                  }))
                }
                className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none"
              >
                {MATCHING_ALGORITHMS.map((alg) => (
                  <option key={alg.value} value={alg.value}>
                    {alg.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tax-match"
                className="mono-meta mb-1 block text-[10px] text-muted"
              >
                Match Pattern
              </label>
              <input
                id="tax-match"
                type="text"
                disabled={form.matching_algorithm === 0 || form.matching_algorithm === 6}
                value={form.match}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, match: e.target.value }))
                }
                placeholder="Keywords or regex pattern"
                className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-fg">
              <input
                type="checkbox"
                checked={form.is_insensitive}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    is_insensitive: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-primary"
              />
              <span>Case-insensitive matching</span>
            </label>

            {mode === 'tag' ? (
              <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-fg">
                <input
                  type="checkbox"
                  checked={form.is_inbox_tag}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      is_inbox_tag: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-primary"
                />
                <span>Inbox tag (auto-applied to newly ingested records)</span>
              </label>
            ) : null}
          </div>

          <div className="flex items-center gap-2 border-t border-border pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded bg-primary px-5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {submitting
                ? 'Saving…'
                : editingId !== null
                  ? `Update ${singularLabel}`
                  : `Create ${singularLabel}`}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[44px] rounded border border-border bg-surface-elevated px-4 text-xs font-medium text-fg hover:bg-bg"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {isLoading ? (
        <div className="space-y-2">
          <div className="h-14 animate-pulse rounded border border-border bg-surface" />
          <div className="h-14 animate-pulse rounded border border-border bg-surface" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded border border-border bg-surface px-4 py-12 text-center text-sm text-muted">
          No {pluralLabel.toLowerCase()} found.
        </div>
      ) : (
        <div className="divide-y divide-border rounded border border-border bg-surface-elevated">
          {filtered.map((item) => {
            const algLabel =
              MATCHING_ALGORITHMS.find(
                (a) => a.value === item.matching_algorithm,
              )?.label ?? 'None';
            const confirming = confirmDeleteId === item.id;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {mode === 'tag' ? (
                      <span
                        className="inline-block h-3 w-3 shrink-0 rounded-full border border-border"
                        style={{ backgroundColor: item.color || '#1D4ED8' }}
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="font-display text-sm font-semibold text-fg">
                      {item.name}
                    </span>
                    {item.is_inbox_tag ? (
                      <span className="mono-meta rounded-sm bg-primary-tint px-1.5 py-0.5 text-[10px] text-[var(--brand-accent-text)]">
                        Inbox
                      </span>
                    ) : null}
                  </div>
                  <p className="mono-meta mt-1 truncate text-[11px] text-muted">
                    {item.document_count} records · Match: {algLabel}
                    {item.match ? ` ("${item.match}")` : ''}
                    {mode === 'storage_path' && item.path
                      ? ` · Path: ${item.path}`
                      : ''}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {confirming ? (
                    <>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => void handleDelete(item.id)}
                        className="min-h-[38px] rounded-sm bg-danger px-3 text-xs font-medium text-white disabled:opacity-50"
                      >
                        {deletingId === item.id ? 'Deleting…' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[38px] rounded-sm border border-border bg-surface px-3 text-xs text-fg"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        aria-label={`Edit ${item.name}`}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-sm border border-border bg-surface text-muted hover:border-danger/40 hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
