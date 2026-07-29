import { parseBody } from '../schemas/common';
import {
  confirmPayResendSchema,
  confirmPaySchema,
  confirmPayTransactionInfoSchema,
  confirmPayVerifySchema,
  type ConfirmPayCurrency,
  type ConfirmPayResendResult,
  type ConfirmPayResult,
  type ConfirmPayTransactionInfo,
  type ConfirmPayVerifyResult,
} from '../schemas/confirm-pay';
import type { HttpClient } from '../http';
import type { RequestOptions } from '../types';

const BASE = '/partner/merchant';

export interface ConfirmPayCard {
  pan: string;
  expiry: string;
}

export interface ConfirmPayParams {
  amount: number;
  currency: ConfirmPayCurrency;
  merchantId: string;
  card: ConfirmPayCard;
  note?: string;
  externalId?: string;
  /** Merchant xizmatiga bog'liq qo'shimcha ma'lumotlar (masalan `{phone: '998...'}`). */
  accounts?: Record<string, unknown>;
}

export interface ConfirmPayVerifyParams {
  verifyId: string;
  verifyCode: string;
}

export interface ConfirmPayResendParams {
  verifyId: string;
}

export class ConfirmPayResource {
  constructor(private readonly http: HttpClient) {}

  /** Merchant xizmatiga to'lov so'rovi. Bu so'rov hech qachon retry qilinmaydi. */
  async pay(params: ConfirmPayParams, opts?: RequestOptions): Promise<ConfirmPayResult> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/confirm/pay`, body: params, retryable: false },
      opts,
    );
    return parseBody(confirmPaySchema, body);
  }

  /** To'lovni SMS kodi bilan tasdiqlaydi. Bu so'rov hech qachon retry qilinmaydi. */
  async verify(
    params: ConfirmPayVerifyParams,
    opts?: RequestOptions,
  ): Promise<ConfirmPayVerifyResult> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/confirm/pay/verify`, body: params, retryable: false },
      opts,
    );
    return parseBody(confirmPayVerifySchema, body);
  }

  /** Verifikatsiya kodini qayta yuboradi. Bu so'rov hech qachon retry qilinmaydi. */
  async resend(
    params: ConfirmPayResendParams,
    opts?: RequestOptions,
  ): Promise<ConfirmPayResendResult> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/pay/resend`, body: params, retryable: false },
      opts,
    );
    return parseBody(confirmPayResendSchema, body);
  }

  async transactionInfo(
    externalId: string,
    opts?: RequestOptions,
  ): Promise<ConfirmPayTransactionInfo> {
    const body = await this.http.request(
      {
        method: 'GET',
        path: `/partner/transaction?externalId=${encodeURIComponent(externalId)}`,
      },
      opts,
    );
    return parseBody(confirmPayTransactionInfoSchema, body);
  }
}
