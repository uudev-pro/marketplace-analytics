import { ApiProperty } from '@nestjs/swagger';
import { MarketplaceDto, ProductRefDto } from '../../catalog/dto/product.dto.js';
import { ExpenseType, SaleSource } from '../../generated/prisma/enums.js';

export class TotalsDto {
  @ApiProperty({ example: 690000, description: 'Количество × цена, копейки' })
  revenue: number;

  @ApiProperty({ example: 400000, description: 'Себестоимость по FIFO, копейки' })
  cogs: number;

  @ApiProperty({ example: 129000, description: 'Комиссия + логистика + реклама, копейки' })
  expenses: number;

  @ApiProperty({ example: 161000, description: 'Выручка - себестоимость - расходы, копейки' })
  profit: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 0.2333,
    description: 'Прибыль / выручка. null при нулевой выручке',
  })
  margin: number | null;
}

export class ExpenseByTypeDto {
  @ApiProperty({ enum: ExpenseType, enumName: 'ExpenseType' })
  type: ExpenseType;

  @ApiProperty({ example: 69000 })
  amount: number;
}

export class StockTotalDto {
  @ApiProperty({ example: 4 })
  qty: number;

  @ApiProperty({ example: 280000, description: 'Стоимость остатков по закупочной цене, копейки' })
  amount: number;
}

export class UncoveredWarningDto {
  @ApiProperty({ example: 0, description: 'Продажи, которым не хватило товара' })
  salesCount: number;

  @ApiProperty({ example: 0 })
  qty: number;
}

export class FailedSyncDto {
  @ApiProperty({ example: 12 })
  runId: number;

  @ApiProperty({ example: 'ozon' })
  marketplace: string;

  @ApiProperty({ example: 'Ozon' })
  name: string;

  @ApiProperty({ type: String, format: 'date-time' })
  finishedAt: Date;
}

export class WarningsDto {
  @ApiProperty({ type: UncoveredWarningDto })
  uncovered: UncoveredWarningDto;

  @ApiProperty({ type: [FailedSyncDto], description: 'Площадки, последняя загрузка которых не удалась' })
  failedSyncs: FailedSyncDto[];
}

export class SummaryDto extends TotalsDto {
  @ApiProperty({ example: 3 })
  salesCount: number;

  @ApiProperty({ example: 5 })
  qty: number;

  @ApiProperty({ type: [ExpenseByTypeDto], description: 'По убыванию суммы' })
  expensesByType: ExpenseByTypeDto[];

  @ApiProperty({ type: StockTotalDto, description: 'На конец периода' })
  stock: StockTotalDto;

  @ApiProperty({ type: WarningsDto })
  warnings: WarningsDto;
}

export class ProductReportDto extends TotalsDto {
  @ApiProperty({ type: ProductRefDto })
  product: ProductRefDto;

  @ApiProperty({ example: 3 })
  qty: number;

  @ApiProperty({ example: 0, description: 'Больше нуля: прибыль предварительная' })
  uncoveredQty: number;
}

export class MarketplaceReportDto extends TotalsDto {
  @ApiProperty({ type: MarketplaceDto })
  marketplace: MarketplaceDto;

  @ApiProperty({ example: 4 })
  qty: number;

  @ApiProperty({ example: 0, description: 'Больше нуля: прибыль предварительная' })
  uncoveredQty: number;
}

export class StockLotDto extends StockTotalDto {
  @ApiProperty({ example: 2 })
  receiptId: number;

  @ApiProperty({ example: '2026-12-03' })
  receivedOn: string;

  @ApiProperty({ example: 100000 })
  unitCost: number;
}

export class ProductStockDto extends StockTotalDto {
  @ApiProperty({ type: ProductRefDto })
  product: ProductRefDto;

  @ApiProperty({ type: [StockLotDto] })
  lots: StockLotDto[];
}

export class StockReportDto extends StockTotalDto {
  @ApiProperty({ type: [ProductStockDto] })
  products: ProductStockDto[];
}

export class SaleTotalsDto extends TotalsDto {
  @ApiProperty({ example: 30000 })
  commission: number;

  @ApiProperty({ example: 10000 })
  logistics: number;

  @ApiProperty({ example: 15000 })
  ads: number;
}

export class SaleRowDto extends SaleTotalsDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: '2026-12-05' })
  soldOn: string;

  @ApiProperty({ type: MarketplaceDto })
  marketplace: MarketplaceDto;

  @ApiProperty({ type: ProductRefDto })
  product: ProductRefDto;

  @ApiProperty({ enum: SaleSource, enumName: 'SaleSource' })
  source: SaleSource;

  @ApiProperty({ type: String, nullable: true })
  externalId: string | null;

  @ApiProperty({ example: 2 })
  qty: number;

  @ApiProperty({ example: 150000 })
  unitPrice: number;

  @ApiProperty({ example: 0, description: 'Больше нуля: прибыль предварительная' })
  uncoveredQty: number;
}

export class SalesTotalsDto extends SaleTotalsDto {
  @ApiProperty({ example: 3 })
  count: number;

  @ApiProperty({ example: 5 })
  qty: number;
}

export class SalesPageDto {
  @ApiProperty({ type: [SaleRowDto] })
  items: SaleRowDto[];

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  pageSize: number;

  @ApiProperty({ type: SalesTotalsDto, description: 'Итоги по всей выборке, а не по странице' })
  totals: SalesTotalsDto;
}
