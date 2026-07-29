import { describe, expect, it, vi } from 'vitest';
import { ViaValidationError } from '../src/errors';
import type { HttpClient } from '../src/http';
import { TransfersResource } from '../src/resources/transfers';
import { transferResultJson, verifySessionJson } from './fixtures/transfer';

function makeResource(request = vi.fn()) {
  const http = { request } as unknown as HttpClient;
  return { transfers: new TransfersResource(http), request };
}

describe('TransfersResource', () => {
  it('tokenToPan sends POST /token-to-pan with retryable: false and returns the verify session', async () => {
    const { transfers, request } = makeResource(
      vi.fn().mockResolvedValue({ data: verifySessionJson }),
    );
    const opts = { timeoutMs: 1000 };
    const params = {
      senderToken: '--your-card-token--',
      receiverPan: '9860000000000000',
      amount: 100000,
      note: 'TOKEN 2 PAN',
      externalId: '--your-transaction-id--',
    };

    const session = await transfers.tokenToPan(params, opts);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/transfer/token-to-pan',
        body: params,
        retryable: false,
      },
      opts,
    );
    expect(session.verifyId).toBe('e84477c8-75f8-4a5a-96b4-55f2633e113a');
    expect(session.phone).toBe('99897*****86');
  });

  it('tokenToPan forwards senderDocument when provided', async () => {
    const { transfers, request } = makeResource(
      vi.fn().mockResolvedValue({ data: verifySessionJson }),
    );
    const params = {
      senderToken: '--your-card-token--',
      receiverPan: '9860000000000000',
      amount: 100000,
      note: 'TOKEN 2 PAN',
      externalId: '--your-transaction-id--',
      senderDocument: {
        pin: '00000000000000',
        seriesNumber: 'AA0000000',
        birthDate: '01.01.1900',
        nationality: '860',
        validTo: '01.01.2030',
      },
    };

    await transfers.tokenToPan(params);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/transfer/token-to-pan',
        body: params,
        retryable: false,
      },
      undefined,
    );
  });

  it('verifyTokenToPan sends POST /token-to-pan/verify with retryable: false and returns the transfer result', async () => {
    const { transfers, request } = makeResource(
      vi.fn().mockResolvedValue({ data: transferResultJson }),
    );

    const result = await transfers.verifyTokenToPan({
      verifyId: 'e84477c8-75f8-4a5a-96b4-55f2633e113a',
      verifyCode: '125689',
    });

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/transfer/token-to-pan/verify',
        body: { verifyId: 'e84477c8-75f8-4a5a-96b4-55f2633e113a', verifyCode: '125689' },
        retryable: false,
      },
      undefined,
    );
    expect(result.transactionId).toBe('trx_2nr0SsmyNlHS3T1aXJOF3ogw4qa');
    expect(result.status).toBe('SUCCESS');
    expect(result.process).toBe('HUMO');
    expect(result.epos.terminalId).toBe('2565JNJW');
    expect(result.merchantId).toBeNull();
  });

  it('verifyTokenToPan accepts unknown future status values', async () => {
    const { transfers } = makeResource(
      vi.fn().mockResolvedValue({
        data: { ...transferResultJson, status: 'SOME_FUTURE_STATUS' },
      }),
    );

    const result = await transfers.verifyTokenToPan({
      verifyId: 'e84477c8-75f8-4a5a-96b4-55f2633e113a',
      verifyCode: '125689',
    });

    expect(result.status).toBe('SOME_FUTURE_STATUS');
  });

  it('verifyTokenToPan throws ViaValidationError when the response does not match the schema', async () => {
    const { transfers } = makeResource(
      vi.fn().mockResolvedValue({ data: { ...transferResultJson, amount: 'oops' } }),
    );

    await expect(
      transfers.verifyTokenToPan({ verifyId: 'v1', verifyCode: '111111' }),
    ).rejects.toBeInstanceOf(ViaValidationError);
  });

  it('resendTokenToPan sends POST /token-to-pan/resend with retryable: false and returns the verify session', async () => {
    const resendJson = { verifyId: '09a93410-0dd2-4cb4-8db7-5552b4120981', phone: '99897*****86' };
    const { transfers, request } = makeResource(vi.fn().mockResolvedValue({ data: resendJson }));

    const session = await transfers.resendTokenToPan({
      verifyId: 'e84477c8-75f8-4a5a-96b4-55f2633e113a',
    });

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/transfer/token-to-pan/resend',
        body: { verifyId: 'e84477c8-75f8-4a5a-96b4-55f2633e113a' },
        retryable: false,
      },
      undefined,
    );
    expect(session.verifyId).toBe('09a93410-0dd2-4cb4-8db7-5552b4120981');
  });

  it('resendTokenToPan throws ViaValidationError when the data envelope is missing', async () => {
    const { transfers } = makeResource(vi.fn().mockResolvedValue(verifySessionJson));

    await expect(transfers.resendTokenToPan({ verifyId: 'v1' })).rejects.toBeInstanceOf(
      ViaValidationError,
    );
  });
});
