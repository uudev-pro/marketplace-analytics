import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { SalesModule } from '../sales/sales.module.js';
import { IntegrationsController } from './integrations.controller.js';
import { MARKETPLACE_ADAPTERS, type MarketplaceAdapter } from './marketplace-adapter.js';
import { OzonAdapter } from './ozon/ozon.adapter.js';
import { OzonClient } from './ozon/ozon.client.js';
import { RawEventsService } from './raw-events.service.js';
import { SyncService } from './sync.service.js';
import { WildberriesAdapter } from './wildberries/wildberries.adapter.js';
import { WildberriesClient } from './wildberries/wildberries.client.js';

@Module({
  imports: [CatalogModule, SalesModule],
  controllers: [IntegrationsController],
  providers: [
    OzonClient,
    OzonAdapter,
    WildberriesClient,
    WildberriesAdapter,
    {
      provide: MARKETPLACE_ADAPTERS,
      inject: [OzonAdapter, WildberriesAdapter],
      useFactory: (...adapters: MarketplaceAdapter[]) => adapters,
    },
    RawEventsService,
    SyncService,
  ],
  exports: [SyncService],
})
export class IntegrationsModule {}
