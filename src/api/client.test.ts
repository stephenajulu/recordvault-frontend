import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiFetchWithTiming, configureApiAuth } from './client';

describe('apiClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    configureApiAuth(() => null, () => {});
  });

  it('injects Token header and configured Accept version header', async () => {
    configureApiAuth(() => 'secret-token-123', () => {});
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ count: 0, results: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const res = await apiFetchWithTiming<{ count: number }>('/api/documents/');
    expect(res.data.count).toBe(0);
    expect(res.durationMs).toBeGreaterThanOrEqual(0);

    const [, init] = fetchSpy.mock.calls[0]!;
    expect(init?.credentials).toBe('omit');
    const headers = new Headers(init?.headers);
    expect(headers.get('Authorization')).toBe('Token secret-token-123');
    expect(headers.get('Accept')).toBe('application/json; version=10');
  });

  it('triggers unauthorized handler and throws ApiError on 401', async () => {
    const onUnauthorized = vi.fn();
    configureApiAuth(() => 'expired', onUnauthorized);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Invalid token.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(apiFetchWithTiming('/api/documents/')).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      detail: 'Invalid token.',
    });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('surfaces 403 detail without calling unauthorized logout', async () => {
    const onUnauthorized = vi.fn();
    configureApiAuth(() => 'valid', onUnauthorized);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ detail: 'You do not have permission to perform this action.' }),
        {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    await expect(apiFetchWithTiming('/api/users/')).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
