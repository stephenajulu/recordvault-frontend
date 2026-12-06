import { useCallback, useState } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  bulkDownloadDocuments,
  bulkEditDocuments,
  searchDocuments,
} from '../api/endpoints/documents';
import type { BulkEditRequest } from '../api/types';
import { runtimeConfig } from '../config/runtime';
import { useTaxonomies } from '../hooks/useTaxonomies';
import { formatLatency } from '../utils/records';
import { BulkActionBar } from '../components/documents/BulkActionBar';
import { DocumentList } from '../components/documents/DocumentList';
import { PaginationBar } from '../components/documents/PaginationBar';
import {
  DocumentListSkeleton,
  EmptyState,
  ErrorBanner,
} from '../components/ui/StateBlocks';

export function RecentPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkStatusMessage, setBulkStatusMessage] = useState<string | null>(null);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [zipError, setZipError] = useState<unknown>(null);

  const mode = searchParams.get('mode') === 'modified' ? 'modified' : 'added';
  const ordering = mode === 'modified' ? '-modified' : '-added';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const pageSizeRaw = Number(searchParams.get('pageSize') ?? '25');
  const pageSize = [25, 50, 100].includes(pageSizeRaw) ? pageSizeRaw : 25;

  const taxonomies = useTaxonomies();

  const docsQuery = useQuery({
    queryKey: ['documents', 'recent', { mode, page, pageSize }],
    queryFn: ({ signal }) =>
      searchDocuments({ page, pageSize, ordering }, signal),
    placeholderData: keepPreviousData,
  });

  const bulkEditMutation = useMutation({
    mutationFn: (request: BulkEditRequest) => bulkEditDocuments(request),
    onSuccess: (res, variables) => {
      setBulkStatusMessage(
        `Action "${variables.method.replace(/_/g, ' ')}" queued (${res.result || 'submitted'}).`,
      );
      setSelectedIds(new Set());
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['taxonomies'] });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const updateParams = useCallback(
    (mutator: (next: URLSearchParams) => void) => {
      const next = new URLSearchParams(searchParams);
      mutator(next);
      setSearchParams(next);
    },
    [searchParams, setSearchParams],
  );

  const result = docsQuery.data;
  const totalCount = result?.data.count ?? 0;
  const documents = result?.data.results ?? [];
  const latencyText = formatLatency(result?.durationMs);
  const returnTo = `${location.pathname}${location.search}`;
  const pageDocumentIds = documents.map((d) => d.id);
  const allPageSelected =
    pageDocumentIds.length > 0 &&
    pageDocumentIds.every((id) => selectedIds.has(id));

  function toggleRowSelection(id: number) {
    setBulkStatusMessage(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAllOnPage() {
    setBulkStatusMessage(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        for (const id of pageDocumentIds) next.delete(id);
      } else {
        for (const id of pageDocumentIds) next.add(id);
      }
      return next;
    });
  }

  async function handleDownloadZip() {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setIsDownloadingZip(true);
    setZipError(null);
    try {
      const { blob, filename } = await bulkDownloadDocuments({
        documents: ids,
        content: 'archive',
        compression: 'deflated',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename ?? `recordvault-export-${ids.length}.zip`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setZipError(err);
    } finally {
      setIsDownloadingZip(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="mono-meta text-[11px] text-muted">Activity Feed</p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-fg">
            Recent Records
          </h1>
          <p className="mt-1 text-sm text-muted">
            Latest documents filed or updated across this workspace.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Recent ordering"
          className="inline-flex rounded border border-border bg-surface p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'added'}
            onClick={() =>
              updateParams((next) => {
                next.set('mode', 'added');
                next.delete('page');
              })
            }
            className={[
              'min-h-[38px] rounded-sm px-3.5 text-xs font-medium transition-colors',
              mode === 'added'
                ? 'bg-surface-elevated text-fg border border-border'
                : 'text-muted hover:text-fg',
            ].join(' ')}
          >
            Recently Added
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'modified'}
            onClick={() =>
              updateParams((next) => {
                next.set('mode', 'modified');
                next.delete('page');
              })
            }
            className={[
              'min-h-[38px] rounded-sm px-3.5 text-xs font-medium transition-colors',
              mode === 'modified'
                ? 'bg-surface-elevated text-fg border border-border'
                : 'text-muted hover:text-fg',
            ].join(' ')}
          >
            Recently Modified
          </button>
        </div>
      </div>

      <BulkActionBar
        selectedIds={Array.from(selectedIds)}
        tags={taxonomies.tags}
        correspondents={taxonomies.correspondents}
        documentTypes={taxonomies.documentTypes}
        isRunning={bulkEditMutation.isPending}
        isDownloading={isDownloadingZip}
        error={bulkEditMutation.error ?? zipError}
        statusMessage={bulkStatusMessage}
        onRunBulkEdit={async (request) => {
          await bulkEditMutation.mutateAsync(request);
        }}
        onDownloadZip={handleDownloadZip}
        onClearSelection={() => {
          setSelectedIds(new Set());
          setBulkStatusMessage(null);
        }}
      />

      <div
        aria-live="polite"
        className="mb-3 flex items-center gap-3 border-b border-border pb-2.5"
      >
        {documents.length > 0 ? (
          <label className="inline-flex min-h-[32px] cursor-pointer items-center gap-2 text-xs text-muted hover:text-fg">
            <input
              type="checkbox"
              checked={allPageSelected}
              onChange={toggleSelectAllOnPage}
              className="h-4 w-4 rounded-sm border border-input-border accent-primary"
            />
            <span className="mono-meta text-[10px]">Select page</span>
          </label>
        ) : null}
        <span className="mono-meta text-[11px] text-muted">
          {docsQuery.isLoading
            ? 'Loading recent records…'
            : `${totalCount.toLocaleString()} ${
                totalCount === 1 ? 'record' : 'records'
              }${latencyText ? ` · ${latencyText}` : ''}`}
        </span>
      </div>

      {docsQuery.isError ? (
        <ErrorBanner
          error={docsQuery.error}
          title="Unable to load recent records"
          onRetry={() => void docsQuery.refetch()}
        />
      ) : docsQuery.isLoading ? (
        <DocumentListSkeleton rows={8} />
      ) : documents.length === 0 ? (
        <EmptyState
          title="No recent records"
          description="Documents added to your archive will appear here immediately."
        />
      ) : (
        <>
          <DocumentList
            documents={documents}
            documentTypeMap={taxonomies.documentTypeMap}
            correspondentMap={taxonomies.correspondentMap}
            tagMap={taxonomies.tagMap}
            customFields={taxonomies.customFields}
            configuredRefField={runtimeConfig.REF_CUSTOM_FIELD}
            returnTo={returnTo}
            selectedIds={selectedIds}
            onToggleSelect={toggleRowSelection}
          />
          <PaginationBar
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            hasNext={Boolean(result?.data.next)}
            hasPrevious={Boolean(result?.data.previous)}
            onPageChange={(nextPage) =>
              updateParams((next) => {
                next.set('page', String(Math.max(1, nextPage)));
              })
            }
            onPageSizeChange={(nextSize) =>
              updateParams((next) => {
                next.set('pageSize', String(nextSize));
                next.delete('page');
              })
            }
          />
        </>
      )}
    </div>
  );
}
