import { describe, expect, it, vi } from 'vitest';
import { ViaValidationError } from '../src/errors';
import type { HttpClient } from '../src/http';
import { InvoicesResource } from '../src/resources/invoices';
import { invoiceCreatedJson, invoicePaidJson } from './fixtures/invoice';

function makeResource(request = vi.fn()) {
  const http = { request } as unknown as HttpClient;
  return { invoices: new InvoicesResource(http), request };
}

const INV = 'inv_38ToFy3nrO7O2T7O41xXmghsZvK';

describe('InvoicesResource', () => {
  it('create sends POST /partner/invoice with retryable: false and returns the invoice', async () => {
    const { invoices, request } = makeResource(
      vi.fn().mockResolvedValue({ data: invoiceCreatedJson }),
    );
    const opts = { timeoutMs: 1000 };
    const params = {
      amount: 10000,
      merchantId: '--your-merchant-id--',
      currency: 'UZS',
      note: 'test example',
      receiverPhone: '998970000000',
      receiverEmail: '',
      metadata: {},
      accounts: { invoice: '12345678912345' },
      externalId: '7c6d7301-a0c6-4d84-b8c6-f29013bd647e',
      callbackUrl: 'https://example.com/callback',
    };

    const invoice = await invoices.create(params, opts);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/invoice',
        body: params,
        retryable: false,
      },
      opts,
    );
    expect(invoice.id).toBe('inv_35gzT2Xsm4aYjmyrBtls4V8ePo5');
    expect(invoice.status).toBe('OPEN');
    expect(invoice.transactionInfo).toBeNull();
    expect(invoice.externalId).toBeUndefined();
  });

  it('info sends GET /partner/invoice/{id} without retryable flag and returns the invoice', async () => {
    const { invoices, request } = makeResource(
      vi.fn().mockResolvedValue({ data: invoicePaidJson }),
    );

    const invoice = await invoices.info(INV);

    expect(request).toHaveBeenCalledWith(
      { method: 'GET', path: `/partner/invoice/${INV}` },
      undefined,
    );
    expect(invoice.id).toBe(INV);
    expect(invoice.status).toBe('PAID');
    expect(invoice.externalId).toBe('123456789012');
    expect(invoice.transactionInfo?.payer.bank.title).toBe('Aloqa Bank');
    expect(invoice.transactionInfo?.payer.cardType.name).toBe('Uzcard');
  });

  it('info encodeURIComponent-encodes the invoiceId in the path', async () => {
    const { invoices, request } = makeResource(
      vi.fn().mockResolvedValue({ data: invoicePaidJson }),
    );

    await invoices.info('inv_a b/c');

    expect(request).toHaveBeenCalledWith(
      { method: 'GET', path: '/partner/invoice/inv_a%20b%2Fc' },
      undefined,
    );
  });

  it('accepts an open-ended (unrecognised) invoice status without throwing', async () => {
    const { invoices } = makeResource(
      vi.fn().mockResolvedValue({ data: { ...invoiceCreatedJson, status: 'SOME_NEW_STATUS' } }),
    );

    const invoice = await invoices.info(INV);

    expect(invoice.status).toBe('SOME_NEW_STATUS');
  });

  it('throws ViaValidationError when the response does not match the schema', async () => {
    const { invoices } = makeResource(
      vi.fn().mockResolvedValue({ data: { ...invoicePaidJson, amount: 'oops' } }),
    );

    await expect(invoices.info(INV)).rejects.toBeInstanceOf(ViaValidationError);
  });

  it('accepts a null note (invoice created without a note echoes note: null)', async () => {
    const { invoices } = makeResource(
      vi.fn().mockResolvedValue({ data: { ...invoiceCreatedJson, note: null } }),
    );

    const invoice = await invoices.info(INV);

    expect(invoice.note).toBeNull();
  });

  it('accepts a response with note entirely absent', async () => {
    const { note: _note, ...withoutNote } = invoiceCreatedJson;
    const { invoices } = makeResource(vi.fn().mockResolvedValue({ data: withoutNote }));

    const invoice = await invoices.info(INV);

    expect(invoice.note).toBeUndefined();
  });
});
