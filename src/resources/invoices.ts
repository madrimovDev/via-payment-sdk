import type { HttpClient } from '../http';
import { parseData } from '../schemas';
import { type CreateInvoiceParams, type Invoice, invoiceSchema } from '../schemas/invoice';
import type { RequestOptions } from '../types';

const BASE = '/partner/invoice';

export class InvoicesResource {
  constructor(private readonly http: HttpClient) {}

  /** Yangi invoys yaratadi. Bu so'rov hech qachon retry qilinmaydi (dublikat invoys riski). */
  async create(params: CreateInvoiceParams, opts?: RequestOptions): Promise<Invoice> {
    const body = await this.http.request(
      { method: 'POST', path: BASE, body: params, retryable: false },
      opts,
    );
    return parseData(invoiceSchema, body);
  }

  async info(invoiceId: string, opts?: RequestOptions): Promise<Invoice> {
    const body = await this.http.request(
      { method: 'GET', path: `${BASE}/${encodeURIComponent(invoiceId)}` },
      opts,
    );
    return parseData(invoiceSchema, body);
  }
}
