// Collection namunalari: docs/via-postman-collection.json -> "Hold" papkasi.

export const holdCreateJson = {
  transactionId: 'trx_37HYnia8MrxFJlJKRmZ2N82lAjK',
  note: 'HOLD - TEST - NOTE',
  processingTransactionId: '027480722309',
  merchantId: '--your-merchant-id--',
  status: 'HOLD',
  amount: 100,
  fee: 0,
  feePercent: 0,
  createdAt: 1766561632296,
  payedAt: null,
  currency: 'UZS',
  epos: {
    terminalId: '97010322',
    merchantId: '903100000032085',
  },
};

export const holdConfirmJson = {
  transactionId: 'trx_37HYnia8MrxFJlJKRmZ2N82lAjK',
  note: 'HOLD - TEST - NOTE',
  processingTransactionId: '027480722309',
  merchantId: '--your-merchant-id--',
  status: 'SUCCESS',
  amount: 100,
  fee: 0,
  feePercent: 0,
  createdAt: 1766561632296,
  payedAt: 1766561654881,
  currency: 'UZS',
  epos: {
    terminalId: '97010322',
    merchantId: '903100000032085',
  },
  aggregatorTransactionId: '8852145347',
  aggregatorTransactionRef: 'BBF358ASE25135BI1234',
};

export const holdCancelJson = {
  transactionId: 'trx_37HYnia8MrxFJlJKRmZ2N82lAjK',
  note: 'HOLD - TEST - NOTE',
  processingTransactionId: '027480722309',
  merchantId: '--your-merchant-id--',
  status: 'REJECT',
  amount: 100,
  fee: 0,
  feePercent: 0,
  createdAt: 1766561632296,
  payedAt: 1766561654881,
  currency: 'UZS',
  epos: {
    terminalId: '97010322',
    merchantId: '903100000032085',
  },
};
