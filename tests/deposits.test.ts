import { describe, expect, it, vi } from 'vitest';
import { ViaValidationError } from '../src/errors';
import type { HttpClient } from '../src/http';
import { DepositsResource } from '../src/resources/deposits';
import { depositBalanceJson } from './fixtures/deposit';

function makeResource(request = vi.fn()) {
  const http = { request } as unknown as HttpClient;
  return { deposits: new DepositsResource(http), request };
}

describe('DepositsResource', () => {
  it('balance sends GET /partner/deposit/balance and returns the parsed list', async () => {
    const { deposits, request } = makeResource(
      vi.fn().mockResolvedValue({ data: [depositBalanceJson] }),
    );
    const opts = { timeoutMs: 1000 };

    const balances = await deposits.balance(opts);

    expect(request).toHaveBeenCalledWith(
      { method: 'GET', path: '/partner/deposit/balance' },
      opts,
    );
    expect(balances).toEqual([
      { balance: 100000, balanceInUzs: 100000, currency: 'UZS', status: 'ACTIVE' },
    ]);
  });

  it('balance throws ViaValidationError when the response does not match the schema', async () => {
    const { deposits } = makeResource(
      vi.fn().mockResolvedValue({ data: [{ ...depositBalanceJson, balance: 'oops' }] }),
    );

    await expect(deposits.balance()).rejects.toBeInstanceOf(ViaValidationError);
  });

  it('toCard sends POST /partner/transfer/deposit-to-card with retryable: false', async () => {
    const { deposits, request } = makeResource(
      vi.fn().mockResolvedValue({
        data: { transactionId: 'tr_1', status: 'SUCCESS', amount: 100, currency: 'UZS' },
      }),
    );
    const params = {
      externalId: 'e802d935-8ece-4cb1-979f-ff532eda0860',
      amount: 100,
      sender: { firstName: 'John', lastName: 'Doe', middleName: 'Smith' },
      receiverPan: '5614684090151111',
      currency: 'UZS',
      note: 'Test',
    };

    const result = await deposits.toCard(params);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/transfer/deposit-to-card',
        body: params,
        retryable: false,
      },
      undefined,
    );
    expect(result.transactionId).toBe('tr_1');
    expect(result.status).toBe('SUCCESS');
  });

  it('toCard keeps unknown fields from a loosely-shaped response', async () => {
    const { deposits } = makeResource(
      vi.fn().mockResolvedValue({
        data: {
          transactionId: 'tr_1',
          process: 'UZCARD',
          epos: { merchantId: 'm_1', terminalId: 't_1' },
        },
      }),
    );

    const result = await deposits.toCard({
      externalId: 'ext_1',
      amount: 100,
      sender: { firstName: 'John', lastName: 'Doe' },
      receiverPan: '5614684090151111',
      currency: 'UZS',
    });

    expect(result.transactionId).toBe('tr_1');
    expect((result as Record<string, unknown>).process).toBe('UZCARD');
    expect((result as Record<string, unknown>).epos).toEqual({
      merchantId: 'm_1',
      terminalId: 't_1',
    });
  });

  it('toToken sends POST /partner/transfer/deposit-to-token with retryable: false', async () => {
    const { deposits, request } = makeResource(
      vi.fn().mockResolvedValue({ data: { transactionId: 'tr_2', status: 'SUCCESS' } }),
    );
    const params = {
      externalId: '9de9567c-b012-4709-84c8-df560cd58de8',
      amount: 100,
      sender: { firstName: 'John', lastName: 'Doe', middleName: 'Smith' },
      receiverToken: '5QY5JKX2USKEHT4PXLXUVQMZGSXRGB3O',
      currency: 'UZS',
      note: 'Test',
    };

    const result = await deposits.toToken(params);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/transfer/deposit-to-token',
        body: params,
        retryable: false,
      },
      undefined,
    );
    expect(result.transactionId).toBe('tr_2');
  });

  it('payMerchant sends POST /partner/merchant/deposit/pay with retryable: false and parses the {data} envelope', async () => {
    const { deposits, request } = makeResource(
      vi.fn().mockResolvedValue({
        data: { transactionId: 'tr_3', payedAt: 1740992120690, amount: 100 },
      }),
    );
    const params = {
      merchantId: 'mch_1',
      externalId: '046f1118-d0a3-4fef-ac28-847d58c406bd',
      amount: 100,
      currency: 'UZS',
      accounts: { phone: '970000000' },
    };

    const result = await deposits.payMerchant(params);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/merchant/deposit/pay',
        body: params,
        retryable: false,
      },
      undefined,
    );
    expect(result).toEqual({ transactionId: 'tr_3', payedAt: 1740992120690, amount: 100 });
  });

  it('payMerchant keeps unknown fields from a loosely-shaped response', async () => {
    const { deposits } = makeResource(
      vi.fn().mockResolvedValue({ data: { transactionId: 'tr_3', unexpectedField: 'kept' } }),
    );

    const result = await deposits.payMerchant({
      merchantId: 'mch_1',
      externalId: 'ext_2',
      amount: 100,
      currency: 'UZS',
    });

    expect((result as Record<string, unknown>).unexpectedField).toBe('kept');
  });

  it('payMerchant throws ViaValidationError when the response is not enveloped in {data} (consistency with toCard/toToken)', async () => {
    const { deposits } = makeResource(
      vi.fn().mockResolvedValue({ transactionId: 'tr_3', amount: 100 }),
    );

    await expect(
      deposits.payMerchant({
        merchantId: 'mch_1',
        externalId: 'ext_3',
        amount: 100,
        currency: 'UZS',
      }),
    ).rejects.toBeInstanceOf(ViaValidationError);
  });

  it('toCard, toToken and payMerchant all use the same {data} envelope convention', async () => {
    const enveloped = { data: { transactionId: 'tr_x', status: 'SUCCESS' } };

    const toCardResult = await makeResource(vi.fn().mockResolvedValue(enveloped)).deposits.toCard({
      externalId: 'ext_a',
      amount: 100,
      sender: { firstName: 'John', lastName: 'Doe' },
      receiverPan: '5614684090151111',
      currency: 'UZS',
    });
    const toTokenResult = await makeResource(
      vi.fn().mockResolvedValue(enveloped),
    ).deposits.toToken({
      externalId: 'ext_b',
      amount: 100,
      sender: { firstName: 'John', lastName: 'Doe' },
      receiverToken: 'tok_1',
      currency: 'UZS',
    });
    const payMerchantResult = await makeResource(
      vi.fn().mockResolvedValue(enveloped),
    ).deposits.payMerchant({ merchantId: 'mch_1', externalId: 'ext_c', amount: 100, currency: 'UZS' });

    expect(toCardResult.transactionId).toBe('tr_x');
    expect(toTokenResult.transactionId).toBe('tr_x');
    expect(payMerchantResult.transactionId).toBe('tr_x');
  });
});
