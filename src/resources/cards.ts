import type { HttpClient } from '../http';
import {
  type CardByPhone,
  type CardCheckPinResult,
  type CardInfo,
  type CardInfoByToken,
  type CardPayResult,
  type CardRegisterResult,
  type CardResendRegisterResult,
  cardByPhoneSchema,
  cardCheckPinSchema,
  cardInfoByTokenSchema,
  cardInfoSchema,
  cardPaySchema,
  cardRegisterSchema,
  cardResendRegisterSchema,
  type PayTransaction,
  payTransactionSchema,
  type RegisteredCard,
  registeredCardSchema,
} from '../schemas/card';
import { parseBody, parseData } from '../schemas/common';
import type { RequestOptions } from '../types';

const BASE = '/partner/card';
const MERCHANT_BASE = '/partner/merchant/card';

export interface CardInfoParams {
  pan: string;
}

export interface CardCheckPinParams {
  pan: string;
  pin: string;
}

export interface CardRegisterParams {
  pan: string;
  expMonth: string;
  expYear: string;
  phone: string;
}

export interface CardVerifyCodeParams {
  verifyId: string;
  verifyCode: string;
}

export interface CardResendRegisterParams {
  verifyId: string;
}

export interface CardListParams {
  tokens: string[];
}

export interface CardListByPhoneParams {
  phone: string;
}

export interface CardInfoByTokenParams {
  token: string;
}

export interface CardPayParams {
  amount: number;
  currency: string;
  merchantId: string;
  externalId: string;
  note?: string;
  cardToken: string;
  accounts?: Record<string, string>;
}

export class CardsResource {
  constructor(private readonly http: HttpClient) {}

  async info(params: CardInfoParams, opts?: RequestOptions): Promise<CardInfo> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/info`, body: params },
      opts,
    );
    return parseData(cardInfoSchema, body);
  }

  async checkPin(params: CardCheckPinParams, opts?: RequestOptions): Promise<CardCheckPinResult> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/check/pin`, body: params },
      opts,
    );
    return parseBody(cardCheckPinSchema, body);
  }

  /**
   * Kartani ro'yxatga olishni boshlaydi (SMS-verifikatsiya talab qilinadi).
   * Bu so'rov hech qachon retry qilinmaydi.
   */
  async register(
    params: CardRegisterParams,
    opts?: RequestOptions,
  ): Promise<CardRegisterResult> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/register`, body: params, retryable: false },
      opts,
    );
    return parseBody(cardRegisterSchema, body);
  }

  /** SMS-kod bilan ro'yxatga olishni tasdiqlaydi. Bu so'rov hech qachon retry qilinmaydi. */
  async verifyRegister(
    params: CardVerifyCodeParams,
    opts?: RequestOptions,
  ): Promise<RegisteredCard> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/register/verify`, body: params, retryable: false },
      opts,
    );
    return parseBody(registeredCardSchema, body);
  }

  /** Ro'yxatga olish uchun SMS-kodni qayta yuboradi. Bu so'rov hech qachon retry qilinmaydi. */
  async resendRegister(
    params: CardResendRegisterParams,
    opts?: RequestOptions,
  ): Promise<CardResendRegisterResult> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/register/resend`, body: params, retryable: false },
      opts,
    );
    return parseBody(cardResendRegisterSchema, body);
  }

  async list(params: CardListParams, opts?: RequestOptions): Promise<RegisteredCard[]> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/list`, body: params },
      opts,
    );
    return parseBody(registeredCardSchema.array(), body);
  }

  async listByPhone(
    params: CardListByPhoneParams,
    opts?: RequestOptions,
  ): Promise<CardByPhone[]> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/list-by-phone`, body: params },
      opts,
    );
    return parseData(cardByPhoneSchema.array(), body);
  }

  async infoByToken(
    params: CardInfoByTokenParams,
    opts?: RequestOptions,
  ): Promise<CardInfoByToken> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/info-by-token`, body: params },
      opts,
    );
    return parseBody(cardInfoByTokenSchema, body);
  }

  /**
   * Kartadan to'lovni boshlaydi (SMS-verifikatsiya talab qilinadi).
   * Bu so'rov hech qachon retry qilinmaydi.
   */
  async pay(params: CardPayParams, opts?: RequestOptions): Promise<CardPayResult> {
    const body = await this.http.request(
      { method: 'POST', path: `${MERCHANT_BASE}/pay`, body: params, retryable: false },
      opts,
    );
    return parseBody(cardPaySchema, body);
  }

  /** SMS-kod bilan to'lovni tasdiqlaydi. Bu so'rov hech qachon retry qilinmaydi. */
  async verifyPay(
    params: CardVerifyCodeParams,
    opts?: RequestOptions,
  ): Promise<PayTransaction> {
    const body = await this.http.request(
      { method: 'POST', path: `${MERCHANT_BASE}/pay/verify`, body: params, retryable: false },
      opts,
    );
    return parseBody(payTransactionSchema, body);
  }
}
