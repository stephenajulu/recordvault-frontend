import {
  apiFetch,
  apiFetchBinary,
  apiFetchWithTiming,
  apiPostBinary,
  apiPostFormData,
  ApiError,
  type TimedResult,
} from '../client';
import type {
  AuditLogEntry,
  BulkDownloadRequest,
  BulkEditRequest,
  BulkEditResult,
  Document,
  DocumentNote,
  PaginatedResponse,
  PatchedDocumentRequest,
} from '../types';

export interface DocumentSearchParams {
  query?: string;
  page?: number;
  pageSize?: number;
  ordering?: string;
  correspondentId?: number;
  documentTypeId?: number;
  tagIds?: number[];
  createdFrom?: string;
  createdTo?: string;
}

export async function searchDocuments(
  params: DocumentSearchParams,
  signal?: AbortSignal,
): Promise<TimedResult<PaginatedResponse<Document>>> {
  const search = new URLSearchParams();
  if (params.query && params.query.trim().length > 0) {
    search.set('query', params.query.trim());
  }
  search.set('page', String(params.page ?? 1));
  search.set('page_size', String(params.pageSize ?? 25));

  if (params.ordering) {
    search.set('ordering', params.ordering);
  }
  if (params.correspondentId !== undefined) {
    search.set('correspondent__id', String(params.correspondentId));
  }
  if (params.documentTypeId !== undefined) {
    search.set('document_type__id', String(params.documentTypeId));
  }
  if (params.tagIds && params.tagIds.length > 0) {
    search.set('tags__id__all', params.tagIds.join(','));
  }
  if (params.createdFrom) {
    search.set('created__date__gte', params.createdFrom);
  }
  if (params.createdTo) {
    search.set('created__date__lte', params.createdTo);
  }

  return apiFetchWithTiming<PaginatedResponse<Document>>(
    `/api/documents/?${search.toString()}`,
    { signal },
  );
}

export async function getDocument(
  id: number,
  signal?: AbortSignal,
): Promise<Document> {
  return apiFetch<Document>(`/api/documents/${id}/?full_perms=true`, { signal });
}

export async function patchDocument(
  id: number,
  payload: PatchedDocumentRequest,
): Promise<Document> {
  return apiFetch<Document>(`/api/documents/${id}/`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function getDocumentNotes(
  id: number,
  signal?: AbortSignal,
): Promise<DocumentNote[]> {
  return apiFetch<DocumentNote[]>(`/api/documents/${id}/notes/`, { signal });
}

export async function addDocumentNote(
  id: number,
  note: string,
): Promise<DocumentNote[]> {
  return apiFetch<DocumentNote[]>(`/api/documents/${id}/notes/`, {
    method: 'POST',
    body: { note },
  });
}

export async function deleteDocumentNote(
  id: number,
  noteId: number,
): Promise<DocumentNote[]> {
  return apiFetch<DocumentNote[]>(`/api/documents/${id}/notes/?id=${noteId}`, {
    method: 'DELETE',
  });
}

export interface DocumentHistoryResult {
  available: boolean;
  reason?: 'disabled' | 'forbidden';
  count: number;
  entries: AuditLogEntry[];
}

export async function getDocumentHistory(
  id: number,
  page = 1,
  signal?: AbortSignal,
): Promise<DocumentHistoryResult> {
  try {
    const res = await apiFetch<PaginatedResponse<AuditLogEntry> | AuditLogEntry[]>(
      `/api/documents/${id}/history/?page=${page}&page_size=25`,
      { signal },
    );
    if (Array.isArray(res)) {
      return { available: true, count: res.length, entries: res };
    }
    return {
      available: true,
      count: res.count,
      entries: res.results,
    };
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 404) {
        return { available: false, reason: 'disabled', count: 0, entries: [] };
      }
      if (err.status === 403) {
        return { available: false, reason: 'forbidden', count: 0, entries: [] };
      }
    }
    throw err;
  }
}

export async function fetchDocumentPreview(
  id: number,
  signal?: AbortSignal,
): Promise<{ data: Uint8Array; blob: Blob; contentType: string }> {
  const { blob, contentType } = await apiFetchBinary(
    `/api/documents/${id}/preview/`,
    signal,
  );
  const buffer = await blob.arrayBuffer();
  return { data: new Uint8Array(buffer), blob, contentType };
}

export async function fetchDocumentThumb(
  id: number,
  signal?: AbortSignal,
): Promise<Blob> {
  const { blob } = await apiFetchBinary(`/api/documents/${id}/thumb/`, signal);
  return blob;
}

export async function fetchDocumentDownload(
  id: number,
  original: boolean,
  signal?: AbortSignal,
): Promise<{ blob: Blob; filename: string | null }> {
  const suffix = original ? '?original=true' : '';
  const { blob, filename } = await apiFetchBinary(
    `/api/documents/${id}/download/${suffix}`,
    signal,
  );
  return { blob, filename };
}

export interface UploadDocumentPayload {
  file: File;
  title?: string;
  correspondent?: number;
  documentType?: number;
  storagePath?: number;
  tags?: number[];
  created?: string;
  archiveSerialNumber?: number;
}

export async function uploadDocument(
  payload: UploadDocumentPayload,
  signal?: AbortSignal,
): Promise<string> {
  const form = new FormData();
  form.append('document', payload.file);
  if (payload.title && payload.title.trim().length > 0) {
    form.append('title', payload.title.trim());
  }
  if (payload.correspondent !== undefined) {
    form.append('correspondent', String(payload.correspondent));
  }
  if (payload.documentType !== undefined) {
    form.append('document_type', String(payload.documentType));
  }
  if (payload.storagePath !== undefined) {
    form.append('storage_path', String(payload.storagePath));
  }
  if (payload.tags) {
    for (const tagId of payload.tags) {
      form.append('tags', String(tagId));
    }
  }
  if (payload.created) {
    form.append('created', payload.created);
  }
  if (payload.archiveSerialNumber !== undefined) {
    form.append('archive_serial_number', String(payload.archiveSerialNumber));
  }
  form.append('from_webui', 'true');

  return apiPostFormData<string>('/api/documents/post_document/', form, signal);
}

export async function bulkEditDocuments(
  payload: BulkEditRequest,
): Promise<BulkEditResult> {
  return apiFetch<BulkEditResult>('/api/documents/bulk_edit/', {
    method: 'POST',
    body: {
      ...payload,
      from_webui: true,
    },
  });
}

export async function bulkDownloadDocuments(
  payload: BulkDownloadRequest,
): Promise<{ blob: Blob; filename: string | null }> {
  return apiPostBinary('/api/documents/bulk_download/', payload);
}

export async function fetchTrashedDocuments(
  page = 1,
  pageSize = 50,
  signal?: AbortSignal,
): Promise<PaginatedResponse<Document>> {
  return apiFetch<PaginatedResponse<Document>>(
    `/api/trash/?page=${page}&page_size=${pageSize}`,
    { signal },
  );
}

export async function runTrashAction(
  action: 'restore' | 'empty',
  documents?: number[],
): Promise<void> {
  await apiFetch<void>('/api/trash/', {
    method: 'POST',
    body: documents && documents.length > 0 ? { action, documents } : { action },
  });
}

