import { z } from 'zod';
import { localizedStringSchema } from './common';

/** Ma'lum qiymatlar autocomplete bo'ladi, noma'lum string ham qabul qilinadi. */
export type InvoiceStatus = 'DRAFT' | 'OPEN' | 'PAID' | 'EXPIRED' | 'CANCEL' | (string & {});
export type InvoiceType = 'PRIVATE' | 'CORPORATE' | (string & {});
export type InvoiceProcess = 'UZCARD' | (string & {});
export type InvoiceTransactionStatus = 'SUCCESS' | (string & {});

const invoiceStatusSchema = z.custom<InvoiceStatus>((v) => typeof v === 'string');
const invoiceTypeSchema = z.custom<InvoiceType>((v) => typeof v === 'string');
const invoiceProcessSchema = z.custom<InvoiceProcess>((v) => typeof v === 'string');
const invoiceTransactionStatusSchema = z.custom<InvoiceTransactionStatus>(
  (v) => typeof v === 'string',
);

const invoiceReceiverSchema = z.object({
  email: z.string().nullable(),
  phone: z.string().nullable(),
});

const invoiceBusinessSchema = z.object({
  id: z.string(),
  legalName: z.string(),
  brandLogo: z.string(),
  brandName: z.string(),
  code: localizedStringSchema,
  identificationNumber: z.string(),
});

const invoiceMerchantSchema = z.object({
  id: z.string(),
  brandName: z.string(),
  name: z.string(),
  logo: z.string(),
});

const invoiceCardImageSchema = z.object({
  png: z.string(),
  svg: z.string(),
});

const invoiceTransactionCardTypeSchema = z.object({
  id: z.string(),
  name: z.string(),
  process: invoiceProcessSchema,
  image: invoiceCardImageSchema,
});

const invoiceTransactionBankSchema = z.object({
  id: z.string(),
  title: z.string(),
  shortTitle: z.string(),
  logo: z.string(),
  bankCentreId: z.string(),
  image: invoiceCardImageSchema,
  name: localizedStringSchema,
});

const invoiceTransactionPayerSchema = z.object({
  id: z.string(),
  cardType: invoiceTransactionCardTypeSchema,
  last4: z.string(),
  first6: z.string(),
  cardHolder: z.string().nullable(),
  phone: z.string().nullable(),
  phoneLast4: z.string().nullable(),
  bank: invoiceTransactionBankSchema,
});

/**
 * To'lov amalga oshgach `invoice.transactionInfo` da keladi.
 *
 * ⚠️ Summalarni ADASHTIRMANG (2026-08-18 da sandbox'da o'lchangan, rasmiy
 * hujjatda izohlanmagan):
 * - `amount` — mijoz TO'LAGAN summa (gross). Invoice yaratishda so'ralgan
 *   summaga teng. To'lovni tekshirishda AYNAN SHU maydon solishtirilishi kerak.
 * - `amountPaid` — merchant hisobiga tushadigan summa (net, `fee` ayrilgan).
 *   Buni kutilgan summa bilan solishtirish har bir haqiqiy to'lovni rad etadi.
 * - `fee` — VIA komissiyasi. `feePercent` dan hisoblab bo'lmaydi: MINIMAL
 *   CHEGARA bor (o'lchov: `amount: 12000`, `feePercent: 1` → 1% = 120 bo'lishi
 *   kerak edi, haqiqiy `fee` esa 200).
 *
 * Misol: `{ amount: 12000, amountPaid: 11800, fee: 200, feePercent: 1 }`
 */
const invoiceTransactionInfoSchema = z.object({
  id: z.string(),
  refNumber: z.string(),
  processPayerTransactionId: z.string(),
  /** Mijoz to'lagan GROSS summa — to'lovni tekshirishda shu ishlatiladi. */
  amount: z.number(),
  /** Merchant qo'liga tushadigan NET summa (`amount - fee`). */
  amountPaid: z.number(),
  /** Haqiqiy komissiya. Minimal chegarasi bor — `feePercent` dan hisoblanmaydi. */
  fee: z.number(),
  feePercent: z.number(),
  status: invoiceTransactionStatusSchema,
  currency: z.string(),
  currencyPaid: z.string(),
  process: invoiceProcessSchema,
  payer: invoiceTransactionPayerSchema,
  accounts: z.record(z.string(), z.string()),
  createdAt: z.number().nullable(),
  modifiedDate: z.number(),
});

export const invoiceSchema = z.object({
  id: z.string(),
  amount: z.number(),
  currency: z.string(),
  note: z.string().nullish(),
  status: invoiceStatusSchema,
  receiver: invoiceReceiverSchema,
  metadata: z.record(z.string(), z.unknown()),
  accounts: z.record(z.string(), z.string()),
  business: invoiceBusinessSchema,
  merchant: invoiceMerchantSchema,
  transactionInfo: invoiceTransactionInfoSchema.nullable(),
  /** Qarang: `CreateInvoiceParams.callbackUrl` — bu WEBHOOK EMAS. */
  callbackUrl: z.string().nullable(),
  redirectUrl: z.string(),
  type: invoiceTypeSchema.nullable(),
  /** Faqat to'langan/eski invoyslarda qaytadi; yaratishda javobda bo'lmasligi mumkin. */
  externalId: z.string().nullable().optional(),
  createdDate: z.number(),
  modifiedDate: z.number(),
  closedAt: z.number().nullable(),
});

export type Invoice = z.infer<typeof invoiceSchema>;

export interface CreateInvoiceParams {
  /** Sum tiyin/tin/sentda (valyutaning 1/100 qismi). */
  amount: number;
  merchantId: string;
  currency: string;
  /** Default: 'PRIVATE'. */
  type?: InvoiceType;
  note?: string;
  receiverPhone?: string;
  receiverEmail?: string;
  metadata?: Record<string, unknown>;
  accounts: Record<string, string>;
  tariffId?: string;
  cashbackToCard?: boolean;
  externalId?: string;
  /**
   * Mijozni hamkor sahifasiga QAYTARISH havolasi ("Обратная ссылка для возврата
   * клиента в страницу партнера").
   *
   * ⚠️ Bu WEBHOOK EMAS. VIA bu manzilga server-to-server so'rov YUBORMAYDI —
   * to'lovdan keyin mijozning BRAUZERI shu manzilga `GET ?status=success` bilan
   * qaytariladi va so'rovda invoice identifikatori BO'LMAYDI. Shuning uchun:
   * - manzil `GET` ni qabul qilishi va odam ko'radigan sahifa qaytarishi kerak;
   * - to'lov holati faqat `invoices.info` (polling) orqali aniqlanadi.
   *
   * 2026-08-18 da sandbox'da haqiqiy to'lov bilan tekshirilgan.
   */
  callbackUrl?: string;
}
