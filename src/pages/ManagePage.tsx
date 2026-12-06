import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  createCorrespondent,
  createCustomField,
  createDocumentType,
  createStoragePath,
  createTag,
  deleteCorrespondent,
  deleteCustomField,
  deleteDocumentType,
  deleteStoragePath,
  deleteTag,
  updateCorrespondent,
  updateCustomField,
  updateDocumentType,
  updateSavedView,
  updateStoragePath,
  updateTag,
  type CustomFieldPayload,
} from '../api/endpoints/manage';
import { deleteSavedView, fetchSavedViews } from '../api/endpoints/savedViews';
import {
  fetchTrashedDocuments,
  runTrashAction,
} from '../api/endpoints/documents';
import { useAuth } from '../state/authStore';
import {
  canAccessManageTab,
  type ManageTab,
} from '../utils/permissions';
import { useTaxonomies } from '../hooks/useTaxonomies';
import { CustomFieldsPanel } from '../components/manage/CustomFieldsPanel';
import {
  MatchingTaxonomyPanel,
  type MatchingFormValues,
} from '../components/manage/MatchingTaxonomyPanel';
import { SavedViewsPanel } from '../components/manage/SavedViewsPanel';
import { TrashPanel } from '../components/manage/TrashPanel';

const TABS: Array<{ key: ManageTab; label: string }> = [
  { key: 'tags', label: 'Tags' },
  { key: 'correspondents', label: 'Correspondents' },
  { key: 'types', label: 'Document Types' },
  { key: 'paths', label: 'Storage Paths' },
  { key: 'fields', label: 'Custom Fields' },
  { key: 'views', label: 'Saved Views' },
  { key: 'trash', label: 'Trash' },
];

export function ManagePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const visibleTabs = TABS.filter((tab) => canAccessManageTab(user, tab.key));
  const rawTab = searchParams.get('tab') as ManageTab | null;
  const activeTab: ManageTab = visibleTabs.some((t) => t.key === rawTab)
    ? (rawTab as ManageTab)
    : (visibleTabs[0]?.key ?? 'tags');

  const taxonomies = useTaxonomies();

  const savedViewsQuery = useQuery({
    queryKey: ['saved_views'],
    queryFn: ({ signal }) => fetchSavedViews(signal),
    enabled: activeTab === 'views' && canAccessManageTab(user, 'views'),
  });

  const trashQuery = useQuery({
    queryKey: ['trash'],
    queryFn: ({ signal }) => fetchTrashedDocuments(1, 50, signal),
    enabled: activeTab === 'trash' && canAccessManageTab(user, 'trash'),
  });

  const trashMut = useMutation({
    mutationFn: ({
      action,
      documents,
    }: {
      action: 'restore' | 'empty';
      documents?: number[];
    }) => runTrashAction(action, documents),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trash'] });
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['taxonomies'] });
    },
  });

  const invalidateTaxonomies = () =>
    queryClient.invalidateQueries({ queryKey: ['taxonomies'] });

  const createTagMut = useMutation({
    mutationFn: (v: MatchingFormValues) =>
      createTag({
        name: v.name,
        color: v.color,
        match: v.match,
        matching_algorithm: v.matching_algorithm,
        is_insensitive: v.is_insensitive,
        is_inbox_tag: v.is_inbox_tag,
      }),
    onSuccess: invalidateTaxonomies,
  });

  const updateTagMut = useMutation({
    mutationFn: ({ id, v }: { id: number; v: MatchingFormValues }) =>
      updateTag(id, {
        name: v.name,
        color: v.color,
        match: v.match,
        matching_algorithm: v.matching_algorithm,
        is_insensitive: v.is_insensitive,
        is_inbox_tag: v.is_inbox_tag,
      }),
    onSuccess: invalidateTaxonomies,
  });

  const deleteTagMut = useMutation({
    mutationFn: deleteTag,
    onSuccess: invalidateTaxonomies,
  });

  const createCorrespondentMut = useMutation({
    mutationFn: (v: MatchingFormValues) =>
      createCorrespondent({
        name: v.name,
        match: v.match,
        matching_algorithm: v.matching_algorithm,
        is_insensitive: v.is_insensitive,
      }),
    onSuccess: invalidateTaxonomies,
  });

  const updateCorrespondentMut = useMutation({
    mutationFn: ({ id, v }: { id: number; v: MatchingFormValues }) =>
      updateCorrespondent(id, {
        name: v.name,
        match: v.match,
        matching_algorithm: v.matching_algorithm,
        is_insensitive: v.is_insensitive,
      }),
    onSuccess: invalidateTaxonomies,
  });

  const deleteCorrespondentMut = useMutation({
    mutationFn: deleteCorrespondent,
    onSuccess: invalidateTaxonomies,
  });

  const createTypeMut = useMutation({
    mutationFn: (v: MatchingFormValues) =>
      createDocumentType({
        name: v.name,
        match: v.match,
        matching_algorithm: v.matching_algorithm,
        is_insensitive: v.is_insensitive,
      }),
    onSuccess: invalidateTaxonomies,
  });

  const updateTypeMut = useMutation({
    mutationFn: ({ id, v }: { id: number; v: MatchingFormValues }) =>
      updateDocumentType(id, {
        name: v.name,
        match: v.match,
        matching_algorithm: v.matching_algorithm,
        is_insensitive: v.is_insensitive,
      }),
    onSuccess: invalidateTaxonomies,
  });

  const deleteTypeMut = useMutation({
    mutationFn: deleteDocumentType,
    onSuccess: invalidateTaxonomies,
  });

  const createPathMut = useMutation({
    mutationFn: (v: MatchingFormValues) =>
      createStoragePath({
        name: v.name,
        path: v.path,
        match: v.match,
        matching_algorithm: v.matching_algorithm,
        is_insensitive: v.is_insensitive,
      }),
    onSuccess: invalidateTaxonomies,
  });

  const updatePathMut = useMutation({
    mutationFn: ({ id, v }: { id: number; v: MatchingFormValues }) =>
      updateStoragePath(id, {
        name: v.name,
        path: v.path,
        match: v.match,
        matching_algorithm: v.matching_algorithm,
        is_insensitive: v.is_insensitive,
      }),
    onSuccess: invalidateTaxonomies,
  });

  const deletePathMut = useMutation({
    mutationFn: deleteStoragePath,
    onSuccess: invalidateTaxonomies,
  });

  const createFieldMut = useMutation({
    mutationFn: (payload: CustomFieldPayload) => createCustomField(payload),
    onSuccess: invalidateTaxonomies,
  });

  const updateFieldMut = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: Partial<CustomFieldPayload>;
    }) => updateCustomField(id, payload),
    onSuccess: invalidateTaxonomies,
  });

  const deleteFieldMut = useMutation({
    mutationFn: deleteCustomField,
    onSuccess: invalidateTaxonomies,
  });

  const updateViewMut = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: { name: string; page_size: number | null; sort_reverse: boolean };
    }) => updateSavedView(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['saved_views'] }),
  });

  const deleteViewMut = useMutation({
    mutationFn: deleteSavedView,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['saved_views'] }),
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 border-b border-border pb-5">
        <p className="mono-meta text-[11px] text-muted">Taxonomy &amp; Schema</p>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-fg">
          Manage Classification
        </h1>
        <p className="mt-1 text-sm text-muted">
          Configure tags, correspondents, document types, storage paths, custom fields, and saved views.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Management categories"
        className="mb-6 flex overflow-x-auto border-b border-border"
      >
        {visibleTabs.map((tab) => {
          const selected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setSearchParams({ tab: tab.key })}
              className={[
                'min-h-[44px] shrink-0 border-b-2 px-4 text-xs font-medium transition-colors',
                selected
                  ? 'border-primary text-[var(--brand-accent-text)]'
                  : 'border-transparent text-muted hover:text-fg',
              ].join(' ')}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'tags' ? (
        <MatchingTaxonomyPanel
          singularLabel="Tag"
          pluralLabel="Tags"
          mode="tag"
          items={taxonomies.tags}
          isLoading={taxonomies.isLoading}
          onCreate={async (v) => {
            await createTagMut.mutateAsync(v);
          }}
          onUpdate={async (id, v) => {
            await updateTagMut.mutateAsync({ id, v });
          }}
          onDelete={async (id) => {
            await deleteTagMut.mutateAsync(id);
          }}
        />
      ) : activeTab === 'correspondents' ? (
        <MatchingTaxonomyPanel
          singularLabel="Correspondent"
          pluralLabel="Correspondents"
          mode="standard"
          items={taxonomies.correspondents}
          isLoading={taxonomies.isLoading}
          onCreate={async (v) => {
            await createCorrespondentMut.mutateAsync(v);
          }}
          onUpdate={async (id, v) => {
            await updateCorrespondentMut.mutateAsync({ id, v });
          }}
          onDelete={async (id) => {
            await deleteCorrespondentMut.mutateAsync(id);
          }}
        />
      ) : activeTab === 'types' ? (
        <MatchingTaxonomyPanel
          singularLabel="Document Type"
          pluralLabel="Document Types"
          mode="standard"
          items={taxonomies.documentTypes}
          isLoading={taxonomies.isLoading}
          onCreate={async (v) => {
            await createTypeMut.mutateAsync(v);
          }}
          onUpdate={async (id, v) => {
            await updateTypeMut.mutateAsync({ id, v });
          }}
          onDelete={async (id) => {
            await deleteTypeMut.mutateAsync(id);
          }}
        />
      ) : activeTab === 'paths' ? (
        <MatchingTaxonomyPanel
          singularLabel="Storage Path"
          pluralLabel="Storage Paths"
          mode="storage_path"
          items={taxonomies.storagePaths}
          isLoading={taxonomies.isLoading}
          onCreate={async (v) => {
            await createPathMut.mutateAsync(v);
          }}
          onUpdate={async (id, v) => {
            await updatePathMut.mutateAsync({ id, v });
          }}
          onDelete={async (id) => {
            await deletePathMut.mutateAsync(id);
          }}
        />
      ) : activeTab === 'fields' ? (
        <CustomFieldsPanel
          fields={taxonomies.customFields}
          isLoading={taxonomies.isLoading}
          onCreate={async (payload) => {
            await createFieldMut.mutateAsync(payload);
          }}
          onUpdate={async (id, payload) => {
            await updateFieldMut.mutateAsync({ id, payload });
          }}
          onDelete={async (id) => {
            await deleteFieldMut.mutateAsync(id);
          }}
        />
      ) : activeTab === 'views' ? (
        <SavedViewsPanel
          views={savedViewsQuery.data ?? []}
          isLoading={savedViewsQuery.isLoading}
          error={savedViewsQuery.error}
          onUpdate={async (id, payload) => {
            await updateViewMut.mutateAsync({ id, payload });
          }}
          onDelete={async (id) => {
            await deleteViewMut.mutateAsync(id);
          }}
        />
      ) : (
        <TrashPanel
          documents={trashQuery.data?.results ?? []}
          totalCount={trashQuery.data?.count ?? 0}
          isLoading={trashQuery.isLoading}
          error={trashQuery.error}
          isMutating={trashMut.isPending}
          onRestore={async (ids) => {
            await trashMut.mutateAsync({ action: 'restore', documents: ids });
          }}
          onEmptySelected={async (ids) => {
            await trashMut.mutateAsync({ action: 'empty', documents: ids });
          }}
          onEmptyAll={async () => {
            await trashMut.mutateAsync({ action: 'empty' });
          }}
          onRetry={() => void trashQuery.refetch()}
        />
      )}
    </div>
  );
}
