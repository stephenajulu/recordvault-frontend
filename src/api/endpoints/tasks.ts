import { apiFetch } from '../client';
import type { PaginatedResponse, TaskItem } from '../types';

export interface FetchTasksParams {
  acknowledged?: boolean;
  pageSize?: number;
}

export async function fetchTasks(
  params: FetchTasksParams = {},
  signal?: AbortSignal,
): Promise<TaskItem[]> {
  const search = new URLSearchParams();
  search.set('ordering', '-date_created');
  search.set('page_size', String(params.pageSize ?? 50));
  if (params.acknowledged !== undefined) {
    search.set('acknowledged', String(params.acknowledged));
  }

  const res = await apiFetch<PaginatedResponse<TaskItem> | TaskItem[]>(
    `/api/tasks/?${search.toString()}`,
    { signal },
  );
  return Array.isArray(res) ? res : res.results;
}

export async function acknowledgeTasks(
  tasks: number[],
  all = false,
): Promise<{ result?: number }> {
  return apiFetch<{ result?: number }>('/api/tasks/acknowledge/', {
    method: 'POST',
    body: all ? { all: true } : { tasks },
  });
}
