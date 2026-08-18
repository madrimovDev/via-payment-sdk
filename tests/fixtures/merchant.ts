export const categoryJson = {
  id: 'cat_2S9s6aajdyUhNfxaq67D0xUbtAa',
  name: {
    uz: 'Mobil operatorlar',
    ru: 'Мобильные операторы',
    en: 'Mobile operators',
  },
  position: 0,
  status: 'ACTIVE',
  merchantCount: 5,
  deleted: null,
};

export const merchantJson = {
  id: 'mrt_2XXbsAyNFnE0jMcorLQWSiJEE3W',
  name: {
    uz: 'MobiUz',
    ru: 'MobiUz',
    en: 'MobiUz',
  },
  description: {
    uz: '',
    ru: '',
    en: '',
  },
  image: 'https://api.via.uz/file/hub/v1/file/open/2023/11/1/844c64ec-f23d-4b71-9b2d-e740aca27353.png',
  categoryId: 'cat_2U9VUqzBE7KfyPqtKz658SjiGdg',
  status: {
    value: 'ACTIVE',
    message: {
      uz: '',
      ru: '',
      en: '',
    },
  },
  deleted: false,
  paymentType: 'ACCOUNT',
};

export const merchantDetailsJson = {
  id: 'mrt_2XXbsAyNFnE0jMcorLQWSiJEE3W',
  name: {
    uz: 'MobiUz',
    ru: 'MobiUz',
    en: 'MobiUz',
  },
  description: {
    uz: '',
    ru: '',
    en: '',
  },
  amount: {
    editable: 'INACTIVE',
    min: 50000,
    max: 500000000,
    dinamic: {
      status: 'INACTIVE',
      minKey: '',
      maxKey: '',
      defaultKey: '',
    },
  },
  image: 'https://api.via.uz/file/hub/v1/file/open/2023/11/1/844c64ec-f23d-4b71-9b2d-e740aca27353.png',
  status: {
    value: 'ACTIVE',
    message: {
      uz: '',
      ru: '',
      en: '',
    },
  },
  paymentType: 'ACCOUNT',
  category: {
    id: 'cat_2U9VUqzBE7KfyPqtKz658SjiGdg',
    name: {
      uz: 'Sport',
      ru: 'Спорт',
      en: 'Sport',
    },
    status: 'ACTIVE',
  },
  config: [
    {
      id: 'maf_2nmf59aOdI38xJci2NZ4rCNr52M',
      key: 'phone',
      merchantId: 'mrt_2XXbsAyNFnE0jMcorLQWSiJEE3W',
      parentId: null,
      description: {
        message: {
          uz: '',
          ru: '',
          en: '',
        },
        status: 'INACTIVE',
      },
      placeholder: {
        uz: '00 000 00 00',
        ru: '00 000 00 00',
        en: '00 000 00 00',
      },
      position: 0,
      type: 'PHONE',
      mask: {
        unmask: false,
        value: '## ### ## ##',
        status: 'INACTIVE',
      },
      prefix: {
        options: [
          {
            position: 0,
            type: 'CUSTOM',
            value: '+998',
          },
        ],
        status: 'INACTIVE',
      },
      validation: {
        pattern: '',
        startWith: null,
        required: true,
        min: 9,
        max: 9,
        status: 'INACTIVE',
      },
      primary: true,
      optionCount: 0,
      label: {
        uz: 'Telefon raqami',
        ru: 'Номер телефона',
        en: 'Phone number',
      },
    },
  ],
};

export const fieldOptionJson = {
  id: 'mao_2nEe4YTWi3u2msHGscV8SVgqb60',
  type: 'CUSTOM',
  fieldId: 'maf_2nEdqIpdXe1P7lTObavAO2qX3a3',
  merchantId: '',
  parentId: 'mao_2nEdYZgQ7UmrOtIN5IZzPKGVYIB',
  value: '12',
  position: 2,
  status: 'ACTIVE',
  label: {
    uz: 'Яшнабадский район',
    ru: 'Яшнабадский район',
    en: 'Яшнабадский район',
  },
};

export const accountInfoJson = {
  fields: [
    {
      key: 'balance',
      type: 'NUMBER',
      label: {
        uz: 'Balans',
        ru: 'Баланс',
        en: 'Balance',
      },
      cleanValue: '100000',
      value: {
        uz: "100 000 so'm",
        ru: '100 000 сум',
        en: '100 000 sum',
      },
      position: 1,
    },
    {
      key: 'name',
      type: 'TEXT',
      label: {
        uz: 'FIO',
        ru: 'ФИО',
        en: 'Full name',
      },
      cleanValue: 'John Doe',
      value: {
        uz: 'John Doe',
        ru: 'John Doe',
        en: 'John Doe',
      },
      position: 2,
    },
  ],
};

/**
 * `api.viasandbox.uz` dan 2026-08-18 da olingan HAQIQIY javob.
 *
 * Hujjatlashtirilgan (prod) javobdan farqi: `config` YO'Q, uning o'rniga `fields`
 * keladi, va qo'shimcha `commission` obyekti bor. Regression fixture — schema
 * ikkala shaklni ham qabul qilishi kerak.
 */
export const merchantDetailsSandboxJson = {
  id: 'mrt_37BZYcyJPoBWmIL5oumAiHYj4z1',
  name: { uz: 'Ameen Group', ru: 'Ameen Group', en: 'Ameen Group' },
  description: { uz: '', ru: '', en: '' },
  amount: {
    editable: 'INACTIVE',
    min: 100,
    max: 1000000,
    dinamic: { status: 'INACTIVE', minKey: '', maxKey: '', defaultKey: '' },
  },
  image: 'https://api.viasandbox.uz/file/hub/v1/file/',
  status: { value: 'ACTIVE', message: { uz: '', ru: '', en: '' } },
  paymentType: 'SIMPLE',
  category: {
    id: 'cat_2Tn71jDNXfzQvcekkVuGw8ofeZA',
    name: { uz: 'Onlayn xizmatlar', ru: 'Онлайн сервисы', en: 'Online services' },
    status: 'ACTIVE',
  },
  fields: [],
  commission: { type: 'PERCENT', value: 1.0, calculation: 'STATIC' },
};
