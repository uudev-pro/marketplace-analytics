import { ApiProperty } from '@nestjs/swagger';

export class MarketplaceDto {
  @ApiProperty({ example: 'ozon' })
  code: string;

  @ApiProperty({ example: 'Ozon' })
  name: string;
}

export class ProductListingDto {
  @ApiProperty({ example: 'ozon' })
  marketplace: string;

  @ApiProperty({ example: '900000001', description: 'Идентификатор товара на площадке' })
  externalId: string;
}

export class ProductRefDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'A' })
  sku: string;

  @ApiProperty({ example: 'Товар А' })
  name: string;
}

export class ProductDto extends ProductRefDto {
  @ApiProperty({ type: [ProductListingDto] })
  listings: ProductListingDto[];
}
