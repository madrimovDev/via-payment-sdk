import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ViaClient } from '../src/client';
import { contractJson } from './fixtures';
import { installFetchMock, jsonResponse } from './helpers';

describe('ViaClient', () => {
  let fetchMock: ReturnType<typeof installFetchMock>;

  beforeEach(() => {
    fetchMock = installFetchMock();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('throws TypeError when clientId or clientSecret is missing', () => {
    expect(() => new ViaClient({ clientId: '', clientSecret: 's' })).toThrow(TypeError);
    expect(() => new ViaClient({ clientId: 'id', clientSecret: '' })).toThrow(TypeError);
  });

  it('wires defaults: base URL and auth headers reach fetch', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: contractJson }));
    const via = new ViaClient({ clientId: 'my-id', clientSecret: 'my-secret' });

    await via.contracts.info('ctr_1');

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.via.uz/partner/subscription/contract/info/ctr_1');
    expect(init?.headers).toMatchObject({ 'client-id': 'my-id', 'client-secret': 'my-secret' });
  });

  it('trims a trailing slash from baseUrl to avoid double slashes in the request URL', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: contractJson }));
    const via = new ViaClient({
      clientId: 'id',
      clientSecret: 's',
      baseUrl: 'https://api.via.uz/',
    });

    await via.contracts.info('ctr_1');

    const [url] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.via.uz/partner/subscription/contract/info/ctr_1');
  });

  it('respects custom baseUrl and acceptLanguage', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: contractJson }));
    const via = new ViaClient({
      clientId: 'id',
      clientSecret: 's',
      baseUrl: 'https://sandbox.via.uz',
      acceptLanguage: 'en',
    });

    await via.contracts.info('ctr_1');

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://sandbox.via.uz/partner/subscription/contract/info/ctr_1');
    expect(init?.headers).toMatchObject({ 'accept-language': 'en' });
  });
});
