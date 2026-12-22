import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CatalogService } from './catalog.service.js';
import { MarketplaceDto, ProductDto } from './dto/product.dto.js';

@ApiTags('Каталог')
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('products')
  @ApiOperation({ summary: 'Товары и их идентификаторы на площадках' })
  @ApiOkResponse({ type: [ProductDto] })
  products(): Promise<ProductDto[]> {
    return this.catalog.listProducts();
  }

  @Get('marketplaces')
  @ApiOperation({ summary: 'Подключённые площадки' })
  @ApiOkResponse({ type: [MarketplaceDto] })
  marketplaces(): Promise<MarketplaceDto[]> {
    return this.catalog.listMarketplaces();
  }
}
