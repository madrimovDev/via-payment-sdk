import { z } from 'zod';
import { localizedStringSchema } from './common';

/** Ma'lum qiymatlar autocomplete bo'ladi, noma'lum string ham qabul qilinadi. */
export type CategoryStatus = 'ACTIVE' | 'INACTIVE' | (string & {});
export type MerchantStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE' | (string & {});
export type MerchantPaymentType =
  | 'SIMPLE'
  | 'ACCOUNT'
  | 'ACCOUNT_INFO'
  | 'ACCOUNT_LIST'
  | 'AMOUNT_LIST'
  | (string & {});
export type FieldType = 'INPUT' | 'TEXT' | 'PHONE' | 'SELECT' | 'EMAIL' | (string & {});
export type FieldOptionType = 'CUSTOM' | 'FIELD' | (string & {});
export type AccountInfoFieldType = 'TEXT' | 'NUMBER' | (string & {});

const categoryStatusSchema = z.custom<CategoryStatus>((v) => typeof v === 'string');
const merchantStatusSchema = z.custom<MerchantStatus>((v) => typeof v === 'string');
const merchantPaymentTypeSchema = z.custom<MerchantPaymentType>((v) => typeof v === 'string');
const fieldTypeSchema = z.custom<FieldType>((v) => typeof v === 'string');
const fieldOptionTypeSchema = z.custom<FieldOptionType>((v) => typeof v === 'string');
const accountInfoFieldTypeSchema = z.custom<AccountInfoFieldType>((v) => typeof v === 'string');

/** `via.merchants.categories` javobidagi bitta element. */
export const categorySchema = z.object({
  id: z.string(),
  name: localizedStringSchema,
  position: z.number(),
  status: categoryStatusSchema,
  merchantCount: z.number(),
  deleted: z.boolean().nullable(),
});

/** Statusning `{value, message}` shaklidagi obyekti — merchant list/info top-level'da. */
const merchantStatusObjectSchema = z.object({
  value: merchantStatusSchema,
  message: localizedStringSchema,
});

/** `via.merchants.list` javobidagi bitta element. */
export const merchantSchema = z.object({
  id: z.string(),
  name: localizedStringSchema,
  description: localizedStringSchema,
  image: z.string().nullable(),
  categoryId: z.string().nullable(),
  status: merchantStatusObjectSchema,
  deleted: z.boolean(),
  paymentType: merchantPaymentTypeSchema,
});

const maskSchema = z.object({
  unmask: z.boolean(),
  value: z.string().nullable(),
  status: z.string(),
});

const prefixOptionSchema = z.object({
  position: z.number(),
  type: z.string(),
  value: z.string(),
});

const prefixSchema = z.object({
  options: z.array(prefixOptionSchema),
  status: z.string(),
});

const validationSchema = z.object({
  pattern: z.string().nullable(),
  startWith: z.string().nullable(),
  required: z.boolean(),
  min: z.number().nullable(),
  max: z.number().nullable(),
  status: z.string(),
});

const fieldConfigSchema = z.object({
  id: z.string(),
  key: z.string(),
  merchantId: z.string(),
  parentId: z.string().nullable(),
  description: z.object({
    message: localizedStringSchema,
    status: z.string(),
  }),
  placeholder: localizedStringSchema,
  position: z.number(),
  type: fieldTypeSchema,
  mask: maskSchema,
  prefix: prefixSchema,
  validation: validationSchema,
  primary: z.boolean(),
  optionCount: z.number(),
  label: localizedStringSchema,
});

const amountSchema = z.object({
  editable: z.string(),
  min: z.number(),
  max: z.number(),
  dinamic: z.object({
    status: z.string(),
    minKey: z.string(),
    maxKey: z.string(),
    defaultKey: z.string(),
  }),
});

/** `via.merchants.info` javobi — to'liq mahsulot ma'lumoti. */
export const merchantDetailsSchema = z.object({
  id: z.string(),
  name: localizedStringSchema,
  description: localizedStringSchema,
  amount: amountSchema,
  image: z.string().nullable(),
  status: merchantStatusObjectSchema,
  paymentType: merchantPaymentTypeSchema,
  category: z
    .object({
      id: z.string(),
      name: localizedStringSchema,
      status: categoryStatusSchema,
    })
    .nullable(),
  config: z.array(fieldConfigSchema),
});

/** `via.merchants.fieldOptions` javobidagi bitta element. */
export const fieldOptionSchema = z.object({
  id: z.string(),
  type: fieldOptionTypeSchema,
  fieldId: z.string(),
  merchantId: z.string(),
  parentId: z.string().nullable(),
  value: z.string(),
  position: z.number(),
  status: z.string(),
  label: localizedStringSchema,
});

const accountInfoFieldSchema = z.object({
  key: z.string(),
  type: accountInfoFieldTypeSchema,
  label: localizedStringSchema,
  cleanValue: z.string(),
  value: localizedStringSchema,
  position: z.number(),
});

/** `via.merchants.accountInfo` javobi. */
export const accountInfoSchema = z.object({
  fields: z.array(accountInfoFieldSchema),
});
