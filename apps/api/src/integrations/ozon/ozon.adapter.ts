import { Injectable } from '@nestjs/common';
import { shareAdSpend } from '../ad-spend.js';
import type { MarketplaceAdapter, MarketplaceSale } from '../marketplace-adapter.js';
import { parseDay, parseId, parseKopecks, parseQty, requireRubles } from '../parsing.js';
import { OzonClient } from './ozon.client.js';
import type { OzonMoney } from './ozon.types.js';

function money(value: OzonMoney, field: string): number {
  requireRubles(value.currency);
  return parseKopecks(value.amount, field);
}

@Injectable()
export class OzonAdapter implements MarketplaceAdapter {
  readonly code = 'ozon';

  constructor(private readonly client: OzonClient) {}

  async fetchSales(): Promise<MarketplaceSale[]> {
    const [{ accruals }, { rows: adRows }] = await Promise.all([
      this.client.accruals(),
      this.client.adStats(),
    ]);

    const lines = accruals
      .filter((accrual) => accrual.accrued_category === 'POSTING')
      .flatMap((accrual) =>
        (accrual.posting?.products ?? []).map((product) => {
          const listingId = parseId(product.sku, 'sku');
          return {
            accrual,
            product,
            listingId,
            // A posting may hold several products, each of them is a separate sale.
            externalId: `${parseId(accrual.unit_number, 'unit_number')}:${listingId}`,
            soldOn: parseDay(accrual.date, 'date'),
            qty: parseQty(product.quantity, 'quantity'),
          };
        }),
      );
    const adShares = shareAdSpend(
      lines,
      adRows.map((row) => ({
        listingId: parseId(row.sku, 'sku'),
        day: parseDay(row.date, 'date'),
        amount: parseKopecks(row.expense, 'expense'),
      })),
    );

    return lines.map(({ accrual, product, listingId, externalId, soldOn, qty }, index) => {
      const ads = adShares[index] ?? 0;
      return {
        externalId,
        listingId,
        soldOn,
        qty,
        unitPrice: money(product.commission.seller_price, 'seller_price'),
        expenses: {
          commission: -money(product.commission.sale_commission, 'sale_commission'),
          logistics: -money(product.delivery.total_accrued, 'total_accrued'),
          ads,
        },
        payload: {
          accrual: {
            accrual_id: accrual.accrual_id,
            unit_number: accrual.unit_number,
            date: accrual.date,
          },
          product: { ...product },
          adsShare: ads,
        },
      };
    });
  }
}
