import type { HttpClient } from '../http';
import { holdTransactionSchema, type Currency, type HoldTransaction } from '../schemas/hold';
import { parseBody } from '../schemas/common';
import type { RequestOptions } from '../types';

const BASE = '/partner/hold';

export interface CreateHoldParams {
  merchantId: string;
  externalId: string;
  cardToken: string;
  amount: number;
  currency: Currency;
  /** Ixtiyoriy: to'lov haqida qisqa izoh. */
  note?: string;
  /** Merchant xizmatiga bog'liq maydonlar (masalan `{invoice: '12345678912345'}`). */
  accounts: Record<string, string>;
  /** Holdirovka muddati (sekundlarda, collection namunasi: 3600). Server buni majburiy deb validatsiya qiladi (sandbox'da tasdiqlangan). */
  holdTime: number;
}

export interface ConfirmHoldParams {
  transactionId: string;
  /** Ixtiyoriy: to'liq hold summasidan kamroq yechib olish uchun. */
  amount?: number;
}

export interface CancelHoldParams {
  transactionId: string;
}

/**
 * Kartada ma'lum summani holdirovka (zaxiralash) qilish, tasdiqlash va bekor qilish.
 * Uchala metod ham hech qachon retry qilinmaydi — pul-harakat operatsiyalari.
 */
export class HoldsResource {
  constructor(private readonly http: HttpClient) {}

  /** Kartada summani holdirovka qiladi (status `HOLD`). */
  async create(params: CreateHoldParams, opts?: RequestOptions): Promise<HoldTransaction> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/create`, body: params, retryable: false },
      opts,
    );
    return parseBody(holdTransactionSchema, body);
  }

  /** Holdirovka qilingan summani (yoki uning bir qismini) yechib oladi (status `SUCCESS`). */
  async confirm(params: ConfirmHoldParams, opts?: RequestOptions): Promise<HoldTransaction> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/confirm`, body: params, retryable: false },
      opts,
    );
    return parseBody(holdTransactionSchema, body);
  }

  /** Holdirovkani bekor qiladi (status `REJECT`). */
  async cancel(params: CancelHoldParams, opts?: RequestOptions): Promise<HoldTransaction> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/cancel`, body: params, retryable: false },
      opts,
    );
    return parseBody(holdTransactionSchema, body);
  }
}
