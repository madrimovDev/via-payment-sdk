import { describe, expect, it, vi } from 'vitest';
import { ViaValidationError } from '../src/errors';
import type { HttpClient } from '../src/http';
import { HoldsResource } from '../src/resources/holds';
import { holdCancelJson, holdConfirmJson, holdCreateJson } from './fixtures/hold';

function makeResource(request = vi.fn()) {
  const http = { request } as unknown as HttpClient;
  return { holds: new HoldsResource(http), request };
}

describe('HoldsResource', () => {
  it('create sends POST /partner/hold/create with retryable: false and returns the HOLD transaction', async () => {
    const { holds, request } = makeResource(vi.fn().mockResolvedValue(holdCreateJson));
    const opts = { timeoutMs: 1000 };
    const params = {
      merchantId: 'mer_1',
      externalId: '34d7fe93-d21c-4868-bfe6-ce222ce64d1a',
      cardToken: 'tok_1',
      amount: 100,
      currency: 'UZS',
      note: 'HOLD - TEST - NOTE',
      accounts: { invoice: '12345678912345' },
      holdTime: 3600,
    };

    const tx = await holds.create(params, opts);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/hold/create',
        body: params,
        retryable: false,
      },
      opts,
    );
    expect(tx.transactionId).toBe('trx_37HYnia8MrxFJlJKRmZ2N82lAjK');
    expect(tx.status).toBe('HOLD');
    expect(tx.payedAt).toBeNull();
  });

  it('confirm sends POST /partner/hold/confirm with retryable: false and returns the SUCCESS transaction', async () => {
    const { holds, request } = makeResource(vi.fn().mockResolvedValue(holdConfirmJson));

    const tx = await holds.confirm({ transactionId: 'trx_37HYnia8MrxFJlJKRmZ2N82lAjK' });

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/hold/confirm',
        body: { transactionId: 'trx_37HYnia8MrxFJlJKRmZ2N82lAjK' },
        retryable: false,
      },
      undefined,
    );
    expect(tx.status).toBe('SUCCESS');
    expect(tx.payedAt).toBe(1766561654881);
    expect(tx.aggregatorTransactionId).toBe('8852145347');
    expect(tx.aggregatorTransactionRef).toBe('BBF358ASE25135BI1234');
  });

  it('confirm forwards an optional partial amount', async () => {
    const { holds, request } = makeResource(vi.fn().mockResolvedValue(holdConfirmJson));

    await holds.confirm({ transactionId: 'trx_1', amount: 50 });

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/hold/confirm',
        body: { transactionId: 'trx_1', amount: 50 },
        retryable: false,
      },
      undefined,
    );
  });

  it('cancel sends POST /partner/hold/cancel with retryable: false and returns the REJECT transaction', async () => {
    const { holds, request } = makeResource(vi.fn().mockResolvedValue(holdCancelJson));

    const tx = await holds.cancel({ transactionId: 'trx_37HYnia8MrxFJlJKRmZ2N82lAjK' });

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/hold/cancel',
        body: { transactionId: 'trx_37HYnia8MrxFJlJKRmZ2N82lAjK' },
        retryable: false,
      },
      undefined,
    );
    expect(tx.status).toBe('REJECT');
  });

  it('strips unknown extra fields from the response instead of failing', async () => {
    const { holds } = makeResource(
      vi.fn().mockResolvedValue({ ...holdCreateJson, someNewField: 'unexpected' }),
    );

    const tx = await holds.create({
      merchantId: 'mer_1',
      externalId: 'ext_1',
      cardToken: 'tok_1',
      amount: 100,
      currency: 'UZS',
      accounts: { invoice: '1' },
      holdTime: 3600,
    });

    expect(tx).not.toHaveProperty('someNewField');
    expect(tx.transactionId).toBe('trx_37HYnia8MrxFJlJKRmZ2N82lAjK');
  });

  it('throws ViaValidationError when the response does not match the schema', async () => {
    const { holds } = makeResource(
      vi.fn().mockResolvedValue({ ...holdCreateJson, amount: 'oops' }),
    );

    await expect(
      holds.create({
        merchantId: 'mer_1',
        externalId: 'ext_1',
        cardToken: 'tok_1',
        amount: 100,
        currency: 'UZS',
        accounts: { invoice: '1' },
      holdTime: 3600,
      }),
    ).rejects.toBeInstanceOf(ViaValidationError);
  });

  it('accepts a null note (hold created without a note echoes note: null, not just absent)', async () => {
    const { holds } = makeResource(
      vi.fn().mockResolvedValue({ ...holdCreateJson, note: null }),
    );

    const tx = await holds.create({
      merchantId: 'mer_1',
      externalId: 'ext_1',
      cardToken: 'tok_1',
      amount: 100,
      currency: 'UZS',
      accounts: { invoice: '1' },
      holdTime: 3600,
    });

    expect(tx.note).toBeNull();
  });

  it('accepts a response with note entirely absent', async () => {
    const { note: _note, ...withoutNote } = holdCreateJson;
    const { holds } = makeResource(vi.fn().mockResolvedValue(withoutNote));

    const tx = await holds.create({
      merchantId: 'mer_1',
      externalId: 'ext_1',
      cardToken: 'tok_1',
      amount: 100,
      currency: 'UZS',
      accounts: { invoice: '1' },
      holdTime: 3600,
    });

    expect(tx.note).toBeUndefined();
  });
});
