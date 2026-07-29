// Collection namunasi: docs/via-postman-collection.json -> "Monitoring" > "Pageable".

export const monitoringEntryJson = {
  id: 'trh_4bk9WiYih53gNASNEthFESwnBm6',
  transactionNumber: '611217567968',
  aid: '611217567968',
  operation: 'TRANSFER',
  type: 'EXPENSE',
  amount: {
    value: 10000000,
    currency: 'UZS',
  },
  epos: {
    terminalId: '14610ES7',
    merchantId: '00439073443295A',
  },
  merchant: {
    name: 'Merchant name',
    mcc: '7372',
    address: 'Tashkent 001',
  },
  card: {
    payer: {
      pan: '986024******2424',
      logo: {
        png: 'open/2024/8/8/096bcb01-1755-4c06-9659-708c71f8b41b.png',
        svg: 'open/2024/8/8/b860e868-a14d-45c6-859a-42b7d1d6fc5b.svg',
      },
      holder: 'ALISHER K.',
      bank: {
        name: { uz: 'HamkorBank', ru: 'HamkorBank', en: 'HamkorBank' },
        logo: 'open/2024/8/8/c692b587-8bff-46e5-b5f4-b577e57d9b88.png',
      },
    },
    receiver: null,
  },
  paymentDate: 1776879413000,
  status: 'SUCCESS',
  process: 'HUMO',
};

export function monitoringPageJson(
  content: unknown[] = [monitoringEntryJson],
  opts: { number?: number; last?: boolean; totalPages?: number; totalElements?: number } = {},
) {
  return {
    content,
    pageable: {
      sort: { empty: true, sorted: false, unsorted: true },
      offset: 0,
      pageNumber: opts.number ?? 0,
      pageSize: 10,
      paged: true,
      unpaged: false,
    },
    last: opts.last ?? false,
    totalPages: opts.totalPages ?? 41,
    totalElements: opts.totalElements ?? 401,
    size: 10,
    number: opts.number ?? 0,
    sort: { empty: true, sorted: false, unsorted: true },
    first: (opts.number ?? 0) === 0,
    numberOfElements: content.length,
    empty: content.length === 0,
  };
}
