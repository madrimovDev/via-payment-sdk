# VIA SDK to'liq API qamrovi (v0.2.0) — Implementation Plan (Workflow ijrosi)

> **Ijro usuli:** Bu plan Workflow tool orqali bajariladi (foydalanuvchi ko'rsatmasi): 1 groundwork agent → 8 parallel namespace-agent → 1 wiring agent → parallel review → 1 fix agent. Har agent faqat o'z fayllarini yaratadi — umumiy fayllarga tegish taqiqlanadi (mergesiz parallellik).

**Maqsad:** Spec `docs/superpowers/specs/2026-07-29-via-sdk-full-api-design.md` ni to'liq amalga oshirish — 41 endpoint, 10 yangi namespace, `contracts.update`, v0.2.0.

**Haqiqat manbalari:** spec (yuqorida) va `docs/via-postman-collection.json` (request/javob namunalari — schema maydonlari FAQAT shu namunalar va tavsif jadvallaridan olinadi).

## Global Constraints

- Yagona runtime dependency: zod (v4 o'rnatilgan). TypeScript strict. HTTP faqat global fetch.
- Pul-harakat va SMS-sessiya metodlari: `retryable: false`. O'qish metodlari: standart retry.
- Envelope rejimi har metod uchun spec jadvalidagi [data]/[raw] belgisiga mos: [data] → `parseData`, [raw] → `parseBody`.
- Namuna bor javob → to'liq `z.object` schema; namunasiz → `z.looseObject` minimal schema.
- Ochiq enum uslubi: `z.custom<T>((v) => typeof v === 'string')` + `'A' | 'B' | (string & {})`.
- Sanalar Unix ms `number`, pul miqdorlari `number`, konvertatsiya yo'q.
- Path'lardagi dinamik qismlar `encodeURIComponent` bilan.
- SDK ichki xato matnlari inglizcha. Testlarda real API'ga so'rov ketmaydi.
- Mavjud public API buzilmaydi (schemas.ts barrel bo'lib qoladi).

## Fayl egaliklari (parallel xavfsizlik)

Umumiy fayllar (`src/schemas.ts`, `src/client.ts`, `src/index.ts`, `src/http.ts`, `src/types.ts`, `package.json`, `README.md`) — FAQAT groundwork va wiring agentlari tegadi. Namespace agentlari faqat yangi fayllar yaratadi: `src/schemas/<domain>.ts`, `src/resources/<domain>.ts`, `tests/<domain>.test.ts`, `tests/fixtures/<domain>.ts`. Spec'dagi `payment.ts`/`misc.ts` guruhlashidan chetlanish: har namespace o'z schema fayliga ega (1:1) — parallel ijro uchun; barrel orqali tashqi ko'rinish o'zgarmaydi.

## Tasklar

### T1 — Groundwork (ketma-ket, birinchi)
- `src/schemas/common.ts`: `localizedStringSchema`, `pageSchema`, `parseData` (schemas.ts'dan ko'chirish) + yangi `parseBody<T>(schema, body)` (envelope'siz, xatoda `ViaValidationError`).
- `src/schemas/contract.ts`: `contractSchema`, `ContractStatus`, `TariffPeriod` (ko'chirish).
- `src/schemas.ts` → barrel: `export * from './schemas/common'; export * from './schemas/contract';` (mavjud importlar buziladigan bo'lsa moslashtiriladi).
- `src/http.ts`: `HttpRequest.method` union'iga `'PUT'`.
- `src/resources/contracts.ts`: `update(contractId, {cardToken}, opts?)` — PUT `/partner/subscription/contract/update/{id}`, `retryable: false`, [data] → `Contract`; test qo'shiladi.
- `parseBody` uchun test. Gate: typecheck + to'liq vitest. Commit.

### T2–T9 — Namespace guruhlari (parallel, har biri mustaqil)
Har guruh: schema fayl + resource fayl + fixture fayl + test fayl. Metodlar, path'lar, flaglar — spec jadvalidan; maydonlar — collection JSON'dan.

| Task | Guruh | Fayllar (yangi) |
|---|---|---|
| T2 | cards (10 metod) | `src/schemas/card.ts`, `src/resources/cards.ts`, `tests/fixtures/card.ts`, `tests/cards.test.ts` |
| T3 | transfers (3) | `.../transfer.ts`, `.../transfers.ts`, fixture, test |
| T4 | merchants (5) | `.../merchant.ts`, `.../merchants.ts`, fixture, test |
| T5 | confirmPay (4) | `.../confirm-pay.ts` (schema+resource), fixture, test |
| T6 | deposits (4) | `.../deposit.ts`, `.../deposits.ts`, fixture, test |
| T7 | holds (3) | `.../hold.ts`, `.../holds.ts`, fixture, test |
| T8 | invoices (2) + cashback (3) | `.../invoice.ts`, `.../cashback.ts`, `.../invoices.ts`, `.../cashback.ts` resource, fixture'lar, testlar |
| T9 | ofd (4) + monitoring (1) | `.../ofd.ts`, `.../monitoring.ts`, resource'lar, fixture'lar, testlar |

Test talablari (har metod uchun): to'g'ri URL/HTTP metod/body; `retryable: false` kerak joyda flag tekshiruvi; [data]/[raw] to'g'ri qo'llanishi; collection namunasi bilan parse; loose schemalarda noma'lum maydon saqlanishi. Agent faqat o'z test faylini ishga tushiradi (`npx vitest run tests/<fayl>`), git'ga tegmaydi, umumiy fayllarni o'zgartirmaydi. Resource'lar importni to'g'ridan-to'g'ri `../schemas/common` va `../schemas/<domain>`dan qiladi.

### T10 — Wiring (ketma-ket, T2–T9'dan keyin)
- Avval yangi fayllarni bitta commit qilish ("feat: namespace resurslari (schemas, resources, tests)").
- `src/schemas.ts` barrel'iga yangi schema fayllarni qo'shish; `src/client.ts`ga 10 namespace; `src/index.ts` exportlari (resource klasslar, param tiplari, yangi schemalar); README yangi bo'limlar + SMS-verify oqimi misoli + cashback pay izohi; `package.json` version `0.2.0`.
- To'liq gate: typecheck + vitest (barcha) + build + smoke (node ESM/CJS + bun). Commit.

### T11 — Review va Fix (parallel review → bitta fix agent)
- 4 parallel reviewer (guruhlangan: cards+transfers; merchants+confirmPay+deposits; holds+invoices+cashback; ofd+monitoring+groundwork+wiring): spec jadvaliga muvofiqlik (path/metod/flag/envelope), schema-namuna mosligi, test sifati. Structured findings.
- Critical/Important findings → bitta fix agent, keyin scoped tekshiruv + to'liq gate. Commit.

## Yakuniy tekshiruv
`tsc --noEmit && vitest run && tsup && smoke(node ESM, node CJS, bun)` — hammasi yashil; jami ≥110 test.
