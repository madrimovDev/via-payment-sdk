# @madrimov/via-payment-sdk

VIA to'lov tizimi (api.via.uz) Partner API'si uchun TypeScript SDK: obuna kontraktlari,
kartalar, o'tkazmalar, merchant to'lovlari, depozitlar, hold'lar, invoyslar, cashback,
OFD fiskalizatsiya va monitoring.
Node ≥ 18.17 va bun'da ishlaydi. Yagona dependency: `zod`.

## O'rnatish

```bash
npm install @madrimov/via-payment-sdk@beta
```

## Ishlatish

```ts
import { ViaClient, ViaApiError } from '@madrimov/via-payment-sdk';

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

// Yechiladigan kartani yangilash
await via.contracts.update(contract.id, { cardToken: 'tok_new' });
```

Eslatmalar:

- Kontrakt javobida karta ma'lumoti muhitga qarab ikki xil keladi: rasmiy
  hujjatdagi `contract.card` (bitta obyekt) yoki sandbox'dagi `contract.cards`
  (massiv, `cardType`/`isMain` bilan). SDK ikkalasini ham qabul qiladi —
  ikkala maydon ham optional, o'zingizga keraklisini tekshirib oling.
- `list`/`listAll` da `sort` bermasangiz SDK avtomatik
  `{ key: 'modifiedDate', direction: 'DESC' }` yuboradi — server sort'siz
  so'rovni HTTP 400 bilan rad etadi.

## Yangi namespace'lar (v0.2.0)

Quyidagi barcha namespace'lar bitta `ViaClient` instansi ostida, umumiy `HttpClient`
(autentifikatsiya, timeout, retry) bilan ishlaydi — alohida sozlash shart emas.

### `via.cards` — karta ro'yxatga olish, ma'lumot va to'lov

```ts
const info = await via.cards.info({ pan: '8600...' });
const cards = await via.cards.listByPhone({ phone: '998901234567' });
```

Kartani ro'yxatga olish va kartadan to'lov qilish SMS-verifikatsiya talab qiladi —
to'liq oqim quyida ("SMS-verifikatsiya oqimi" bo'limida).

### `via.transfers` — token'dan PAN'ga o'tkazma (SMS-verifikatsiya bilan)

```ts
const session = await via.transfers.tokenToPan({
  senderToken: 'tok_...',
  receiverPan: '8600...',
  amount: 10_000,
  externalId: 'ext_1',
});
// mijozga SMS keladi
const result = await via.transfers.verifyTokenToPan({
  verifyId: session.verifyId,
  verifyCode: '111111',
});
// kod eskirgan bo'lsa: await via.transfers.resendTokenToPan({ verifyId: session.verifyId });
```

### `via.merchants` — kategoriyalar va merchant xizmatlari katalogi

```ts
const categories = await via.merchants.categories();
const merchants = await via.merchants.list({ categoryId: categories[0]!.id });
const details = await via.merchants.info(merchants[0]!.id);
const options = await via.merchants.fieldOptions({ fieldId: 'fld_...' });
const accountInfo = await via.merchants.accountInfo({
  merchantId: details.id,
  accounts: { phone: '998901234567' },
});
```

### `via.confirmPay` — karta raqami (PAN) orqali merchant'ga to'lov

```ts
const pay = await via.confirmPay.pay({
  amount: 10_000,
  currency: 'UZS',
  merchantId: 'mch_...',
  card: { pan: '8600...', expiry: '1230' },
});
// mijozga SMS keladi
await via.confirmPay.verify({ verifyId: pay.verifyId!, verifyCode: '111111' });
```

### `via.deposits` — depozit balansi va depozitdan to'lovlar

```ts
const balances = await via.deposits.balance();
await via.deposits.toCard({
  externalId: 'ext_1',
  amount: 10_000,
  currency: 'UZS',
  sender: { firstName: 'Ali', lastName: 'Valiyev' },
  receiverPan: '8600...',
});
await via.deposits.payMerchant({
  merchantId: 'mch_...',
  externalId: 'ext_2',
  amount: 10_000,
  currency: 'UZS',
});
```

### `via.holds` — kartada summani zaxiralash (hold), tasdiqlash, bekor qilish

```ts
const hold = await via.holds.create({
  merchantId: 'mch_...',
  externalId: 'ext_1',
  cardToken: 'tok_...',
  amount: 10_000,
  currency: 'UZS',
  accounts: { invoice: '12345678912345' },
  holdTime: 3600, // majburiy: hold muddati (sekund)
});
await via.holds.confirm({ transactionId: hold.transactionId }); // yoki
await via.holds.cancel({ transactionId: hold.transactionId });
```

### `via.invoices` — to'lov invoyslari

```ts
const invoice = await via.invoices.create({
  amount: 10_000,
  merchantId: 'mch_...',
  currency: 'UZS',
  accounts: { phone: '998901234567' },
});
await via.invoices.info(invoice.id);
```

**`callbackUrl` — webhook EMAS.** VIA bu manzilga server-to-server so'rov
yubormaydi: to'lovdan keyin mijozning **brauzeri** shu manzilga
`GET ?status=success` bilan qaytariladi va so'rovda invoice identifikatori
bo'lmaydi. Manzil `GET` ni qabul qilishi kerak, to'lov holati esa faqat
`invoices.info` (polling) orqali aniqlanadi.

**To'langan invoice summalarini adashtirmang** — `transactionInfo` da:

| Maydon | Ma'nosi |
|---|---|
| `amount` | Mijoz **to'lagan** summa (gross). To'lovni tekshirishda shu ishlatiladi. |
| `amountPaid` | Merchant hisobiga tushadigan summa (**net**, komissiya ayrilgan). |
| `fee` | Haqiqiy komissiya. **Minimal chegarasi bor** — `feePercent` dan hisoblab bo'lmaydi. |

Misol: `{ amount: 12000, amountPaid: 11800, fee: 200, feePercent: 1 }` —
`feePercent: 1` bo'lsa ham 1% = 120 emas, 200 undirilgan. `amountPaid` ni
kutilgan summa bilan solishtirish har bir haqiqiy to'lovni rad etadi.

### `via.cashback` — cashback kartalari va tranzaksiyalar tarixi

```ts
const card = await via.cashback.createCard({
  identifier: 'ext_1',
  name: 'Ali Valiyev',
  phone: '998901234567',
});
await via.cashback.card(card.token);
const history = await via.cashback.list({ perPage: 20, page: 0 });
```

Cashback karta bilan to'lov qilish uchun alohida "cashback to'lovi" metodi yo'q —
oddiy `via.cards.pay` (yoki `confirmPay.pay`) orqali amalga oshadi; cashback
kartaning `token`'i mijozning oddiy bank kartasi kabi `cardToken`/`pan` sifatida
beriladi (`via.cashback` namespace'i faqat karta yaratish va tranzaksiyalar
tarixini — `EXPENSE`/`INCOME` — o'qish uchun).

### `via.ofd` — fiskalizatsiya (chek yuborish, qaytarish)

```ts
const receipt = await via.ofd.send({
  transactionId: hold.transactionId,
  amount: 10_000,
  items: [
    {
      name: 'Mahsulot',
      code: '00000',
      packageCode: '000',
      price: 10_000,
      count: 1,
      isVatExists: false,
    },
  ],
});
await via.ofd.refund({ transactionId: hold.transactionId }); // to'liq qaytarish
await via.ofd.check(receipt.receiptId!);
```

### `via.monitoring` — tranzaksiyalar tarixi (sahifalab)

```ts
const page = await via.monitoring.history({ perPage: 20, page: 0 });
for (const entry of page.content) {
  console.log(entry.transactionNumber, entry.status, entry.amount.value);
}
```

## SMS-verifikatsiya oqimi (to'liq misol)

Kartani ro'yxatga olish va undan to'lov qilishning ikkalasi ham ikki bosqichli:
so'rov yuboriladi → mijozga SMS keladi → kod bilan tasdiqlanadi.

```ts
// 1) Kartani ro'yxatga olish
const reg = await via.cards.register({
  pan: '8600123456789012',
  expMonth: '12',
  expYear: '30',
  phone: '998901234567',
});
// mijozga SMS keldi (reg.verifyId, reg.phoneMask)

const card = await via.cards.verifyRegister({
  verifyId: reg.verifyId,
  verifyCode: '111111', // mijoz kiritgan kod
});
// card.token — endi shu tokenni saqlab, keyingi to'lovlarda ishlatamiz

// 2) Shu token bilan to'lov qilish
const pay = await via.cards.pay({
  amount: 10_000,
  currency: 'UZS',
  merchantId: 'mch_...',
  externalId: 'ext_1',
  cardToken: card.token,
});
// mijozga yana SMS keldi (pay.verifyId, pay.phone)

const transaction = await via.cards.verifyPay({
  verifyId: pay.verifyId,
  verifyCode: '111111', // mijoz kiritgan kod
});

console.log(transaction.transactionId, transaction.status);
```

Kod eskirsa (yoki mijoz olmagan bo'lsa) — `via.cards.resendRegister({ verifyId })`
yoki mos `resend*` metodi bilan qayta yuboriladi. Barcha SMS-bosqichlari (`register`,
`verifyRegister`, `resendRegister`, `pay`, `verifyPay`) hech qachon avtomatik retry
qilinmaydi — tarmoq xatosida ilova darajasida hal qilinishi kerak (masalan foydalanuvchiga
qaytadan urinish tugmasini ko'rsatish orqali), aks holda bir xil SMS ikki marta yuborilishi
yoki bir xil to'lov ikki marta amalga oshirilishi mumkin.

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
  baseUrl: 'https://api.via.uz', // default; sandbox: 'https://api.viasandbox.uz'
  acceptLanguage: 'uz',          // default: yuborilmaydi (API: ru)
  timeoutMs: 30_000,             // default
  retry: { attempts: 2, baseDelayMs: 300 }, // default; false — o'chirish
});
```

Retry siyosati konservativ: pul harakati bilan bog'liq yoki SMS-sessiya
bosqichi bo'lgan har qanday metod (`create`/`update`, `cards.pay`/`register`/
`verifyRegister`/`resendRegister`/`verifyPay`, `transfers.*`, `confirmPay.*`,
`holds.create`/`confirm`/`cancel`, `deposits.toCard`/`toToken`/`payMerchant`,
`invoices.create`, `cashback.createCard`, `ofd.send`/`refund`/`refundPartial`
va h.k.) hech qachon avtomatik retry qilinmaydi — dublikat to'lov yoki
takroriy SMS riski bo'lgani uchun. Faqat sof o'qish metodlari (`info`, `list`,
`balance`, `check`, `transactionInfo`, `history`, `categories`, `card`, ...)
tarmoq xatosi, timeout va 5xx'da avtomatik qayta uriladi.

Har bir metod oxirgi argumentda `{ timeoutMs, signal }` qabul qiladi:

```ts
await via.contracts.info(id, { timeoutMs: 5000, signal: controller.signal });
```
