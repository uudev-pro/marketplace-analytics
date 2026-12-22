import type { SaleExpenses } from '../finance/finance.service.js';
import type { Prisma } from '../generated/prisma/client.js';

/** The demo replaces network calls, so the caller chooses which prepared answer to receive. */
export const SYNC_SCENARIOS = ['initial', 'corrected'] as const;
export type SyncScenario = (typeof SYNC_SCENARIOS)[number];

/** One sale in the common form, whatever the marketplace report looks like. */
export interface MarketplaceSale {
  /** Identifies the sale in every later report of the same marketplace. */
  externalId: string;
  /** The product identifier on the marketplace. */
  listingId: string;
  soldOn: string;
  qty: number;
  unitPrice: number;
  expenses: SaleExpenses;
  /** Source rows the sale was built from. A change in them means the sale has changed. */
  payload: Prisma.InputJsonObject;
}

/** Everything a new marketplace has to provide. */
export interface MarketplaceAdapter {
  readonly code: string;
  fetchSales(scenario: SyncScenario): Promise<MarketplaceSale[]>;
}

export const MARKETPLACE_ADAPTERS = Symbol('MARKETPLACE_ADAPTERS');

/** The marketplace answered with something we cannot use. The message is shown to the user. */
export class MarketplaceDataError extends Error {
  override name = 'MarketplaceDataError';
}
