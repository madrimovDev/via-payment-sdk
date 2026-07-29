import { z } from 'zod';

/** Depozit hisobining holati. Noma'lum qiymatlar ham qabul qilinadi (ochiq to'plam). */
export type DepositStatus = 'ACTIVE' | 'INACTIVE' | (string & {});
const depositStatusSchema = z.custom<DepositStatus>((v) => typeof v === 'string');

/** Valyuta kodi. Noma'lum qiymatlar ham qabul qilinadi (ochiq to'plam). */
export type DepositCurrency = 'UZS' | (string & {});
const depositCurrencySchema = z.custom<DepositCurrency>((v) => typeof v === 'string');

/** Depozitdan amalga oshirilgan to'lov tranzaksiyasining holati. Ochiq to'plam. */
export type DepositTransactionStatus =
  | 'SUCCESS'
  | 'ERROR'
  | 'REJECT'
  | 'PENDING'
  | 'NEW'
  | 'DRAFT'
  | (string & {});
const depositTransactionStatusSchema = z.custom<DepositTransactionStatus>(
  (v) => typeof v === 'string',
);

/** `GET /partner/deposit/balance` javobidagi bitta depozit yozuvi (namunadan, to'liq). */
export const depositBalanceSchema = z.object({
  balance: z.number(),
  balanceInUzs: z.number(),
  currency: depositCurrencySchema,
  status: depositStatusSchema,
});

export type DepositBalance = z.infer<typeof depositBalanceSchema>;

/**
 * Depozitdan to'lov qilish metodlarining (`toCard`, `toToken`) javobi.
 * Qolgan (noma'lum) maydonlar strip qilinmasdan saqlanadi.
 *
 * Envelope holati collection'ning javob jadvallariga qarab metodlar bo'yicha
 * har xil: Deposit2Card jadvali `data: object` qatoridan boshlanadi — demak
 * `{data: T}` envelope bor va `parseData` bilan ochiladi. Deposit2Token
 * hujjatlashtirilmagan (javob jadvali yo'q) — shuning uchun Deposit2Card'ga
 * o'xshab shu schema va `parseData` orqali ishlatiladi. Deposit2Merchant esa
 * alohida — pastdagi `depositPayMerchantResultSchema`'ga qarang.
 */
export const depositTransactionSchema = z.looseObject({
  transactionId: z.string().optional(),
  externalId: z.string().optional(),
  status: depositTransactionStatusSchema.optional(),
  amount: z.number().optional(),
  currency: depositCurrencySchema.optional(),
  payedAt: z.number().optional(),
});

export type DepositTransaction = z.infer<typeof depositTransactionSchema>;

/**
 * `payMerchant` (Deposit2Merchant) javobi. Collection'ning javob jadvalida
 * to'g'ridan-to'g'ri `transactionId: string, payedAt: integer, amount: integer`
 * qatorlari keladi — `data` qatori yo'q, ya'ni envelope YO'Q va javob
 * `parseBody` bilan ochilishi kerak. Barcha maydonlar `optional` va schema
 * `loose` — pul allaqachon o'tkazilgan bo'lishi mumkin, shakl kutilganidan
 * chetlashsa ham ViaValidationError otilmasligi kerak.
 */
export const depositPayMerchantResultSchema = z.looseObject({
  transactionId: z.string().optional(),
  payedAt: z.number().optional(),
  amount: z.number().optional(),
});

export type DepositPayMerchantResult = z.infer<typeof depositPayMerchantResultSchema>;
