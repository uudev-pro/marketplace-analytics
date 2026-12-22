import { Injectable } from '@nestjs/common';
import { calculateTotals, type Shortage } from '@analytics/core';
import { CatalogService } from '../catalog/catalog.service.js';
import { ApiException } from '../common/api-exception.js';
import { formatRuDate, fromIsoDate, toIsoDate } from '../common/dates.js';
import { toSafeNumber } from '../common/money.js';
import { FinanceService, type SaleExpenses } from '../finance/finance.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { lockProducts } from '../prisma/locks.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import type { CreateSaleDto, SaleBreakdownDto } from './dto/sale.dto.js';

export interface ImportedSale {
  externalId: string;
  productId: number;
  soldOn: string;
  qty: number;
  unitPrice: number;
  expenses: SaleExpenses;
}

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly inventory: InventoryService,
    private readonly finance: FinanceService,
  ) {}

  async create(dto: CreateSaleDto): Promise<{ id: number }> {
    const marketplace = await this.catalog.getMarketplace(dto.marketplace);
    await this.catalog.getProduct(dto.productId);

    return this.prisma.write(async (tx) => {
      await lockProducts(tx, [dto.productId]);
      const { id } = await tx.sale.create({
        data: {
          productId: dto.productId,
          marketplaceId: marketplace.id,
          soldOn: fromIsoDate(dto.soldOn),
          qty: dto.qty,
          unitPrice: BigInt(dto.unitPrice),
          source: 'manual',
        },
      });
      await this.finance.replaceSaleExpenses(tx, id, {
        commission: dto.commission,
        logistics: dto.logistics,
        ads: dto.ads,
      });

      const shortages = await this.inventory.recalculate(tx, dto.productId);
      // Throwing rolls the transaction back, so a rejected sale leaves no trace.
      if (shortages.length > 0) throw this.insufficientStock(id, dto, shortages);
      return { id };
    });
  }

  /**
   * Creates or updates sales by their marketplace id. The goods were really sold, so a sale without
   * enough stock is kept with its uncovered quantity instead of being rejected.
   */
  async importSales(tx: Tx, marketplaceId: number, sales: ImportedSale[]): Promise<void> {
    if (sales.length === 0) return;
    const known = await tx.sale.findMany({
      where: { marketplaceId, externalId: { in: sales.map((sale) => sale.externalId) } },
      select: { productId: true },
    });
    const productIds = new Set([...known, ...sales].map((sale) => sale.productId));
    await lockProducts(tx, productIds);

    for (const { externalId, soldOn, unitPrice, expenses, ...sale } of sales) {
      const data = { ...sale, soldOn: fromIsoDate(soldOn), unitPrice: BigInt(unitPrice) };
      const { id } = await tx.sale.upsert({
        where: { marketplaceId_externalId: { marketplaceId, externalId } },
        create: { ...data, marketplaceId, externalId, source: 'import' },
        update: data,
      });
      await this.finance.replaceSaleExpenses(tx, id, expenses);
    }
    for (const productId of productIds) await this.inventory.recalculate(tx, productId);
  }

  async clear(tx: Tx): Promise<void> {
    await tx.return.deleteMany();
    await tx.sale.deleteMany();
  }

  async breakdown(id: number): Promise<SaleBreakdownDto> {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: { product: true, marketplace: true },
    });
    if (!sale) throw ApiException.notFound('Продажа не найдена', 'id');

    const [lots, expenseLines] = await Promise.all([
      this.inventory.lotsOfSale(id),
      this.finance.expensesOfSale(id),
    ]);
    const unitPrice = toSafeNumber(sale.unitPrice);
    const sum = (lines: { amount: number }[]) => lines.reduce((acc, line) => acc + line.amount, 0);

    return {
      id: sale.id,
      soldOn: toIsoDate(sale.soldOn),
      marketplace: { code: sale.marketplace.code, name: sale.marketplace.name },
      product: { id: sale.product.id, sku: sale.product.sku, name: sale.product.name },
      source: sale.source,
      externalId: sale.externalId,
      qty: sale.qty,
      unitPrice,
      uncoveredQty: sale.uncoveredQty,
      lots,
      expenseLines,
      ...calculateTotals(sale.qty * unitPrice, sum(lots), sum(expenseLines)),
    };
  }

  private insufficientStock(
    saleId: number,
    dto: CreateSaleDto,
    shortages: Shortage[],
  ): ApiException {
    const own = shortages.find((shortage) => shortage.saleId === saleId);
    if (own) {
      return ApiException.unprocessable(
        'INSUFFICIENT_STOCK',
        `Недостаточно товара: на ${formatRuDate(dto.soldOn)} доступно ${dto.qty - own.qty} шт., в продаже ${dto.qty} шт.`,
        'qty',
      );
    }

    const [first] = shortages;
    const later = first ? ` от ${formatRuDate(first.date)} не хватит ${first.qty} шт.` : '';
    return ApiException.unprocessable(
      'INSUFFICIENT_STOCK_LATER',
      `Нельзя добавить продажу задним числом: более поздней продаже${later}`,
      'qty',
    );
  }
}
