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
 * Depozitdan to'lov qilish metodlarining (`toCard`, `toToken`, `payMerchant`) javobi.
 * Collection'da javob namunasi yo'q — faqat hujjatlashtirilgan, ishonchli maydonlar
 * tiplanadi; qolgan (noma'lum) maydonlar strip qilinmasdan saqlanadi.
 *
 * Uchala metod ham `{data: T}` envelope orqali qaytadi (`parseData` bilan
 * ochiladi) — Deposit2Card so'rovining collection tavsifida javob jadvali
 * `data: object` qatoridan boshlanadi, va bu uchta metod bir xil endpoint
 * oilasi bo'lgani uchun bir xil konventsiya qo'llaniladi.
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
