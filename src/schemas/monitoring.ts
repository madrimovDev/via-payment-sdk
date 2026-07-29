import { z } from 'zod';
import { localizedStringSchema } from './common';

/** Ma'lum qiymatlar autocomplete bo'ladi, noma'lum string ham qabul qilinadi. */
export type MonitoringOperation = 'PAYMENT' | 'UNKNOWN' | 'TRANSFER' | (string & {});
export type MonitoringEntryType = 'EXPENSE' | 'INCOME' | (string & {});
export type MonitoringStatus = 'SUCCESS' | 'FAILED' | (string & {});
export type MonitoringProcess = 'UZCARD' | 'HUMO' | (string & {});

const monitoringOperationSchema = z.custom<MonitoringOperation>((v) => typeof v === 'string');
const monitoringEntryTypeSchema = z.custom<MonitoringEntryType>((v) => typeof v === 'string');
const monitoringStatusSchema = z.custom<MonitoringStatus>((v) => typeof v === 'string');
const monitoringProcessSchema = z.custom<MonitoringProcess>((v) => typeof v === 'string');

const monitoringCardPartySchema = z.object({
  pan: z.string(),
  logo: z.object({
    png: z.string(),
    svg: z.string(),
  }),
  holder: z.string(),
  bank: z.object({
    name: localizedStringSchema,
    logo: z.string(),
  }),
});

export const monitoringEntrySchema = z.object({
  id: z.string(),
  transactionNumber: z.string(),
  aid: z.string(),
  operation: monitoringOperationSchema,
  type: monitoringEntryTypeSchema,
  amount: z.object({
    value: z.number(),
    currency: z.string(),
  }),
  epos: z.object({
    terminalId: z.string(),
    merchantId: z.string(),
  }),
  merchant: z.object({
    name: z.string(),
    mcc: z.string(),
    address: z.string(),
  }),
  card: z.object({
    payer: monitoringCardPartySchema,
    // TRANSFER bo'lmagan operatsiyalarda API `null` qaytaradi.
    receiver: monitoringCardPartySchema.nullable(),
  }),
  paymentDate: z.number(),
  status: monitoringStatusSchema,
  process: monitoringProcessSchema,
});

export type MonitoringEntry = z.infer<typeof monitoringEntrySchema>;

const monitoringSortStateSchema = z.object({
  empty: z.boolean(),
  sorted: z.boolean(),
  unsorted: z.boolean(),
});

/**
 * `via.monitoring.history` Spring Data pageable formatida javob beradi — asosiy
 * `pageSchema` (contracts/cashback'dagi)dan farqli, o'zining `pageable` va `sort`
 * maydonlari bor. Shu sabab alohida schema.
 */
export const monitoringPageSchema = z.object({
  content: z.array(monitoringEntrySchema),
  pageable: z.object({
    sort: monitoringSortStateSchema,
    offset: z.number(),
    pageNumber: z.number(),
    pageSize: z.number(),
    paged: z.boolean(),
    unpaged: z.boolean(),
  }),
  last: z.boolean(),
  totalPages: z.number(),
  totalElements: z.number(),
  size: z.number(),
  number: z.number(),
  sort: monitoringSortStateSchema,
  first: z.boolean(),
  numberOfElements: z.number(),
  empty: z.boolean(),
});

export type MonitoringPage = z.infer<typeof monitoringPageSchema>;
