import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ViaApiError, ViaNetworkError, ViaTimeoutError } from '../src/errors';
import { HttpClient } from '../src/http';
import { apiErrorJson, contractJson } from './fixtures';
import { installFetchMock, jsonResponse } from './helpers';

function makeClient(overrides: Partial<ConstructorParameters<typeof HttpClient>[0]> = {}) {
  return new HttpClient({
    clientId: 'test-id',
    clientSecret: 'test-secret',
    baseUrl: 'https://api.via.uz',
    timeoutMs: 30_000,
    retry: { attempts: 2, baseDelayMs: 300 },
    ...overrides,
  });
}

describe('HttpClient retry & timeout', () => {
  let fetchMock: ReturnType<typeof installFetchMock>;

  beforeEach(() => {
    fetchMock = installFetchMock();
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('retries on 5xx and succeeds on the second attempt', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(apiErrorJson, 500))
      .mockResolvedValueOnce(jsonResponse({ data: contractJson }));

    const promise = makeClient().request({ method: 'GET', path: '/x' });
    await vi.advanceTimersByTimeAsync(300);

    await expect(promise).resolves.toEqual({ data: contractJson });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('uses exponential backoff: 300ms then 900ms', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(apiErrorJson, 500))
      .mockResolvedValueOnce(jsonResponse(apiErrorJson, 500))
      .mockResolvedValueOnce(jsonResponse({ data: null }));

    const promise = makeClient().request({ method: 'GET', path: '/x' });

    await vi.advanceTimersByTimeAsync(299);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(899);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);

    await expect(promise).resolves.toEqual({ data: null });
  });

  it('gives up after configured attempts and throws the last error', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse(apiErrorJson, 503)));

    const promise = makeClient().request({ method: 'GET', path: '/x' });
    const assertion = expect(promise).rejects.toBeInstanceOf(ViaApiError);
    await vi.advanceTimersByTimeAsync(300 + 900);
    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(3); // 1 asosiy + 2 retry
  });

  it('retries on network errors', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(jsonResponse({ data: null }));

    const promise = makeClient().request({ method: 'GET', path: '/x' });
    await vi.advanceTimersByTimeAsync(300);

    await expect(promise).resolves.toEqual({ data: null });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does NOT retry on 4xx API errors', async () => {
    fetchMock.mockResolvedValue(jsonResponse(apiErrorJson, 400));

    await expect(makeClient().request({ method: 'GET', path: '/x' })).rejects.toBeInstanceOf(
      ViaApiError,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does NOT retry when req.retryable is false', async () => {
    fetchMock.mockResolvedValue(jsonResponse(apiErrorJson, 500));

    await expect(
      makeClient().request({ method: 'POST', path: '/x', retryable: false }),
    ).rejects.toBeInstanceOf(ViaApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does NOT retry when config.retry is false', async () => {
    fetchMock.mockResolvedValue(jsonResponse(apiErrorJson, 500));

    await expect(
      makeClient({ retry: false }).request({ method: 'GET', path: '/x' }),
    ).rejects.toBeInstanceOf(ViaApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('throws ViaTimeoutError when the request exceeds timeoutMs', async () => {
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('The operation was aborted', 'AbortError')),
          );
        }),
    );

    const promise = makeClient({ retry: false }).request(
      { method: 'GET', path: '/x' },
      { timeoutMs: 5000 },
    );
    const assertion = expect(promise).rejects.toBeInstanceOf(ViaTimeoutError);
    await vi.advanceTimersByTimeAsync(5000);
    await assertion;
  });

  it('retries timeouts too', async () => {
    let calls = 0;
    fetchMock.mockImplementation((_url, init) => {
      calls++;
      if (calls === 1) {
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('The operation was aborted', 'AbortError')),
          );
        });
      }
      return Promise.resolve(jsonResponse({ data: null }));
    });

    const promise = makeClient().request({ method: 'GET', path: '/x' }, { timeoutMs: 1000 });
    await vi.advanceTimersByTimeAsync(1000); // timeout
    await vi.advanceTimersByTimeAsync(300); // backoff
    await expect(promise).resolves.toEqual({ data: null });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('honors abort during backoff sleep: resolves promptly without an extra attempt', async () => {
    const controller = new AbortController();
    fetchMock.mockResolvedValueOnce(jsonResponse(apiErrorJson, 500));

    const promise = makeClient().request(
      { method: 'GET', path: '/x' },
      { signal: controller.signal },
    );
    const assertion = expect(promise).rejects.toMatchObject({ name: 'AbortError' });

    // Let the first (failed, retryable) attempt run to completion so we're sitting in
    // the backoff window, not still mid-flight on the first fetch.
    await vi.advanceTimersByTimeAsync(100);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    controller.abort();
    // No further timer advance: the promise must settle promptly off the abort event
    // itself. If it only settled once fake time reached the 300ms backoff mark, that
    // would prove "no extra attempt" but not "resolves promptly" (item 3's actual
    // requirement) — so deliberately do not advance time past this point.
    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('propagates a JSON.stringify TypeError (circular body) raw, without wrapping or retrying', async () => {
    const circular: Record<string, unknown> = {};
    circular['self'] = circular;

    const err = await makeClient()
      .request({ method: 'POST', path: '/x', body: circular })
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(TypeError);
    expect(err).not.toBeInstanceOf(ViaNetworkError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('clamps a negative retry.attempts to 0 instead of throwing an undefined lastError', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(apiErrorJson, 500));

    const promise = makeClient({ retry: { attempts: -5, baseDelayMs: 300 } }).request({
      method: 'GET',
      path: '/x',
    });

    await expect(promise).rejects.toBeInstanceOf(ViaApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rethrows user abort as-is without retrying', async () => {
    const userController = new AbortController();
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('The operation was aborted', 'AbortError')),
          );
        }),
    );

    const promise = makeClient().request(
      { method: 'GET', path: '/x' },
      { signal: userController.signal },
    );
    const assertion = expect(promise).rejects.toThrow('aborted');
    userController.abort();
    await vi.advanceTimersByTimeAsync(0);
    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
