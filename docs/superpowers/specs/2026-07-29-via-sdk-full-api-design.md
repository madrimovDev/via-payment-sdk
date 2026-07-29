# VIA SDK — to'liq API qamrovi (v0.2.0) dizayn hujjati

Sana: 2026-07-29
Holat: tasdiqlangan
Oldingi spec: `2026-07-29-via-sdk-design.md` (Subscription MVP, v0.1.0 — merge qilingan)

## Maqsad

Mavjud VIA SDK'ni (faqat Subscription, 6 endpoint) rasmiy Postman collection asosida **to'liq API qamroviga** yetkazish: 41 endpoint, 10 namespace, bitta spec/plan siklida. Breaking change yo'q — faqat qo'shimchalar; versiya `0.2.0`.

## Manba

**Yagona haqiqat manbai:** `docs/via-postman-collection.json` (repo'ga saqlangan; Postman documenter'dan yuklab olingan, publish sanasi 2026-04-14). Har endpoint'ning aniq request body namunasi, javob namunasi (bor bo'lsa) va tavsif jadvallari shu faylda. Implementatsiyada schema/tip maydonlari aynan shu namunalardан olinadi.

Collection'dagi ma'lum nomuvofiqliklar va qabul qilingan qarorlar:
1. `Subscription/Activate` misolida path'da `crd_...` ID ishlatilgan — bu xato, to'g'risi `ctr_...` (kontrakt ID). SDK'da o'zgarish yo'q.
2. `Cashback/Pay` — `Card/Pay` bilan aynan bir xil endpoint (`/partner/merchant/card/pay`). Alohida metod qilinmaydi; README'da cashback karta tokeni bilan `cards.pay` ishlatilishi izohlanadi.
3. `Cashback/List` body namunasi aslida javob namunasiga o'xshaydi (collection xatosi) — so'rov body'si boshqa pageable'lar kabi `{perPage, page, ...}` deb qabul qilinadi, javob `{data: {content, meta}}` (namunadagidek).
4. `Monitoring/Pageable` sort formati boshqacha: `{name, direction: 'asc'|'desc'}` (kichik harf!), search `value` raqam ham bo'ladi — alohida `MonitoringListParams` tipi.
5. `MerchantConfirmPay/TransactionInfo`: `GET /partner/transaction?externalId=...` — query parametr (path emas).

## Arxitektura o'zgarishlari

Transport (`http.ts`) deyarli o'zgarmaydi — yagona o'zgarish: `HttpRequest.method` union'iga `'PUT'` qo'shiladi (contracts.update uchun). `retryable` flag allaqachon mavjud. Ikkita kengaytma:

### 1. Envelope'siz javoblar — `parseBody`

`src/schemas/common.ts` ga qo'shiladi:

```ts
/** Javobni envelope'siz to'g'ridan-to'g'ri validatsiya qiladi; mos kelmasa ViaValidationError. */
export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw new ViaValidationError(result.error.message);
  return result.data;
}
```

`parseData` (envelope `{data: T}`) o'zgarishsiz qoladi. Har metod collection namunasiga qarab `parseData` yoki `parseBody` ishlatadi (quyidagi jadvallarda [data]/[raw] belgisi).

### 2. Schema katalogi

`src/schemas.ts` monolitini katalogga bo'lish:

```
src/schemas/
  common.ts    # localizedStringSchema, pageSchema, parseData, parseBody, ochiq-enum helperlar
  contract.ts  # contractSchema (mavjud, ko'chiriladi)
  card.ts      # cardInfo, registeredCard, verifySession, payTransaction
  transfer.ts  # transfer verify session, transfer natijasi
  merchant.ts  # category, merchant, fieldOption, accountInfo
  payment.ts   # hold tranzaksiyasi, confirm-pay, deposit-pay, transaction (minimal)
  misc.ts      # cashback, invoice, ofd, monitoring history
```

`src/schemas.ts` fayli saqlanadi va katalogdan hammasini re-export qiladi — mavjud importlar (`../schemas`) va public API (`index.ts` dagi `contractSchema`, `pageSchema`, `localizedStringSchema`) buzilmaydi.

### 3. Yangi resource fayllar

`src/resources/`: `cards.ts`, `transfers.ts`, `merchants.ts`, `confirm-pay.ts`, `cashback.ts`, `deposits.ts`, `ofd.ts`, `invoices.ts`, `holds.ts`, `monitoring.ts` — har biri mavjud `contracts.ts` uslubida (constructor `HttpClient`, metodlar oxirgi argumentda `opts?: RequestOptions`). `client.ts` ularni namespace sifatida bog'laydi: `via.cards`, `via.transfers`, `via.merchants`, `via.confirmPay`, `via.cashback`, `via.deposits`, `via.ofd`, `via.invoices`, `via.holds`, `via.monitoring`.

## Retry siyosati (foydalanuvchi qarori: konservativ)

- **[NR] — hech qachon retry qilinmaydi** (`retryable: false`): barcha pul-harakat operatsiyalari va SMS-sessiya bosqichlari (pay, verify, resend, register, transfer, hold create/confirm/cancel, deposit to'lovlari, invoice create, cashback createCard, ofd send/refund, contracts.update). `externalId` bo'lsa ham retry yo'q — server dedupe'iga tayanmaymiz.
- **[R] — standart retry** (tarmoq/timeout/5xx): faqat o'qish metodlari (info, list, balance, check, transactionInfo, history, categories...).

## Namespace'lar va metodlar

Barcha metodlar `opts?: RequestOptions` qabul qiladi. Path'lardagi dinamik qismlar `encodeURIComponent` bilan qo'yiladi. [data] = `{data: T}` envelope, [raw] = yalang'och javob.

### `via.cards` (10 metod) — `src/resources/cards.ts`

| Metod | HTTP | Path | Flaglar |
|---|---|---|---|
| `info({pan})` | POST | `/partner/card/info` | [R] [data] |
| `checkPin({pan, pin})` | POST | `/partner/card/check/pin` | [R] [raw] → `{belongs: boolean}` |
| `register({pan, expMonth, expYear, phone})` | POST | `/partner/card/register` | [NR] [raw] → `{verifyId, phoneMask}` |
| `verifyRegister({verifyId, verifyCode})` | POST | `/partner/card/register/verify` | [NR] [raw] → `RegisteredCard` (token bilan) |
| `resendRegister({verifyId})` | POST | `/partner/card/register/resend` | [NR] [raw] → `{verifyId, phone}` |
| `list({tokens})` | POST | `/partner/card/list` | [R] [raw] → `RegisteredCard[]` |
| `listByPhone({phone})` | POST | `/partner/card/list-by-phone` | [R] [data] |
| `infoByToken({token})` | POST | `/partner/card/info-by-token` | [R] [raw] → `RegisteredCard` |
| `pay(params)` | POST | `/partner/merchant/card/pay` | [NR] [raw] → `{verifyId, phone}` |
| `verifyPay({verifyId, verifyCode})` | POST | `/partner/merchant/card/pay/verify` | [NR] [raw] → `PayTransaction` |

`pay` parametrlari (collection namunasidan): `{amount: number, currency: string, merchantId: string, externalId: string, note?: string, cardToken: string, accounts?: Record<string, string>}` — aniq to'plam collection JSON'dan olinadi.

### `via.transfers` (3) — `src/resources/transfers.ts`

| Metod | HTTP | Path | Flaglar |
|---|---|---|---|
| `tokenToPan(params)` | POST | `/partner/transfer/token-to-pan` | [NR] [data] → `{verifyId, phone}` |
| `verifyTokenToPan({verifyId, verifyCode})` | POST | `/partner/transfer/token-to-pan/verify` | [NR] [data] → `TransferResult` |
| `resendTokenToPan({verifyId})` | POST | `/partner/transfer/token-to-pan/resend` | [NR] [data] → `{verifyId, phone}` |

`tokenToPan` parametrlari: `{senderToken, receiverPan, amount, note?, externalId, senderDocument?: {...}}` — collection JSON'dan.

### `via.merchants` (5) — `src/resources/merchants.ts`

| Metod | HTTP | Path | Flaglar |
|---|---|---|---|
| `categories({lastModifiedDate?})` | POST | `/partner/category` | [R] [data] → `Category[]` |
| `list({lastModifiedDate?, categoryId?})` | POST | `/partner/merchant` | [R] [data] → `Merchant[]` |
| `info(merchantId)` | GET | `/partner/merchant/{merchantId}` | [R] [data] → `MerchantDetails` |
| `fieldOptions({fieldId, parentId?})` | POST | `/partner/merchant/field/options` | [R] [data] → `FieldOption[]` |
| `accountInfo({merchantId, accounts})` | POST | `/partner/merchant/account-info` | [R] [data] → `AccountInfo` |

### `via.confirmPay` (4) — `src/resources/confirm-pay.ts`

| Metod | HTTP | Path | Flaglar |
|---|---|---|---|
| `pay(params)` | POST | `/partner/merchant/confirm/pay` | [NR], javob namunasi yo'q — minimal loose schema |
| `verify({verifyId, verifyCode})` | POST | `/partner/merchant/confirm/pay/verify` | [NR], minimal loose |
| `resend({verifyId})` | POST | `/partner/merchant/pay/resend` | [NR], minimal loose |
| `transactionInfo(externalId)` | GET | `/partner/transaction?externalId=...` | [R], minimal loose |

`pay` parametrlari: `{amount, currency, merchantId, note?, card: {pan, expiry}, accounts?, externalId?}` — collection JSON'dan aniqlashtiriladi.

### `via.deposits` (4) — `src/resources/deposits.ts`

| Metod | HTTP | Path | Flaglar |
|---|---|---|---|
| `balance()` | GET | `/partner/deposit/balance` | [R] [data] → `DepositBalance[]` |
| `toCard(params)` | POST | `/partner/transfer/deposit-to-card` | [NR], minimal loose |
| `toToken(params)` | POST | `/partner/transfer/deposit-to-token` | [NR], minimal loose |
| `payMerchant(params)` | POST | `/partner/merchant/deposit/pay` | [NR], minimal loose |

### `via.holds` (3) — `src/resources/holds.ts`

| Metod | HTTP | Path | Flaglar |
|---|---|---|---|
| `create(params)` | POST | `/partner/hold/create` | [NR] [raw] → `HoldTransaction` (status `HOLD`) |
| `confirm({transactionId})` | POST | `/partner/hold/confirm` | [NR] [raw] → `HoldTransaction` (status `SUCCESS`) |
| `cancel({transactionId})` | POST | `/partner/hold/cancel` | [NR] [raw] → `HoldTransaction` (status `REJECT`) |

### `via.invoices` (2) — `src/resources/invoices.ts`

| Metod | HTTP | Path | Flaglar |
|---|---|---|---|
| `create(params)` | POST | `/partner/invoice` | [NR] [data] → `Invoice` |
| `info(invoiceId)` | GET | `/partner/invoice/{invoiceId}` | [R] [data] → `Invoice` |

### `via.ofd` (4) — `src/resources/ofd.ts`

| Metod | HTTP | Path | Flaglar |
|---|---|---|---|
| `send({transactionId, amount, items})` | POST | `/partner/ofd/send` | [NR], minimal loose |
| `refund({transactionId})` | POST | `/partner/ofd/refund` | [NR], minimal loose |
| `refundPartial({transactionId, items})` | POST | `/partner/ofd/refund-partial` | [NR], minimal loose |
| `check(receiptId)` | GET | `/partner/ofd/check/{receiptId}` | [R], minimal loose |

### `via.cashback` (3) — `src/resources/cashback.ts`

| Metod | HTTP | Path | Flaglar |
|---|---|---|---|
| `createCard({identifier, name, phone})` | POST | `/partner/cashback/card` | [NR] [data] → `CashbackCard` |
| `card(token)` | GET | `/partner/cashback/card/{token}` | [R] [data] → `CashbackCard` |
| `list(params)` | POST | `/cashback/api/v1/partner/card/pageable` | [R] [data] → `{content, meta}` |

### `via.monitoring` (1) — `src/resources/monitoring.ts`

| Metod | HTTP | Path | Flaglar |
|---|---|---|---|
| `history(params)` | POST | `/partner/monitoring/history/pageable` | [R] [data] → pageable `MonitoringEntry` |

`MonitoringListParams`: `{perPage?, page?, sort?: {name: string, direction: 'asc'|'desc'}, search?: Array<{key, operation, value: string | number | null}>}` — contracts'dagi `ListParams`dan farqli (sort `name`, kichik harf direction, raqamli value).

### `via.contracts` (+1 metod)

| Metod | HTTP | Path | Flaglar |
|---|---|---|---|
| `update(contractId, {cardToken})` | PUT | `/partner/subscription/contract/update/{contractId}` | [NR] [data] → `Contract` |

`http.ts` dagi `HttpRequest.method` tipiga `'PUT'` qo'shiladi (yagona transport o'zgarishi).

## Tiplar va schemalar strategiyasi (aralash siyosat)

- **Namuna bor** → namunadan to'liq zod schema (oddiy `z.object`, noma'lum maydonlar strip). Fixture'lar collection'dagi real namunalardan olinadi.
- **Namuna yo'q** (ConfirmPay, Deposit to'lovlari, OFD) → `z.looseObject` bilan minimal schema: ishonchli maydonlargina tiplanadi (masalan `transactionId?`, `status?`), qolgan maydonlar strip qilinmasdan saqlanadi. API kutilmagan shakl qaytarsa ham SDK yiqilmaydi.
- Ochiq enum'lar (mavjud uslubda `z.custom` + `(string & {})`): `ProcessingType` (`UZCARD | HUMO`), `TransactionStatus` (`SUCCESS | HOLD | REJECT` + ochiq), `Currency` (`UZS` + ochiq).
- SMS-sessiya javoblari endpoint'ma-endpoint tiplanadi (`phoneMask` vs `phone` farqlari bor) — umumiy "VerifySession" tipi majburlanmaydi.
- Pul miqdorlari `number` (API'dagidek, konvertatsiyasiz), sanalar Unix ms `number`.
- Nullable/optional maydonlar namunalardagi `null` qiymatlarga qarab belgilanadi (masalan `hashPan: string | null`).

## Testlar

- Har resource — mavjud `contracts.test.ts` uslubida `HttpClient` stub bilan: to'g'ri URL/HTTP metod/body/`retryable` flag; [data]/[raw] rejimning to'g'ri qo'llanishi; javob parse. Har namespace'ga ~3–5 test.
- Yangi schema testlari collection namunalariga qarshi (fixture'lar collection JSON'dan ko'chiriladi).
- Loose schemalar uchun: noma'lum qo'shimcha maydon saqlanishi testi.
- `contracts.update` va `PUT` metodi testi.
- Yakuniy gate: `tsc --noEmit` + `vitest run` (jami ~110–120 test) + `tsup build` + node ESM/CJS + bun smoke.

## Hujjat va versiya

- README: har namespace uchun qisqa bo'lim; to'liq SMS-verify oqimi misoli (`register → verifyRegister → token → pay → verifyPay`); cashback pay izohi.
- `package.json` versiya: `0.2.0`.
- Public API'da breaking change yo'q — v0.1.0 kodlari o'zgarishsiz ishlashda davom etadi.

## Qamrovdan tashqarida (YAGNI)

- Webhook/callback — API'da yo'q.
- Yuqori darajali flow-helper obyektlar (verify-sessiya wrapper'lari) — oddiy metodlar yetarli.
- `listAll`-uslubidagi avtomatik pagination yangi pageable'lar uchun (cashback.list, monitoring.history) — meta formatlari har xil; hozircha faqat bitta sahifa metodi, kerak bo'lsa keyin qo'shiladi.
- Rate-limit boshqaruvi, browser qo'llab-quvvatlash.

## Tuzatmalar (implementatsiyadan keyingi, sandbox tasdiqlari asosida)

Quyidagilar spec yozilgandan keyin real sandbox (api.viasandbox.uz, 2026-07-29) sinovlarida aniqlangan va kodda amalga oshirilgan — spec jadvallaridagi mos qatorlarni shu tuzatmalar bilan o'qing:

1. **`deposits.payMerchant` — [raw]**, [data] emas: Deposit2Merchant javob jadvalida envelope yo'q (Deposit2Card'da bor). `toToken` hujjatlanmagan, `toCard`ga o'xshatilib [data]da qoldirilgan.
2. **`holds.create.holdTime` majburiy** (server NotNull validatsiya qiladi; collection namunasida bor edi, spec jadvalida tushib qolgan).
3. **`Contract.card` / `Contract.cards`**: sandbox `card` obyekti o'rniga `cards` massivini (`cardType`, `isMain` bilan) qaytaradi. Schemada ikkalasi ham optional.
4. **`contracts.list` — `sort` amalda majburiy**: sort'siz so'rovga server tanasiz HTTP 400 qaytaradi. SDK default `{key: 'modifiedDate', direction: 'DESC'}` yuboradi.
5. **`monitoring.history` page shakli**: sandbox `pageable: "INSTANCE"`, `sort: []` qaytaradi — bu maydonlar schemada shakl-tekshiruvsiz.
6. **Schema fayllari 1:1**: spec'dagi `payment.ts`/`misc.ts` guruhlashi o'rniga har namespace o'z schema fayliga ega (parallel implementatsiya uchun) — barrel orqali tashqi ko'rinish o'zgarmagan.
