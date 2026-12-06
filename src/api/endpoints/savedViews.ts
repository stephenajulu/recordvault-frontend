import { apiFetch } from '../client';
import type {
  PaginatedResponse,
  SavedView,
  SavedViewCreateRequest,
} from '../types';

export async function fetchSavedViews(
  signal?: AbortSignal,
): Promise<SavedView[]> {
  const res = await apiFetch<PaginatedResponse<SavedView>>(
    '/api/saved_views/?page=1&page_size=100',
    { signal },
  );
  return res.results;
}

export async function createSavedView(
  payload: SavedViewCreateRequest,
): Promise<SavedView> {
  return apiFetch<SavedView>('/api/saved_views/', {
    method: 'POST',
    body: payload,
  });
}

export async function deleteSavedView(id: number): Promise<void> {
  await apiFetch<void>(`/api/saved_views/${id}/`, {
    method: 'DELETE',
  });
}
