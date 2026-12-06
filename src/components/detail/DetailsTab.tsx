import { useEffect, useState, type FormEvent } from 'react';
import { Check, Save } from 'lucide-react';
import type {
  Correspondent,
  CustomField,
  CustomFieldInstance,
  Document,
  DocumentType,
  PatchedDocumentRequest,
  StoragePath,
  Tag,
} from '../../api/types';
import { ErrorBanner } from '../ui/StateBlocks';

interface DetailsTabProps {
  doc: Document;
  tags: Tag[];
  correspondents: Correspondent[];
  documentTypes: DocumentType[];
  storagePaths: StoragePath[];
  customFields: CustomField[];
  isSaving: boolean;
  saveError: unknown;
  onSave: (payload: PatchedDocumentRequest) => Promise<void>;
}

function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

export function DetailsTab({
  doc,
  tags,
  correspondents,
  documentTypes,
  storagePaths,
  customFields,
  isSaving,
  saveError,
  onSave,
}: DetailsTabProps) {
  const [title, setTitle] = useState(doc.title);
  const [asn, setAsn] = useState(
    doc.archive_serial_number !== null ? String(doc.archive_serial_number) : '',
  );
  const [createdDate, setCreatedDate] = useState(
    toDateInputValue(doc.created_date || doc.created),
  );
  const [correspondent, setCorrespondent] = useState<string>(
    doc.correspondent !== null ? String(doc.correspondent) : '',
  );
  const [documentType, setDocumentType] = useState<string>(
    doc.document_type !== null ? String(doc.document_type) : '',
  );
  const [storagePath, setStoragePath] = useState<string>(
    doc.storage_path !== null ? String(doc.storage_path) : '',
  );
  const [selectedTags, setSelectedTags] = useState<number[]>(doc.tags);
  const [customValues, setCustomValues] = useState<
    Record<number, string | boolean>
  >({});
  const [validationError, setValidationError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setTitle(doc.title);
    setAsn(
      doc.archive_serial_number !== null
        ? String(doc.archive_serial_number)
        : '',
    );
    setCreatedDate(toDateInputValue(doc.created_date || doc.created));
    setCorrespondent(
      doc.correspondent !== null ? String(doc.correspondent) : '',
    );
    setDocumentType(
      doc.document_type !== null ? String(doc.document_type) : '',
    );
    setStoragePath(doc.storage_path !== null ? String(doc.storage_path) : '');
    setSelectedTags(doc.tags);

    const nextCf: Record<number, string | boolean> = {};
    for (const item of doc.custom_fields ?? []) {
      if (typeof item.value === 'boolean') {
        nextCf[item.field] = item.value;
      } else if (item.value !== null && item.value !== undefined) {
        nextCf[item.field] = String(item.value);
      }
    }
    setCustomValues(nextCf);
    setValidationError(null);
  }, [doc]);

  const canEdit = doc.user_can_change;

  function toggleTag(id: number) {
    if (!canEdit) return;
    setSelectedTags((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canEdit) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setValidationError('Document title is required.');
      return;
    }

    let parsedAsn: number | null = null;
    if (asn.trim().length > 0) {
      const n = Number(asn.trim());
      if (!Number.isInteger(n) || n < 0) {
        setValidationError('Archive Serial Number must be a non-negative integer.');
        return;
      }
      parsedAsn = n;
    }

    setValidationError(null);
    setSavedNotice(false);

    const nextCustomFields: CustomFieldInstance[] = [];
    for (const cf of customFields) {
      const raw = customValues[cf.id];
      if (cf.data_type === 'boolean') {
        if (raw !== undefined) {
          nextCustomFields.push({ field: cf.id, value: Boolean(raw) });
        }
        continue;
      }
      const strVal = typeof raw === 'string' ? raw.trim() : '';
      if (strVal.length === 0) continue;
      if (cf.data_type === 'integer') {
        const parsed = Number.parseInt(strVal, 10);
        if (Number.isNaN(parsed)) {
          setValidationError(`${cf.name} must be an integer.`);
          return;
        }
        nextCustomFields.push({ field: cf.id, value: parsed });
      } else if (cf.data_type === 'float') {
        const parsed = Number.parseFloat(strVal);
        if (Number.isNaN(parsed)) {
          setValidationError(`${cf.name} must be a number.`);
          return;
        }
        nextCustomFields.push({ field: cf.id, value: parsed });
      } else {
        nextCustomFields.push({ field: cf.id, value: strVal });
      }
    }

    const payload: PatchedDocumentRequest = {
      title: trimmedTitle,
      archive_serial_number: parsedAsn,
      created_date: createdDate || undefined,
      correspondent: correspondent ? Number(correspondent) : null,
      document_type: documentType ? Number(documentType) : null,
      storage_path: storagePath ? Number(storagePath) : null,
      tags: selectedTags,
      custom_fields: nextCustomFields,
    };

    await onSave(payload);
    setSavedNotice(true);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {!canEdit ? (
        <div className="rounded border border-border bg-surface px-3.5 py-2.5 text-xs text-muted">
          Read-only access: your account does not have permission to edit metadata on this record.
        </div>
      ) : null}

      {validationError ? (
        <div
          role="alert"
          className="rounded border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-fg"
        >
          {validationError}
        </div>
      ) : null}

      {saveError ? (
        <ErrorBanner error={saveError} title="Could not save metadata" />
      ) : null}

      {savedNotice && !isSaving && !saveError ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded border border-success/40 bg-success/10 px-3.5 py-2.5 text-sm text-fg"
        >
          <Check className="h-4 w-4 text-success" aria-hidden="true" />
          <span>Record metadata updated.</span>
        </div>
      ) : null}

      <div>
        <label
          htmlFor="doc-title"
          className="mono-meta mb-1.5 block text-[10px] text-muted"
        >
          Document Title
        </label>
        <input
          id="doc-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={!canEdit || isSaving}
          className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none disabled:opacity-65"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="doc-asn"
            className="mono-meta mb-1.5 block text-[10px] text-muted"
          >
            Archive Serial Number (ASN)
          </label>
          <input
            id="doc-asn"
            type="number"
            min={0}
            step={1}
            value={asn}
            onChange={(e) => setAsn(e.target.value)}
            disabled={!canEdit || isSaving}
            placeholder="Unassigned"
            className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 font-mono text-sm text-fg focus:border-primary focus:outline-none disabled:opacity-65"
          />
        </div>

        <div>
          <label
            htmlFor="doc-created"
            className="mono-meta mb-1.5 block text-[10px] text-muted"
          >
            Created Date
          </label>
          <input
            id="doc-created"
            type="date"
            value={createdDate}
            onChange={(e) => setCreatedDate(e.target.value)}
            disabled={!canEdit || isSaving}
            className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none disabled:opacity-65"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="doc-correspondent"
            className="mono-meta mb-1.5 block text-[10px] text-muted"
          >
            Correspondent
          </label>
          <select
            id="doc-correspondent"
            value={correspondent}
            onChange={(e) => setCorrespondent(e.target.value)}
            disabled={!canEdit || isSaving}
            className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none disabled:opacity-65"
          >
            <option value="">None</option>
            {correspondents.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="doc-type"
            className="mono-meta mb-1.5 block text-[10px] text-muted"
          >
            Document Type
          </label>
          <select
            id="doc-type"
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value)}
            disabled={!canEdit || isSaving}
            className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none disabled:opacity-65"
          >
            <option value="">Unclassified</option>
            {documentTypes.map((dt) => (
              <option key={dt.id} value={dt.id}>
                {dt.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="doc-storage-path"
          className="mono-meta mb-1.5 block text-[10px] text-muted"
        >
          Storage Path
        </label>
        <select
          id="doc-storage-path"
          value={storagePath}
          onChange={(e) => setStoragePath(e.target.value)}
          disabled={!canEdit || isSaving}
          className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none disabled:opacity-65"
        >
          <option value="">Default archive path</option>
          {storagePaths.map((sp) => (
            <option key={sp.id} value={sp.id}>
              {sp.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <span className="mono-meta mb-2 block text-[10px] text-muted">
          Tags
        </span>
        {tags.length === 0 ? (
          <p className="text-xs text-muted">No tags configured in this workspace.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const active = selectedTags.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  disabled={!canEdit || isSaving}
                  aria-pressed={active}
                  onClick={() => toggleTag(tag.id)}
                  className={[
                    'mono-meta min-h-[36px] rounded-sm border px-2.5 text-[11px] transition-colors disabled:opacity-65',
                    active
                      ? 'border-primary bg-primary-tint font-medium text-[var(--brand-accent-text)]'
                      : 'border-border bg-surface text-muted hover:text-fg',
                  ].join(' ')}
                >
                  {tag.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {customFields.length > 0 ? (
        <div className="space-y-3 border-t border-border pt-4">
          <p className="mono-meta text-[10px] text-muted">Custom Fields</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {customFields.map((cf) => {
              const val = customValues[cf.id];
              const inputId = `cf-${cf.id}`;

              if (cf.data_type === 'boolean') {
                return (
                  <label
                    key={cf.id}
                    htmlFor={inputId}
                    className="flex min-h-[44px] items-center gap-2.5 rounded border border-border bg-surface px-3 text-sm text-fg"
                  >
                    <input
                      id={inputId}
                      type="checkbox"
                      checked={Boolean(val)}
                      disabled={!canEdit || isSaving}
                      onChange={(e) =>
                        setCustomValues((prev) => ({
                          ...prev,
                          [cf.id]: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-primary"
                    />
                    <span>{cf.name}</span>
                  </label>
                );
              }

              if (cf.data_type === 'select' && cf.extra_data?.select_options) {
                return (
                  <div key={cf.id}>
                    <label
                      htmlFor={inputId}
                      className="mono-meta mb-1 block text-[10px] text-muted"
                    >
                      {cf.name}
                    </label>
                    <select
                      id={inputId}
                      value={typeof val === 'string' ? val : ''}
                      disabled={!canEdit || isSaving}
                      onChange={(e) =>
                        setCustomValues((prev) => ({
                          ...prev,
                          [cf.id]: e.target.value,
                        }))
                      }
                      className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none disabled:opacity-65"
                    >
                      <option value="">Unset</option>
                      {cf.extra_data.select_options.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              return (
                <div key={cf.id}>
                  <label
                    htmlFor={inputId}
                    className="mono-meta mb-1 block text-[10px] text-muted"
                  >
                    {cf.name}
                  </label>
                  <input
                    id={inputId}
                    type={
                      cf.data_type === 'date'
                        ? 'date'
                        : cf.data_type === 'url'
                          ? 'url'
                          : cf.data_type === 'integer' ||
                              cf.data_type === 'float'
                            ? 'number'
                            : 'text'
                    }
                    step={cf.data_type === 'float' ? 'any' : undefined}
                    value={typeof val === 'string' ? val : ''}
                    disabled={!canEdit || isSaving}
                    onChange={(e) =>
                      setCustomValues((prev) => ({
                        ...prev,
                        [cf.id]: e.target.value,
                      }))
                    }
                    className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none disabled:opacity-65"
                  />
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {canEdit ? (
        <div className="border-t border-border pt-4">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-60 sm:w-auto"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{isSaving ? 'Saving changes…' : 'Save metadata'}</span>
          </button>
        </div>
      ) : null}
    </form>
  );
}
