import { Injectable } from '@nestjs/common';
import { shareAdSpend } from '../ad-spend.js';
import type { MarketplaceAdapter, MarketplaceSale, SyncScenario } from '../marketplace-adapter.js';
import { parseDay, parseId, parseKopecks, parseQty, requireRubles } from '../parsing.js';
import { WildberriesClient } from './wildberries.client.js';
import type { WbReportRow } from './wildberries.types.js';

const SALE_OPERATION = 'Продажа';

function groupByOrder(rows: WbReportRow[]): Map<string, WbReportRow[]> {
  const orders = new Map<string, WbReportRow[]>();
  for (const row of rows) {
    requireRubles(row.currency);
    const srid = parseId(row.srid, 'srid');
    orders.set(srid, [...(orders.get(srid) ?? []), row]);
  }
  return orders;
}

@Injectable()
export class WildberriesAdapter implements MarketplaceAdapter {
  readonly code = 'wb';

  constructor(private readonly client: WildberriesClient) {}

  async fetchSales(scenario: SyncScenario): Promise<MarketplaceSale[]> {
    const [report, { rows: adRows }] = await Promise.all([
      this.client.salesReport(scenario),
      this.client.adStats(),
    ]);

    // The sale and its delivery come as separate rows of one order.
    const orders = [...groupByOrder(report)].flatMap(([externalId, rows]) => {
      const sale = rows.find((row) => row.sellerOperName === SALE_OPERATION);
      if (!sale) return [];
      return [
        {
          externalId,
          rows,
          sale,
          listingId: parseId(sale.nmId, 'nmId'),
          soldOn: parseDay(sale.saleDt, 'saleDt'),
          qty: parseQty(sale.quantity, 'quantity'),
        },
      ];
    });
    const adShares = shareAdSpend(
      orders,
      adRows.map((row) => {
        requireRubles(row.currency);
        return {
          listingId: parseId(row.nmId, 'nmId'),
          day: parseDay(row.date, 'date'),
          amount: parseKopecks(row.sum, 'sum'),
        };
      }),
    );

    return orders.map(({ externalId, rows, sale, listingId, soldOn, qty }, index) => {
      const ads = adShares[index] ?? 0;
      const unitPrice = parseKopecks(sale.retailPriceWithDisc, 'retailPriceWithDisc');
      return {
        externalId,
        listingId,
        soldOn,
        qty,
        unitPrice,
        expenses: {
          // Everything Wildberries kept from the price, so no separate fee is missed.
          commission: unitPrice * qty - parseKopecks(sale.forPay, 'forPay'),
          logistics: rows.reduce(
            (sum, row) => sum + parseKopecks(row.deliveryService, 'deliveryService'),
            0,
          ),
          ads,
        },
        payload: { rows: rows.map((row) => ({ ...row })), adsShare: ads },
      };
    });
  }
}
