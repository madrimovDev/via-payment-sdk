import type { HttpClient } from '../http';
import { parseData } from '../schemas/common';
import {
  accountInfoSchema,
  categorySchema,
  fieldOptionSchema,
  merchantDetailsSchema,
  merchantSchema,
} from '../schemas/merchant';
import type { RequestOptions } from '../types';
import type { z } from 'zod';

export type Category = z.infer<typeof categorySchema>;
export type Merchant = z.infer<typeof merchantSchema>;
export type MerchantDetails = z.infer<typeof merchantDetailsSchema>;
export type FieldOption = z.infer<typeof fieldOptionSchema>;
export type AccountInfo = z.infer<typeof accountInfoSchema>;

export interface CategoriesParams {
  /** UNIX-vaqt (millisekund). 0 — to'liq ro'yxat. Default: 0. */
  lastModifiedDate?: number;
}

export interface MerchantListParams {
  /** UNIX-vaqt (millisekund). 0 — to'liq ro'yxat. Default: 0. */
  lastModifiedDate?: number;
  categoryId?: string;
}

export interface FieldOptionsParams {
  fieldId: string;
  parentId?: string;
}

export interface AccountInfoParams {
  merchantId: string;
  accounts: Record<string, string>;
}

export class MerchantsResource {
  constructor(private readonly http: HttpClient) {}

  async categories(params: CategoriesParams = {}, opts?: RequestOptions): Promise<Category[]> {
    const body = await this.http.request(
      {
        method: 'POST',
        path: '/partner/category',
        body: { lastModifiedDate: params.lastModifiedDate ?? 0 },
      },
      opts,
    );
    return parseData(categorySchema.array(), body);
  }

  async list(params: MerchantListParams = {}, opts?: RequestOptions): Promise<Merchant[]> {
    const body = await this.http.request(
      {
        method: 'POST',
        path: '/partner/merchant',
        body: {
          lastModifiedDate: params.lastModifiedDate ?? 0,
          ...(params.categoryId !== undefined ? { categoryId: params.categoryId } : {}),
        },
      },
      opts,
    );
    return parseData(merchantSchema.array(), body);
  }

  async info(merchantId: string, opts?: RequestOptions): Promise<MerchantDetails> {
    const body = await this.http.request(
      { method: 'GET', path: `/partner/merchant/${encodeURIComponent(merchantId)}` },
      opts,
    );
    return parseData(merchantDetailsSchema, body);
  }

  async fieldOptions(
    params: FieldOptionsParams,
    opts?: RequestOptions,
  ): Promise<FieldOption[]> {
    const body = await this.http.request(
      {
        method: 'POST',
        path: '/partner/merchant/field/options',
        body: {
          fieldId: params.fieldId,
          ...(params.parentId !== undefined ? { parentId: params.parentId } : {}),
        },
      },
      opts,
    );
    return parseData(fieldOptionSchema.array(), body);
  }

  async accountInfo(params: AccountInfoParams, opts?: RequestOptions): Promise<AccountInfo> {
    const body = await this.http.request(
      {
        method: 'POST',
        path: '/partner/merchant/account-info',
        body: { merchantId: params.merchantId, accounts: params.accounts },
      },
      opts,
    );
    return parseData(accountInfoSchema, body);
  }
}
