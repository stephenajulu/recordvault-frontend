import { getRuntimeConfig } from '../config/runtime';

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;
  readonly fieldErrors: Record<string, string[]>;

  constructor(
    status: number,
    detail: string,
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
    this.fieldErrors = fieldErrors;
  }
}

export interface TimedResult<T> {
  data: T;
  durationMs: number;
}

type TokenReader = () => string | null;
type UnauthorizedHandler = () => void;

let readToken: TokenReader = () => null;
let handleUnauthorized: UnauthorizedHandler = () => {};

export function configureApiAuth(
  tokenReader: TokenReader,
  onUnauthorized: UnauthorizedHandler,
): void {
  readToken = tokenReader;
  handleUnauthorized = onUnauthorized;
}

function buildHeaders(
  extraHeaders?: HeadersInit,
  includeJsonContentType = false,
): Headers {
  const { API_VERSION } = getRuntimeConfig();
  const headers = new Headers(extraHeaders);

  if (!headers.has('Accept')) {
    headers.set('Accept', `application/json; version=${API_VERSION}`);
  }
  if (includeJsonContentType && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = readToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Token ${token}`);
  }

  return headers;
}

async function parseApiError(response: Response): Promise<ApiError> {
  let detail = `Request failed (${response.status} ${response.statusText})`;
  const fieldErrors: Record<string, string[]> = {};

  try {
    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const payload = (await response.json()) as Record<string, unknown>;
      if (typeof payload.detail === 'string' && payload.detail.length > 0) {
        detail = payload.detail;
      } else if (Array.isArray(payload.non_field_errors)) {
        detail = payload.non_field_errors.map(String).join(' ');
      }
      for (const [key, value] of Object.entries(payload)) {
        if (key === 'detail' || key === 'non_field_errors') continue;
        if (Array.isArray(value)) {
          fieldErrors[key] = value.map(String);
        } else if (typeof value === 'string') {
          fieldErrors[key] = [value];
        }
      }
      if (
        detail.startsWith('Request failed') &&
        Object.keys(fieldErrors).length > 0
      ) {
        const firstKey = Object.keys(fieldErrors)[0];
        if (firstKey && fieldErrors[firstKey]?.length) {
          detail = `${firstKey}: ${fieldErrors[firstKey][0]}`;
        }
      }
    }
  } catch {
    // Preserve status-based fallback message when body is non-JSON.
  }

  return new ApiError(response.status, detail, fieldErrors);
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  skipAuthRedirect?: boolean;
  headers?: HeadersInit;
}

export async function apiFetchWithTiming<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<TimedResult<T>> {
  const hasJsonBody = options.body !== undefined;
  const headers = buildHeaders(options.headers, hasJsonBody);
  const startedAt = performance.now();

  const response = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: hasJsonBody ? JSON.stringify(options.body) : undefined,
    credentials: 'omit',
    signal: options.signal,
  });

  const durationMs = performance.now() - startedAt;

  if (response.status === 401 && !options.skipAuthRedirect) {
    handleUnauthorized();
  }

  if (!response.ok) {
    throw await parseApiError(response);
  }

  if (response.status === 204) {
    return { data: undefined as T, durationMs };
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    return { data: undefined as T, durationMs };
  }

  const data = (await response.json()) as T;
  return { data, durationMs };
}

export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const result = await apiFetchWithTiming<T>(path, options);
  return result.data;
}

export async function apiFetchBinary(
  path: string,
  signal?: AbortSignal,
): Promise<{ blob: Blob; contentType: string; filename: string | null }> {
  const { API_VERSION } = getRuntimeConfig();
  const headers = buildHeaders({
    Accept: `*/*; version=${API_VERSION}`,
  });

  const response = await fetch(path, {
    method: 'GET',
    headers,
    credentials: 'omit',
    signal,
  });

  if (response.status === 401) {
    handleUnauthorized();
  }

  if (!response.ok) {
    throw await parseApiError(response);
  }

  const blob = await response.blob();
  const contentType = response.headers.get('content-type') ?? blob.type;
  const disposition = response.headers.get('content-disposition') ?? '';
  const match = /filename\*?=(?:UTF-8''|")?([^";\n]+)"?/i.exec(disposition);
  const filename = match?.[1] ? decodeURIComponent(match[1]) : null;

  return { blob, contentType, filename };
}

export async function apiPostFormData<T>(
  path: string,
  formData: FormData,
  signal?: AbortSignal,
): Promise<T> {
  const headers = buildHeaders(undefined, false);

  const response = await fetch(path, {
    method: 'POST',
    headers,
    body: formData,
    credentials: 'omit',
    signal,
  });

  if (response.status === 401) {
    handleUnauthorized();
  }

  if (!response.ok) {
    throw await parseApiError(response);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return (await response.json()) as T;
  }
  return (await response.text()) as T;
}

export async function apiPostBinary(
  path: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<{ blob: Blob; filename: string | null }> {
  const { API_VERSION } = getRuntimeConfig();
  const headers = buildHeaders(
    { Accept: `*/*; version=${API_VERSION}` },
    true,
  );

  const response = await fetch(path, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    credentials: 'omit',
    signal,
  });

  if (response.status === 401) {
    handleUnauthorized();
  }

  if (!response.ok) {
    throw await parseApiError(response);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') ?? '';
  const match = /filename\*?=(?:UTF-8''|")?([^";\n]+)"?/i.exec(disposition);
  const filename = match?.[1] ? decodeURIComponent(match[1]) : null;
  return { blob, filename };
}

