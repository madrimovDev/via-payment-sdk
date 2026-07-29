import { HttpClient } from './http';
import { ContractsResource } from './resources/contracts';
import type { ViaClientConfig } from './types';

export const DEFAULT_BASE_URL = 'https://api.via.uz';

export class ViaClient {
  readonly contracts: ContractsResource;

  constructor(config: ViaClientConfig) {
    if (!config?.clientId) throw new TypeError('ViaClient: clientId is required');
    if (!config.clientSecret) throw new TypeError('ViaClient: clientSecret is required');

    const http = new HttpClient({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      baseUrl: (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, ''),
      acceptLanguage: config.acceptLanguage,
      timeoutMs: config.timeoutMs ?? 30_000,
      retry:
        config.retry === false
          ? false
          : {
              attempts: config.retry?.attempts ?? 2,
              baseDelayMs: config.retry?.baseDelayMs ?? 300,
            },
    });

    this.contracts = new ContractsResource(http);
  }
}
