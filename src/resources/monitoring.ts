import type { HttpClient } from '../http';
import { parseData } from '../schemas/common';
import { monitoringPageSchema, type MonitoringPage } from '../schemas/monitoring';
import type { RequestOptions, SearchOperation } from '../types';

const BASE = '/partner/monitoring/history';

/**
 * `contracts`dagi `ListParams`dan farqli: `sort.name` (kalit emas), kichik harfli
 * `direction`, va `search[].value` raqam ham bo'lishi mumkin.
 */
export interface MonitoringSortParam {
  name: string;
  direction: 'asc' | 'desc';
}

export interface MonitoringSearchParam {
  key: string;
  operation: SearchOperation;
  value: string | number | null;
}

export interface MonitoringListParams {
  /** Sahifadagi elementlar soni. Default: 20. */
  perPage?: number;
  /** 0-based sahifa raqami. Default: 0. */
  page?: number;
  sort?: MonitoringSortParam;
  search?: MonitoringSearchParam[];
}

export class MonitoringResource {
  constructor(private readonly http: HttpClient) {}

  async history(
    params: MonitoringListParams = {},
    opts?: RequestOptions,
  ): Promise<MonitoringPage> {
    const body = await this.http.request(
      {
        method: 'POST',
        path: `${BASE}/pageable`,
        body: {
          perPage: params.perPage ?? 20,
          page: params.page ?? 0,
          ...(params.sort ? { sort: params.sort } : {}),
          search: params.search ?? [],
        },
      },
      opts,
    );
    return parseData(monitoringPageSchema, body);
  }
}
