import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { InventoryModule } from '../inventory/inventory.module.js';
import { DemoService } from './demo.service.js';

@Module({
  imports: [CatalogModule, InventoryModule],
  providers: [DemoService],
  exports: [DemoService],
})
export class DemoModule {}
