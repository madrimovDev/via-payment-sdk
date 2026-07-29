import type { HttpClient } from '../http';
import { parseData } from '../schemas';
import {
  type CashbackCard,
  cashbackCardSchema,
  type CashbackPage,
  cashbackPageSchema,
  type CashbackTransaction,
  cashbackTransactionSchema,
  type CreateCashbackCardParams,
} from '../schemas/cashback';
import type { ListParams, RequestOptions } from '../types';

const CARD_BASE = '/partner/cashback/card';
const LIST_PATH = '/cashback/api/v1/partner/card/pageable';
const cashbackTransactionPageSchema = cashbackPageSchema(cashbackTransactionSchema);

export class CashbackResource {
  constructor(private readonly http: HttpClient) {}

  /** Cashback karta yaratadi. Bu so'rov hech qachon retry qilinmaydi. */
  async createCard(
    params: CreateCashbackCardParams,
    opts?: RequestOptions,
  ): Promise<CashbackCard> {
    const body = await this.http.request(
      { method: 'POST', path: CARD_BASE, body: params, retryable: false },
      opts,
    );
    return parseData(cashbackCardSchema, body);
  }

  async card(token: string, opts?: RequestOptions): Promise<CashbackCard> {
    const body = await this.http.request(
      { method: 'GET', path: `${CARD_BASE}/${encodeURIComponent(token)}` },
      opts,
    );
    return parseData(cashbackCardSchema, body);
  }

  /**
   * Cashback tranzaksiyalari ro'yxati. Collection namunasidagi so'rov body'si
   * javob namunasiga o'xshab qolgan (hujjat xatosi) — shu sabab boshqa
   * pageable'lar kabi {perPage, page, sort?, search} qabul qilinadi.
   */
  async list(
    params: ListParams = {},
    opts?: RequestOptions,
  ): Promise<CashbackPage<CashbackTransaction>> {
    const body = await this.http.request(
      {
        method: 'POST',
        path: LIST_PATH,
        body: {
          perPage: params.perPage ?? 20,
          page: params.page ?? 0,
          ...(params.sort ? { sort: params.sort } : {}),
          search: params.search ?? [],
        },
      },
      opts,
    );
    return parseData(cashbackTransactionPageSchema, body);
  }
}
