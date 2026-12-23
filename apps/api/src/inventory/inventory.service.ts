import { Injectable } from '@nestjs/common';
import { allocateFifo, findNewShortages, type Shortage } from '@analytics/core';
import { CatalogService } from '../catalog/catalog.service.js';
import { fromIsoDate, toIsoDate } from '../common/dates.js';
import { toSafeNumber } from '../common/money.js';
import { lockProducts } from '../prisma/locks.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import { SalesLedgerService } from '../sales/sales-ledger.service.js';
import type { CreateReceiptDto, ReceiptDto } from './dto/receipt.dto.js';

export interface SaleLot {
  receiptId: number;
  receivedOn: string;
  qty: number;
  unitCost: number;
  amount: number;
}

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly salesLedger: SalesLedgerService,
  ) {}

  async listReceipts({ from, to }: { from?: string; to?: string } = {}): Promise<ReceiptDto[]> {
    const [receipts, allocated] = await Promise.all([
      this.prisma.receipt.findMany({
        where: {
          receivedOn: {
            gte: from ? fromIsoDate(from) : undefined,
            lte: to ? fromIsoDate(to) : undefined,
          },
        },
        orderBy: [{ receivedOn: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
        include: { product: true },
      }),
      this.prisma.saleAllocation.groupBy({ by: ['receiptId'], _sum: { qty: true } }),
    ]);
    const soldByReceipt = new Map(allocated.map((row) => [row.receiptId, row._sum.qty ?? 0]));

    return receipts.map((receipt) => {
      const unitCost = toSafeNumber(receipt.unitCost);
      const remainingQty = receipt.qty - (soldByReceipt.get(receipt.id) ?? 0);
      return {
        id: receipt.id,
        product: { id: receipt.product.id, sku: receipt.product.sku, name: receipt.product.name },
        receivedOn: toIsoDate(receipt.receivedOn),
        qty: receipt.qty,
        unitCost,
        remainingQty,
        remainingAmount: remainingQty * unitCost,
      };
    });
  }

  async createReceipt(dto: CreateReceiptDto): Promise<{ id: number }> {
    await this.catalog.getProduct(dto.productId);

    return this.prisma.write(async (tx) => {
      await lockProducts(tx, [dto.productId]);
      const id = await this.insertReceipt(tx, dto);
      // A receipt can only shrink shortages, so there is nothing to reject here.
      await this.recalculate(tx, dto.productId);
      return { id };
    });
  }

  async insertReceipt(tx: Tx, dto: CreateReceiptDto): Promise<number> {
    const receipt = await tx.receipt.create({
      data: {
        productId: dto.productId,
        receivedOn: fromIsoDate(dto.receivedOn),
        qty: dto.qty,
        unitCost: BigInt(dto.unitCost),
      },
    });
    return receipt.id;
  }

  /**
   * Replays the whole history of a product and stores the result. The caller must hold the product
   * lock and decides what to do with sales that lost stock because of its change.
   */
  async recalculate(tx: Tx, productId: number): Promise<Shortage[]> {
    const receipts = await tx.receipt.findMany({ where: { productId } });
    const sales = await this.salesLedger.listByProduct(tx, productId);

    const { allocations, shortages } = allocateFifo(
      receipts.map((receipt) => ({
        id: receipt.id,
        date: toIsoDate(receipt.receivedOn),
        createdAt: receipt.createdAt,
        qty: receipt.qty,
        unitCost: toSafeNumber(receipt.unitCost),
      })),
      sales,
    );

    await tx.saleAllocation.deleteMany({ where: { receipt: { productId } } });
    await tx.saleAllocation.createMany({
      data: allocations.map((line) => ({ ...line, unitCost: BigInt(line.unitCost) })),
    });

    const uncovered = new Map(shortages.map((shortage) => [shortage.saleId, shortage.qty]));
    for (const sale of sales) {
      const qty = uncovered.get(sale.id) ?? 0;
      if (qty !== sale.uncoveredQty) await this.salesLedger.setUncovered(tx, sale.id, qty);
    }

    const before = sales
      .filter((sale) => sale.uncoveredQty > 0)
      .map((sale) => ({ saleId: sale.id, date: sale.date, qty: sale.uncoveredQty }));
    return findNewShortages(before, shortages);
  }

  /** The caller must remove sales first, they hold on to the lots. */
  async clear(tx: Tx): Promise<void> {
    await tx.receipt.deleteMany();
  }

  async lotsOfSale(saleId: number): Promise<SaleLot[]> {
    const allocations = await this.prisma.saleAllocation.findMany({
      where: { saleId },
      orderBy: { id: 'asc' },
      include: { receipt: { select: { receivedOn: true } } },
    });
    return allocations.map(({ receiptId, receipt, qty, unitCost }) => ({
      receiptId,
      receivedOn: toIsoDate(receipt.receivedOn),
      qty,
      unitCost: toSafeNumber(unitCost),
      amount: qty * toSafeNumber(unitCost),
    }));
  }
}
