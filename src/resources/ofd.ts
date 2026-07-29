import type { HttpClient } from '../http';
import { parseData } from '../schemas/common';
import { ofdReceiptSchema, type OfdReceipt } from '../schemas/ofd';
import type { RequestOptions } from '../types';

const BASE = '/partner/ofd';

export interface OfdItem {
  name: string;
  barcode?: string;
  labels?: string[];
  code: string;
  units?: number;
  packageCode: string;
  price: number;
  count: number;
  isVatExists: boolean;
  discount?: number;
  other?: number;
  voucher?: number;
  tin?: string;
}

export interface OfdSendParams {
  transactionId: string;
  amount: number;
  phone?: string;
  items: OfdItem[];
}

export interface OfdRefundParams {
  transactionId: string;
}

export interface OfdRefundItem {
  productId: string;
  /** Collection namunasida ("OFD/RefundPartial" so'rov body'si) mavjud ixtiyoriy mahsulot nomi. */
  name?: string;
  count: number;
  discount?: number;
  other?: number;
  voucher?: number;
}

export interface OfdRefundPartialParams {
  transactionId: string;
  items: OfdRefundItem[];
}

export class OfdResource {
  constructor(private readonly http: HttpClient) {}

  /** Tranzaksiyani fiskализация qiladi. Bu so'rov hech qachon retry qilinmaydi. */
  async send(params: OfdSendParams, opts?: RequestOptions): Promise<OfdReceipt> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/send`, body: params, retryable: false },
      opts,
    );
    return parseData(ofdReceiptSchema, body);
  }

  /** To'liq qaytarish. Bu so'rov hech qachon retry qilinmaydi. */
  async refund(params: OfdRefundParams, opts?: RequestOptions): Promise<OfdReceipt> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/refund`, body: params, retryable: false },
      opts,
    );
    return parseData(ofdReceiptSchema, body);
  }

  /** Qisman qaytarish. Bu so'rov hech qachon retry qilinmaydi. */
  async refundPartial(params: OfdRefundPartialParams, opts?: RequestOptions): Promise<OfdReceipt> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/refund-partial`, body: params, retryable: false },
      opts,
    );
    return parseData(ofdReceiptSchema, body);
  }

  async check(receiptId: string, opts?: RequestOptions): Promise<OfdReceipt> {
    const body = await this.http.request(
      { method: 'GET', path: `${BASE}/check/${encodeURIComponent(receiptId)}` },
      opts,
    );
    return parseData(ofdReceiptSchema, body);
  }
}
