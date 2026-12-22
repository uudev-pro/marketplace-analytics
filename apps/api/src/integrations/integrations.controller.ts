import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorDto } from '../common/api-error.dto.js';
import { WriteEndpoint } from '../common/write-endpoint.decorator.js';
import { StartSyncDto, SyncRunDto } from './dto/sync.dto.js';
import { SyncService } from './sync.service.js';

@ApiTags('Загрузки')
@Controller('sync')
export class IntegrationsController {
  constructor(private readonly sync: SyncService) {}

  @Get('runs')
  @ApiOperation({ summary: 'Журнал загрузок, новые сверху' })
  @ApiOkResponse({ type: [SyncRunDto] })
  runs(): Promise<SyncRunDto[]> {
    return this.sync.listRuns();
  }

  @Post(':marketplace')
  @HttpCode(200)
  @WriteEndpoint()
  @ApiOperation({ summary: 'Загрузить продажи с площадки. Ответы площадок имитируются' })
  @ApiParam({ name: 'marketplace', example: 'ozon' })
  @ApiOkResponse({ type: SyncRunDto })
  @ApiBadRequestResponse({ type: ApiErrorDto })
  @ApiNotFoundResponse({ type: ApiErrorDto })
  @ApiConflictResponse({ type: ApiErrorDto, description: 'Данные сбросили во время загрузки' })
  @ApiBadGatewayResponse({ type: ApiErrorDto, description: 'Площадка не отдала данные' })
  run(
    @Param('marketplace') marketplace: string,
    @Body() { scenario }: StartSyncDto,
  ): Promise<SyncRunDto> {
    return this.sync.run(marketplace, scenario);
  }
}
