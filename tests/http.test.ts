import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ViaApiError, ViaNetworkError } from '../src/errors';
import { HttpClient } from '../src/http';
import { apiErrorJson, contractJson } from './fixtures';
import { installFetchMock, jsonResponse } from './helpers';

function makeClient(overrides: Partial<ConstructorParameters<typeof HttpClient>[0]> = {}) {
  return new HttpClient({
    clientId: 'test-id',
    clientSecret: 'test-secret',
    baseUrl: 'https://api.via.uz',
    timeoutMs: 30_000,
    retry: false,
    ...overrides,
  });
}

describe('HttpClient basics', () => {
  let fetchMock: ReturnType<typeof installFetchMock>;

  beforeEach(() => {
    fetchMock = installFetchMock();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends auth headers, method, url and JSON body', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: contractJson }));
    const http = makeClient({ acceptLanguage: 'uz' });

    await http.request({
      method: 'POST',
      path: '/partner/subscription/contract/create',
      body: { tariffId: 't', cardToken: 'c' },
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.via.uz/partner/subscription/contract/create');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(JSON.stringify({ tariffId: 't', cardToken: 'c' }));
    expect(init?.headers).toMatchObject({
      'client-id': 'test-id',
      'client-secret': 'test-secret',
      'accept-language': 'uz',
      'Content-Type': 'application/json',
    });
  });

  it('omits Content-Type and accept-language when not applicable', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: null }));
    const http = makeClient();

    await http.request({ method: 'GET', path: '/x' });

    const [, init] = fetchMock.mock.calls[0]!;
    const headers = init?.headers as Record<string, string>;
    expect(headers['Content-Type']).toBeUndefined();
    expect(headers['accept-language']).toBeUndefined();
    expect(init?.body).toBeUndefined();
  });

  it('returns the full parsed JSON body on success', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: contractJson }));
    const body = await makeClient().request({ method: 'GET', path: '/x' });
    expect(body).toEqual({ data: contractJson });
  });

  it('throws ViaApiError with API fields on error envelope', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(apiErrorJson, 400));
    const err = await makeClient({ acceptLanguage: 'en' })
      .request({ method: 'GET', path: '/x' })
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ViaApiError);
    const apiErr = err as ViaApiError;
    expect(apiErr.code).toBe('1234');
    expect(apiErr.httpStatus).toBe(400);
    expect(apiErr.path).toBe('URL Path');
    expect(apiErr.messages.uz).toBe('Error message in Uzbek');
    expect(apiErr.message).toBe('Error message in English');
  });

  it('throws ViaApiError even when error envelope arrives with HTTP 200', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(apiErrorJson, 200));
    await expect(makeClient().request({ method: 'GET', path: '/x' })).rejects.toBeInstanceOf(
      ViaApiError,
    );
  });

  it('throws ViaApiError with synthetic message on non-ok non-JSON response', async () => {
    fetchMock.mockResolvedValueOnce(new Response('Bad Gateway', { status: 502 }));
    const err = await makeClient()
      .request({ method: 'GET', path: '/x' })
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ViaApiError);
    expect((err as ViaApiError).code).toBe('502');
    expect((err as ViaApiError).httpStatus).toBe(502);
  });

  it('wraps fetch failures in ViaNetworkError with cause', async () => {
    const cause = new TypeError('fetch failed');
    fetchMock.mockRejectedValueOnce(cause);
    const err = await makeClient()
      .request({ method: 'GET', path: '/x' })
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ViaNetworkError);
    expect((err as ViaNetworkError).cause).toBe(cause);
  });

  it('resolves undefined when 200 response body is not valid JSON (SyntaxError)', async () => {
    const mockResponse = new Response('not json', { status: 200 });
    vi.spyOn(mockResponse, 'json').mockRejectedValueOnce(new SyntaxError('Unexpected token'));
    fetchMock.mockResolvedValueOnce(mockResponse);

    const body = await makeClient()
      .request({ method: 'GET', path: '/x' })
      .catch((e: unknown) => e);

    expect(body).toBeUndefined();
  });

  it('wraps non-JSON body read errors in ViaNetworkError', async () => {
    const cause = new TypeError('terminated');
    const mockResponse = new Response('ok', { status: 200 });
    vi.spyOn(mockResponse, 'json').mockRejectedValueOnce(cause);
    fetchMock.mockResolvedValueOnce(mockResponse);

    const err = await makeClient()
      .request({ method: 'GET', path: '/x' })
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ViaNetworkError);
    expect((err as ViaNetworkError).cause).toBe(cause);
  });

  it('falls back to status.message for all languages when error.message has no language keys', async () => {
    const envelopeWithoutErrorMessage = {
      status: { code: '1234', message: 'Fallback status message' },
      error: { path: 'URL Path' },
    };
    fetchMock.mockResolvedValueOnce(jsonResponse(envelopeWithoutErrorMessage, 400));

    const err = await makeClient()
      .request({ method: 'GET', path: '/x' })
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ViaApiError);
    const apiErr = err as ViaApiError;
    // code === '1234' (not '400') proves the error-envelope/pick() path ran, not the
    // synthetic !res.ok branch.
    expect(apiErr.code).toBe('1234');
    expect(apiErr.messages.uz).toBe('Fallback status message');
    expect(apiErr.messages.ru).toBe('Fallback status message');
    expect(apiErr.messages.en).toBe('Fallback status message');
  });

  it('rethrows original abort error when user aborts during body read', async () => {
    const abortError = new DOMException('Aborted', 'AbortError');
    const abortController = new AbortController();

    const mockResponse = new Response('ok', { status: 200 });
    vi.spyOn(mockResponse, 'json').mockImplementationOnce(() => {
      abortController.abort();
      throw abortError;
    });
    fetchMock.mockResolvedValueOnce(mockResponse);

    const err = await makeClient()
      .request({ method: 'GET', path: '/x' }, { signal: abortController.signal })
      .catch((e: unknown) => e);

    expect(err).toBe(abortError);
  });
});
