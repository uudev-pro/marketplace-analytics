import { Injectable } from '@nestjs/common';
import { ApiException } from '../common/api-exception.js';
import type { Marketplace, Product } from '../generated/prisma/client.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import type { MarketplaceDto, ProductDto } from './dto/product.dto.js';

export interface CatalogSeed {
  marketplaces: { code: string; name: string }[];
  products: { sku: string; name: string; listings: Record<string, string> }[];
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listProducts(): Promise<ProductDto[]> {
    const products = await this.prisma.product.findMany({
      orderBy: { name: 'asc' },
      include: { listings: { include: { marketplace: true }, orderBy: { marketplaceId: 'asc' } } },
    });
    return products.map(({ id, sku, name, listings }) => ({
      id,
      sku,
      name,
      listings: listings.map((listing) => ({
        marketplace: listing.marketplace.code,
        externalId: listing.externalId,
      })),
    }));
  }

  listMarketplaces(): Promise<MarketplaceDto[]> {
    return this.prisma.marketplace.findMany({
      orderBy: { id: 'asc' },
      select: { code: true, name: true },
    });
  }

  async getProduct(id: number): Promise<Product> {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) {
      throw ApiException.unprocessable('UNKNOWN_PRODUCT', 'Товар не найден', 'productId');
    }
    return product;
  }

  async getMarketplace(code: string, tx: Tx = this.prisma): Promise<Marketplace> {
    const marketplace = await tx.marketplace.findUnique({ where: { code } });
    if (!marketplace) {
      throw ApiException.unprocessable(
        'UNKNOWN_MARKETPLACE',
        'Площадка не найдена',
        'marketplace',
      );
    }
    return marketplace;
  }

  /** Maps marketplace identifiers to our product ids. Unknown identifiers are left out. */
  async resolveListings(
    tx: Tx,
    marketplaceId: number,
    externalIds: string[],
  ): Promise<Map<string, number>> {
    const listings = await tx.productListing.findMany({
      where: { marketplaceId, externalId: { in: externalIds } },
    });
    return new Map(listings.map((listing) => [listing.externalId, listing.productId]));
  }

  async isEmpty(tx: Tx): Promise<boolean> {
    return (await tx.product.count()) === 0;
  }

  async productIdsBySku(tx: Tx): Promise<Map<string, number>> {
    const products = await tx.product.findMany({ select: { id: true, sku: true } });
    return new Map(products.map((product) => [product.sku, product.id]));
  }

  async seed(tx: Tx, { marketplaces, products }: CatalogSeed): Promise<void> {
    const rows = await tx.marketplace.createManyAndReturn({ data: marketplaces });
    const marketplaceIds = new Map(rows.map((row) => [row.code, row.id]));

    for (const { sku, name, listings } of products) {
      await tx.product.create({
        data: {
          sku,
          name,
          listings: {
            create: Object.entries(listings).map(([code, externalId]) => {
              const marketplaceId = marketplaceIds.get(code);
              if (!marketplaceId) throw new Error(`Seed refers to unknown marketplace "${code}"`);
              return { externalId, marketplaceId };
            }),
          },
        },
      });
    }
  }
}
