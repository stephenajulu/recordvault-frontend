import { apiFetch, ApiError } from '../client';
import type {
  Correspondent,
  CustomField,
  DocumentType,
  GroupSummary,
  PaginatedResponse,
  StoragePath,
  Tag,
  UserSummary,
} from '../types';

async function fetchAllPaginated<T>(
  endpoint: string,
  signal?: AbortSignal,
  ignoreForbidden = false,
): Promise<T[]> {
  const collected: T[] = [];
  let nextPath: string | null = `${endpoint}?page=1&page_size=200`;

  while (nextPath) {
    try {
      const pageData: PaginatedResponse<T> = await apiFetch<PaginatedResponse<T>>(
        nextPath,
        { signal },
      );
      collected.push(...pageData.results);
      if (pageData.next) {
        const parsed = new URL(pageData.next, 'http://localhost');
        nextPath = `${parsed.pathname}${parsed.search}`;
      } else {
        nextPath = null;
      }
    } catch (err) {
      if (ignoreForbidden && err instanceof ApiError && err.status === 403) {
        return [];
      }
      throw err;
    }
  }

  return collected;
}

export const fetchTags = (signal?: AbortSignal) =>
  fetchAllPaginated<Tag>('/api/tags/', signal);

export const fetchCorrespondents = (signal?: AbortSignal) =>
  fetchAllPaginated<Correspondent>('/api/correspondents/', signal);

export const fetchDocumentTypes = (signal?: AbortSignal) =>
  fetchAllPaginated<DocumentType>('/api/document_types/', signal);

export const fetchStoragePaths = (signal?: AbortSignal) =>
  fetchAllPaginated<StoragePath>('/api/storage_paths/', signal);

export const fetchCustomFields = (signal?: AbortSignal) =>
  fetchAllPaginated<CustomField>('/api/custom_fields/', signal);

export const fetchUsers = (signal?: AbortSignal) =>
  fetchAllPaginated<UserSummary>('/api/users/', signal, true);

export const fetchGroups = (signal?: AbortSignal) =>
  fetchAllPaginated<GroupSummary>('/api/groups/', signal, true);
