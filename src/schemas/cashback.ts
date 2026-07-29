import { z } from 'zod';
import { localizedStringSchema } from './common';

/** Ma'lum qiymatlar autocomplete bo'ladi, noma'lum string ham qabul qilinadi. */
export type CashbackCardStatus = 'ACTIVE' | (string & {});
export type CashbackTransactionType = 'EXPENSE' | 'INCOME' | (string & {});
export type CashbackProcess = 'CASHBACK' | 'UZCARD' | (string & {});

const cashbackCardStatusSchema = z.custom<CashbackCardStatus>((v) => typeof v === 'string');
const cashbackTransactionTypeSchema = z.custom<CashbackTransactionType>(
  (v) => typeof v === 'string',
);
const cashbackProcessSchema = z.custom<CashbackProcess>((v) => typeof v === 'string');

export const cashbackCardSchema = z.object({
  identifier: z.string(),
  /** Collection tavsifida `string?` (ixtiyoriy) — identifier'siz karta name/phone'siz ham ro'yxatdan o'tishi mumkin. */
  phone: z.string().nullish(),
  /** Collection tavsifida `string?` (ixtiyoriy) — identifier'siz karta name/phone'siz ham ro'yxatdan o'tishi mumkin. */
  name: z.string().nullish(),
  pan: z.string(),
  expMonth: z.string(),
  expYear: z.string(),
  token: z.string(),
  balance: z.number(),
  status: cashbackCardStatusSchema,
});

export type CashbackCard = z.infer<typeof cashbackCardSchema>;

export interface CreateCashbackCardParams {
  identifier: string;
  name: string;
  phone: string;
}

const cashbackTransactionMerchantSchema = z.object({
  id: z.string(),
  name: localizedStringSchema,
  image: z.string(),
});

export const cashbackTransactionSchema = z.object({
  id: z.string(),
  note: z.string().nullable(),
  amount: z.number(),
  merchant: cashbackTransactionMerchantSchema,
  externalId: z.string(),
  type: cashbackTransactionTypeSchema,
  process: cashbackProcessSchema,
  modifiedDate: z.number(),
  createdDate: z.number(),
});

export type CashbackTransaction = z.infer<typeof cashbackTransactionSchema>;

/** Cashback pageable javobining meta formati boshqa pageable'lardan farq qiladi (Spring Page emas). */
export const cashbackPageMetaSchema = z.object({
  currentPage: z.number(),
  perPage: z.number(),
  totalPages: z.number(),
  totalItems: z.number(),
});

export const cashbackPageSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    content: z.array(item),
    meta: cashbackPageMetaSchema,
  });

export interface CashbackPage<T> {
  content: T[];
  meta: z.infer<typeof cashbackPageMetaSchema>;
}
