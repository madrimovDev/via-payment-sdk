import { describe, expect, it, vi } from 'vitest';
import type { HttpClient } from '../src/http';
import { OfdResource } from '../src/resources/ofd';

function makeResource(request = vi.fn()) {
  const http = { request } as unknown as HttpClient;
  return { ofd: new OfdResource(http), request };
}

const TRX = 'trx_37HYnia8MrxFJlJKRmZ2N82lAjK';
const RECEIPT_JSON = {
  receiptId: 'rcp_1',
  terminal: '14610ES7',
  fiscalSign: '1234567890',
  qrCodeUrl: 'https://ofd.uz/qr/rcp_1',
  status: 'SUCCESS',
};

describe('OfdResource', () => {
  it('send sends POST /send with retryable: false and returns the receipt', async () => {
    const { ofd, request } = makeResource(vi.fn().mockResolvedValue({ data: RECEIPT_JSON }));
    const opts = { timeoutMs: 1000 };
    const params = {
      transactionId: TRX,
      amount: 100000,
      items: [
        {
          name: 'Product',
          code: '00000000000000000',
          packageCode: '1111',
          price: 100000,
          count: 1,
          isVatExists: false,
        },
      ],
    };

    const receipt = await ofd.send(params, opts);

    expect(request).toHaveBeenCalledWith(
      { method: 'POST', path: '/partner/ofd/send', body: params, retryable: false },
      opts,
    );
    expect(receipt.receiptId).toBe('rcp_1');
    expect(receipt.status).toBe('SUCCESS');
  });

  it('refund sends POST /refund with retryable: false', async () => {
    const { ofd, request } = makeResource(vi.fn().mockResolvedValue({ data: RECEIPT_JSON }));

    await ofd.refund({ transactionId: TRX });

    expect(request).toHaveBeenCalledWith(
      { method: 'POST', path: '/partner/ofd/refund', body: { transactionId: TRX }, retryable: false },
      undefined,
    );
  });

  it('refundPartial sends POST /refund-partial with retryable: false', async () => {
    const { ofd, request } = makeResource(vi.fn().mockResolvedValue({ data: RECEIPT_JSON }));
    const params = {
      transactionId: TRX,
      items: [{ productId: 'prd_1', count: 1 }],
    };

    await ofd.refundPartial(params);

    expect(request).toHaveBeenCalledWith(
      { method: 'POST', path: '/partner/ofd/refund-partial', body: params, retryable: false },
      undefined,
    );
  });

  it('refundPartial accepts the documented optional `name` field on each item (collection raw example)', async () => {
    const { ofd, request } = makeResource(vi.fn().mockResolvedValue({ data: RECEIPT_JSON }));
    const params = {
      transactionId: TRX,
      items: [{ productId: 'prd_1', name: 'Mahsulot', count: 1, discount: 0, other: 0 }],
    };

    await ofd.refundPartial(params);

    expect(request).toHaveBeenCalledWith(
      { method: 'POST', path: '/partner/ofd/refund-partial', body: params, retryable: false },
      undefined,
    );
  });

  it('check sends GET /check/{receiptId} without retryable flag and returns the receipt', async () => {
    const { ofd, request } = makeResource(vi.fn().mockResolvedValue({ data: RECEIPT_JSON }));

    const receipt = await ofd.check('rcp_1');

    expect(request).toHaveBeenCalledWith(
      { method: 'GET', path: '/partner/ofd/check/rcp_1' },
      undefined,
    );
    expect(receipt.receiptId).toBe('rcp_1');
  });

  it('check encodeURIComponent-encodes the receiptId in the path', async () => {
    const { ofd, request } = makeResource(vi.fn().mockResolvedValue({ data: RECEIPT_JSON }));

    await ofd.check('rcp a/b');

    expect(request).toHaveBeenCalledWith(
      { method: 'GET', path: '/partner/ofd/check/rcp%20a%2Fb' },
      undefined,
    );
  });

  it('keeps unknown fields on the loose receipt schema (API kutilmagan shakl qaytarsa ham yiqilmaydi)', async () => {
    const { ofd } = makeResource(
      vi.fn().mockResolvedValue({
        data: { ...RECEIPT_JSON, futureField: 'unexpected', items: [{ name: 'x' }] },
      }),
    );

    const receipt = await ofd.check('rcp_1');

    expect((receipt as Record<string, unknown>).futureField).toBe('unexpected');
    expect((receipt as Record<string, unknown>).items).toEqual([{ name: 'x' }]);
  });
});
