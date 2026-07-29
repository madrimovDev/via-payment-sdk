import { z } from 'zod';
import { localizedStringSchema } from './common';

/** Ma'lum qiymatlar autocomplete bo'ladi, noma'lum string ham qabul qilinadi. */
export type ContractStatus = 'ACTIVE' | 'PAUSE' | (string & {});
export type TariffPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY' | (string & {});

const contractStatusSchema = z.custom<ContractStatus>((v) => typeof v === 'string');
const tariffPeriodSchema = z.custom<TariffPeriod>((v) => typeof v === 'string');

export const contractCardSchema = z.object({
  id: z.string(),
  holder: z.string(),
  cardType: z.string().optional(),
  type: z.string().optional(),
  pan: z.string(),
  status: z.string(),
  isMain: z.boolean().optional(),
});

export type ContractCard = z.infer<typeof contractCardSchema>;

export const contractSchema = z.object({
  id: z.string(),
  contractDate: z.number(),
  nextPayDate: z.number(),
  status: contractStatusSchema,
  price: z.number(),
  deactivateDate: z.number().nullable(),
  tryPaymentCount: z.number(),
  createdDate: z.number(),
  modifiedDate: z.number(),
  merchant: z.object({
    id: z.string().optional(),
    name: localizedStringSchema,
    logo: z.string(),
  }),
  tariff: z.object({
    id: z.string(),
    title: localizedStringSchema,
    period: tariffPeriodSchema,
    tryCount: z.number(),
    trialDays: z.number(),
    amount: z.number(),
  }),
  // Hujjatdagi shakl: bitta `card` obyekti. Sandbox (2026-12) esa `cards` massivini
  // qaytaradi (`cardType`, `isMain` bilan) — ikkala shakl ham qabul qilinadi.
  card: z
    .object({
      id: z.string(),
      holder: z.string(),
      type: z.string(),
      pan: z.string(),
      status: z.string(),
    })
    .optional(),
  cards: z.array(contractCardSchema).optional(),
});
