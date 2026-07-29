// Collection namunalari: docs/via-postman-collection.json -> "Card" papkasi.

export const cardInfoJson = {
  pan: '5614684090151111',
  cardHolder: 'JOHN DOE',
  bankName: 'Universal Bank',
  bankCode: 'Universal',
  token: '5QY5JKX2USKEHT4PXLXUVQMZGSXRGB3O',
  processing: 'UZCARD',
  transferMinAmount: 1000,
  transferMaxAmount: 100000000,
  limit: {
    count: 10000,
    amount: 1000000,
  },
};

export const cardCheckPinJson = {
  belongs: false,
};

export const cardRegisterJson = {
  verifyId: '34431eb766424ace9234bf0d35c86bdb',
  phoneMask: '99897*****86',
};

export const registeredCardJson = {
  first6: '561468',
  last4: '1111',
  expMonth: '04',
  expYear: '26',
  bin: '56146840',
  cardHolder: 'JOHN DOE',
  bankName: 'Universal Bank',
  bankCode: 'Universal',
  token: 'ZYD32OCM93RW2MSLE2FSH3PGH1BTEMOA',
  hashPan: 'e87bbfd7146b7a1d3187b5734778a38446f1385c',
  processing: 'UZCARD',
  type: 'PRIVATE',
};

export const cardResendRegisterJson = {
  verifyId: '34431eb766424ace9234bf0d35c86bdb',
  phone: '99897*****86',
};

export const cardListJson = [
  {
    first6: '561468',
    last4: '1111',
    expMonth: '04',
    expYear: '26',
    bin: '56146840',
    cardHolder: 'JOHN DOE',
    bankName: 'Universal Bank',
    bankCode: 'Universal',
    token: 'ZYD32OCM93RW2MSLE2FSH3PGH1BTEMOA',
    hashPan: null,
    processing: 'UZCARD',
    type: 'PRIVATE',
  },
];

export const cardByPhoneJson = [
  {
    pan: '986018******6096',
    holder: 'MA*** KA***',
    token: 'KDTLCA4ODSHTEAWLDROMXOKCJXOZXYVG',
    process: {
      process: 'HUMO',
      name: 'Humo',
      image: {
        png: 'open/2024/8/8/096bcb01-1755-4c06-9659-708c71f8b41b.png',
        svg: 'open/2024/8/8/b860e868-a14d-45c6-859a-42b7d1d6fc5b.svg',
      },
    },
  },
  {
    pan: '561468******5789',
    holder: 'MA*** KA***',
    token: 'NER6UAAVUFGM6LDCWOT5FH2EKOQSCBM4',
    process: {
      process: 'UZCARD',
      name: 'MIR',
      image: {
        png: 'open/2024/8/8/e4a1475c-db89-4ad0-9944-d1b8d0d70bea.png',
        svg: 'open/2024/8/8/1dda022c-9187-4161-a9ea-4ef00c4be365.svg',
      },
    },
  },
];

export const cardInfoByTokenJson = {
  first6: '561468',
  last4: '1111',
  expMonth: '04',
  expYear: '26',
  bin: '56146840',
  cardHolder: 'JOHN DOE',
  bankName: 'Universal Bank',
  bankCode: 'Universal',
  token: 'ZYD32OCM93RW2MSLE2FSH3PGH1BTEMOA',
  hashPan: null,
  processing: 'UZCARD',
  type: 'PRIVATE',
  phone: '998970000000',
  sms: true,
  balance: 1234,
  status: 'ACTIVE',
};

export const cardPayJson = {
  verifyId: 'trx_3D1zoXAimGtTs4NHGEmldiv1UU',
  phone: '99899*****00',
};

export const payTransactionJson = {
  transactionId: 'trx_3D1zoXAimGtTs4NHGEmlmOiv1UU',
  payedAt: 1777464602105,
  amount: 101,
  status: 'SUCCESS',
  aggregatorTransactionId: null,
  aggregatorTransactionRef: null,
};
