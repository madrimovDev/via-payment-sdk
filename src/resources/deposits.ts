import { z } from 'zod';
import type { HttpClient } from '../http';
import { parseBody, parseData } from '../schemas/common';
import {
  depositBalanceSchema,
  depositPayMerchantResultSchema,
  depositTransactionSchema,
  type DepositBalance,
  type DepositPayMerchantResult,
  type DepositTransaction,
} from '../schemas/deposit';
import type { RequestOptions } from '../types';

const depositBalanceListSchema = z.array(depositBalanceSchema);

export interface DepositSender {
  firstName: string;
  lastName: string;
  middleName?: string;
}

export interface DepositToCardParams {
  externalId: string;
  amount: number;
  sender: DepositSender;
  receiverPan: string;
  currency: string;
  note?: string;
}

export interface DepositToTokenParams {
  externalId: string;
  amount: number;
  sender: DepositSender;
  receiverToken: string;
  currency: string;
  note?: string;
}

export interface DepositPayMerchantParams {
  merchantId: string;
  externalId: string;
  amount: number;
  currency: string;
  note?: string;
  accounts?: Record<string, string>;
}

export class DepositsResource {
  constructor(private readonly http: HttpClient) {}

  /** Hamkorning depozit hisoblari bo'yicha balansini qaytaradi. */
  async balance(opts?: RequestOptions): Promise<DepositBalance[]> {
    const body = await this.http.request({ method: 'GET', path: '/partner/deposit/balance' }, opts);
    return parseData(depositBalanceListSchema, body);
  }

  /**
   * Depozitdan mijozning bank kartasiga pul o'tkazadi. Bu so'rov hech qachon
   * retry qilinmaydi (pul harakati, dublikat to'lov riski).
   */
  async toCard(params: DepositToCardParams, opts?: RequestOptions): Promise<DepositTransaction> {
    const body = await this.http.request(
      { method: 'POST', path: '/partner/transfer/deposit-to-card', body: params, retryable: false },
      opts,
    );
    return parseData(depositTransactionSchema, body);
  }

  /**
   * Depozitdan mijozning tokenlangan kartasiga pul o'tkazadi. Bu so'rov hech
   * qachon retry qilinmaydi (pul harakati, dublikat to'lov riski).
   */
  async toToken(params: DepositToTokenParams, opts?: RequestOptions): Promise<DepositTransaction> {
    const body = await this.http.request(
      { method: 'POST', path: '/partner/transfer/deposit-to-token', body: params, retryable: false },
      opts,
    );
    return parseData(depositTransactionSchema, body);
  }

  /**
   * Depozitdan merchant xizmatiga to'lov qiladi. Bu so'rov hech qachon retry
   * qilinmaydi (pul harakati, dublikat to'lov riski).
   */
  async payMerchant(
    params: DepositPayMerchantParams,
    opts?: RequestOptions,
  ): Promise<DepositPayMerchantResult> {
    const body = await this.http.request(
      { method: 'POST', path: '/partner/merchant/deposit/pay', body: params, retryable: false },
      opts,
    );
    return parseBody(depositPayMerchantResultSchema, body);
  }
}
