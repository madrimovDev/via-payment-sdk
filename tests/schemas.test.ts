import { describe, expect, it } from 'vitest';
import { ViaValidationError } from '../src/errors';
import { contractSchema, pageSchema, parseData } from '../src/schemas';
import { parseBody } from '../src/schemas/common';
import { contractJson, pageJson } from './fixtures';

describe('schemas', () => {
  it('parses a documented contract payload', () => {
    const contract = parseData(contractSchema, { data: contractJson });
    expect(contract.id).toBe('ctr_2teup0YZJllr93jyDAHgsdg4waV');
    expect(contract.status).toBe('ACTIVE');
    expect(contract.deactivateDate).toBeNull();
    expect(contract.merchant.name.ru).toBe('Мерчант');
    expect(contract.tariff.period).toBe('DAILY');
    expect(contract.tariff.amount).toBe(100);
    expect(contract.card?.pan).toBe('4067 07** **** 4156');
  });

  it('accepts merchant.id when present and unknown statuses', () => {
    const withExtras = {
      ...contractJson,
      status: 'SOME_FUTURE_STATUS',
      merchant: { ...contractJson.merchant, id: 'mrt_2mVY1FwDP5u5Bd6v9YyRDcMW30W' },
    };
    const contract = parseData(contractSchema, { data: withExtras });
    expect(contract.status).toBe('SOME_FUTURE_STATUS');
    expect(contract.merchant.id).toBe('mrt_2mVY1FwDP5u5Bd6v9YyRDcMW30W');
  });

  it('strips unknown extra fields instead of failing', () => {
    const contract = parseData(contractSchema, { data: { ...contractJson, someNewField: 42 } });
    expect((contract as Record<string, unknown>)['someNewField']).toBeUndefined();
  });

  it('parses a pageable response', () => {
    const page = parseData(pageSchema(contractSchema), { data: pageJson([contractJson]) });
    expect(page.content).toHaveLength(1);
    expect(page.last).toBe(true);
    expect(page.totalElements).toBe(1);
  });

  it('throws ViaValidationError on malformed payload', () => {
    const broken = { ...contractJson, price: 'not-a-number' };
    expect(() => parseData(contractSchema, { data: broken })).toThrow(ViaValidationError);
  });

  it('throws ViaValidationError when data envelope is missing', () => {
    expect(() => parseData(contractSchema, contractJson)).toThrow(ViaValidationError);
  });

  it('parseBody parses an envelope-free contract payload', () => {
    const contract = parseBody(contractSchema, contractJson);
    expect(contract.id).toBe('ctr_2teup0YZJllr93jyDAHgsdg4waV');
    expect(contract.status).toBe('ACTIVE');
  });

  it('parseBody throws ViaValidationError on malformed payload', () => {
    const broken = { ...contractJson, price: 'not-a-number' };
    expect(() => parseBody(contractSchema, broken)).toThrow(ViaValidationError);
  });
});
