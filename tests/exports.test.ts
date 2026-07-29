import { describe, expect, it } from 'vitest';

describe('public exports', () => {
  it('index re-exports the public surface', async () => {
    const mod = await import('../src/index');
    expect(mod.ViaClient).toBeDefined();
    expect(mod.ContractsResource).toBeDefined();
    expect(mod.ViaError).toBeDefined();
    expect(mod.ViaApiError).toBeDefined();
    expect(mod.ViaNetworkError).toBeDefined();
    expect(mod.ViaTimeoutError).toBeDefined();
    expect(mod.ViaValidationError).toBeDefined();
    expect(mod.contractSchema).toBeDefined();
    expect(mod.pageSchema).toBeDefined();
    expect(mod.DEFAULT_BASE_URL).toBeDefined();
    expect(mod.localizedStringSchema).toBeDefined();
  });
});
