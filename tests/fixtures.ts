export const contractJson = {
  id: 'ctr_2teup0YZJllr93jyDAHgsdg4waV',
  contractDate: 1740725039478,
  nextPayDate: 1740769200000,
  status: 'ACTIVE',
  price: 100,
  deactivateDate: null,
  tryPaymentCount: 0,
  createdDate: 1740992117187,
  modifiedDate: 1740992120690,
  merchant: {
    name: { uz: 'Merchant', ru: 'Мерчант', en: 'Merchant' },
    logo: 'open/2024/10/16/69fa4c2d-241b-4f31-bba5-5c34df228901.png',
  },
  tariff: {
    id: 'trf_2rOEEysUxdzKr7WUD05pFhGBUST',
    title: { uz: 'Tarif', ru: 'Тариф', en: 'Tariff' },
    tryCount: 5,
    amount: 100,
    period: 'DAILY',
    trialDays: 0,
  },
  card: {
    id: 'crd_2tne9tYeASWM1mUO33t1dE2wwI0',
    holder: 'ALISHER K.',
    type: 'HUMO',
    pan: '4067 07** **** 4156',
    status: 'ACTIVE',
  },
};

export function pageJson(
  content: unknown[],
  opts: { number?: number; last?: boolean; totalPages?: number; totalElements?: number } = {},
) {
  return {
    content,
    totalElements: opts.totalElements ?? content.length,
    totalPages: opts.totalPages ?? 1,
    size: 20,
    number: opts.number ?? 0,
    first: (opts.number ?? 0) === 0,
    last: opts.last ?? true,
    numberOfElements: content.length,
    empty: content.length === 0,
  };
}

export const apiErrorJson = {
  status: { code: '1234', message: 'Ошибка при выполнении запроса' },
  error: {
    path: 'URL Path',
    message: {
      uz: 'Error message in Uzbek',
      ru: 'Error message in Russian',
      en: 'Error message in English',
    },
  },
};
