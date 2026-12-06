import { useCallback, useMemo, useState } from 'react';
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
import {
  createSavedView,
  deleteSavedView,
  fetchSavedViews,
} from '../api/endpoints/savedViews';
import type { BulkEditRequest, SavedView } from '../api/types';
import { runtimeConfig } from '../config/runtime';
import { useTaxonomies } from '../hooks/useTaxonomies';
import { formatLatency } from '../utils/records';
import {
  archiveFiltersToSavedViewRules,
  savedViewToArchiveFilters,
  type ArchiveFilterState,
} from '../utils/savedViews';
import { BulkActionBar } from '../components/documents/BulkActionBar';
import { DocumentList } from '../components/documents/DocumentList';
import { PaginationBar } from '../components/documents/PaginationBar';
import { FilterDrawer } from '../components/search/FilterDrawer';
import { SearchBar } from '../components/search/SearchBar';
import {
  DocumentListSkeleton,
  EmptyState,
  ErrorBanner,
} from '../components/ui/StateBlocks';

const RECENT_QUERIES_KEY = 'recordvault.recent_queries';
const MAX_RECENT_QUERIES = 6;

function readRecentQueries(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_QUERIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed
          .filter((x): x is string => typeof x === 'string')
          .slice(0, MAX_RECENT_QUERIES)
      : [];
  } catch {
    return [];
  }
}

function saveRecentQuery(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return readRecentQueries();
  const next = [
    trimmed,
    ...readRecentQueries().filter(
      (q) => q.toLowerCase() !== trimmed.toLowerCase(),
    ),
  ].slice(0, MAX_RECENT_QUERIES);
  try {
    window.localStorage.setItem(RECENT_QUERIES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write failures.
  }
  return next;
}

function parseTagIdsParam(
  tagsParam: string | null,
  legacyTagParam: string | null,
): number[] {
  const raw = tagsParam ?? legacyTagParam;
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
}

export function ArchivePage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [recentQueries, setRecentQueries] = useState<string[]>(readRecentQueries);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkStatusMessage, setBulkStatusMessage] = useState<string | null>(null);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [zipError, setZipError] = useState<unknown>(null);

  const query = searchParams.get('q') ?? '';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const pageSizeRaw = Number(searchParams.get('pageSize') ?? '25');
  const pageSize = [25, 50, 100].includes(pageSizeRaw) ? pageSizeRaw : 25;
  const documentTypeId = searchParams.get('type')
    ? Number(searchParams.get('type'))
    : undefined;
  const correspondentId = searchParams.get('correspondent')
    ? Number(searchParams.get('correspondent'))
    : undefined;
  const tagIds = useMemo(
    () =>
      parseTagIdsParam(searchParams.get('tags'), searchParams.get('tag')),
    [searchParams],
  );
  const createdFrom = searchParams.get('from') ?? '';
  const createdTo = searchParams.get('to') ?? '';
  const ordering =
    searchParams.get('sort') ?? (query.trim().length > 0 ? 'score' : '-created');

  const [filtersOpen, setFiltersOpen] = useState<boolean>(
    Boolean(
      documentTypeId !== undefined ||
        correspondentId !== undefined ||
        tagIds.length > 0 ||
        createdFrom ||
        createdTo,
    ),
  );

  const filters: ArchiveFilterState = useMemo(
    () => ({
      query,
      documentTypeId,
      correspondentId,
      tagIds,
      createdFrom,
      createdTo,
      ordering,
    }),
    [
      query,
      documentTypeId,
      correspondentId,
      tagIds,
      createdFrom,
      createdTo,
      ordering,
    ],
  );

  const taxonomies = useTaxonomies();

  const savedViewsQuery = useQuery({
    queryKey: ['saved_views'],
    queryFn: ({ signal }) => fetchSavedViews(signal),
    staleTime: 60_000,
    enabled: filtersOpen,
  });

  const createViewMutation = useMutation({
    mutationFn: (name: string) => {
      const sortReverse = ordering.startsWith('-');
      const sortField = ordering.replace(/^-/, '');
      return createSavedView({
        name,
        sort_field: sortField === 'score' ? null : sortField,
        sort_reverse: sortReverse,
        filter_rules: archiveFiltersToSavedViewRules(filters),
        page_size: pageSize,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['saved_views'] });
    },
  });

  const deleteViewMutation = useMutation({
    mutationFn: (id: number) => deleteSavedView(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['saved_views'] });
    },
  });

  const docsQuery = useQuery({
    queryKey: [
      'documents',
      {
        query,
        page,
        pageSize,
        ordering,
        documentTypeId,
        correspondentId,
        tagIds,
        createdFrom,
        createdTo,
      },
    ],
    queryFn: ({ signal }) =>
      searchDocuments(
        {
          query,
          page,
          pageSize,
          ordering,
          documentTypeId,
          correspondentId,
          tagIds: tagIds.length > 0 ? tagIds : undefined,
          createdFrom: createdFrom || undefined,
          createdTo: createdTo || undefined,
        },
        signal,
      ),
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

  const handleSubmitQuery = useCallback(
    (nextQuery: string) => {
      if (nextQuery.trim().length > 0) {
        setRecentQueries(saveRecentQuery(nextQuery));
      }
      updateParams((next) => {
        if (nextQuery.trim().length > 0) {
          next.set('q', nextQuery.trim());
          if (!next.get('sort')) {
            next.set('sort', 'score');
          }
        } else {
          next.delete('q');
          if (next.get('sort') === 'score') {
            next.delete('sort');
          }
        }
        next.delete('page');
      });
    },
    [updateParams],
  );

  const handleUpdateFilters = useCallback(
    (patch: Partial<ArchiveFilterState>) => {
      updateParams((next) => {
        if ('documentTypeId' in patch) {
          if (patch.documentTypeId !== undefined) {
            next.set('type', String(patch.documentTypeId));
          } else {
            next.delete('type');
          }
        }
        if ('correspondentId' in patch) {
          if (patch.correspondentId !== undefined) {
            next.set('correspondent', String(patch.correspondentId));
          } else {
            next.delete('correspondent');
          }
        }
        if ('tagIds' in patch) {
          next.delete('tag');
          if (patch.tagIds && patch.tagIds.length > 0) {
            next.set('tags', patch.tagIds.join(','));
          } else {
            next.delete('tags');
          }
        }
        if ('createdFrom' in patch) {
          if (patch.createdFrom) {
            next.set('from', patch.createdFrom);
          } else {
            next.delete('from');
          }
        }
        if ('createdTo' in patch) {
          if (patch.createdTo) {
            next.set('to', patch.createdTo);
          } else {
            next.delete('to');
          }
        }
        if ('ordering' in patch && patch.ordering) {
          next.set('sort', patch.ordering);
        }
        next.delete('page');
      });
    },
    [updateParams],
  );

  const handleApplySavedView = useCallback(
    (view: SavedView) => {
      const mapped = savedViewToArchiveFilters(view);
      const next = new URLSearchParams();
      if (mapped.query) next.set('q', mapped.query);
      if (mapped.documentTypeId !== undefined) {
        next.set('type', String(mapped.documentTypeId));
      }
      if (mapped.correspondentId !== undefined) {
        next.set('correspondent', String(mapped.correspondentId));
      }
      if (mapped.tagIds.length > 0) {
        next.set('tags', mapped.tagIds.join(','));
      }
      if (mapped.createdFrom) next.set('from', mapped.createdFrom);
      if (mapped.createdTo) next.set('to', mapped.createdTo);
      if (mapped.ordering) next.set('sort', mapped.ordering);
      if (view.page_size && [25, 50, 100].includes(view.page_size)) {
        next.set('pageSize', String(view.page_size));
      }
      setSearchParams(next);
    },
    [setSearchParams],
  );

  const handleClearAll = useCallback(() => {
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const handleClearRecent = useCallback(() => {
    try {
      window.localStorage.removeItem(RECENT_QUERIES_KEY);
    } catch {
      // Ignore storage error.
    }
    setRecentQueries([]);
  }, []);

  const result = docsQuery.data;
  const totalCount = result?.data.count ?? 0;
  const documents = result?.data.results ?? [];
  const latencyText = formatLatency(result?.durationMs);
  const returnTo = `${location.pathname}${location.search}`;

  const activeFilterCount =
    (documentTypeId !== undefined ? 1 : 0) +
    (correspondentId !== undefined ? 1 : 0) +
    tagIds.length +
    (createdFrom ? 1 : 0) +
    (createdTo ? 1 : 0);

  const hasActiveFilters = query.trim().length > 0 || activeFilterCount > 0;

  const pageDocumentIds = documents.map((d) => d.id);
  const allPageSelected =
    pageDocumentIds.length > 0 &&
    pageDocumentIds.every((id) => selectedIds.has(id));

  function toggleRowSelection(id: number) {
    setBulkStatusMessage(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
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
      <div className="mb-8 text-center">
        <p className="mono-meta text-[11px] text-muted">
          {runtimeConfig.APP_NAME}
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
          Search Archive
        </h1>
        <p className="mt-1 text-sm text-muted">
          {runtimeConfig.APP_TAGLINE}
        </p>
      </div>

      <SearchBar
        query={query}
        recentQueries={recentQueries}
        filtersOpen={filtersOpen}
        activeFilterCount={activeFilterCount}
        hasActiveFilters={hasActiveFilters}
        onToggleFilters={() => setFiltersOpen((prev) => !prev)}
        onSubmitQuery={handleSubmitQuery}
        onClearAll={handleClearAll}
        onClearRecent={handleClearRecent}
      />

      <div className="mt-4">
        <FilterDrawer
          open={filtersOpen}
          filters={filters}
          documentTypes={taxonomies.documentTypes}
          correspondents={taxonomies.correspondents}
          tags={taxonomies.tags}
          savedViews={savedViewsQuery.data ?? []}
          savedViewsLoading={savedViewsQuery.isLoading}
          savedViewsError={savedViewsQuery.error}
          isSavingView={createViewMutation.isPending}
          saveViewError={createViewMutation.error}
          onClose={() => setFiltersOpen(false)}
          onUpdateFilters={handleUpdateFilters}
          onApplySavedView={handleApplySavedView}
          onCreateSavedView={async (name) => {
            await createViewMutation.mutateAsync(name);
          }}
          onDeleteSavedView={async (id) => {
            await deleteViewMutation.mutateAsync(id);
          }}
          onClearAll={handleClearAll}
        />
      </div>

      <div className="mt-8">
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
          className="mb-3 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-2.5"
        >
          <div className="flex items-center gap-3">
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
                ? 'Querying archive…'
                : `${totalCount.toLocaleString()} ${
                    totalCount === 1 ? 'result' : 'results'
                  }${latencyText ? ` · ${latencyText}` : ''}`}
            </span>
          </div>
          {docsQuery.isFetching && !docsQuery.isLoading ? (
            <span className="mono-meta text-[11px] text-[var(--brand-accent-text)]">
              Updating…
            </span>
          ) : null}
        </div>

        {docsQuery.isError ? (
          <ErrorBanner
            error={docsQuery.error}
            title="Unable to search archive"
            onRetry={() => void docsQuery.refetch()}
          />
        ) : docsQuery.isLoading ? (
          <DocumentListSkeleton rows={8} />
        ) : documents.length === 0 ? (
          <EmptyState
            title="No matching records"
            description={
              query.trim().length > 0
                ? `No documents matched "${query}". Try fewer keywords or clear active filters.`
                : 'No documents have been indexed in this workspace yet.'
            }
            action={
              hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex min-h-[44px] items-center rounded border border-border bg-surface-elevated px-4 text-sm font-medium text-fg hover:bg-surface"
                >
                  Reset filters
                </button>
              ) : undefined
            }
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
    </div>
  );
}
