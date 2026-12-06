import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  fetchCorrespondents,
  fetchCustomFields,
  fetchDocumentTypes,
  fetchGroups,
  fetchStoragePaths,
  fetchTags,
  fetchUsers,
} from '../api/endpoints/taxonomies';
import { indexById } from '../utils/records';

const TAXONOMY_STALE_MS = 5 * 60 * 1000;

export function useTaxonomies() {
  const tagsQuery = useQuery({
    queryKey: ['taxonomies', 'tags'],
    queryFn: ({ signal }) => fetchTags(signal),
    staleTime: TAXONOMY_STALE_MS,
  });

  const correspondentsQuery = useQuery({
    queryKey: ['taxonomies', 'correspondents'],
    queryFn: ({ signal }) => fetchCorrespondents(signal),
    staleTime: TAXONOMY_STALE_MS,
  });

  const documentTypesQuery = useQuery({
    queryKey: ['taxonomies', 'document_types'],
    queryFn: ({ signal }) => fetchDocumentTypes(signal),
    staleTime: TAXONOMY_STALE_MS,
  });

  const storagePathsQuery = useQuery({
    queryKey: ['taxonomies', 'storage_paths'],
    queryFn: ({ signal }) => fetchStoragePaths(signal),
    staleTime: TAXONOMY_STALE_MS,
  });

  const customFieldsQuery = useQuery({
    queryKey: ['taxonomies', 'custom_fields'],
    queryFn: ({ signal }) => fetchCustomFields(signal),
    staleTime: TAXONOMY_STALE_MS,
  });

  const tags = tagsQuery.data ?? [];
  const correspondents = correspondentsQuery.data ?? [];
  const documentTypes = documentTypesQuery.data ?? [];
  const storagePaths = storagePathsQuery.data ?? [];
  const customFields = customFieldsQuery.data ?? [];

  const tagMap = useMemo(() => indexById(tags), [tags]);
  const correspondentMap = useMemo(
    () => indexById(correspondents),
    [correspondents],
  );
  const documentTypeMap = useMemo(
    () => indexById(documentTypes),
    [documentTypes],
  );
  const storagePathMap = useMemo(() => indexById(storagePaths), [storagePaths]);
  const customFieldMap = useMemo(() => indexById(customFields), [customFields]);

  return {
    tags,
    correspondents,
    documentTypes,
    storagePaths,
    customFields,
    tagMap,
    correspondentMap,
    documentTypeMap,
    storagePathMap,
    customFieldMap,
    isLoading:
      tagsQuery.isLoading ||
      correspondentsQuery.isLoading ||
      documentTypesQuery.isLoading ||
      storagePathsQuery.isLoading ||
      customFieldsQuery.isLoading,
  };
}

export function useDirectoryPrincipals(enabled = true) {
  const usersQuery = useQuery({
    queryKey: ['directory', 'users'],
    queryFn: ({ signal }) => fetchUsers(signal),
    staleTime: TAXONOMY_STALE_MS,
    enabled,
  });

  const groupsQuery = useQuery({
    queryKey: ['directory', 'groups'],
    queryFn: ({ signal }) => fetchGroups(signal),
    staleTime: TAXONOMY_STALE_MS,
    enabled,
  });

  const users = usersQuery.data ?? [];
  const groups = groupsQuery.data ?? [];

  const userMap = useMemo(() => indexById(users), [users]);
  const groupMap = useMemo(() => indexById(groups), [groups]);

  return {
    users,
    groups,
    userMap,
    groupMap,
    isLoading: usersQuery.isLoading || groupsQuery.isLoading,
  };
}
