import { ApiProperty } from '@nestjs/swagger';
import { ProductRefDto } from '../../catalog/dto/product.dto.js';
import { IsCalendarDate, IsId, IsKopecks, IsNotFutureDate, IsQuantity } from '../../common/validators.js';

export class CreateReceiptDto {
  @ApiProperty({ example: 1 })
  @IsId('Выберите товар')
  productId: number;

  @ApiProperty({ example: '2026-12-02', description: 'Дата поступления' })
  @IsNotFutureDate()
  @IsCalendarDate()
  receivedOn: string;

  @ApiProperty({ example: 1, minimum: 1 })
  @IsQuantity()
  qty: number;

  @ApiProperty({ example: 90000, description: 'Закупочная цена за единицу, копейки' })
  @IsKopecks()
  unitCost: number;
}

export class ReceiptDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ type: ProductRefDto })
  product: ProductRefDto;

  @ApiProperty({ example: '2026-12-01' })
  receivedOn: string;

  @ApiProperty({ example: 3 })
  qty: number;

  @ApiProperty({ example: 100000, description: 'Копейки за единицу' })
  unitCost: number;

  @ApiProperty({ example: 1, description: 'Сколько единиц партии ещё не продано' })
  remainingQty: number;

  @ApiProperty({ example: 100000, description: 'Стоимость остатка партии, копейки' })
  remainingAmount: number;
}
