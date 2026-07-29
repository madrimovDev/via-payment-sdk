/** Postman namunasi: Cashback/Create va Cashback/Single javobi. */
export const cashbackCardJson = {
  identifier: '8edb604f-f98a-430a-bbdc-001ac4d8befe',
  phone: '998977000000',
  name: 'John Doe',
  pan: '8888888541660864',
  expMonth: '12',
  expYear: '99',
  token: 'LXVQZ3ESJTZNFIEWBUA4BYHSOBIA6UTL',
  balance: 0,
  status: 'ACTIVE',
};

/** Postman namunasi: Cashback/List javobidagi content elementlari. */
export const cashbackTransactionJson = {
  id: 'ctx_2ok8PkqT8jdSa8lE25FZDCIsq9z',
  note: 'test note 3',
  amount: 700,
  merchant: {
    id: 'mrt_2XZ9EgiGlyROoCTP5fD9EeipKtl',
    name: { uz: 'UzMobile', ru: 'UzMobile', en: 'UzMobile' },
    image: 'https://api.via.uz/file/hub/v1/file/open/2023/11/1/f088a5ba-1040-49f8-8a05-6033ec7cd71b.png',
  },
  externalId: 'trx_2ok8PXCy6f4Z4Mopt9TGrr7RZw4',
  type: 'EXPENSE',
  process: 'CASHBACK',
  modifiedDate: 1731402190620,
  createdDate: 1731402190620,
};

export function cashbackPageJson(
  content: unknown[],
  meta: { currentPage?: number; perPage?: number; totalPages?: number; totalItems?: number } = {},
) {
  return {
    content,
    meta: {
      currentPage: meta.currentPage ?? 1,
      perPage: meta.perPage ?? 30,
      totalPages: meta.totalPages ?? 1,
      totalItems: meta.totalItems ?? content.length,
    },
  };
}
