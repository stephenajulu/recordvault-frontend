import { useState, type FormEvent } from 'react';
import { Edit3, Plus, Trash2, Workflow as WorkflowIcon, X } from 'lucide-react';
import type {
  Correspondent,
  DocumentType,
  StoragePath,
  Tag,
  Workflow,
  WorkflowAction,
  WorkflowRequest,
  WorkflowTrigger,
} from '../../api/types';
import { ErrorBanner } from '../ui/StateBlocks';

const TRIGGER_TYPES: Array<{ value: WorkflowTrigger['type']; label: string }> = [
  { value: 1, label: 'Consumption Started' },
  { value: 2, label: 'Document Added' },
  { value: 3, label: 'Document Updated' },
  { value: 4, label: 'Scheduled' },
  { value: 5, label: 'Manual' },
];

const ACTION_TYPES: Array<{ value: WorkflowAction['type']; label: string }> = [
  { value: 1, label: 'Assign Metadata' },
  { value: 2, label: 'Remove Metadata' },
  { value: 6, label: 'Move to Trash' },
];

const TRIGGER_MATCH_ALGORITHMS: Array<{
  value: WorkflowTrigger['matching_algorithm'];
  label: string;
}> = [
  { value: 0, label: 'None' },
  { value: 1, label: 'Any word' },
  { value: 2, label: 'All words' },
  { value: 3, label: 'Exact match' },
  { value: 4, label: 'Regular expression' },
  { value: 5, label: 'Fuzzy word' },
];

const SOURCE_OPTIONS = [
  { value: 1, label: 'Consume Folder' },
  { value: 2, label: 'API Upload' },
  { value: 3, label: 'Mail Fetch' },
  { value: 4, label: 'Web UI' },
];

interface WorkflowsPanelProps {
  workflows: Workflow[];
  isLoading: boolean;
  error: unknown;
  tags: Tag[];
  correspondents: Correspondent[];
  documentTypes: DocumentType[];
  storagePaths: StoragePath[];
  onCreate: (payload: WorkflowRequest) => Promise<void>;
  onUpdate: (id: number, payload: Partial<WorkflowRequest>) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

function emptyTrigger(): WorkflowTrigger {
  return {
    sources: [1, 2, 3, 4],
    type: 2,
    filter_filename: '',
    filter_path: '',
    matching_algorithm: 0,
    match: '',
    is_insensitive: true,
  };
}

function emptyAction(): WorkflowAction {
  return {
    type: 1,
    assign_title: '',
    assign_correspondent: null,
    assign_document_type: null,
    assign_storage_path: null,
    assign_tags: [],
  };
}

export function WorkflowsPanel({
  workflows,
  isLoading,
  error,
  tags,
  correspondents,
  documentTypes,
  storagePaths,
  onCreate,
  onUpdate,
  onDelete,
}: WorkflowsPanelProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [order, setOrder] = useState(0);
  const [enabled, setEnabled] = useState(true);
  const [trigger, setTrigger] = useState<WorkflowTrigger>(emptyTrigger);
  const [action, setAction] = useState<WorkflowAction>(emptyAction);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [mutationError, setMutationError] = useState<unknown>(null);

  function openCreate() {
    setEditingId(null);
    setName('');
    setOrder(workflows.length);
    setEnabled(true);
    setTrigger(emptyTrigger());
    setAction(emptyAction());
    setMutationError(null);
    setShowForm(true);
  }

  function openEdit(wf: Workflow) {
    setEditingId(wf.id);
    setName(wf.name);
    setOrder(wf.order);
    setEnabled(wf.enabled);
    setTrigger(wf.triggers[0] ? { ...wf.triggers[0] } : emptyTrigger());
    setAction(wf.actions[0] ? { ...wf.actions[0] } : emptyAction());
    setMutationError(null);
    setShowForm(true);
  }

  function toggleSource(src: number) {
    setTrigger((prev) => ({
      ...prev,
      sources: prev.sources.includes(src)
        ? prev.sources.filter((s) => s !== src)
        : [...prev.sources, src],
    }));
  }

  function toggleAssignTag(tagId: number) {
    setAction((prev) => {
      const current = prev.assign_tags ?? [];
      return {
        ...prev,
        assign_tags: current.includes(tagId)
          ? current.filter((t) => t !== tagId)
          : [...current, tagId],
      };
    });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) {
      setMutationError(new Error('Workflow name is required.'));
      return;
    }

    const payload: WorkflowRequest = {
      name: name.trim(),
      order,
      enabled,
      triggers: [
        {
          ...trigger,
          filter_filename: trigger.filter_filename?.trim() || null,
          filter_path: trigger.filter_path?.trim() || null,
          match: trigger.match.trim(),
        },
      ],
      actions: [
        {
          ...action,
          assign_title: action.assign_title?.trim() || null,
        },
      ],
    };

    setSubmitting(true);
    setMutationError(null);
    try {
      if (editingId !== null) {
        await onUpdate(editingId, payload);
      } else {
        await onCreate(payload);
      }
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      setMutationError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-xs text-muted">
          Automate classification, tagging, and routing when documents arrive or change.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Workflow</span>
        </button>
      </div>

      {error ? (
        <ErrorBanner error={error} title="Unable to load workflows" />
      ) : null}

      {mutationError ? (
        <ErrorBanner error={mutationError} title="Workflow save failed" />
      ) : null}

      {showForm ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded border border-primary/40 bg-surface p-5"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="font-display text-base font-semibold text-fg">
              {editingId !== null ? 'Edit Workflow' : 'Create Workflow'}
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="wf-name"
                className="mono-meta mb-1 block text-[10px] text-muted"
              >
                Workflow Name
              </label>
              <input
                id="wf-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Auto-classify Lease Agreements"
                className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
              />
            </div>

            <div>
              <label
                htmlFor="wf-order"
                className="mono-meta mb-1 block text-[10px] text-muted"
              >
                Execution Order
              </label>
              <input
                id="wf-order"
                type="number"
                value={order}
                onChange={(e) => setOrder(Number(e.target.value))}
                className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 font-mono text-sm text-fg"
              />
            </div>
          </div>

          <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-fg">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            <span>Workflow enabled</span>
          </label>

          <div className="space-y-3 border-t border-border pt-4">
            <p className="mono-meta text-[10px] font-medium text-fg">
              Trigger Condition
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="wf-trigger-type"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Trigger Event
                </label>
                <select
                  id="wf-trigger-type"
                  value={trigger.type}
                  onChange={(e) =>
                    setTrigger((prev) => ({
                      ...prev,
                      type: Number(e.target.value) as WorkflowTrigger['type'],
                    }))
                  }
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                >
                  {TRIGGER_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wf-filter-filename"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Filename Wildcard (Optional)
                </label>
                <input
                  id="wf-filter-filename"
                  type="text"
                  value={trigger.filter_filename ?? ''}
                  onChange={(e) =>
                    setTrigger((prev) => ({
                      ...prev,
                      filter_filename: e.target.value,
                    }))
                  }
                  placeholder="e.g. *invoice*.pdf"
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 font-mono text-xs text-fg"
                />
              </div>

              <div>
                <label
                  htmlFor="wf-match-algo"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Content Match Algorithm
                </label>
                <select
                  id="wf-match-algo"
                  value={trigger.matching_algorithm}
                  onChange={(e) =>
                    setTrigger((prev) => ({
                      ...prev,
                      matching_algorithm: Number(
                        e.target.value,
                      ) as WorkflowTrigger['matching_algorithm'],
                    }))
                  }
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                >
                  {TRIGGER_MATCH_ALGORITHMS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wf-match-text"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Match Pattern
                </label>
                <input
                  id="wf-match-text"
                  type="text"
                  disabled={trigger.matching_algorithm === 0}
                  value={trigger.match}
                  onChange={(e) =>
                    setTrigger((prev) => ({ ...prev, match: e.target.value }))
                  }
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <span className="mono-meta mb-1.5 block text-[10px] text-muted">
                Ingestion Sources
              </span>
              <div className="flex flex-wrap gap-2">
                {SOURCE_OPTIONS.map((src) => {
                  const active = trigger.sources.includes(src.value);
                  return (
                    <button
                      key={src.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSource(src.value)}
                      className={[
                        'mono-meta min-h-[34px] rounded-sm border px-2.5 text-[10px]',
                        active
                          ? 'border-primary bg-primary-tint text-[var(--brand-accent-text)]'
                          : 'border-border bg-bg text-muted',
                      ].join(' ')}
                    >
                      {src.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-4">
            <p className="mono-meta text-[10px] font-medium text-fg">Action</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="wf-action-type"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Action Type
                </label>
                <select
                  id="wf-action-type"
                  value={action.type}
                  onChange={(e) =>
                    setAction((prev) => ({
                      ...prev,
                      type: Number(e.target.value) as WorkflowAction['type'],
                    }))
                  }
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                >
                  {ACTION_TYPES.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              {action.type === 1 ? (
                <div>
                  <label
                    htmlFor="wf-assign-title"
                    className="mono-meta mb-1 block text-[10px] text-muted"
                  >
                    Title Template (Optional)
                  </label>
                  <input
                    id="wf-assign-title"
                    type="text"
                    value={action.assign_title ?? ''}
                    onChange={(e) =>
                      setAction((prev) => ({
                        ...prev,
                        assign_title: e.target.value,
                      }))
                    }
                    placeholder="e.g. {{ correspondent }} - {{ created_year }}"
                    className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 font-mono text-xs text-fg"
                  />
                </div>
              ) : null}
            </div>

            {action.type === 1 || action.type === 2 ? (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="wf-correspondent"
                      className="mono-meta mb-1 block text-[10px] text-muted"
                    >
                      Correspondent
                    </label>
                    <select
                      id="wf-correspondent"
                      value={action.assign_correspondent ?? ''}
                      onChange={(e) =>
                        setAction((prev) => ({
                          ...prev,
                          assign_correspondent: e.target.value
                            ? Number(e.target.value)
                            : null,
                        }))
                      }
                      className="min-h-[44px] w-full rounded border border-input-border bg-bg px-2.5 text-sm text-fg"
                    >
                      <option value="">No change</option>
                      {correspondents.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="wf-doc-type"
                      className="mono-meta mb-1 block text-[10px] text-muted"
                    >
                      Document Type
                    </label>
                    <select
                      id="wf-doc-type"
                      value={action.assign_document_type ?? ''}
                      onChange={(e) =>
                        setAction((prev) => ({
                          ...prev,
                          assign_document_type: e.target.value
                            ? Number(e.target.value)
                            : null,
                        }))
                      }
                      className="min-h-[44px] w-full rounded border border-input-border bg-bg px-2.5 text-sm text-fg"
                    >
                      <option value="">No change</option>
                      {documentTypes.map((dt) => (
                        <option key={dt.id} value={dt.id}>
                          {dt.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="wf-storage-path"
                      className="mono-meta mb-1 block text-[10px] text-muted"
                    >
                      Storage Path
                    </label>
                    <select
                      id="wf-storage-path"
                      value={action.assign_storage_path ?? ''}
                      onChange={(e) =>
                        setAction((prev) => ({
                          ...prev,
                          assign_storage_path: e.target.value
                            ? Number(e.target.value)
                            : null,
                        }))
                      }
                      className="min-h-[44px] w-full rounded border border-input-border bg-bg px-2.5 text-sm text-fg"
                    >
                      <option value="">No change</option>
                      {storagePaths.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {tags.length > 0 ? (
                  <div>
                    <span className="mono-meta mb-1.5 block text-[10px] text-muted">
                      Tags
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {tags.map((tag) => {
                        const active = (action.assign_tags ?? []).includes(
                          tag.id,
                        );
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleAssignTag(tag.id)}
                            className={[
                              'mono-meta min-h-[34px] rounded-sm border px-2.5 text-[10px]',
                              active
                                ? 'border-primary bg-primary-tint text-[var(--brand-accent-text)]'
                                : 'border-border bg-bg text-muted',
                            ].join(' ')}
                          >
                            {tag.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </>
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
                  ? 'Update Workflow'
                  : 'Create Workflow'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[44px] rounded border border-border bg-surface-elevated px-4 text-xs font-medium text-fg"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {isLoading ? (
        <div className="h-28 animate-pulse rounded border border-border bg-surface" />
      ) : workflows.length === 0 ? (
        <div className="rounded border border-border bg-surface px-4 py-12 text-center text-sm text-muted">
          No automated workflows configured yet.
        </div>
      ) : (
        <div className="divide-y divide-border rounded border border-border bg-surface-elevated">
          {workflows.map((wf) => {
            const triggerLabel =
              TRIGGER_TYPES.find((t) => t.value === wf.triggers[0]?.type)
                ?.label ?? 'Custom';
            return (
              <div
                key={wf.id}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <WorkflowIcon
                      className="h-4 w-4 text-muted"
                      aria-hidden="true"
                    />
                    <span className="font-display text-sm font-semibold text-fg">
                      {wf.name}
                    </span>
                    <span
                      className={[
                        'mono-meta rounded-sm px-1.5 py-0.5 text-[10px]',
                        wf.enabled
                          ? 'bg-success/15 text-success'
                          : 'bg-surface text-muted',
                      ].join(' ')}
                    >
                      {wf.enabled ? 'Enabled' : 'Paused'}
                    </span>
                  </div>
                  <p className="mono-meta mt-1 text-[11px] text-muted">
                    Order #{wf.order} · Trigger: {triggerLabel} ·{' '}
                    {wf.actions.length} action
                    {wf.actions.length === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdate(wf.id, { enabled: !wf.enabled })
                    }
                    className="min-h-[38px] rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg"
                  >
                    {wf.enabled ? 'Disable' : 'Enable'}
                  </button>
                  {confirmDeleteId === wf.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void onDelete(wf.id).then(() =>
                            setConfirmDeleteId(null),
                          )
                        }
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
                        onClick={() => openEdit(wf)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(wf.id)}
                        aria-label={`Delete ${wf.name}`}
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-sm border border-border bg-surface text-muted hover:border-danger/40 hover:text-danger"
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
