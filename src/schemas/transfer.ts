import { z } from 'zod';

/** Ma'lum qiymatlar autocomplete bo'ladi, noma'lum string ham qabul qilinadi. */
export type TransferStatus =
  | 'SUCCESS'
  | 'ERROR'
  | 'REJECT'
  | 'PENDING'
  | 'NEW'
  | 'DRAFT'
  | (string & {});
export type TransferProcess = 'UZCARD' | 'HUMO' | (string & {});

const transferStatusSchema = z.custom<TransferStatus>((v) => typeof v === 'string');
const transferProcessSchema = z.custom<TransferProcess>((v) => typeof v === 'string');

export interface SenderDocument {
  /** Jismoniy shaxsning PINFL raqami, 14 ta raqam. */
  pin: string;
  /** Hujjat seriyasi va raqami bitta maydonda (masalan: AB1234567). */
  seriesNumber: string;
  /** Tug'ilgan sana, DD.MM.YYYY formatida. */
  birthDate: string;
  /** ISO 3166-1 numeric bo'yicha davlat kodi (3 raqam). Masalan: 860 — O'zbekiston. */
  nationality: string;
  /** Hujjat amal qilish muddati, DD.MM.YYYY formatida. */
  validTo: string;
}

export interface TokenToPanParams {
  /** Yuboruvchi bank kartasining unikal tokeni. */
  senderToken: string;
  /** Qabul qiluvchi bank kartasi raqami. */
  receiverPan: string;
  /** Summasi tiyin/sentda (valyutaning 1/100 qismi). */
  amount: number;
  /** Izoh matni. */
  note?: string;
  /** Hamkorning so'rov uchun unikal identifikatori. */
  externalId: string;
  /** Yuboruvchi shaxsini tekshirish uchun hujjat ma'lumotlari. */
  senderDocument?: SenderDocument;
}

/** tokenToPan / resendTokenToPan javobi — SMS-verifikatsiya sessiyasini bildiradi. */
export const verifySessionSchema = z.object({
  verifyId: z.string(),
  phone: z.string(),
});

export type VerifySession = z.infer<typeof verifySessionSchema>;

/** verifyTokenToPan javobi — yakunlangan (yoki rad etilgan) o'tkazma natijasi. */
export const transferResultSchema = z.object({
  transactionId: z.string(),
  note: z.string().nullable(),
  externalId: z.string(),
  processPayerTransactionId: z.string().nullable(),
  processReceiverTransactionId: z.string().nullable(),
  merchantId: z.string().nullable(),
  status: transferStatusSchema,
  amount: z.number(),
  fee: z.number(),
  feePercent: z.number(),
  currency: z.string(),
  errorCode: z.string().nullable(),
  errorMessage: z.string().nullable(),
  refundedAmount: z.number().nullable(),
  modifiedAt: z.number(),
  createdAt: z.number(),
  payedAt: z.number().nullable(),
  process: transferProcessSchema,
  epos: z.object({
    merchantId: z.string(),
    terminalId: z.string(),
  }),
  favoriteCardId: z.string().nullable(),
  isFavourite: z.boolean().nullable(),
  receiverCardId: z.string().nullable(),
});

export type TransferResult = z.infer<typeof transferResultSchema>;
