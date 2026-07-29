import { describe, expect, it, vi } from 'vitest';
import { ViaValidationError } from '../src/errors';
import type { HttpClient } from '../src/http';
import { CashbackResource } from '../src/resources/cashback';
import { cashbackCardJson, cashbackPageJson, cashbackTransactionJson } from './fixtures/cashback';

function makeResource(request = vi.fn()) {
  const http = { request } as unknown as HttpClient;
  return { cashback: new CashbackResource(http), request };
}

const TOKEN = 'LXVQZ3ESJTZNFIEWBUA4BYHSOBIA6UTL';

describe('CashbackResource', () => {
  it('createCard sends POST /partner/cashback/card with retryable: false and returns the card', async () => {
    const { cashback, request } = makeResource(
      vi.fn().mockResolvedValue({ data: cashbackCardJson }),
    );
    const opts = { timeoutMs: 1000 };
    const params = {
      identifier: '39cac227-0834-4005-b2d5-e0101d175fe5',
      name: 'John Doe',
      phone: '998977000000',
    };

    const card = await cashback.createCard(params, opts);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/cashback/card',
        body: params,
        retryable: false,
      },
      opts,
    );
    expect(card.token).toBe(TOKEN);
    expect(card.status).toBe('ACTIVE');
  });

  it('card sends GET /partner/cashback/card/{token} without retryable flag and returns the card', async () => {
    const { cashback, request } = makeResource(
      vi.fn().mockResolvedValue({ data: cashbackCardJson }),
    );

    const card = await cashback.card(TOKEN);

    expect(request).toHaveBeenCalledWith(
      { method: 'GET', path: `/partner/cashback/card/${TOKEN}` },
      undefined,
    );
    expect(card.identifier).toBe('8edb604f-f98a-430a-bbdc-001ac4d8befe');
  });

  it('card encodeURIComponent-encodes the token in the path', async () => {
    const { cashback, request } = makeResource(
      vi.fn().mockResolvedValue({ data: cashbackCardJson }),
    );

    await cashback.card('tok a b/c');

    expect(request).toHaveBeenCalledWith(
      { method: 'GET', path: '/partner/cashback/card/tok%20a%20b%2Fc' },
      undefined,
    );
  });

  it('list sends POST /cashback/api/v1/partner/card/pageable with defaults and returns the page', async () => {
    const secondTransaction = { ...cashbackTransactionJson, id: 'ctx_2ok7c7jnTsFkIvCJ9qsAH1EboZK', note: null };
    const { cashback, request } = makeResource(
      vi.fn().mockResolvedValue({
        data: cashbackPageJson([cashbackTransactionJson, secondTransaction]),
      }),
    );

    const page = await cashback.list();

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/cashback/api/v1/partner/card/pageable',
        body: { perPage: 20, page: 0, search: [] },
      },
      undefined,
    );
    expect(page.content).toHaveLength(2);
    expect(page.content[0]!.id).toBe('ctx_2ok8PkqT8jdSa8lE25FZDCIsq9z');
    expect(page.content[1]!.note).toBeNull();
    expect(page.meta).toEqual({
      currentPage: 1,
      perPage: 30,
      totalPages: 1,
      totalItems: 2,
    });
  });

  it('list forwards perPage, page, sort and search', async () => {
    const { cashback, request } = makeResource(
      vi.fn().mockResolvedValue({ data: cashbackPageJson([]) }),
    );

    await cashback.list({
      perPage: 5,
      page: 3,
      sort: { key: 'modifiedDate', direction: 'DESC' },
      search: [{ key: 'type', operation: '=', value: 'EXPENSE' }],
    });

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/cashback/api/v1/partner/card/pageable',
        body: {
          perPage: 5,
          page: 3,
          sort: { key: 'modifiedDate', direction: 'DESC' },
          search: [{ key: 'type', operation: '=', value: 'EXPENSE' }],
        },
      },
      undefined,
    );
  });

  it('list parses the {content, meta} envelope shape (not a Spring Page)', async () => {
    const { cashback } = makeResource(
      vi.fn().mockResolvedValue({
        data: cashbackPageJson([cashbackTransactionJson], {
          currentPage: 2,
          perPage: 10,
          totalPages: 5,
          totalItems: 42,
        }),
      }),
    );

    const page = await cashback.list({ page: 1, perPage: 10 });

    expect(page.meta.currentPage).toBe(2);
    expect(page.meta.totalItems).toBe(42);
    expect((page as unknown as { last?: unknown }).last).toBeUndefined();
  });

  it('accepts a card registered without name/phone (both null, as documented as optional)', async () => {
    const { cashback } = makeResource(
      vi.fn().mockResolvedValue({ data: { ...cashbackCardJson, name: null, phone: null } }),
    );

    const card = await cashback.card(TOKEN);

    expect(card.name).toBeNull();
    expect(card.phone).toBeNull();
    expect(card.identifier).toBe('8edb604f-f98a-430a-bbdc-001ac4d8befe');
  });

  it('accepts a card response with name/phone entirely absent', async () => {
    const { name: _name, phone: _phone, ...withoutNamePhone } = cashbackCardJson;
    const { cashback } = makeResource(
      vi.fn().mockResolvedValue({ data: withoutNamePhone }),
    );

    const card = await cashback.card(TOKEN);

    expect(card.name).toBeUndefined();
    expect(card.phone).toBeUndefined();
  });

  it('throws ViaValidationError when a card response does not match the schema', async () => {
    const { cashback } = makeResource(
      vi.fn().mockResolvedValue({ data: { ...cashbackCardJson, balance: 'oops' } }),
    );

    await expect(cashback.card(TOKEN)).rejects.toBeInstanceOf(ViaValidationError);
  });

  it('throws ViaValidationError when the list response does not match the schema', async () => {
    const { cashback } = makeResource(
      vi.fn().mockResolvedValue({ data: { content: [{ id: 'ctx_1' }], meta: {} } }),
    );

    await expect(cashback.list()).rejects.toBeInstanceOf(ViaValidationError);
  });
});
