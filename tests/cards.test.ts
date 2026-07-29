import { describe, expect, it, vi } from 'vitest';
import { ViaValidationError } from '../src/errors';
import type { HttpClient } from '../src/http';
import { CardsResource } from '../src/resources/cards';
import {
  cardByPhoneJson,
  cardCheckPinJson,
  cardInfoByTokenJson,
  cardInfoJson,
  cardListJson,
  cardPayJson,
  cardRegisterJson,
  cardResendRegisterJson,
  payTransactionJson,
  registeredCardJson,
} from './fixtures/card';

function makeResource(request = vi.fn()) {
  const http = { request } as unknown as HttpClient;
  return { cards: new CardsResource(http), request };
}

describe('CardsResource', () => {
  it('info sends POST /info and parses the {data} envelope', async () => {
    const { cards, request } = makeResource(vi.fn().mockResolvedValue({ data: cardInfoJson }));
    const opts = { timeoutMs: 1000 };

    const info = await cards.info({ pan: '5614684090151111' }, opts);

    expect(request).toHaveBeenCalledWith(
      { method: 'POST', path: '/partner/card/info', body: { pan: '5614684090151111' } },
      opts,
    );
    expect(info.pan).toBe('5614684090151111');
    expect(info.token).toBe('5QY5JKX2USKEHT4PXLXUVQMZGSXRGB3O');
    expect(info.limit).toEqual({ count: 10000, amount: 1000000 });
  });

  it('info does not set retryable (default retry policy applies)', async () => {
    const { cards, request } = makeResource(vi.fn().mockResolvedValue({ data: cardInfoJson }));

    await cards.info({ pan: '5614684090151111' });

    expect(request.mock.calls[0]![0].retryable).toBeUndefined();
  });

  it('checkPin sends POST /check/pin and parses the raw body', async () => {
    const { cards, request } = makeResource(vi.fn().mockResolvedValue(cardCheckPinJson));
    const params = { pan: '5614684090151111', pin: '12345678901234' };

    const result = await cards.checkPin(params);

    expect(request).toHaveBeenCalledWith(
      { method: 'POST', path: '/partner/card/check/pin', body: params },
      undefined,
    );
    expect(result).toEqual({ belongs: false });
  });

  it('register sends POST /register with retryable: false', async () => {
    const { cards, request } = makeResource(vi.fn().mockResolvedValue(cardRegisterJson));
    const params = { pan: '5614684090151111', expMonth: '04', expYear: '26', phone: '998970000000' };

    const result = await cards.register(params);

    expect(request).toHaveBeenCalledWith(
      { method: 'POST', path: '/partner/card/register', body: params, retryable: false },
      undefined,
    );
    expect(result).toEqual({
      verifyId: '34431eb766424ace9234bf0d35c86bdb',
      phoneMask: '99897*****86',
    });
  });

  it('verifyRegister sends POST /register/verify with retryable: false and returns RegisteredCard', async () => {
    const { cards, request } = makeResource(vi.fn().mockResolvedValue(registeredCardJson));
    const params = { verifyId: 'v1', verifyCode: '123321' };

    const card = await cards.verifyRegister(params);

    expect(request).toHaveBeenCalledWith(
      { method: 'POST', path: '/partner/card/register/verify', body: params, retryable: false },
      undefined,
    );
    expect(card.token).toBe('ZYD32OCM93RW2MSLE2FSH3PGH1BTEMOA');
    expect(card.type).toBe('PRIVATE');
  });

  it('resendRegister sends POST /register/resend with retryable: false', async () => {
    const { cards, request } = makeResource(vi.fn().mockResolvedValue(cardResendRegisterJson));
    const params = { verifyId: '34431eb766424ace9234bf0d35c86bdb' };

    const result = await cards.resendRegister(params);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/card/register/resend',
        body: params,
        retryable: false,
      },
      undefined,
    );
    expect(result.phone).toBe('99897*****86');
  });

  it('list sends POST /list and parses an array of RegisteredCard', async () => {
    const { cards, request } = makeResource(vi.fn().mockResolvedValue(cardListJson));
    const params = { tokens: ['ZYD32OCM93RW2MSLE2FSH3PGH1BTEMOA'] };

    const cardsList = await cards.list(params);

    expect(request).toHaveBeenCalledWith(
      { method: 'POST', path: '/partner/card/list', body: params },
      undefined,
    );
    expect(cardsList).toHaveLength(1);
    expect(cardsList[0]!.hashPan).toBeNull();
  });

  it('listByPhone sends POST /list-by-phone and parses the {data} envelope array', async () => {
    const { cards, request } = makeResource(vi.fn().mockResolvedValue({ data: cardByPhoneJson }));
    const params = { phone: '998977000000' };

    const list = await cards.listByPhone(params);

    expect(request).toHaveBeenCalledWith(
      { method: 'POST', path: '/partner/card/list-by-phone', body: params },
      undefined,
    );
    expect(list).toHaveLength(2);
    expect(list[0]!.process.process).toBe('HUMO');
    expect(list[0]!.process.image.png).toContain('.png');
  });

  it('infoByToken sends POST /info-by-token and parses the raw extended card info', async () => {
    const { cards, request } = makeResource(vi.fn().mockResolvedValue(cardInfoByTokenJson));
    const params = { token: 'ZYD32OCM93RW2MSLE2FSH3PGH1BTEMOA' };

    const info = await cards.infoByToken(params);

    expect(request).toHaveBeenCalledWith(
      { method: 'POST', path: '/partner/card/info-by-token', body: params },
      undefined,
    );
    expect(info.balance).toBe(1234);
    expect(info.status).toBe('ACTIVE');
    expect(info.sms).toBe(true);
  });

  it('pay sends POST /partner/merchant/card/pay with retryable: false', async () => {
    const { cards, request } = makeResource(vi.fn().mockResolvedValue(cardPayJson));
    const params = {
      amount: 100,
      currency: 'UZS',
      merchantId: 'mrt_1',
      externalId: '5e09f361-69ee-4494-a3c4-91a853a160d6',
      note: 'test',
      cardToken: 'PSFM5WBS5EJJ14I1324XGXPXB2A3XZW2D',
      accounts: { phone: '970000000' },
    };

    const result = await cards.pay(params);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/merchant/card/pay',
        body: params,
        retryable: false,
      },
      undefined,
    );
    expect(result.verifyId).toBe('trx_3D1zoXAimGtTs4NHGEmldiv1UU');
  });

  it('verifyPay sends POST /partner/merchant/card/pay/verify with retryable: false', async () => {
    const { cards, request } = makeResource(vi.fn().mockResolvedValue(payTransactionJson));
    const params = { verifyId: 'trx_3D1zoXAimGtTs4NHGEmlmOiv1UU', verifyCode: '818187' };

    const tx = await cards.verifyPay(params);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/merchant/card/pay/verify',
        body: params,
        retryable: false,
      },
      undefined,
    );
    expect(tx.status).toBe('SUCCESS');
    expect(tx.aggregatorTransactionId).toBeNull();
  });

  it('throws ViaValidationError when the response does not match the schema', async () => {
    const { cards } = makeResource(
      vi.fn().mockResolvedValue({ data: { ...cardInfoJson, transferMinAmount: 'oops' } }),
    );

    await expect(cards.info({ pan: '5614684090151111' })).rejects.toBeInstanceOf(
      ViaValidationError,
    );
  });

  it('list strips unknown fields not present in the collection sample (full z.object, strip mode)', async () => {
    // Every Card endpoint has a full response sample in the collection, so registeredCardSchema
    // is a complete z.object rather than a looseObject: an unexpected extra API field should not
    // fail validation, it is silently stripped.
    const { cards } = makeResource(
      vi.fn().mockResolvedValue([{ ...registeredCardJson, unexpectedField: 'x' }]),
    );

    const result = await cards.list({ tokens: ['t'] });

    expect(result[0]).not.toHaveProperty('unexpectedField');
  });
});
