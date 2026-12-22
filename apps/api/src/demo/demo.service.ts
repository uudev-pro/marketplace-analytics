import { Injectable, Logger } from '@nestjs/common';
import { CatalogService } from '../catalog/catalog.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { lockLedger } from '../prisma/locks.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import { DEMO_CATALOG, DEMO_RECEIPTS } from './demo-data.js';

@Injectable()
export class DemoService {
  private readonly logger = new Logger(DemoService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly inventory: InventoryService,
  ) {}

  /** Fills an empty database. Data entered by the user survives restarts. */
  async seedIfEmpty(): Promise<void> {
    const seeded = await this.prisma.write(async (tx) => {
      await lockLedger(tx);
      if ((await tx.product.count()) > 0) return false;
      await this.seed(tx);
      return true;
    });
    this.logger.log(seeded ? 'Demo data created' : 'Database already has data, seed skipped');
  }

  private async seed(tx: Tx): Promise<void> {
    const productIds = await this.catalog.seed(tx, DEMO_CATALOG);
    for (const { sku, ...receipt } of DEMO_RECEIPTS) {
      const productId = productIds.get(sku);
      if (!productId) throw new Error(`Demo receipt refers to unknown product "${sku}"`);
      await this.inventory.insertReceipt(tx, { ...receipt, productId });
    }
  }
}
