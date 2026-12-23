import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { ApiErrorDto } from '../common/api-error.dto.js';
import { CreatedDto } from '../common/created.dto.js';
import { WriteEndpoint } from '../common/write-endpoint.decorator.js';
import { PeriodQueryDto } from '../reports/dto/query.dto.js';
import { CreateReceiptDto, ReceiptDto } from './dto/receipt.dto.js';
import { InventoryService } from './inventory.service.js';

@ApiTags('Поступления')
@Controller('receipts')
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get()
  @ApiOperation({ summary: 'Партии, поступившие за период, с текущим остатком, новые сверху' })
  @ApiOkResponse({ type: [ReceiptDto] })
  @ApiBadRequestResponse({ type: ApiErrorDto })
  list(@Query() period: PeriodQueryDto): Promise<ReceiptDto[]> {
    return this.inventory.listReceipts(period);
  }

  @Post()
  @WriteEndpoint()
  @ApiOperation({ summary: 'Добавить поступление и пересчитать себестоимость товара' })
  @ApiCreatedResponse({ type: CreatedDto })
  @ApiBadRequestResponse({ type: ApiErrorDto })
  @ApiUnprocessableEntityResponse({ type: ApiErrorDto })
  create(@Body() dto: CreateReceiptDto): Promise<CreatedDto> {
    return this.inventory.createReceipt(dto);
  }
}
