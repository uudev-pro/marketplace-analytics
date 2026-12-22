import { Injectable } from '@nestjs/common';
import { calculateTotals } from '@analytics/core';
import type { ExpenseType, SaleSource } from '../generated/prisma/enums.js';
import type { PeriodQueryDto, SalesQueryDto } from './dto/query.dto.js';
import type {
  ExpenseByTypeDto,
  FailedSyncDto,
  MarketplaceReportDto,
  ProductReportDto,
  ProductStockDto,
  SalesPageDto,
  StockReportDto,
  SummaryDto,
} from './dto/report.dto.js';
import { type RunReport, SqlRunner } from './sql-runner.service.js';

interface Amounts {
  qty: number;
  revenue: number;
  cogs: number;
  expenses: number;
}

interface StockLotRow {
  productId: number;
  sku: string;
  name: string;
  receiptId: number;
  receivedOn: string;
  qty: number;
  unitCost: number;
  amount: number;
}

interface SaleAmounts extends Amounts {
  commission: number;
  logistics: number;
  ads: number;
}

interface SaleRow extends SaleAmounts {
  id: number;
  soldOn: string;
  marketplaceCode: string;
  marketplaceName: string;
  productId: number;
  sku: string;
  productName: string;
  source: SaleSource;
  externalId: string | null;
  unitPrice: number;
  uncoveredQty: number;
}

/** PostgreSQL accepts infinite dates, so an open period needs no separate query. */
function bounds({ from, to }: PeriodQueryDto): [string, string] {
  return [from ?? '-infinity', to ?? 'infinity'];
}

function totals({ revenue, cogs, expenses }: Amounts) {
  return calculateTotals(revenue, cogs, expenses);
}

function saleTotals(row: SaleAmounts) {
  return { ...totals(row), commission: row.commission, logistics: row.logistics, ads: row.ads };
}

function sumStock(lots: { qty: number; amount: number }[]) {
  return {
    qty: lots.reduce((sum, lot) => sum + lot.qty, 0),
    amount: lots.reduce((sum, lot) => sum + lot.amount, 0),
  };
}

@Injectable()
export class ReportsService {
  constructor(private readonly sql: SqlRunner) {}

  summary(period: PeriodQueryDto): Promise<SummaryDto> {
    const [from, to] = bounds(period);
    return this.sql.snapshot(async (run) => {
      const row = await this.single<
        Amounts & { salesCount: number; uncoveredSales: number; uncoveredQty: number }
      >(run, 'summary', from, to);
      const expensesByType = await run<ExpenseByTypeDto & { type: ExpenseType }>(
        'expenses-by-type',
        from,
        to,
      );
      const lots = await run<StockLotRow>('stock-lots', to);
      const failedSyncs = await run<FailedSyncDto>('failed-syncs');

      return {
        salesCount: row.salesCount,
        qty: row.qty,
        ...totals(row),
        expensesByType,
        stock: sumStock(lots),
        warnings: {
          uncovered: { salesCount: row.uncoveredSales, qty: row.uncoveredQty },
          failedSyncs: failedSyncs.map(({ runId, marketplace, name, finishedAt }) => ({
            runId,
            marketplace,
            name,
            finishedAt,
          })),
        },
      };
    });
  }

  byProduct(period: PeriodQueryDto): Promise<ProductReportDto[]> {
    return this.sql.snapshot(async (run) => {
      const rows = await run<
        Amounts & { id: number; sku: string; name: string; uncoveredQty: number }
      >('by-product', ...bounds(period));
      return rows.map((row) => ({
        product: { id: row.id, sku: row.sku, name: row.name },
        qty: row.qty,
        uncoveredQty: row.uncoveredQty,
        ...totals(row),
      }));
    });
  }

  byMarketplace(period: PeriodQueryDto): Promise<MarketplaceReportDto[]> {
    return this.sql.snapshot(async (run) => {
      const rows = await run<Amounts & { code: string; name: string; uncoveredQty: number }>(
        'by-marketplace',
        ...bounds(period),
      );
      return rows.map((row) => ({
        marketplace: { code: row.code, name: row.name },
        qty: row.qty,
        uncoveredQty: row.uncoveredQty,
        ...totals(row),
      }));
    });
  }

  async stock(at = 'infinity'): Promise<StockReportDto> {
    const rows = await this.sql.snapshot((run) => run<StockLotRow>('stock-lots', at));

    const products = new Map<number, ProductStockDto>();
    for (const { productId, sku, name, ...lot } of rows) {
      const product = products.get(productId) ?? {
        product: { id: productId, sku, name },
        qty: 0,
        amount: 0,
        lots: [],
      };
      product.qty += lot.qty;
      product.amount += lot.amount;
      product.lots.push(lot);
      products.set(productId, product);
    }
    return { ...sumStock(rows), products: [...products.values()] };
  }

  sales(query: SalesQueryDto): Promise<SalesPageDto> {
    const { page, pageSize } = query;
    const filter = [...bounds(query), query.productId ?? null, query.marketplace ?? null] as const;

    return this.sql.snapshot(async (run) => {
      const rows = await run<SaleRow>('sales', ...filter, pageSize, (page - 1) * pageSize);
      const row = await this.single<SaleAmounts & { count: number }>(
        run,
        'sales-totals',
        ...filter,
      );
      return {
        items: rows.map((sale) => ({
          id: sale.id,
          soldOn: sale.soldOn,
          marketplace: { code: sale.marketplaceCode, name: sale.marketplaceName },
          product: { id: sale.productId, sku: sale.sku, name: sale.productName },
          source: sale.source,
          externalId: sale.externalId,
          qty: sale.qty,
          unitPrice: sale.unitPrice,
          uncoveredQty: sale.uncoveredQty,
          ...saleTotals(sale),
        })),
        page,
        pageSize,
        totals: { count: row.count, qty: row.qty, ...saleTotals(row) },
      };
    });
  }

  private async single<Row extends object>(
    run: RunReport,
    ...args: Parameters<RunReport>
  ): Promise<Row> {
    const [row] = await run<Row>(...args);
    if (!row) throw new Error(`Report "${args[0]}" returned no rows`);
    return row;
  }
}
