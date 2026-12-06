import { apiFetch } from '../client';
import type {
  GroupSummary,
  GroupWriteRequest,
  MailAccount,
  MailAccountRequest,
  MailRule,
  MailRuleRequest,
  PaginatedResponse,
  SystemStatistics,
  SystemStatus,
  UserSummary,
  UserWriteRequest,
  Workflow,
  WorkflowRequest,
} from '../types';

export async function fetchWorkflows(signal?: AbortSignal): Promise<Workflow[]> {
  const res = await apiFetch<PaginatedResponse<Workflow>>(
    '/api/workflows/?page=1&page_size=200',
    { signal },
  );
  return res.results;
}

export const createWorkflow = (payload: WorkflowRequest) =>
  apiFetch<Workflow>('/api/workflows/', { method: 'POST', body: payload });

export const updateWorkflow = (id: number, payload: Partial<WorkflowRequest>) =>
  apiFetch<Workflow>(`/api/workflows/${id}/`, { method: 'PATCH', body: payload });

export const deleteWorkflow = (id: number) =>
  apiFetch<void>(`/api/workflows/${id}/`, { method: 'DELETE' });

export async function fetchMailAccounts(
  signal?: AbortSignal,
): Promise<MailAccount[]> {
  const res = await apiFetch<PaginatedResponse<MailAccount>>(
    '/api/mail_accounts/?page=1&page_size=100',
    { signal },
  );
  return res.results;
}

export const createMailAccount = (payload: MailAccountRequest) =>
  apiFetch<MailAccount>('/api/mail_accounts/', {
    method: 'POST',
    body: payload,
  });

export const updateMailAccount = (
  id: number,
  payload: Partial<MailAccountRequest>,
) =>
  apiFetch<MailAccount>(`/api/mail_accounts/${id}/`, {
    method: 'PATCH',
    body: payload,
  });

export const deleteMailAccount = (id: number) =>
  apiFetch<void>(`/api/mail_accounts/${id}/`, { method: 'DELETE' });

export async function fetchMailRules(signal?: AbortSignal): Promise<MailRule[]> {
  const res = await apiFetch<PaginatedResponse<MailRule>>(
    '/api/mail_rules/?page=1&page_size=200',
    { signal },
  );
  return res.results;
}

export const createMailRule = (payload: MailRuleRequest) =>
  apiFetch<MailRule>('/api/mail_rules/', { method: 'POST', body: payload });

export const updateMailRule = (id: number, payload: Partial<MailRuleRequest>) =>
  apiFetch<MailRule>(`/api/mail_rules/${id}/`, {
    method: 'PATCH',
    body: payload,
  });

export const deleteMailRule = (id: number) =>
  apiFetch<void>(`/api/mail_rules/${id}/`, { method: 'DELETE' });

export async function fetchUsersAdmin(
  signal?: AbortSignal,
): Promise<UserSummary[]> {
  const res = await apiFetch<PaginatedResponse<UserSummary>>(
    '/api/users/?page=1&page_size=200',
    { signal },
  );
  return res.results;
}

export const createUser = (payload: UserWriteRequest) =>
  apiFetch<UserSummary>('/api/users/', { method: 'POST', body: payload });

export const updateUser = (id: number, payload: Partial<UserWriteRequest>) =>
  apiFetch<UserSummary>(`/api/users/${id}/`, { method: 'PATCH', body: payload });

export const deleteUser = (id: number) =>
  apiFetch<void>(`/api/users/${id}/`, { method: 'DELETE' });

export async function fetchGroupsAdmin(
  signal?: AbortSignal,
): Promise<GroupSummary[]> {
  const res = await apiFetch<PaginatedResponse<GroupSummary>>(
    '/api/groups/?page=1&page_size=200',
    { signal },
  );
  return res.results;
}

export const createGroup = (payload: GroupWriteRequest) =>
  apiFetch<GroupSummary>('/api/groups/', { method: 'POST', body: payload });

export const updateGroup = (id: number, payload: Partial<GroupWriteRequest>) =>
  apiFetch<GroupSummary>(`/api/groups/${id}/`, {
    method: 'PATCH',
    body: payload,
  });

export const deleteGroup = (id: number) =>
  apiFetch<void>(`/api/groups/${id}/`, { method: 'DELETE' });

export const fetchSystemStatus = (signal?: AbortSignal) =>
  apiFetch<SystemStatus>('/api/status/', { signal });

export const fetchSystemStatistics = (signal?: AbortSignal) =>
  apiFetch<SystemStatistics>('/api/statistics/', { signal });
