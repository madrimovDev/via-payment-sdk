import { z } from 'zod';
import { ViaValidationError } from '../errors';

export const localizedStringSchema = z.object({
  uz: z.string(),
  ru: z.string(),
  en: z.string(),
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

/** Javobni envelope'siz to'g'ridan-to'g'ri validatsiya qiladi; mos kelmasa ViaValidationError. */
export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ViaValidationError(result.error.message);
  }
  return result.data;
}
