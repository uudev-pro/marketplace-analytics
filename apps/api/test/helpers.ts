import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { DemoService } from '../src/demo/demo.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

export interface TestApi {
  app: NestExpressApplication;
  prisma: PrismaService;
  http: () => ReturnType<typeof request>;
  /** Ids by sku. */
  productId: (sku: string) => Promise<number>;
  /** The full demo data set: catalog, receipts and the sales loaded from both marketplaces. */
  resetToSeed: () => Promise<void>;
  /** The same without sales, for tests that add their own. */
  resetToReceipts: () => Promise<void>;
}

export async function startApi(): Promise<TestApi> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  const prisma = app.get(PrismaService);

  const resetToSeed = async () => {
    await prisma.$executeRaw`TRUNCATE products, marketplaces RESTART IDENTITY CASCADE`;
    await app.get(DemoService).seedIfEmpty();
  };

  return {
    app,
    prisma,
    http: () => request(app.getHttpServer()),
    productId: async (sku) => (await prisma.product.findUniqueOrThrow({ where: { sku } })).id,
    resetToSeed,
    resetToReceipts: async () => {
      await resetToSeed();
      await prisma.$executeRaw`TRUNCATE sales, raw_events, sync_runs RESTART IDENTITY CASCADE`;
    },
  };
}

/** Everything that a rejected operation must leave untouched. */
export async function snapshot(prisma: PrismaService): Promise<unknown> {
  const [sales, allocations, expenses, receipts] = await Promise.all([
    prisma.sale.findMany({ orderBy: { id: 'asc' } }),
    prisma.saleAllocation.findMany({ orderBy: { id: 'asc' } }),
    prisma.saleExpense.findMany({ orderBy: { id: 'asc' } }),
    prisma.receipt.findMany({ orderBy: { id: 'asc' } }),
  ]);
  return { sales, allocations, expenses, receipts };
}
