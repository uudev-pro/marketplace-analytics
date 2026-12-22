import { Injectable } from '@nestjs/common';
import type { Sale } from '@analytics/core';
import { toIsoDate } from '../common/dates.js';
import type { Tx } from '../prisma/prisma.service.js';

export interface LedgerSale extends Sale {
  uncoveredQty: number;
}

/**
 * The narrow view of sales that stock accounting needs. It lives in its own module so that
 * inventory can use it without depending on the rest of sales.
 */
@Injectable()
export class SalesLedgerService {
  async listByProduct(tx: Tx, productId: number): Promise<LedgerSale[]> {
    const sales = await tx.sale.findMany({
      where: { productId },
      select: { id: true, soldOn: true, createdAt: true, qty: true, uncoveredQty: true },
    });
    return sales.map(({ soldOn, ...sale }) => ({ ...sale, date: toIsoDate(soldOn) }));
  }

  async setUncovered(tx: Tx, saleId: number, uncoveredQty: number): Promise<void> {
    await tx.sale.update({ where: { id: saleId }, data: { uncoveredQty } });
  }
}
