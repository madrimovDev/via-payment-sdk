import { HttpClient } from './http';
import { CardsResource } from './resources/cards';
import { CashbackResource } from './resources/cashback';
import { ConfirmPayResource } from './resources/confirm-pay';
import { ContractsResource } from './resources/contracts';
import { DepositsResource } from './resources/deposits';
import { HoldsResource } from './resources/holds';
import { InvoicesResource } from './resources/invoices';
import { MerchantsResource } from './resources/merchants';
import { MonitoringResource } from './resources/monitoring';
import { OfdResource } from './resources/ofd';
import { TransfersResource } from './resources/transfers';
import type { ViaClientConfig } from './types';

export const DEFAULT_BASE_URL = 'https://api.via.uz';

export class ViaClient {
  readonly contracts: ContractsResource;
  readonly cards: CardsResource;
  readonly transfers: TransfersResource;
  readonly merchants: MerchantsResource;
  readonly confirmPay: ConfirmPayResource;
  readonly deposits: DepositsResource;
  readonly holds: HoldsResource;
  readonly invoices: InvoicesResource;
  readonly cashback: CashbackResource;
  readonly ofd: OfdResource;
  readonly monitoring: MonitoringResource;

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
    this.cards = new CardsResource(http);
    this.transfers = new TransfersResource(http);
    this.merchants = new MerchantsResource(http);
    this.confirmPay = new ConfirmPayResource(http);
    this.deposits = new DepositsResource(http);
    this.holds = new HoldsResource(http);
    this.invoices = new InvoicesResource(http);
    this.cashback = new CashbackResource(http);
    this.ofd = new OfdResource(http);
    this.monitoring = new MonitoringResource(http);
  }
}
