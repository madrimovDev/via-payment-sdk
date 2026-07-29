import type { HttpClient } from '../http';
import { parseData } from '../schemas/common';
import {
  transferResultSchema,
  verifySessionSchema,
  type TokenToPanParams,
  type TransferResult,
  type VerifySession,
} from '../schemas/transfer';
import type { RequestOptions } from '../types';

const BASE = '/partner/transfer';

export class TransfersResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Karta tokenidan PAN'ga pul o'tkazishni boshlaydi va mijozga SMS orqali
   * verifikatsiya kodi yuboradi. Bu so'rov hech qachon retry qilinmaydi
   * (dublikat o'tkazma riski).
   */
  async tokenToPan(params: TokenToPanParams, opts?: RequestOptions): Promise<VerifySession> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/token-to-pan`, body: params, retryable: false },
      opts,
    );
    return parseData(verifySessionSchema, body);
  }

  /**
   * `tokenToPan` bilan boshlangan sessiya uchun SMS kodini tasdiqlaydi va
   * o'tkazmani yakunlaydi. Bu so'rov hech qachon retry qilinmaydi.
   */
  async verifyTokenToPan(
    params: { verifyId: string; verifyCode: string },
    opts?: RequestOptions,
  ): Promise<TransferResult> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/token-to-pan/verify`, body: params, retryable: false },
      opts,
    );
    return parseData(transferResultSchema, body);
  }

  /**
   * `tokenToPan` sessiyasi uchun SMS verifikatsiya kodini qayta yuboradi.
   * Bu so'rov hech qachon retry qilinmaydi.
   */
  async resendTokenToPan(
    params: { verifyId: string },
    opts?: RequestOptions,
  ): Promise<VerifySession> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/token-to-pan/resend`, body: params, retryable: false },
      opts,
    );
    return parseData(verifySessionSchema, body);
  }
}
