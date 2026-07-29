import { describe, expect, it, vi } from 'vitest';
import { ViaValidationError } from '../src/errors';
import type { HttpClient } from '../src/http';
import { MonitoringResource } from '../src/resources/monitoring';
import { monitoringEntryJson, monitoringPageJson } from './fixtures/monitoring';

function makeResource(request = vi.fn()) {
  const http = { request } as unknown as HttpClient;
  return { monitoring: new MonitoringResource(http), request };
}

describe('MonitoringResource', () => {
  it('history sends POST /pageable with defaults and returns the parsed page', async () => {
    const { monitoring, request } = makeResource(
      vi.fn().mockResolvedValue({ data: monitoringPageJson() }),
    );

    const page = await monitoring.history();

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/monitoring/history/pageable',
        body: { perPage: 20, page: 0, search: [] },
      },
      undefined,
    );
    expect(page.content).toHaveLength(1);
    expect(page.content[0]?.id).toBe(monitoringEntryJson.id);
    expect(page.totalPages).toBe(41);
  });

  it('parses the sandbox page shape (pageable: "INSTANCE", sort: [])', async () => {
    const sandboxPage = {
      content: [],
      pageable: 'INSTANCE',
      last: true,
      totalPages: 1,
      totalElements: 0,
      size: 0,
      number: 0,
      sort: [],
      first: true,
      numberOfElements: 0,
      empty: true,
    };
    const { monitoring } = makeResource(vi.fn().mockResolvedValue({ data: sandboxPage }));

    const page = await monitoring.history();

    expect(page.content).toEqual([]);
    expect(page.empty).toBe(true);
    expect(page.last).toBe(true);
  });

  it('history forwards perPage, page, lowercase sort direction, and numeric search value', async () => {
    const { monitoring, request } = makeResource(
      vi.fn().mockResolvedValue({ data: monitoringPageJson([]) }),
    );
    const opts = { timeoutMs: 1000 };

    await monitoring.history(
      {
        perPage: 10,
        page: 0,
        sort: { name: 'paymentDate', direction: 'desc' },
        search: [
          { key: 'contractId', operation: '=', value: 'ctr_38CgJlIJnPwbaMW6yK0tOBlbEcg' },
          { key: 'paymentDate', operation: '>=', value: 1768460368000 },
        ],
      },
      opts,
    );

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/monitoring/history/pageable',
        body: {
          perPage: 10,
          page: 0,
          sort: { name: 'paymentDate', direction: 'desc' },
          search: [
            { key: 'contractId', operation: '=', value: 'ctr_38CgJlIJnPwbaMW6yK0tOBlbEcg' },
            { key: 'paymentDate', operation: '>=', value: 1768460368000 },
          ],
        },
      },
      opts,
    );
  });

  it('history allows a null search value', async () => {
    const { monitoring, request } = makeResource(
      vi.fn().mockResolvedValue({ data: monitoringPageJson([]) }),
    );

    await monitoring.history({ search: [{ key: 'status', operation: '=', value: null }] });

    expect(request).toHaveBeenCalledWith(
      {
        method: 'POST',
        path: '/partner/monitoring/history/pageable',
        body: { perPage: 20, page: 0, search: [{ key: 'status', operation: '=', value: null }] },
      },
      undefined,
    );
  });

  it('parses card.receiver as null when the entry is not a TRANSFER receiver', async () => {
    const { monitoring } = makeResource(
      vi.fn().mockResolvedValue({ data: monitoringPageJson() }),
    );

    const page = await monitoring.history();

    expect(page.content[0]?.card.receiver).toBeNull();
    expect(page.content[0]?.card.payer.holder).toBe('ALISHER K.');
  });

  it('throws ViaValidationError when the response does not match the schema', async () => {
    const { monitoring } = makeResource(
      vi.fn().mockResolvedValue({
        data: monitoringPageJson([{ ...monitoringEntryJson, paymentDate: 'oops' }]),
      }),
    );

    await expect(monitoring.history()).rejects.toBeInstanceOf(ViaValidationError);
  });
});
