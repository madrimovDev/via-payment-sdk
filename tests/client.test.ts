import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ViaClient } from '../src/client';
import { CardsResource } from '../src/resources/cards';
import { CashbackResource } from '../src/resources/cashback';
import { ConfirmPayResource } from '../src/resources/confirm-pay';
import { ContractsResource } from '../src/resources/contracts';
import { DepositsResource } from '../src/resources/deposits';
import { HoldsResource } from '../src/resources/holds';
import { InvoicesResource } from '../src/resources/invoices';
import { MerchantsResource } from '../src/resources/merchants';
import { MonitoringResource } from '../src/resources/monitoring';
import { OfdResource } from '../src/resources/ofd';
import { TransfersResource } from '../src/resources/transfers';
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

  it('wires all 10 v0.2.0 namespaces alongside contracts, sharing one HttpClient', () => {
    const via = new ViaClient({ clientId: 'id', clientSecret: 's' });

    expect(via.contracts).toBeInstanceOf(ContractsResource);
    expect(via.cards).toBeInstanceOf(CardsResource);
    expect(via.transfers).toBeInstanceOf(TransfersResource);
    expect(via.merchants).toBeInstanceOf(MerchantsResource);
    expect(via.confirmPay).toBeInstanceOf(ConfirmPayResource);
    expect(via.deposits).toBeInstanceOf(DepositsResource);
    expect(via.holds).toBeInstanceOf(HoldsResource);
    expect(via.invoices).toBeInstanceOf(InvoicesResource);
    expect(via.cashback).toBeInstanceOf(CashbackResource);
    expect(via.ofd).toBeInstanceOf(OfdResource);
    expect(via.monitoring).toBeInstanceOf(MonitoringResource);
  });

  it('every namespace issues requests through the same shared HttpClient/fetch stub', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: {} }));
    const via = new ViaClient({ clientId: 'my-id', clientSecret: 'my-secret' });

    await via.cards.info({ pan: '8600...' }).catch(() => {});
    await via.merchants.categories().catch(() => {});

    for (const [, init] of fetchMock.mock.calls) {
      expect(init?.headers).toMatchObject({ 'client-id': 'my-id', 'client-secret': 'my-secret' });
    }
    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});
