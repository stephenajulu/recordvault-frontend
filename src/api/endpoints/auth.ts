import { apiFetch } from '../client';
import type { ProfileResponse, UiSettingsResponse } from '../types';

export interface LoginResponse {
  token: string;
}

export async function loginWithPassword(
  username: string,
  password: string,
): Promise<LoginResponse> {
  return apiFetch<LoginResponse>('/api/token/', {
    method: 'POST',
    body: { username, password },
    skipAuthRedirect: true,
  });
}

export async function fetchUiSettings(
  signal?: AbortSignal,
): Promise<UiSettingsResponse> {
  return apiFetch<UiSettingsResponse>('/api/ui_settings/', { signal });
}

export async function fetchProfile(
  signal?: AbortSignal,
): Promise<ProfileResponse> {
  return apiFetch<ProfileResponse>('/api/profile/', { signal });
}
