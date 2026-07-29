import { describe, expect, it, vi } from 'vitest';
import { ViaValidationError } from '../src/errors';
import type { HttpClient } from '../src/http';
import { ConfirmPayResource } from '../src/resources/confirm-pay';
import {
  confirmPayJson,
  confirmPayResendJson,
  confirmPayVerifyJson,
  transactionInfoJson,
} from './fixtures/confirm-pay';

function makeResource(request = vi.fn()) {
  const http = { request } as unknown as HttpClient;
  return { confirmPay: new ConfirmPayResource(http), request };
}

describe('ConfirmPayResource', () => {
  it('pay sends POST /confirm/pay with retryable: false and returns verifyId', async () => {
    const { confirmPay, request } = makeResource(vi.fn().mockResolvedValue(confirmPayJson));
    const opts = { timeoutMs: 1000 };
    const params = {
      amount: 50000,
      currency: 'UZS',
      merchantId: 'mrt_2XXbsAyNFnE0jMcorLQWSiJEE3W',
      note: 'test',
      card: { pan: '5614684090151111', expiry: '0426' },
      externalId: 'c2d33c3a-8544-4c32-b793-e6eaeeed74a4',
      accounts: { phone: '998970000000' },
    };

    const result = await confirmPay.pay(params, opts);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/merchant/confirm/pay',
        body: params,
        retryable: false,
      },
      opts,
    );
    expect(result.verifyId).toBe(confirmPayJson.verifyId);
  });

  it('verify sends POST /confirm/pay/verify with retryable: false and preserves unknown fields', async () => {
    const { confirmPay, request } = makeResource(
      vi.fn().mockResolvedValue(confirmPayVerifyJson),
    );
    const params = { verifyId: 'vfy_1', verifyCode: '051268' };

    const result = await confirmPay.verify(params);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/merchant/confirm/pay/verify',
        body: params,
        retryable: false,
      },
      undefined,
    );
    expect(result.transactionId).toBe(confirmPayVerifyJson.transactionId);
    expect(result.status).toBe('SUCCESS');
    // Loose schema faqat transactionId/status'ni tiplaydi — qolgan maydonlar strip qilinmasdan saqlanadi.
    expect((result as Record<string, unknown>).epos).toEqual(confirmPayVerifyJson.epos);
    expect((result as Record<string, unknown>).feePercent).toBe(confirmPayVerifyJson.feePercent);
  });

  it('resend sends POST /partner/merchant/pay/resend (not under /confirm/) with retryable: false', async () => {
    const { confirmPay, request } = makeResource(
      vi.fn().mockResolvedValue(confirmPayResendJson),
    );

    const result = await confirmPay.resend({ verifyId: 'vfy_1' });

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/merchant/pay/resend',
        body: { verifyId: 'vfy_1' },
        retryable: false,
      },
      undefined,
    );
    expect(result.verifyId).toBe(confirmPayResendJson.verifyId);
  });

  it('transactionInfo sends GET /partner/transaction with encoded externalId query param and no retryable flag', async () => {
    const { confirmPay, request } = makeResource(
      vi.fn().mockResolvedValue(transactionInfoJson),
    );

    const result = await confirmPay.transactionInfo('ext id/with special&chars');

    expect(request).toHaveBeenCalledWith(
      {
        method: 'GET',
        path: '/partner/transaction?externalId=ext%20id%2Fwith%20special%26chars',
      },
      undefined,
    );
    expect(result.transactionId).toBe(transactionInfoJson.transactionId);
    expect(result.status).toBe('SUCCESS');
  });

  it('throws ViaValidationError when the response does not match the schema', async () => {
    const { confirmPay } = makeResource(
      vi.fn().mockResolvedValue({ ...confirmPayVerifyJson, status: 123 }),
    );

    await expect(confirmPay.verify({ verifyId: 'vfy_1', verifyCode: '000000' })).rejects.toBeInstanceOf(
      ViaValidationError,
    );
  });
});
