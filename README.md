# via-sdk

VIA to'lov tizimi (api.via.uz) Partner Subscription API'si uchun TypeScript SDK.
Node ≥ 18.17 va bun'da ishlaydi. Yagona dependency: `zod`.

## O'rnatish

```bash
npm install via-sdk
```

## Ishlatish

```ts
import { ViaClient, ViaApiError } from 'via-sdk';

const via = new ViaClient({
  clientId: process.env.VIA_CLIENT_ID!,
  clientSecret: process.env.VIA_CLIENT_SECRET!,
  acceptLanguage: 'uz', // ixtiyoriy: SMS va xato xabarlari tili
});

// Kontrakt yaratish
const contract = await via.contracts.create({
  tariffId: 'trf_...',
  cardToken: '...',
});

// Ma'lumot olish
await via.contracts.info(contract.id);

// Aktivlashtirish / to'xtatish / o'chirish
await via.contracts.activate(contract.id);
await via.contracts.deactivate(contract.id);
await via.contracts.delete(contract.id);

// Sahifalab olish
const page = await via.contracts.list({ perPage: 10, page: 0 });

// Yoki barcha kontraktlarni iterator bilan
for await (const c of via.contracts.listAll()) {
  console.log(c.id, c.status);
}
```

## Xatolar

Barcha xatolar `ViaError`dan meros oladi:

- `ViaApiError` — API xatosi (`code`, `httpStatus`, `messages.{uz,ru,en}`)
- `ViaNetworkError` — tarmoq xatosi (`cause` bilan)
- `ViaTimeoutError` — timeout (`timeoutMs`)
- `ViaValidationError` — API javobi kutilgan schemaga mos kelmadi

```ts
try {
  await via.contracts.create({ tariffId, cardToken });
} catch (err) {
  if (err instanceof ViaApiError) {
    console.error(err.code, err.messages.uz);
  }
}
```

## Sozlamalar

```ts
new ViaClient({
  clientId: '...',
  clientSecret: '...',
  baseUrl: 'https://api.via.uz', // default
  acceptLanguage: 'uz',          // default: yuborilmaydi (API: ru)
  timeoutMs: 30_000,             // default
  retry: { attempts: 2, baseDelayMs: 300 }, // default; false — o'chirish
});
```

`create` hech qachon retry qilinmaydi (dublikat kontrakt ochilmasligi uchun).
Qolgan metodlar tarmoq xatosi, timeout va 5xx'da qayta urinadi.

Har bir metod oxirgi argumentda `{ timeoutMs, signal }` qabul qiladi:

```ts
await via.contracts.info(id, { timeoutMs: 5000, signal: controller.signal });
```
