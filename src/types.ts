import type { z } from 'zod';
import type { contractSchema, localizedStringSchema } from './schemas';

export type { AcceptLanguage, LocalizedMessages } from './errors';
export type { ContractStatus, TariffPeriod } from './schemas';

export type LocalizedString = z.infer<typeof localizedStringSchema>;
export type Contract = z.infer<typeof contractSchema>;

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
  empty: boolean;
}

/** Har bir metod chaqirig'ida beriladigan ixtiyoriy sozlamalar. */
export interface RequestOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface SortParam {
  key: string;
  direction: 'ASC' | 'DESC';
}

export type SearchOperation = '=' | '!=' | '<=' | '>=' | '<' | '>';

export interface SearchParam {
  key: string;
  operation: SearchOperation;
  value: string | null;
}

export interface ListParams {
  /** Sahifadagi elementlar soni. Default: 20. */
  perPage?: number;
  /** 0-based sahifa raqami. Default: 0. */
  page?: number;
  sort?: SortParam;
  search?: SearchParam[];
}

export interface RetryConfig {
  /** Qayta urinishlar soni (birinchi urinish hisobga kirmaydi). Default: 2. */
  attempts?: number;
  /** Birinchi qayta urinishdan oldingi kutish (ms). Default: 300. */
  baseDelayMs?: number;
}

export interface ViaClientConfig {
  clientId: string;
  clientSecret: string;
  /** Default: 'https://api.via.uz' */
  baseUrl?: string;
  /** SMS tili va xato xabarlari tili. Berilmasa header yuborilmaydi (API ruschani oladi). */
  acceptLanguage?: import('./errors').AcceptLanguage;
  /** Default: 30_000 */
  timeoutMs?: number;
  /** false — retry o'chiriladi. Default: {attempts: 2, baseDelayMs: 300} */
  retry?: false | RetryConfig;
}
