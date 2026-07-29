import { z } from 'zod';

/**
 * Ma'lum qiymatlar autocomplete bo'ladi, noma'lum string ham qabul qilinadi.
 * Boshqa namespace'lar o'z `Currency` ochiq enum'ini eksport qilishi mumkinligi
 * uchun bu yerda `ConfirmPay` prefiksi bilan izolyatsiya qilinadi.
 */
export type ConfirmPayCurrency = 'UZS' | (string & {});
export type ConfirmPayStatus =
  | 'SUCCESS'
  | 'ERROR'
  | 'REJECT'
  | 'PENDING'
  | 'NEW'
  | 'DRAFT'
  | (string & {});

const confirmPayStatusSchema = z.custom<ConfirmPayStatus>((v) => typeof v === 'string');

/**
 * `confirmPay.pay` javobi. Collection'da javob namunasi yo'q — faqat hujjat
 * jadvalidagi ishonchli maydon (`verifyId`) tiplanadi, qolgani saqlanadi.
 */
export const confirmPaySchema = z.looseObject({
  verifyId: z.string().optional(),
});

/**
 * `confirmPay.verify` javobi. Javob namunasi yo'q — hujjatdagi ishonchli
 * maydonlargina (`transactionId`, `status`) tiplanadi, qolgani saqlanadi.
 */
export const confirmPayVerifySchema = z.looseObject({
  transactionId: z.string().optional(),
  status: confirmPayStatusSchema.optional(),
});

/** `confirmPay.resend` javobi. Javob namunasi yo'q — minimal loose schema. */
export const confirmPayResendSchema = z.looseObject({
  verifyId: z.string().optional(),
});

/** `confirmPay.transactionInfo` javobi. Javob namunasi yo'q — minimal loose schema. */
export const confirmPayTransactionInfoSchema = z.looseObject({
  transactionId: z.string().optional(),
  status: confirmPayStatusSchema.optional(),
});

export type ConfirmPayResult = z.infer<typeof confirmPaySchema>;
export type ConfirmPayVerifyResult = z.infer<typeof confirmPayVerifySchema>;
export type ConfirmPayResendResult = z.infer<typeof confirmPayResendSchema>;
export type ConfirmPayTransactionInfo = z.infer<typeof confirmPayTransactionInfoSchema>;
