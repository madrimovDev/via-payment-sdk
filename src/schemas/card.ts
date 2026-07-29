import { z } from 'zod';

/** Ma'lum qiymatlar autocomplete bo'ladi, noma'lum string ham qabul qilinadi. */
export type CardProcessing = 'UZCARD' | 'HUMO' | (string & {});
export type CardType = 'PRIVATE' | (string & {});
export type CardAccountStatus = 'ACTIVE' | (string & {});
export type PayTransactionStatus = 'SUCCESS' | (string & {});

const cardProcessingSchema = z.custom<CardProcessing>((v) => typeof v === 'string');
const cardTypeSchema = z.custom<CardType>((v) => typeof v === 'string');
const cardAccountStatusSchema = z.custom<CardAccountStatus>((v) => typeof v === 'string');
const payTransactionStatusSchema = z.custom<PayTransactionStatus>((v) => typeof v === 'string');

/** `card.info` javobi. */
export const cardInfoSchema = z.object({
  pan: z.string(),
  cardHolder: z.string(),
  bankName: z.string(),
  bankCode: z.string(),
  token: z.string(),
  processing: cardProcessingSchema,
  transferMinAmount: z.number(),
  transferMaxAmount: z.number(),
  limit: z.object({
    count: z.number(),
    amount: z.number(),
  }),
});

/** `card.checkPin` javobi. */
export const cardCheckPinSchema = z.object({
  belongs: z.boolean(),
});

/** `card.register` javobi. */
export const cardRegisterSchema = z.object({
  verifyId: z.string(),
  phoneMask: z.string(),
});

/** `card.resendRegister` javobi. */
export const cardResendRegisterSchema = z.object({
  verifyId: z.string(),
  phone: z.string(),
});

/** `card.verifyRegister` va `card.list` javobidagi ro'yxatga olingan karta. */
export const registeredCardSchema = z.object({
  first6: z.string(),
  last4: z.string(),
  expMonth: z.string(),
  expYear: z.string(),
  bin: z.string(),
  cardHolder: z.string(),
  bankName: z.string(),
  bankCode: z.string(),
  token: z.string(),
  hashPan: z.string().nullable(),
  processing: cardProcessingSchema,
  type: cardTypeSchema,
});

/** `card.infoByToken` javobi — `RegisteredCard` + akkaunt ma'lumotlari. */
export const cardInfoByTokenSchema = registeredCardSchema.extend({
  phone: z.string(),
  sms: z.boolean(),
  balance: z.number(),
  status: cardAccountStatusSchema,
});

/** `card.listByPhone` javobidagi bitta karta. */
export const cardByPhoneSchema = z.object({
  pan: z.string(),
  holder: z.string(),
  token: z.string(),
  process: z.object({
    process: cardProcessingSchema,
    name: z.string(),
    image: z.object({
      png: z.string(),
      svg: z.string(),
    }),
  }),
});

/** `card.pay` javobi. */
export const cardPaySchema = z.object({
  verifyId: z.string(),
  phone: z.string(),
});

/** `card.verifyPay` javobi. */
export const payTransactionSchema = z.object({
  transactionId: z.string(),
  payedAt: z.number(),
  amount: z.number(),
  status: payTransactionStatusSchema,
  aggregatorTransactionId: z.string().nullable(),
  aggregatorTransactionRef: z.string().nullable(),
});

export type CardInfo = z.infer<typeof cardInfoSchema>;
export type CardCheckPinResult = z.infer<typeof cardCheckPinSchema>;
export type CardRegisterResult = z.infer<typeof cardRegisterSchema>;
export type CardResendRegisterResult = z.infer<typeof cardResendRegisterSchema>;
export type RegisteredCard = z.infer<typeof registeredCardSchema>;
export type CardInfoByToken = z.infer<typeof cardInfoByTokenSchema>;
export type CardByPhone = z.infer<typeof cardByPhoneSchema>;
export type CardPayResult = z.infer<typeof cardPaySchema>;
export type PayTransaction = z.infer<typeof payTransactionSchema>;
