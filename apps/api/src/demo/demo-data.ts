import type { CatalogSeed } from '../catalog/catalog.service.js';

export const DEMO_CATALOG: CatalogSeed = {
  marketplaces: [
    { code: 'ozon', name: 'Ozon' },
    { code: 'wb', name: 'Wildberries' },
  ],
  products: [
    { sku: 'A', name: 'Товар А', listings: { ozon: '900000001', wb: '700000001' } },
    { sku: 'B', name: 'Товар Б', listings: { ozon: '900000002', wb: '700000002' } },
  ],
};

export const DEMO_RECEIPTS = [
  { sku: 'A', receivedOn: '2026-12-01', qty: 1, unitCost: 800_00 },
  { sku: 'A', receivedOn: '2026-12-03', qty: 3, unitCost: 1_000_00 },
  { sku: 'B', receivedOn: '2026-12-04', qty: 5, unitCost: 600_00 },
];
