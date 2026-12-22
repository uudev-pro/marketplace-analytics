import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { ApiErrorDto } from '../common/api-error.dto.js';
import { CreatedDto } from '../common/created.dto.js';
import { IdPipe } from '../common/id.pipe.js';
import { WriteEndpoint } from '../common/write-endpoint.decorator.js';
import { CreateSaleDto, SaleBreakdownDto } from './dto/sale.dto.js';
import { SalesService } from './sales.service.js';

@ApiTags('Продажи')
@Controller('sales')
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @Post()
  @WriteEndpoint()
  @ApiOperation({ summary: 'Добавить продажу и списать товар по FIFO' })
  @ApiCreatedResponse({ type: CreatedDto })
  @ApiBadRequestResponse({ type: ApiErrorDto })
  @ApiUnprocessableEntityResponse({ type: ApiErrorDto, description: 'Товара не хватает' })
  create(@Body() dto: CreateSaleDto): Promise<CreatedDto> {
    return this.sales.create(dto);
  }

  @Get(':id/breakdown')
  @ApiOperation({ summary: 'Из чего сложилась прибыль продажи' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: SaleBreakdownDto })
  @ApiNotFoundResponse({ type: ApiErrorDto })
  breakdown(@Param('id', IdPipe) id: number): Promise<SaleBreakdownDto> {
    return this.sales.breakdown(id);
  }
}
