import { useEffect, useRef, useState, type DragEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileUp,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { ApiError } from '../api/client';
import { uploadDocument } from '../api/endpoints/documents';
import { acknowledgeTasks, fetchTasks } from '../api/endpoints/tasks';
import type { TaskItem } from '../api/types';
import { useTaxonomies } from '../hooks/useTaxonomies';
import { formatDateTime } from '../utils/records';
import { ErrorBanner } from '../components/ui/StateBlocks';

interface QueuedFile {
  localId: string;
  file: File;
  title: string;
  status: 'queued' | 'uploading' | 'submitted' | 'error';
  taskUuid?: string;
  error?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function extractTaskFilename(task: TaskItem): string {
  const input = task.input_data;
  if (input && typeof input === 'object') {
    if (typeof input.filename === 'string' && input.filename.length > 0) {
      return input.filename;
    }
    if (
      typeof input.original_filename === 'string' &&
      input.original_filename.length > 0
    ) {
      return input.original_filename;
    }
  }
  return task.task_type_display || task.task_type;
}

function extractTaskError(task: TaskItem): string | null {
  if (task.status !== 'failure') return null;
  if (typeof task.result_data === 'string') return task.result_data;
  if (task.result_data && typeof task.result_data === 'object') {
    const err =
      task.result_data.error ??
      task.result_data.message ??
      task.result_data.result;
    if (typeof err === 'string' && err.length > 0) return err;
  }
  return 'Processing failed. Verify the file format and try again.';
}

function formatUploadError(err: unknown): string {
  const raw =
    err instanceof ApiError
      ? err.detail
      : err instanceof Error
        ? err.message
        : 'Upload failed.';

  if (
    raw.includes('not supported') &&
    (raw.includes('officedocument') ||
      raw.includes('msword') ||
      raw.includes('ms-excel') ||
      raw.includes('ms-powerpoint') ||
      raw.includes('oasis.opendocument'))
  ) {
    return 'Office documents (.docx, .xlsx, .pptx) require document-conversion support (Tika & Gotenberg) on the archive server, or save as PDF before uploading.';
  }
  if (raw.includes('not supported')) {
    return 'This file format is not enabled on the archive server. Upload a PDF, image (PNG/JPEG/TIFF), or plain text file.';
  }
  return raw;
}

export function UploadPage() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const [correspondentId, setCorrespondentId] = useState<string>('');
  const [documentTypeId, setDocumentTypeId] = useState<string>('');
  const [storagePathId, setStoragePathId] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [pollBoostUntil, setPollBoostUntil] = useState<number>(0);

  const taxonomies = useTaxonomies();

  const tasksQuery = useQuery({
    queryKey: ['tasks', 'ingestion'],
    queryFn: ({ signal }) => fetchTasks({ acknowledged: false, pageSize: 40 }, signal),
    refetchInterval: (query) => {
      const items = query.state.data ?? [];
      const hasActive = items.some(
        (t) => t.status === 'pending' || t.status === 'started',
      );
      if (hasActive || Date.now() < pollBoostUntil) {
        return 2500;
      }
      return false;
    },
  });

  const previousSuccessCountRef = useRef<number>(0);
  useEffect(() => {
    const tasks = tasksQuery.data ?? [];
    const successCount = tasks.filter((t) => t.status === 'success').length;
    if (successCount > previousSuccessCountRef.current) {
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['taxonomies'] });
    }
    previousSuccessCountRef.current = successCount;
  }, [tasksQuery.data, queryClient]);

  const acknowledgeMutation = useMutation({
    mutationFn: ({ ids, all }: { ids: number[]; all?: boolean }) =>
      acknowledgeTasks(ids, Boolean(all)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks', 'ingestion'] });
    },
  });

  function enqueueFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    setQueue((prev) => [
      ...prev,
      ...incoming.map((file) => ({
        localId: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        title: '',
        status: 'queued' as const,
      })),
    ]);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      enqueueFiles(e.dataTransfer.files);
    }
  }

  function toggleTag(id: number) {
    setSelectedTags((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function processQueue() {
    const pendingItems = queue.filter(
      (item) => item.status === 'queued' || item.status === 'error',
    );
    if (pendingItems.length === 0 || isUploading) return;

    setIsUploading(true);
    setPollBoostUntil(Date.now() + 20_000);

    for (const item of pendingItems) {
      setQueue((prev) =>
        prev.map((q) =>
          q.localId === item.localId
            ? { ...q, status: 'uploading', error: undefined }
            : q,
        ),
      );

      try {
        const taskUuid = await uploadDocument({
          file: item.file,
          title: item.title || undefined,
          correspondent: correspondentId ? Number(correspondentId) : undefined,
          documentType: documentTypeId ? Number(documentTypeId) : undefined,
          storagePath: storagePathId ? Number(storagePathId) : undefined,
          tags: selectedTags.length > 0 ? selectedTags : undefined,
        });

        setQueue((prev) =>
          prev.map((q) =>
            q.localId === item.localId
              ? { ...q, status: 'submitted', taskUuid }
              : q,
          ),
        );
        void queryClient.invalidateQueries({ queryKey: ['tasks', 'ingestion'] });
      } catch (err) {
        const message = formatUploadError(err);
        setQueue((prev) =>
          prev.map((q) =>
            q.localId === item.localId
              ? { ...q, status: 'error', error: message }
              : q,
          ),
        );
      }
    }

    setIsUploading(false);
    void tasksQuery.refetch();
  }

  const queuedCount = queue.filter(
    (q) => q.status === 'queued' || q.status === 'error',
  ).length;
  const tasks = tasksQuery.data ?? [];
  const completedTaskIds = tasks
    .filter((t) => t.status === 'success' || t.status === 'failure')
    .map((t) => t.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 border-b border-border pb-5">
        <p className="mono-meta text-[11px] text-muted">Document Ingestion</p>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-fg">
          Upload Records
        </h1>
        <p className="mt-1 text-sm text-muted">
          Drop scanned PDFs or office documents to index, OCR, and file them into
          your archive.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={[
              'flex flex-col items-center justify-center rounded border-2 border-dashed px-6 py-12 text-center transition-colors',
              isDragging
                ? 'border-primary bg-primary-tint'
                : 'border-border bg-surface',
            ].join(' ')}
          >
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded border border-border bg-surface-elevated text-fg">
              <FileUp className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="font-display text-base font-medium text-fg">
              Drag and drop files here
            </p>
            <p className="mt-1 text-xs text-muted">
              Supports PDF, PNG, JPEG, TIFF, and plain text up to 100 MB per file.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              aria-label="Choose files to upload"
              className="sr-only"
              onChange={(e) => {
                if (e.target.files) {
                  enqueueFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded border border-border bg-surface-elevated px-4 text-xs font-medium text-fg transition-colors hover:bg-bg"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Select files from device</span>
            </button>
          </div>

          <section
            aria-label="Default ingestion metadata"
            className="rounded border border-border bg-surface-elevated p-5"
          >
            <h2 className="mono-meta text-[11px] font-medium text-fg">
              Optional Batch Classification
            </h2>
            <p className="mt-1 text-xs text-muted">
              Leave fields blank to let automatic classification rules assign them.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="upload-correspondent"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Correspondent
                </label>
                <select
                  id="upload-correspondent"
                  value={correspondentId}
                  onChange={(e) => setCorrespondentId(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-2.5 text-sm text-fg focus:border-primary focus:outline-none"
                >
                  <option value="">Auto-detect</option>
                  {taxonomies.correspondents.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="upload-doc-type"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Document Type
                </label>
                <select
                  id="upload-doc-type"
                  value={documentTypeId}
                  onChange={(e) => setDocumentTypeId(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-2.5 text-sm text-fg focus:border-primary focus:outline-none"
                >
                  <option value="">Auto-detect</option>
                  {taxonomies.documentTypes.map((dt) => (
                    <option key={dt.id} value={dt.id}>
                      {dt.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="upload-storage-path"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Storage Path
                </label>
                <select
                  id="upload-storage-path"
                  value={storagePathId}
                  onChange={(e) => setStoragePathId(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-2.5 text-sm text-fg focus:border-primary focus:outline-none"
                >
                  <option value="">Default path</option>
                  {taxonomies.storagePaths.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {taxonomies.tags.length > 0 ? (
              <div className="mt-4">
                <span className="mono-meta mb-2 block text-[10px] text-muted">
                  Apply Tags
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {taxonomies.tags.map((tag) => {
                    const active = selectedTags.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTag(tag.id)}
                        className={[
                          'mono-meta min-h-[36px] rounded-sm border px-2.5 text-[11px] transition-colors',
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
              </div>
            ) : null}
          </section>

          {queue.length > 0 ? (
            <section
              aria-label="Upload queue"
              className="rounded border border-border bg-surface-elevated"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3">
                <span className="mono-meta text-[11px] font-medium text-fg">
                  Upload Queue ({queue.length})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => setQueue([])}
                    className="min-h-[40px] rounded-sm border border-border bg-surface-elevated px-3 text-xs font-medium text-muted hover:text-fg disabled:opacity-50"
                  >
                    Clear list
                  </button>
                  <button
                    type="button"
                    disabled={isUploading || queuedCount === 0}
                    onClick={() => void processQueue()}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-sm bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
                  >
                    {isUploading ? (
                      <>
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Uploading…</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Upload {queuedCount} file{queuedCount === 1 ? '' : 's'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <ul className="divide-y divide-border">
                {queue.map((item) => (
                  <li
                    key={item.localId}
                    className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-fg">
                          {item.file.name}
                        </span>
                        <span className="mono-meta shrink-0 text-[10px] text-muted">
                          {formatBytes(item.file.size)}
                        </span>
                      </div>
                      {item.status === 'queued' || item.status === 'error' ? (
                        <input
                          type="text"
                          aria-label={`Optional custom title for ${item.file.name}`}
                          value={item.title}
                          onChange={(e) =>
                            setQueue((prev) =>
                              prev.map((q) =>
                                q.localId === item.localId
                                  ? { ...q, title: e.target.value }
                                  : q,
                              ),
                            )
                          }
                          placeholder="Optional title override (defaults to filename)"
                          className="min-h-[36px] w-full rounded-sm border border-border bg-bg px-2.5 text-xs text-fg placeholder:text-muted focus:border-primary focus:outline-none"
                        />
                      ) : null}
                      {item.error ? (
                        <p className="text-xs text-danger">{item.error}</p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={[
                          'mono-meta rounded-sm px-2 py-1 text-[10px]',
                          item.status === 'submitted'
                            ? 'bg-success/15 text-success'
                            : item.status === 'error'
                              ? 'bg-danger/15 text-danger'
                              : item.status === 'uploading'
                                ? 'bg-primary-tint text-[var(--brand-accent-text)]'
                                : 'bg-surface text-muted',
                        ].join(' ')}
                      >
                        {item.status === 'submitted'
                          ? 'Queued for OCR'
                          : item.status === 'uploading'
                            ? 'Uploading'
                            : item.status === 'error'
                              ? 'Failed'
                              : 'Ready'}
                      </span>
                      {item.status !== 'uploading' ? (
                        <button
                          type="button"
                          aria-label={`Remove ${item.file.name}`}
                          onClick={() =>
                            setQueue((prev) =>
                              prev.filter((q) => q.localId !== item.localId),
                            )
                          }
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm text-muted hover:bg-danger/10 hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside
          aria-label="Background processing queue"
          className="space-y-4 lg:col-span-5"
        >
          <div className="rounded border border-border bg-surface-elevated">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 py-3">
              <div>
                <h2 className="mono-meta text-[11px] font-medium text-fg">
                  Processing Status
                </h2>
                <p className="text-[11px] text-muted">
                  Live OCR &amp; indexing pipeline
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {completedTaskIds.length > 0 ? (
                  <button
                    type="button"
                    disabled={acknowledgeMutation.isPending}
                    onClick={() =>
                      acknowledgeMutation.mutate({ ids: completedTaskIds })
                    }
                    className="min-h-[36px] rounded-sm border border-border bg-surface-elevated px-2.5 text-xs font-medium text-fg hover:bg-bg disabled:opacity-50"
                  >
                    Dismiss completed
                  </button>
                ) : null}
                <button
                  type="button"
                  aria-label="Refresh processing tasks"
                  onClick={() => void tasksQuery.refetch()}
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm border border-border bg-surface-elevated text-fg hover:bg-bg"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${tasksQuery.isFetching ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            <div className="p-4">
              {tasksQuery.isError ? (
                <ErrorBanner
                  error={tasksQuery.error}
                  title="Unable to fetch tasks"
                  onRetry={() => void tasksQuery.refetch()}
                />
              ) : tasksQuery.isLoading ? (
                <div className="space-y-2.5">
                  <div className="h-14 animate-pulse rounded border border-border bg-surface" />
                  <div className="h-14 animate-pulse rounded border border-border bg-surface" />
                </div>
              ) : tasks.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted">
                  No pending or unacknowledged processing tasks.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {tasks.map((task) => {
                    const docId = task.related_document_ids[0];
                    const errText = extractTaskError(task);
                    const isActive =
                      task.status === 'pending' || task.status === 'started';

                    return (
                      <li key={task.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-fg">
                              {extractTaskFilename(task)}
                            </p>
                            <p className="mono-meta mt-0.5 text-[10px] text-muted">
                              {task.task_type_display || task.task_type} ·{' '}
                              {formatDateTime(task.date_created)}
                              {task.duration_seconds !== null
                                ? ` · ${task.duration_seconds.toFixed(1)}s`
                                : ''}
                            </p>
                          </div>

                          <span
                            className={[
                              'mono-meta inline-flex shrink-0 items-center gap-1 rounded-sm px-2 py-0.5 text-[10px]',
                              task.status === 'success'
                                ? 'bg-success/15 text-success'
                                : task.status === 'failure'
                                  ? 'bg-danger/15 text-danger'
                                  : 'bg-primary-tint text-[var(--brand-accent-text)]',
                            ].join(' ')}
                          >
                            {isActive ? (
                              <Clock className="h-3 w-3" aria-hidden="true" />
                            ) : task.status === 'success' ? (
                              <CheckCircle2
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            ) : (
                              <AlertCircle
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            )}
                            {task.status_display || task.status}
                          </span>
                        </div>

                        {errText ? (
                          <p className="mt-1.5 text-xs text-danger">
                            {errText}
                          </p>
                        ) : null}

                        <div className="mt-2 flex items-center gap-3">
                          {task.status === 'success' && docId !== undefined ? (
                            <Link
                              to={`/documents/${docId}`}
                              className="inline-flex min-h-[32px] items-center gap-1 text-xs font-medium text-[var(--brand-accent-text)] hover:underline"
                            >
                              <span>Open record</span>
                              <ExternalLink
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </Link>
                          ) : null}
                          {!isActive ? (
                            <button
                              type="button"
                              onClick={() =>
                                acknowledgeMutation.mutate({ ids: [task.id] })
                              }
                              className="mono-meta min-h-[32px] text-[10px] text-muted hover:text-fg"
                            >
                              Dismiss
                            </button>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
