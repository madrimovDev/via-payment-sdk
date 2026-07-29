import { z } from 'zod';

/**
 * OFD (fiskализация) javoblari uchun namuna yo'q (collection'da `"response": []`).
 * Faqat hujjatlashtirilgan, ishonchli maydonlar tiplanadi; qolgani strip qilinmasdan saqlanadi.
 */
export const ofdReceiptSchema = z.looseObject({
  receiptId: z.string().optional(),
  terminal: z.string().optional(),
  fiscalSign: z.string().optional(),
  qrCodeUrl: z.string().optional(),
  status: z.string().optional(),
});

export type OfdReceipt = z.infer<typeof ofdReceiptSchema>;
