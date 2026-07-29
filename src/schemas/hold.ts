import { z } from 'zod';

/** Ma'lum qiymatlar autocomplete bo'ladi, noma'lum string ham qabul qilinadi. */
export type TransactionStatus =
  | 'SUCCESS'
  | 'ERROR'
  | 'REJECT'
  | 'PENDING'
  | 'NEW'
  | 'DRAFT'
  | 'HOLD'
  | (string & {});

export type Currency = 'UZS' | (string & {});

const transactionStatusSchema = z.custom<TransactionStatus>((v) => typeof v === 'string');
const currencySchema = z.custom<Currency>((v) => typeof v === 'string');

/** `via.holds` javob shakli: create/confirm/cancel bir xil transaksiya obyektini qaytaradi. */
export const holdTransactionSchema = z.object({
  transactionId: z.string(),
  processingTransactionId: z.string(),
  merchantId: z.string(),
  status: transactionStatusSchema,
  amount: z.number(),
  fee: z.number(),
  feePercent: z.number(),
  currency: currencySchema,
  note: z.string().optional(),
  createdAt: z.number(),
  payedAt: z.number().nullable(),
  epos: z.object({
    merchantId: z.string(),
    terminalId: z.string(),
  }),
  // Faqat `confirm` javobida uchraydi (namunadan).
  aggregatorTransactionId: z.string().optional(),
  aggregatorTransactionRef: z.string().optional(),
});

export type HoldTransaction = z.infer<typeof holdTransactionSchema>;
