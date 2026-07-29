import type { HttpClient } from '../http';
import { contractSchema, pageSchema, parseData } from '../schemas';
import type { Contract, ListParams, Page, RequestOptions } from '../types';

const BASE = '/partner/subscription/contract';
const contractPageSchema = pageSchema(contractSchema);

export interface CreateContractParams {
  tariffId: string;
  cardToken: string;
}

export class ContractsResource {
  constructor(private readonly http: HttpClient) {}

  /** Kontrakt yaratadi. Bu so'rov hech qachon retry qilinmaydi (dublikat kontrakt riski). */
  async create(params: CreateContractParams, opts?: RequestOptions): Promise<Contract> {
    const body = await this.http.request(
      { method: 'POST', path: `${BASE}/create`, body: params, retryable: false },
      opts,
    );
    return parseData(contractSchema, body);
  }

  async list(params: ListParams = {}, opts?: RequestOptions): Promise<Page<Contract>> {
    const body = await this.http.request(
      {
        method: 'POST',
        path: `${BASE}/pageable`,
        body: {
          perPage: params.perPage ?? 20,
          page: params.page ?? 0,
          // Server sort'siz so'rovga bo'sh 400 qaytaradi (sandbox'da tasdiqlangan) —
          // shuning uchun default sort har doim yuboriladi.
          sort: params.sort ?? { key: 'modifiedDate', direction: 'DESC' },
          search: params.search ?? [],
        },
      },
      opts,
    );
    return parseData(contractPageSchema, body);
  }

  /** Barcha sahifalarni ketma-ket aylanib, kontraktlarni birma-bir beradi. */
  async *listAll(
    params: Omit<ListParams, 'page'> = {},
    opts?: RequestOptions,
  ): AsyncGenerator<Contract, void, undefined> {
    let page = 0;
    for (;;) {
      const res = await this.list({ ...params, page }, opts);
      yield* res.content;
      if (res.last || res.content.length === 0) return;
      page += 1;
    }
  }

  async info(contractId: string, opts?: RequestOptions): Promise<Contract> {
    const body = await this.http.request(
      { method: 'GET', path: `${BASE}/info/${contractId}` },
      opts,
    );
    return parseData(contractSchema, body);
  }

  async activate(contractId: string, opts?: RequestOptions): Promise<Contract> {
    const body = await this.http.request(
      { method: 'PATCH', path: `${BASE}/activate/${contractId}` },
      opts,
    );
    return parseData(contractSchema, body);
  }

  async deactivate(contractId: string, opts?: RequestOptions): Promise<Contract> {
    const body = await this.http.request(
      { method: 'DELETE', path: `${BASE}/deactivate/${contractId}` },
      opts,
    );
    return parseData(contractSchema, body);
  }

  async delete(contractId: string, opts?: RequestOptions): Promise<void> {
    await this.http.request({ method: 'DELETE', path: `${BASE}/delete/${contractId}` }, opts);
  }

  /** Kontrakt bo'yicha yechiladigan kartani yangilaydi. Bu so'rov hech qachon retry qilinmaydi. */
  async update(
    contractId: string,
    params: { cardToken: string },
    opts?: RequestOptions,
  ): Promise<Contract> {
    const body = await this.http.request(
      {
        method: 'PUT',
        path: `${BASE}/update/${encodeURIComponent(contractId)}`,
        body: params,
        retryable: false,
      },
      opts,
    );
    return parseData(contractSchema, body);
  }
}
