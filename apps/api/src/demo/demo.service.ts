import { Injectable, Logger } from '@nestjs/common';
import { CatalogService } from '../catalog/catalog.service.js';
import { SyncService } from '../integrations/sync.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { lockLedger } from '../prisma/locks.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import { SalesService } from '../sales/sales.service.js';
import { DEMO_CATALOG, DEMO_RECEIPTS } from './demo-data.js';

@Injectable()
export class DemoService {
  private readonly logger = new Logger(DemoService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly inventory: InventoryService,
    private readonly sales: SalesService,
    private readonly sync: SyncService,
  ) {}

  /** Fills an empty database. Data entered by the user survives restarts. */
  async seedIfEmpty(): Promise<void> {
    const seeded = await this.prisma.write(async (tx) => {
      await lockLedger(tx);
      if (!(await this.catalog.isEmpty(tx))) return false;
      await this.catalog.seed(tx, DEMO_CATALOG);
      await this.addOperations(tx);
      return true;
    });
    this.logger.log(seeded ? 'Demo data created' : 'Database already has data, seed skipped');
  }

  /**
   * Brings the operations back to the initial set. The catalog cannot be changed in the prototype,
   * so it stays. Rows are deleted rather than truncated: a report that is running keeps its snapshot.
   */
  async reset(): Promise<void> {
    await this.prisma.write(async (tx) => {
      await lockLedger(tx);
      await this.sales.clear(tx);
      await this.inventory.clear(tx);
      await this.sync.clear(tx);
      await this.addOperations(tx);
    });
  }

  private async addOperations(tx: Tx): Promise<void> {
    const productIds = await this.catalog.productIdsBySku(tx);
    for (const { sku, ...receipt } of DEMO_RECEIPTS) {
      const productId = productIds.get(sku);
      if (!productId) throw new Error(`Demo receipt refers to unknown product "${sku}"`);
      await this.inventory.insertReceipt(tx, { ...receipt, productId });
    }
    await this.sync.loadInitial(tx);
  }
}
