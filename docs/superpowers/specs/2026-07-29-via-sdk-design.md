# VIA Payment SDK — dizayn hujjati

Sana: 2026-07-29
Holat: tasdiqlangan

## Maqsad

VIA to'lov tizimining Partner Subscription API'si (`https://api.via.uz`) uchun TypeScript SDK. SDK node ≥ 18 va bun runtime'larida birdek ishlashi shart. Tarqatish usuli hozircha ochiq (npm'ga chiqarish keyin hal qilinadi), shuning uchun paket boshidanoq publish-ga tayyor tuzilishda quriladi.

## API qamrovi

Manba: `docs/` papkasidagi 6 ta PDF hujjat.

| Metod | Endpoint | SDK metodi |
|---|---|---|
| POST | `/partner/subscription/contract/create` | `contracts.create` |
| POST | `/partner/subscription/contract/pageable` | `contracts.list` |
| GET | `/partner/subscription/contract/info/{contractId}` | `contracts.info` |
| PATCH | `/partner/subscription/contract/activate/{contractId}` | `contracts.activate` |
| DELETE | `/partner/subscription/contract/deactivate/{contractId}` | `contracts.deactivate` |
| DELETE | `/partner/subscription/contract/delete/{contractId}` | `contracts.delete` |

Autentifikatsiya: har so'rovda `client-id` va `client-secret` headerlari. Ixtiyoriy `accept-language` (`uz`/`ru`/`en`) — foydalanuvchiga yuboriladigan SMS tilini belgilaydi (API default: ruscha).

### Hujjatlardagi nomuvofiqliklar va qabul qilingan qarorlar

1. **Contracts (list)**: hujjat sarlavhasida `POST /partner/subscription/contract` deyilgan, curl misolida esa `/partner/subscription/contract/pageable`. Curl misoliga ergashamiz: **`POST /partner/subscription/contract/pageable`**.
2. **Delete**: hujjat sarlavhasida `GET` deyilgan, curl misolida `DELETE`. Curl misoliga ergashamiz: **`DELETE`**.

## Arxitektura

- **Til/target**: TypeScript (strict). Chiqish: ESM + CJS dual build + `.d.ts` (`tsup`), `package.json` `exports` map bilan. Node ≥ 18 va bun'da birdek ishlaydi.
- **HTTP**: global `fetch` (ikkala runtime'da built-in). Hech qanday HTTP kutubxonasi ishlatilmaydi.
- **Yagona runtime dependency**: `zod` (javob validatsiyasi uchun).
- **API shakli**: namespace'li client — `via.contracts.*`. VIA API kelajakda kengaysa yangi namespace qo'shiladi.

### Fayl tuzilishi

```
src/
  index.ts          # public exportlar (ViaClient, tiplar, error klasslar)
  client.ts         # ViaClient — config qabul qiladi, namespace'larni bog'laydi
  http.ts           # ichki transport: fetch + auth headerlar + retry + timeout + xato parsing
  errors.ts         # ViaError, ViaApiError, ViaNetworkError, ViaTimeoutError, ViaValidationError
  schemas.ts        # zod schemalar (Contract, Page, ErrorResponse, ...)
  types.ts          # zod'dan infer qilingan va qo'lda yozilgan public tiplar
  resources/
    contracts.ts    # contracts namespace: 7 metod
tests/
  *.test.ts         # vitest, fetch mock bilan
```

Qatlamlar orasidagi chegara: `http.ts` faqat transport bilan shug'ullanadi (auth, retry, timeout, xato aniqlash), `resources/contracts.ts` faqat endpoint'lar va validatsiya, `client.ts` faqat bog'lash. Resource'lar `http.ts` bergan `request()` interfeysi orqali ishlaydi va uni mock qilib mustaqil testlanadi.

### ViaClient konfiguratsiyasi

```ts
interface ViaClientConfig {
  clientId: string;              // majburiy
  clientSecret: string;          // majburiy
  baseUrl?: string;              // default: 'https://api.via.uz'
  acceptLanguage?: 'uz' | 'ru' | 'en'; // default: yuborilmaydi (API ruschani oladi)
  timeoutMs?: number;            // default: 30_000
  retry?: false | { attempts?: number; baseDelayMs?: number }; // default: {attempts: 2, baseDelayMs: 300}
}
```

## Xato modeli

Barcha xatolar `ViaError extends Error` dan meros oladi:

- **`ViaApiError`** — API xato javobi (javobda `status.code` + `error` bor yoki HTTP ≥ 400). Maydonlar: `code: string` (API kodi), `httpStatus: number`, `path: string | undefined`, `messages: {uz, ru, en}`. `message` — sozlangan `acceptLanguage`ga mos til (sozlanmagan bo'lsa `ru`).
- **`ViaNetworkError`** — `fetch` ning o'zi yiqilganda (DNS, ECONNREFUSED...). Asl xato `cause`da.
- **`ViaTimeoutError`** — so'rov `timeoutMs` ichida tugamaganda.
- **`ViaValidationError`** — API 2xx qaytardi, lekin javob zod schemaga mos emas (API kontrakti buzilgan). Zod izohi xato matnida bo'ladi.

## Timeout va cancel

`AbortController` + `setTimeout` bilan. Client darajasidagi `timeoutMs` default bo'ladi; har bir metod oxirgi argumentda ixtiyoriy `RequestOptions` qabul qiladi:

```ts
interface RequestOptions {
  timeoutMs?: number;
  signal?: AbortSignal; // foydalanuvchining o'z signali bilan birlashtiriladi
}
```

## Retry siyosati

- Retry qilinadigan holatlar: `ViaNetworkError`, `ViaTimeoutError`, HTTP 5xx.
- Retry qilinmaydigan holatlar: HTTP 4xx va API biznes-xatolari.
- **`create` metodi hech qachon retry qilinmaydi** — POST idempotent emas, dublikat kontrakt ochilishining oldini olish uchun. Qolgan metodlar (list, info, activate, deactivate, delete) retry qilinadi.
- Default: 2 qayta urinish, exponential backoff 300ms → 900ms, har biriga jitter qo'shiladi.
- `retry: false` — butunlay o'chirish.

## Tiplar va zod schemalar

- `LocalizedString` — `{uz: string, ru: string, en: string}`.
- `ContractStatus` — ma'lum qiymatlar: `ACTIVE`, `PAUSE`. Ochiq enum sifatida modellashtiriladi (`z.string()` asosida, TS darajasida `'ACTIVE' | 'PAUSE' | (string & {})`) — API yangi status qo'shsa SDK yiqilmaydi, lekin autocomplete ishlaydi.
- `TariffPeriod` — `DAILY`, `WEEKLY`, `MONTHLY` (xuddi shunday ochiq enum).
- `Contract` — `id`, `contractDate: number`, `nextPayDate: number`, `status`, `price: number`, `deactivateDate: number | null`, `tryPaymentCount: number`, `createdDate: number`, `modifiedDate: number`, `merchant: {id?: string, name: LocalizedString, logo: string}`, `tariff: {id, title: LocalizedString, period, tryCount, trialDays, amount: number}`, `card: {id, holder, type, pan, status}`.
- `Page<T>` — Spring pageable javob: `content: T[]`, `totalElements`, `totalPages`, `size`, `number`, `first`, `last`, `numberOfElements`, `empty`. (`pageable`/`sort` ichki obyektlari passthrough sifatida qoldiriladi, alohida tiplanmaydi.)
- Sanalar Unix millisekund (`number`) holida qoldiriladi, `Date`ga o'girilmaydi.
- Hujjatlarda `tariff.amount` tipi bir joyda `string`, misollarda `100` (number) — misollarga ergashib `number` deb olamiz; zod `z.number()` mos kelmasa `ViaValidationError` orqali darhol bilinadi.
- Schemalar oddiy `z.object` bilan yoziladi: API javobida noma'lum qo'shimcha maydon kelsa xato hisoblanmaydi (zod ularni strip qiladi) — API'ning maydon qo'shishi SDK'ni buzmaydi.

## `via.contracts` metodlari

```ts
create(params: { tariffId: string; cardToken: string }, opts?: RequestOptions): Promise<Contract>
list(params?: ListParams, opts?: RequestOptions): Promise<Page<Contract>>
listAll(params?: Omit<ListParams, 'page'>, opts?: RequestOptions): AsyncGenerator<Contract>
info(contractId: string, opts?: RequestOptions): Promise<Contract>
activate(contractId: string, opts?: RequestOptions): Promise<Contract>
deactivate(contractId: string, opts?: RequestOptions): Promise<Contract>
delete(contractId: string, opts?: RequestOptions): Promise<void>
```

```ts
interface ListParams {
  perPage?: number;  // default: 20
  page?: number;     // 0-based, default: 0
  sort?: { key: string; direction: 'ASC' | 'DESC' };
  search?: Array<{ key: string; operation: '=' | '!=' | '<=' | '>=' | '<' | '>'; value: string | null }>;
}
```

`listAll` — `list`ni `page`ni oshirib ketma-ket chaqiradigan async generator; `last: true` bo'lganda to'xtaydi.

Eslatma: hujjatda `search.operation` ro'yxati (`"=", "!=", "<=", ">", "<", ">"`) xato ko'rinadi (`>` ikki marta, `>=` yo'q) — SDK'da to'liq to'plam (`=`, `!=`, `<=`, `>=`, `<`, `>`) qabul qilinadi va string sifatida yuboriladi.

## Toolchain

- **Build**: `tsup` — ESM + CJS + `.d.ts`.
- **Test**: `vitest`; `fetch` `vi.stubGlobal` bilan mock qilinadi, real API'ga so'rov ketmaydi.
- **Type-check**: `tsc --noEmit`.
- **Bun muvofiqligi**: build output'ni bun'da import qilib ko'radigan smoke-test skripti (`bun run scripts/smoke.ts`).

## Test rejasi

- `http.ts`: auth headerlar qo'shilishi; 5xx/tarmoq xatosida retry (create'da retry yo'qligi); backoff; timeout → `ViaTimeoutError`; API xato javobi → `ViaApiError` (kod, tillar, httpStatus); buzilgan 2xx javob → `ViaValidationError`.
- `contracts.ts`: har metod uchun to'g'ri URL, HTTP metod, body; javobning to'g'ri parse qilinishi; `listAll` sahifalarni to'g'ri aylanishi (bir sahifa, ko'p sahifa, bo'sh natija).
- Smoke: build output node (ESM + CJS) va bun'da import bo'lishi.

## Qamrovdan tashqarida (YAGNI)

- Webhook/callback qo'llab-quvvatlash — hujjatlarda yo'q.
- Karta tokenizatsiyasi — hujjatlarda yo'q (`cardToken` tashqaridan keladi deb hisoblanadi).
- Rate-limit boshqaruvi, so'rov navbati.
- Browser qo'llab-quvvatlash (client-secret brauzerda ishlatilmasligi kerak).
