import { apiFetch } from '../client';
import type {
  Correspondent,
  CustomField,
  CustomFieldDataType,
  DocumentType,
  MatchingAlgorithm,
  SavedView,
  SavedViewCreateRequest,
  StoragePath,
  Tag,
} from '../types';

export interface TagPayload {
  name: string;
  color: string;
  match: string;
  matching_algorithm: MatchingAlgorithm;
  is_insensitive: boolean;
  is_inbox_tag: boolean;
}

export interface MatchingEntityPayload {
  name: string;
  match: string;
  matching_algorithm: MatchingAlgorithm;
  is_insensitive: boolean;
}

export interface StoragePathPayload extends MatchingEntityPayload {
  path: string;
}

export interface CustomFieldPayload {
  name: string;
  data_type: CustomFieldDataType;
  extra_data?: {
    select_options?: Array<{ id: string; label: string }>;
    default_currency?: string | null;
  } | null;
}

export const createTag = (payload: TagPayload) =>
  apiFetch<Tag>('/api/tags/', { method: 'POST', body: payload });

export const updateTag = (id: number, payload: Partial<TagPayload>) =>
  apiFetch<Tag>(`/api/tags/${id}/`, { method: 'PATCH', body: payload });

export const deleteTag = (id: number) =>
  apiFetch<void>(`/api/tags/${id}/`, { method: 'DELETE' });

export const createCorrespondent = (payload: MatchingEntityPayload) =>
  apiFetch<Correspondent>('/api/correspondents/', {
    method: 'POST',
    body: payload,
  });

export const updateCorrespondent = (
  id: number,
  payload: Partial<MatchingEntityPayload>,
) =>
  apiFetch<Correspondent>(`/api/correspondents/${id}/`, {
    method: 'PATCH',
    body: payload,
  });

export const deleteCorrespondent = (id: number) =>
  apiFetch<void>(`/api/correspondents/${id}/`, { method: 'DELETE' });

export const createDocumentType = (payload: MatchingEntityPayload) =>
  apiFetch<DocumentType>('/api/document_types/', {
    method: 'POST',
    body: payload,
  });

export const updateDocumentType = (
  id: number,
  payload: Partial<MatchingEntityPayload>,
) =>
  apiFetch<DocumentType>(`/api/document_types/${id}/`, {
    method: 'PATCH',
    body: payload,
  });

export const deleteDocumentType = (id: number) =>
  apiFetch<void>(`/api/document_types/${id}/`, { method: 'DELETE' });

export const createStoragePath = (payload: StoragePathPayload) =>
  apiFetch<StoragePath>('/api/storage_paths/', {
    method: 'POST',
    body: payload,
  });

export const updateStoragePath = (
  id: number,
  payload: Partial<StoragePathPayload>,
) =>
  apiFetch<StoragePath>(`/api/storage_paths/${id}/`, {
    method: 'PATCH',
    body: payload,
  });

export const deleteStoragePath = (id: number) =>
  apiFetch<void>(`/api/storage_paths/${id}/`, { method: 'DELETE' });

export const createCustomField = (payload: CustomFieldPayload) =>
  apiFetch<CustomField>('/api/custom_fields/', {
    method: 'POST',
    body: payload,
  });

export const updateCustomField = (
  id: number,
  payload: Partial<CustomFieldPayload>,
) =>
  apiFetch<CustomField>(`/api/custom_fields/${id}/`, {
    method: 'PATCH',
    body: payload,
  });

export const deleteCustomField = (id: number) =>
  apiFetch<void>(`/api/custom_fields/${id}/`, { method: 'DELETE' });

export const updateSavedView = (
  id: number,
  payload: Partial<SavedViewCreateRequest>,
) =>
  apiFetch<SavedView>(`/api/saved_views/${id}/`, {
    method: 'PATCH',
    body: payload,
  });
