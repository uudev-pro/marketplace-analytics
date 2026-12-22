import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { CatalogModule } from './catalog/catalog.module.js';
import { type AppConfig, validateConfig } from './common/config.js';
import { DemoModule } from './demo/demo.module.js';
import { HealthController } from './health.controller.js';
import { IntegrationsModule } from './integrations/integrations.module.js';
import { InventoryModule } from './inventory/inventory.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { SalesModule } from './sales/sales.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, validate: validateConfig }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => [
        { ttl: 60_000, limit: config.get('WRITE_LIMIT_PER_MINUTE', { infer: true }) },
      ],
    }),
    PrismaModule,
    CatalogModule,
    InventoryModule,
    SalesModule,
    IntegrationsModule,
    ReportsModule,
    DemoModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
