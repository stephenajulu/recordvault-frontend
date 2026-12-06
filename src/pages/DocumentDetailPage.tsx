import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  addDocumentNote,
  deleteDocumentNote,
  getDocument,
  getDocumentHistory,
  getDocumentNotes,
  patchDocument,
} from '../api/endpoints/documents';
import type { PatchedDocumentRequest } from '../api/types';
import { runtimeConfig } from '../config/runtime';
import { useDirectoryPrincipals, useTaxonomies } from '../hooks/useTaxonomies';
import { formatRecordDate, resolveReferenceBadge } from '../utils/records';
import { DetailsTab } from '../components/detail/DetailsTab';
import { NotesTab } from '../components/detail/NotesTab';
import { OcrTab } from '../components/detail/OcrTab';
import { PermissionsHistoryTab } from '../components/detail/PermissionsHistoryTab';
import { DetailSkeleton, ErrorBanner } from '../components/ui/StateBlocks';
import { DocumentPreviewPane } from '../components/viewer/DocumentPreviewPane';

type DetailTabKey = 'details' | 'notes' | 'ocr' | 'permissions';

export function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const documentId = Number(id);
  const location = useLocation();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<DetailTabKey>('details');

  const locationState = location.state as { returnTo?: string } | null;
  const backPath = locationState?.returnTo || '/';

  const isValidId = Number.isInteger(documentId) && documentId > 0;

  const docQuery = useQuery({
    queryKey: ['document', documentId],
    queryFn: ({ signal }) => getDocument(documentId, signal),
    enabled: isValidId,
  });

  const notesQuery = useQuery({
    queryKey: ['document', documentId, 'notes'],
    queryFn: ({ signal }) => getDocumentNotes(documentId, signal),
    enabled: isValidId && activeTab === 'notes',
  });

  const historyQuery = useQuery({
    queryKey: ['document', documentId, 'history'],
    queryFn: ({ signal }) => getDocumentHistory(documentId, 1, signal),
    enabled: isValidId && activeTab === 'permissions',
  });

  const taxonomies = useTaxonomies();
  const principals = useDirectoryPrincipals(isValidId);

  const updateMutation = useMutation({
    mutationFn: (payload: PatchedDocumentRequest) =>
      patchDocument(documentId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['document', documentId], updated);
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: (text: string) => addDocumentNote(documentId, text),
    onSuccess: (nextNotes) => {
      queryClient.setQueryData(['document', documentId, 'notes'], nextNotes);
      void queryClient.invalidateQueries({ queryKey: ['document', documentId] });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (noteId: number) => deleteDocumentNote(documentId, noteId),
    onSuccess: (nextNotes) => {
      queryClient.setQueryData(['document', documentId, 'notes'], nextNotes);
      void queryClient.invalidateQueries({ queryKey: ['document', documentId] });
    },
  });

  if (!isValidId) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <ErrorBanner
          error={new Error('Invalid document identifier.')}
          title="Record not found"
        />
      </div>
    );
  }

  const doc = docQuery.data;
  const badge = doc
    ? resolveReferenceBadge(
        doc,
        taxonomies.customFields,
        runtimeConfig.REF_CUSTOM_FIELD,
      )
    : null;

  const docTypeName =
    doc && doc.document_type !== null
      ? taxonomies.documentTypeMap.get(doc.document_type)?.name
      : undefined;
  const correspondentName =
    doc && doc.correspondent !== null
      ? taxonomies.correspondentMap.get(doc.correspondent)?.name
      : undefined;

  const tabs: Array<{ key: DetailTabKey; label: string }> = [
    { key: 'details', label: 'Details' },
    {
      key: 'notes',
      label: doc ? `Notes (${doc.notes.length})` : 'Notes',
    },
    { key: 'ocr', label: 'OCR Content' },
    { key: 'permissions', label: 'Permissions & History' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <Link
          to={backPath}
          className="inline-flex min-h-[44px] items-center gap-2 rounded border border-border bg-surface-elevated px-3.5 text-xs font-medium text-fg transition-colors hover:bg-surface"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to archive</span>
        </Link>

        {badge ? (
          <span className="mono-meta rounded-sm bg-primary-tint px-2.5 py-1 text-xs font-medium text-[var(--brand-accent-text)]">
            {badge.label}
          </span>
        ) : null}
      </div>

      {docQuery.isError ? (
        <ErrorBanner
          error={docQuery.error}
          title="Unable to load record"
          onRetry={() => void docQuery.refetch()}
        />
      ) : docQuery.isLoading || !doc ? (
        <DetailSkeleton />
      ) : (
        <>
          <div className="mb-6">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
              {doc.title || doc.original_file_name || `Record #${doc.id}`}
            </h1>
            <p className="mono-meta mt-1.5 text-[11px] text-muted">
              {[
                docTypeName ?? 'UNCLASSIFIED',
                formatRecordDate(doc.created_date || doc.created),
                correspondentName ?? 'NO CORRESPONDENT',
                doc.page_count ? `${doc.page_count} PAGES` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <DocumentPreviewPane
                documentId={doc.id}
                title={doc.title}
                mimeType={doc.mime_type}
                originalFileName={doc.original_file_name}
              />
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded border border-border bg-surface-elevated">
                <div
                  role="tablist"
                  aria-label="Document inspection tabs"
                  className="flex overflow-x-auto border-b border-border bg-surface"
                >
                  {tabs.map((tab) => {
                    const selected = activeTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveTab(tab.key)}
                        className={[
                          'min-h-[44px] shrink-0 border-b-2 px-4 text-xs font-medium transition-colors',
                          selected
                            ? 'border-primary bg-surface-elevated text-[var(--brand-accent-text)]'
                            : 'border-transparent text-muted hover:text-fg',
                        ].join(' ')}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="p-5" role="tabpanel">
                  {activeTab === 'details' ? (
                    <DetailsTab
                      doc={doc}
                      tags={taxonomies.tags}
                      correspondents={taxonomies.correspondents}
                      documentTypes={taxonomies.documentTypes}
                      storagePaths={taxonomies.storagePaths}
                      customFields={taxonomies.customFields}
                      isSaving={updateMutation.isPending}
                      saveError={updateMutation.error}
                      onSave={async (payload) => {
                        await updateMutation.mutateAsync(payload);
                      }}
                    />
                  ) : activeTab === 'notes' ? (
                    <NotesTab
                      notes={notesQuery.data ?? doc.notes}
                      isLoading={notesQuery.isLoading}
                      error={notesQuery.error}
                      canEdit={doc.user_can_change}
                      onAddNote={async (text) => {
                        await addNoteMutation.mutateAsync(text);
                      }}
                      onDeleteNote={async (noteId) => {
                        await deleteNoteMutation.mutateAsync(noteId);
                      }}
                      onRetry={() => void notesQuery.refetch()}
                    />
                  ) : activeTab === 'ocr' ? (
                    <OcrTab content={doc.content} />
                  ) : (
                    <PermissionsHistoryTab
                      doc={doc}
                      users={principals.users}
                      groups={principals.groups}
                      userMap={principals.userMap}
                      groupMap={principals.groupMap}
                      history={historyQuery.data}
                      historyLoading={historyQuery.isLoading}
                      historyError={historyQuery.error}
                      isSaving={updateMutation.isPending}
                      saveError={updateMutation.error}
                      onSavePermissions={async (payload) => {
                        await updateMutation.mutateAsync(payload);
                      }}
                      onRetryHistory={() => void historyQuery.refetch()}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
