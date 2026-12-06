import { useState, type FormEvent } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import type { CustomField, CustomFieldDataType } from '../../api/types';
import type { CustomFieldPayload } from '../../api/endpoints/manage';
import { ErrorBanner } from '../ui/StateBlocks';

const DATA_TYPES: Array<{ value: CustomFieldDataType; label: string }> = [
  { value: 'string', label: 'Text (single line)' },
  { value: 'longtext', label: 'Long Text' },
  { value: 'integer', label: 'Integer' },
  { value: 'float', label: 'Decimal Number' },
  { value: 'monetary', label: 'Monetary' },
  { value: 'date', label: 'Date' },
  { value: 'boolean', label: 'Checkbox (Yes/No)' },
  { value: 'url', label: 'URL' },
  { value: 'select', label: 'Dropdown Select' },
  { value: 'documentlink', label: 'Document Link' },
];

interface CustomFieldsPanelProps {
  fields: CustomField[];
  isLoading: boolean;
  onCreate: (payload: CustomFieldPayload) => Promise<void>;
  onUpdate: (id: number, payload: Partial<CustomFieldPayload>) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function CustomFieldsPanel({
  fields,
  isLoading,
  onCreate,
  onUpdate,
  onDelete,
}: CustomFieldsPanelProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [dataType, setDataType] = useState<CustomFieldDataType>('string');
  const [selectOptionsText, setSelectOptionsText] = useState('');
  const [defaultCurrency, setDefaultCurrency] = useState('KES');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);

  function openCreate() {
    setEditingId(null);
    setName('');
    setDataType('string');
    setSelectOptionsText('');
    setDefaultCurrency('KES');
    setError(null);
    setShowForm(true);
  }

  function openEdit(cf: CustomField) {
    setEditingId(cf.id);
    setName(cf.name);
    setDataType(cf.data_type);
    setSelectOptionsText(
      cf.extra_data?.select_options?.map((o) => o.label).join('\n') ?? '',
    );
    setDefaultCurrency(cf.extra_data?.default_currency ?? 'KES');
    setError(null);
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError(new Error('Field name is required.'));
      return;
    }

    const extraData: CustomFieldPayload['extra_data'] =
      dataType === 'select'
        ? {
            select_options: selectOptionsText
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
              .map((label, idx) => ({ id: String(idx + 1), label })),
          }
        : dataType === 'monetary'
          ? { default_currency: defaultCurrency.trim() || 'KES' }
          : null;

    setSubmitting(true);
    setError(null);
    try {
      if (editingId !== null) {
        await onUpdate(editingId, {
          name: trimmedName,
          extra_data: extraData,
        });
      } else {
        await onCreate({
          name: trimmedName,
          data_type: dataType,
          extra_data: extraData,
        });
      }
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    setError(null);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Define structured metadata fields such as Reference ID, Case Number, or Invoice Amount.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Custom Field</span>
        </button>
      </div>

      {error ? (
        <ErrorBanner error={error} title="Custom field operation failed" />
      ) : null}

      {showForm ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded border border-primary/40 bg-surface p-5"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="font-display text-base font-semibold text-fg">
              {editingId !== null ? 'Edit Custom Field' : 'Create Custom Field'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Close form"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm text-muted hover:text-fg"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cf-name"
                className="mono-meta mb-1 block text-[10px] text-muted"
              >
                Field Name
              </label>
              <input
                id="cf-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Reference ID"
                className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cf-type"
                className="mono-meta mb-1 block text-[10px] text-muted"
              >
                Data Type
              </label>
              <select
                id="cf-type"
                value={dataType}
                disabled={editingId !== null}
                onChange={(e) =>
                  setDataType(e.target.value as CustomFieldDataType)
                }
                className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none disabled:opacity-60"
              >
                {DATA_TYPES.map((dt) => (
                  <option key={dt.value} value={dt.value}>
                    {dt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {dataType === 'select' ? (
            <div>
              <label
                htmlFor="cf-select-options"
                className="mono-meta mb-1 block text-[10px] text-muted"
              >
                Dropdown Options (One per line)
              </label>
              <textarea
                id="cf-select-options"
                rows={4}
                value={selectOptionsText}
                onChange={(e) => setSelectOptionsText(e.target.value)}
                placeholder={'Active\nClosed\nArchived'}
                className="w-full rounded border border-input-border bg-bg p-3 text-sm text-fg focus:border-primary focus:outline-none"
              />
            </div>
          ) : null}

          {dataType === 'monetary' ? (
            <div>
              <label
                htmlFor="cf-currency"
                className="mono-meta mb-1 block text-[10px] text-muted"
              >
                Default Currency Code
              </label>
              <input
                id="cf-currency"
                type="text"
                maxLength={3}
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value.toUpperCase())}
                className="min-h-[44px] w-32 rounded border border-input-border bg-bg px-3 font-mono text-sm text-fg"
              />
            </div>
          ) : null}

          <div className="flex items-center gap-2 border-t border-border pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded bg-primary px-5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {submitting
                ? 'Saving…'
                : editingId !== null
                  ? 'Update Field'
                  : 'Create Field'}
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
        <div className="h-24 animate-pulse rounded border border-border bg-surface" />
      ) : fields.length === 0 ? (
        <div className="rounded border border-border bg-surface px-4 py-12 text-center text-sm text-muted">
          No custom fields defined yet.
        </div>
      ) : (
        <div className="divide-y divide-border rounded border border-border bg-surface-elevated">
          {fields.map((cf) => (
            <div
              key={cf.id}
              className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-display text-sm font-semibold text-fg">
                  {cf.name}
                </p>
                <p className="mono-meta mt-0.5 text-[11px] text-muted">
                  Type: {cf.data_type} · {cf.document_count} records
                </p>
              </div>
              <div className="flex items-center gap-2">
                {confirmDeleteId === cf.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleDelete(cf.id)}
                      className="min-h-[38px] rounded-sm bg-danger px-3 text-xs font-medium text-white"
                    >
                      Confirm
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
                      onClick={() => openEdit(cf)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(cf.id)}
                      aria-label={`Delete ${cf.name}`}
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
