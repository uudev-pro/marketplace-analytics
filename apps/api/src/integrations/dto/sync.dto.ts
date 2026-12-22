import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { MarketplaceDto } from '../../catalog/dto/product.dto.js';
import { SyncStatus } from '../../generated/prisma/enums.js';
import { SYNC_SCENARIOS, type SyncScenario } from '../marketplace-adapter.js';

export class StartSyncDto {
  @ApiProperty({
    enum: SYNC_SCENARIOS,
    example: 'initial',
    description:
      'Какой заготовленный ответ площадки загрузить: первый отчёт или отчёт с исправленной комиссией Wildberries',
  })
  @IsIn(SYNC_SCENARIOS, { message: 'Сценарий должен быть initial или corrected' })
  scenario: SyncScenario;
}

export class SyncRunDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ type: MarketplaceDto })
  marketplace: MarketplaceDto;

  @ApiProperty({ example: '2026-12-08T03:00:00.000Z' })
  startedAt: string;

  @ApiProperty({ type: String, nullable: true, example: '2026-12-08T03:00:01.000Z' })
  finishedAt: string | null;

  @ApiProperty({ enum: SyncStatus, enumName: 'SyncStatus' })
  status: SyncStatus;

  @ApiProperty({ example: 2, description: 'Операций в ответе площадки' })
  received: number;

  @ApiProperty({ example: 2, description: 'Новых операций' })
  created: number;

  @ApiProperty({ example: 0, description: 'Операций, которые площадка изменила' })
  updated: number;

  @ApiProperty({ example: 0, description: 'Операций без изменений, пропущены' })
  skipped: number;

  @ApiProperty({ type: String, nullable: true, example: null, description: 'Причина неудачи' })
  error: string | null;
}
