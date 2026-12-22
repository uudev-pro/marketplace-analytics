import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { IsCalendarDate, IsId, IsNotBefore } from '../../common/validators.js';

export class PeriodQueryDto {
  @ApiPropertyOptional({ example: '2026-12-01', description: 'Начало периода включительно' })
  @IsCalendarDate()
  @IsOptional()
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'Конец периода включительно' })
  @IsNotBefore('from', 'Конец периода не может быть раньше начала')
  @IsCalendarDate()
  @IsOptional()
  to?: string;
}

export class StockQueryDto {
  @ApiPropertyOptional({ example: '2026-12-05', description: 'Остатки на конец этого дня' })
  @IsCalendarDate()
  @IsOptional()
  at?: string;
}

export class SalesQueryDto extends PeriodQueryDto {
  @ApiPropertyOptional({ example: 1 })
  @IsId('Некорректный идентификатор товара')
  @IsOptional()
  productId?: number;

  @ApiPropertyOptional({ example: 'ozon', description: 'Код площадки' })
  @IsString({ message: 'Некорректный код площадки' })
  @IsOptional()
  marketplace?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @Max(1_000_000, { message: 'Некорректный номер страницы' })
  @Min(1, { message: 'Некорректный номер страницы' })
  @IsInt({ message: 'Некорректный номер страницы' })
  @Type(() => Number)
  page = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @Max(100, { message: 'Размер страницы: от 1 до 100' })
  @Min(1, { message: 'Размер страницы: от 1 до 100' })
  @IsInt({ message: 'Размер страницы: от 1 до 100' })
  @Type(() => Number)
  pageSize = 20;
}
