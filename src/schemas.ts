import { z } from 'zod';
import { ViaValidationError } from './errors';

export const localizedStringSchema = z.object({
  uz: z.string(),
  ru: z.string(),
  en: z.string(),
});

/** Ma'lum qiymatlar autocomplete bo'ladi, noma'lum string ham qabul qilinadi. */
export type ContractStatus = 'ACTIVE' | 'PAUSE' | (string & {});
export type TariffPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY' | (string & {});

const contractStatusSchema = z.custom<ContractStatus>((v) => typeof v === 'string');
const tariffPeriodSchema = z.custom<TariffPeriod>((v) => typeof v === 'string');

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
  card: z.object({
    id: z.string(),
    holder: z.string(),
    type: z.string(),
    pan: z.string(),
    status: z.string(),
  }),
});

export const pageSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    content: z.array(item),
    totalElements: z.number(),
    totalPages: z.number(),
    size: z.number(),
    number: z.number(),
    first: z.boolean(),
    last: z.boolean(),
    numberOfElements: z.number(),
    empty: z.boolean(),
  });

/** `{data: T}` envelope'ini ochadi; mos kelmasa ViaValidationError. */
export function parseData<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = z.object({ data: schema }).safeParse(body);
  if (!result.success) {
    throw new ViaValidationError(result.error.message);
  }
  return result.data.data;
}
