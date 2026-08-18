import { describe, expect, it, vi } from 'vitest';
import { ViaValidationError } from '../src/errors';
import type { HttpClient } from '../src/http';
import { MerchantsResource } from '../src/resources/merchants';
import {
  accountInfoJson,
  categoryJson,
  fieldOptionJson,
  merchantDetailsJson,
  merchantDetailsSandboxJson,
  merchantJson,
} from './fixtures/merchant';

function makeResource(request = vi.fn()) {
  const http = { request } as unknown as HttpClient;
  return { merchants: new MerchantsResource(http), request };
}

const MRT = 'mrt_2XXbsAyNFnE0jMcorLQWSiJEE3W';

describe('MerchantsResource', () => {
  describe('categories', () => {
    it('sends POST /partner/category with default lastModifiedDate: 0', async () => {
      const { merchants, request } = makeResource(
        vi.fn().mockResolvedValue({ data: [categoryJson] }),
      );

      const categories = await merchants.categories();

      expect(request).toHaveBeenCalledWith(
        {
          method: 'POST',
          path: '/partner/category',
          body: { lastModifiedDate: 0 },
        },
        undefined,
      );
      expect(categories).toHaveLength(1);
      expect(categories[0]!.id).toBe(categoryJson.id);
      expect(categories[0]!.deleted).toBeNull();
    });

    it('forwards an explicit lastModifiedDate and opts', async () => {
      const { merchants, request } = makeResource(
        vi.fn().mockResolvedValue({ data: [categoryJson] }),
      );
      const opts = { timeoutMs: 1000 };

      await merchants.categories({ lastModifiedDate: 1740725039478 }, opts);

      expect(request).toHaveBeenCalledWith(
        {
          method: 'POST',
          path: '/partner/category',
          body: { lastModifiedDate: 1740725039478 },
        },
        opts,
      );
    });
  });

  describe('list', () => {
    it('sends POST /partner/merchant with default lastModifiedDate: 0 and no categoryId', async () => {
      const { merchants, request } = makeResource(
        vi.fn().mockResolvedValue({ data: [merchantJson] }),
      );

      const merchantList = await merchants.list();

      expect(request).toHaveBeenCalledWith(
        {
          method: 'POST',
          path: '/partner/merchant',
          body: { lastModifiedDate: 0 },
        },
        undefined,
      );
      expect(merchantList).toHaveLength(1);
      expect(merchantList[0]!.id).toBe(merchantJson.id);
      expect(merchantList[0]!.status.value).toBe('ACTIVE');
    });

    it('forwards categoryId when provided', async () => {
      const { merchants, request } = makeResource(
        vi.fn().mockResolvedValue({ data: [merchantJson] }),
      );

      await merchants.list({ categoryId: 'cat_2U9VUqzBE7KfyPqtKz658SjiGdg' });

      expect(request).toHaveBeenCalledWith(
        {
          method: 'POST',
          path: '/partner/merchant',
          body: { lastModifiedDate: 0, categoryId: 'cat_2U9VUqzBE7KfyPqtKz658SjiGdg' },
        },
        undefined,
      );
    });
  });

  describe('info', () => {
    it('sends GET /partner/merchant/{merchantId} and returns merchant details', async () => {
      const { merchants, request } = makeResource(
        vi.fn().mockResolvedValue({ data: merchantDetailsJson }),
      );

      const details = await merchants.info(MRT);

      expect(request).toHaveBeenCalledWith(
        { method: 'GET', path: `/partner/merchant/${MRT}` },
        undefined,
      );
      expect(details.id).toBe(MRT);
      expect(details.config[0]!.key).toBe('phone');
      expect(details.category?.status).toBe('ACTIVE');
    });

    it('parses the sandbox shape: `fields` instead of `config`, plus `commission`', async () => {
      const { merchants } = makeResource(
        vi.fn().mockResolvedValue({ data: merchantDetailsSandboxJson }),
      );

      const details = await merchants.info('mrt_37BZYcyJPoBWmIL5oumAiHYj4z1');

      expect(details.config).toEqual([]);
      expect(details.commission).toEqual({
        type: 'PERCENT',
        value: 1,
        calculation: 'STATIC',
      });
    });

    it('encodeURIComponent-encodes the merchantId in the path', async () => {
      const { merchants, request } = makeResource(
        vi.fn().mockResolvedValue({ data: merchantDetailsJson }),
      );

      await merchants.info('mrt_a b/c');

      expect(request).toHaveBeenCalledWith(
        { method: 'GET', path: '/partner/merchant/mrt_a%20b%2Fc' },
        undefined,
      );
    });
  });

  describe('fieldOptions', () => {
    it('sends POST /partner/merchant/field/options with fieldId only', async () => {
      const { merchants, request } = makeResource(
        vi.fn().mockResolvedValue({ data: [fieldOptionJson] }),
      );

      const options = await merchants.fieldOptions({ fieldId: 'maf_2nEdqIpdXe1P7lTObavAO2qX3a3' });

      expect(request).toHaveBeenCalledWith(
        {
          method: 'POST',
          path: '/partner/merchant/field/options',
          body: { fieldId: 'maf_2nEdqIpdXe1P7lTObavAO2qX3a3' },
        },
        undefined,
      );
      expect(options).toHaveLength(1);
      expect(options[0]!.value).toBe('12');
    });

    it('forwards parentId when provided', async () => {
      const { merchants, request } = makeResource(
        vi.fn().mockResolvedValue({ data: [fieldOptionJson] }),
      );

      await merchants.fieldOptions({
        fieldId: 'maf_2nEdqIpdXe1P7lTObavAO2qX3a3',
        parentId: 'mao_2nEdYZgQ7UmrOtIN5IZzPKGVYIB',
      });

      expect(request).toHaveBeenCalledWith(
        {
          method: 'POST',
          path: '/partner/merchant/field/options',
          body: {
            fieldId: 'maf_2nEdqIpdXe1P7lTObavAO2qX3a3',
            parentId: 'mao_2nEdYZgQ7UmrOtIN5IZzPKGVYIB',
          },
        },
        undefined,
      );
    });
  });

  describe('accountInfo', () => {
    it('sends POST /partner/merchant/account-info and returns fields', async () => {
      const { merchants, request } = makeResource(
        vi.fn().mockResolvedValue({ data: accountInfoJson }),
      );
      const opts = { timeoutMs: 1000 };

      const info = await merchants.accountInfo(
        { merchantId: MRT, accounts: { phone: '970000000' } },
        opts,
      );

      expect(request).toHaveBeenCalledWith(
        {
          method: 'POST',
          path: '/partner/merchant/account-info',
          body: { merchantId: MRT, accounts: { phone: '970000000' } },
        },
        opts,
      );
      expect(info.fields).toHaveLength(2);
      expect(info.fields[0]!.cleanValue).toBe('100000');
    });
  });

  it('throws ViaValidationError when the response does not match the schema', async () => {
    const { merchants } = makeResource(
      vi.fn().mockResolvedValue({ data: [{ ...categoryJson, position: 'oops' }] }),
    );

    await expect(merchants.categories()).rejects.toBeInstanceOf(ViaValidationError);
  });

  it('strips unknown fields from a category response (strict object)', async () => {
    const { merchants } = makeResource(
      vi.fn().mockResolvedValue({ data: [{ ...categoryJson, extra: 'unexpected' }] }),
    );

    const categories = await merchants.categories();

    expect(categories[0]).not.toHaveProperty('extra');
  });
});
