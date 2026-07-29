import { describe, expect, it, vi } from 'vitest';
import { ViaValidationError } from '../src/errors';
import type { HttpClient } from '../src/http';
import { ContractsResource } from '../src/resources/contracts';
import { contractJson, pageJson } from './fixtures';

function makeResource(request = vi.fn()) {
  const http = { request } as unknown as HttpClient;
  return { contracts: new ContractsResource(http), request };
}

const CTR = 'ctr_2teup0YZJllr93jyDAHgsdg4waV';

describe('ContractsResource', () => {
  it('create sends POST /create with retryable: false and returns the contract', async () => {
    const { contracts, request } = makeResource(
      vi.fn().mockResolvedValue({ data: contractJson }),
    );
    const opts = { timeoutMs: 1000 };

    const contract = await contracts.create({ tariffId: 'trf_1', cardToken: 'tok' }, opts);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/subscription/contract/create',
        body: { tariffId: 'trf_1', cardToken: 'tok' },
        retryable: false,
      },
      opts,
    );
    expect(contract.id).toBe(CTR);
  });

  it('list sends POST /pageable with defaults and returns the page', async () => {
    const { contracts, request } = makeResource(
      vi.fn().mockResolvedValue({ data: pageJson([contractJson]) }),
    );

    const page = await contracts.list();

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/subscription/contract/pageable',
        body: {
          perPage: 20,
          page: 0,
          sort: { key: 'modifiedDate', direction: 'DESC' },
          search: [],
        },
      },
      undefined,
    );
    expect(page.content).toHaveLength(1);
    expect(page.last).toBe(true);
  });

  it('parses the sandbox contract shape (cards array instead of card object)', async () => {
    const sandboxContract = {
      ...contractJson,
      status: 'INACTIVE',
      card: undefined,
      cards: [
        {
          id: 'crd_37HVuNgCpMmpbspo7s9Tu2AUHvq',
          holder: 'OTANAZAROV OTABEK',
          cardType: 'HUMO',
          pan: '9860 19** **** 9009',
          status: 'ACTIVE',
          isMain: true,
        },
      ],
    };
    delete (sandboxContract as Record<string, unknown>)['card'];
    const { contracts } = makeResource(vi.fn().mockResolvedValue({ data: sandboxContract }));

    const contract = await contracts.info(CTR);

    expect(contract.card).toBeUndefined();
    expect(contract.cards).toHaveLength(1);
    expect(contract.cards?.[0]?.cardType).toBe('HUMO');
    expect(contract.cards?.[0]?.isMain).toBe(true);
  });

  it('list forwards perPage, page, sort and search', async () => {
    const { contracts, request } = makeResource(
      vi.fn().mockResolvedValue({ data: pageJson([]) }),
    );

    await contracts.list({
      perPage: 5,
      page: 3,
      sort: { key: 'modifiedDate', direction: 'DESC' },
      search: [{ key: 'status', operation: '=', value: 'ACTIVE' }],
    });

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/subscription/contract/pageable',
        body: {
          perPage: 5,
          page: 3,
          sort: { key: 'modifiedDate', direction: 'DESC' },
          search: [{ key: 'status', operation: '=', value: 'ACTIVE' }],
        },
      },
      undefined,
    );
  });

  it('listAll iterates through pages until last', async () => {
    const first = { ...contractJson, id: 'ctr_1' };
    const second = { ...contractJson, id: 'ctr_2' };
    const third = { ...contractJson, id: 'ctr_3' };
    const request = vi
      .fn()
      .mockResolvedValueOnce({ data: pageJson([first, second], { number: 0, last: false, totalPages: 2 }) })
      .mockResolvedValueOnce({ data: pageJson([third], { number: 1, last: true, totalPages: 2 }) });
    const { contracts } = makeResource(request);

    const ids: string[] = [];
    for await (const c of contracts.listAll({ perPage: 2 })) {
      ids.push(c.id);
    }

    expect(ids).toEqual(['ctr_1', 'ctr_2', 'ctr_3']);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[0]![0].body.page).toBe(0);
    expect(request.mock.calls[1]![0].body.page).toBe(1);
  });

  it('listAll stops on an empty page', async () => {
    const request = vi.fn().mockResolvedValue({ data: pageJson([], { last: false }) });
    const { contracts } = makeResource(request);

    const items = [];
    for await (const c of contracts.listAll()) items.push(c);

    expect(items).toEqual([]);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('info sends GET /info/{id}', async () => {
    const { contracts, request } = makeResource(
      vi.fn().mockResolvedValue({ data: contractJson }),
    );

    const contract = await contracts.info(CTR);

    expect(request).toHaveBeenCalledWith(
      { method: 'GET', path: `/partner/subscription/contract/info/${CTR}` },
      undefined,
    );
    expect(contract.id).toBe(CTR);
  });

  it('activate sends PATCH /activate/{id}', async () => {
    const { contracts, request } = makeResource(
      vi.fn().mockResolvedValue({ data: contractJson }),
    );

    await contracts.activate(CTR);

    expect(request).toHaveBeenCalledWith(
      { method: 'PATCH', path: `/partner/subscription/contract/activate/${CTR}` },
      undefined,
    );
  });

  it('deactivate sends DELETE /deactivate/{id}', async () => {
    const { contracts, request } = makeResource(
      vi.fn().mockResolvedValue({ data: { ...contractJson, status: 'PAUSE' } }),
    );

    const contract = await contracts.deactivate(CTR);

    expect(request).toHaveBeenCalledWith(
      { method: 'DELETE', path: `/partner/subscription/contract/deactivate/${CTR}` },
      undefined,
    );
    expect(contract.status).toBe('PAUSE');
  });

  it('delete sends DELETE /delete/{id} and resolves void', async () => {
    const { contracts, request } = makeResource(vi.fn().mockResolvedValue({ data: null }));

    await expect(contracts.delete(CTR)).resolves.toBeUndefined();

    expect(request).toHaveBeenCalledWith(
      { method: 'DELETE', path: `/partner/subscription/contract/delete/${CTR}` },
      undefined,
    );
  });

  it('update sends PUT /update/{id} with retryable: false and returns the contract', async () => {
    const { contracts, request } = makeResource(
      vi.fn().mockResolvedValue({ data: contractJson }),
    );
    const opts = { timeoutMs: 1000 };

    const contract = await contracts.update(CTR, { cardToken: 'tok_new' }, opts);

    expect(request).toHaveBeenCalledWith(
      {
        method: 'PUT',
        path: `/partner/subscription/contract/update/${CTR}`,
        body: { cardToken: 'tok_new' },
        retryable: false,
      },
      opts,
    );
    expect(contract.id).toBe(CTR);
  });

  it('update encodeURIComponent-encodes the contractId in the path', async () => {
    const { contracts, request } = makeResource(
      vi.fn().mockResolvedValue({ data: contractJson }),
    );

    await contracts.update('ctr_a b/c', { cardToken: 'tok' });

    expect(request).toHaveBeenCalledWith(
      {
        method: 'PUT',
        path: '/partner/subscription/contract/update/ctr_a%20b%2Fc',
        body: { cardToken: 'tok' },
        retryable: false,
      },
      undefined,
    );
  });

  it('throws ViaValidationError when the response does not match the schema', async () => {
    const { contracts } = makeResource(
      vi.fn().mockResolvedValue({ data: { ...contractJson, price: 'oops' } }),
    );

    await expect(contracts.info(CTR)).rejects.toBeInstanceOf(ViaValidationError);
  });
});
