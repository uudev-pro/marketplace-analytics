import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { MarketplaceDto, ProductRefDto } from '../../catalog/dto/product.dto.js';
import { IsCalendarDate, IsId, IsKopecks, IsNotFutureDate, IsQuantity } from '../../common/validators.js';
import { ExpenseType, SaleSource } from '../../generated/prisma/enums.js';

export class CreateSaleDto {
  @ApiProperty({ example: '2026-12-08', description: 'Дата продажи' })
  @IsNotFutureDate()
  @IsCalendarDate()
  soldOn: string;

  @ApiProperty({ example: 'ozon', description: 'Код площадки' })
  @IsNotEmpty({ message: 'Выберите площадку' })
  @IsString({ message: 'Выберите площадку' })
  marketplace: string;

  @ApiProperty({ example: 1 })
  @IsId('Выберите товар')
  productId: number;

  @ApiProperty({ example: 1, minimum: 1 })
  @IsQuantity()
  qty: number;

  @ApiProperty({ example: 150000, description: 'Цена за единицу, копейки' })
  @IsKopecks()
  unitPrice: number;

  @ApiProperty({ example: 15000, required: false, description: 'Комиссия за всю продажу, копейки' })
  @IsKopecks()
  commission = 0;

  @ApiProperty({ example: 5000, required: false, description: 'Логистика за всю продажу, копейки' })
  @IsKopecks()
  logistics = 0;

  @ApiProperty({ example: 7500, required: false, description: 'Реклама за всю продажу, копейки' })
  @IsKopecks()
  ads = 0;
}

export class SaleLotDto {
  @ApiProperty({ example: 1 })
  receiptId: number;

  @ApiProperty({ example: '2026-12-01' })
  receivedOn: string;

  @ApiProperty({ example: 1 })
  qty: number;

  @ApiProperty({ example: 80000 })
  unitCost: number;

  @ApiProperty({ example: 80000 })
  amount: number;
}

export class ExpenseLineDto {
  @ApiProperty({ enum: ExpenseType, enumName: 'ExpenseType' })
  type: ExpenseType;

  @ApiProperty({ example: 30000 })
  amount: number;
}

export class SaleBreakdownDto {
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

  @ApiProperty({ type: String, nullable: true, example: null })
  externalId: string | null;

  @ApiProperty({ example: 2 })
  qty: number;

  @ApiProperty({ example: 150000 })
  unitPrice: number;

  @ApiProperty({ example: 0, description: 'Продано без остатка. Больше нуля: прибыль предварительная' })
  uncoveredQty: number;

  @ApiProperty({ type: [SaleLotDto], description: 'Партии, из которых списан товар' })
  lots: SaleLotDto[];

  @ApiProperty({ type: [ExpenseLineDto] })
  expenseLines: ExpenseLineDto[];

  @ApiProperty({ example: 300000 })
  revenue: number;

  @ApiProperty({ example: 180000 })
  cogs: number;

  @ApiProperty({ example: 55000 })
  expenses: number;

  @ApiProperty({ example: 65000, description: 'Выручка - себестоимость - расходы' })
  profit: number;

  @ApiProperty({ type: Number, nullable: true, example: 0.2167 })
  margin: number | null;
}
