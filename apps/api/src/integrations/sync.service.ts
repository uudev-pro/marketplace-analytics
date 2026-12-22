import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { CatalogService } from '../catalog/catalog.service.js';
import { ApiException } from '../common/api-exception.js';
import type { Marketplace, Prisma } from '../generated/prisma/client.js';
import { lockMarketplaceSync } from '../prisma/locks.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import { SalesService } from '../sales/sales.service.js';
import type { SyncRunDto } from './dto/sync.dto.js';
import {
  MARKETPLACE_ADAPTERS,
  type MarketplaceAdapter,
  MarketplaceDataError,
  type MarketplaceSale,
  type SyncScenario,
} from './marketplace-adapter.js';
import { RawEventsService } from './raw-events.service.js';

const RUNS_SHOWN = 50;

const RUN_FIELDS = {
  id: true,
  marketplace: { select: { code: true, name: true } },
  startedAt: true,
  finishedAt: true,
  status: true,
  received: true,
  created: true,
  updated: true,
  skipped: true,
  error: true,
} satisfies Prisma.SyncRunSelect;

function toDto(run: Prisma.SyncRunGetPayload<{ select: typeof RUN_FIELDS }>): SyncRunDto {
  return {
    ...run,
    startedAt: run.startedAt.toISOString(),
    finishedAt: run.finishedAt?.toISOString() ?? null,
  };
}

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly sales: SalesService,
    private readonly rawEvents: RawEventsService,
    @Inject(MARKETPLACE_ADAPTERS) private readonly adapters: MarketplaceAdapter[],
  ) {}

  /** Loads the marketplace report. A failed run stays in the log and changes no sales. */
  async run(code: string, scenario: SyncScenario): Promise<SyncRunDto> {
    const adapter = this.adapters.find((candidate) => candidate.code === code);
    if (!adapter) throw ApiException.notFound('Для этой площадки нет загрузки', 'marketplace');
    const marketplace = await this.catalog.getMarketplace(code);

    const { id } = await this.prisma.syncRun.create({ data: { marketplaceId: marketplace.id } });
    try {
      const sales = await adapter.fetchSales(scenario);
      await this.prisma.write(async (tx) => {
        const counts = await this.apply(tx, marketplace, sales);
        const { count } = await tx.syncRun.updateMany({
          where: { id },
          data: { ...counts, status: 'success', finishedAt: new Date() },
        });
        if (count === 0) {
          throw new ApiException(
            HttpStatus.CONFLICT,
            'DATA_RESET',
            'Данные сбросили во время загрузки. Запустите её ещё раз',
          );
        }
      });
    } catch (error) {
      if (error instanceof ApiException) throw error;
      throw await this.fail(id, marketplace, error);
    }
    return toDto(await this.prisma.syncRun.findUniqueOrThrow({ where: { id }, select: RUN_FIELDS }));
  }

  /** Fills an empty database through the same path as the sync buttons. */
  async loadInitial(tx: Tx): Promise<void> {
    for (const adapter of this.adapters) {
      const marketplace = await this.catalog.getMarketplace(adapter.code, tx);
      const counts = await this.apply(tx, marketplace, await adapter.fetchSales('initial'));
      await tx.syncRun.create({
        data: {
          marketplaceId: marketplace.id,
          ...counts,
          status: 'success',
          finishedAt: new Date(),
        },
      });
    }
  }

  async listRuns(): Promise<SyncRunDto[]> {
    const runs = await this.prisma.syncRun.findMany({
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      take: RUNS_SHOWN,
      select: RUN_FIELDS,
    });
    return runs.map(toDto);
  }

  async clear(tx: Tx): Promise<void> {
    await this.rawEvents.clear(tx);
    await tx.syncRun.deleteMany();
  }

  private async apply(tx: Tx, marketplace: Marketplace, sales: MarketplaceSale[]) {
    const externalIds = new Set(sales.map((sale) => sale.externalId));
    if (externalIds.size !== sales.length) {
      throw new MarketplaceDataError('Одна и та же операция встречается в отчёте дважды');
    }

    await lockMarketplaceSync(tx, marketplace.id);
    const { created, updated, skipped } = await this.rawEvents.record(tx, marketplace.id, sales);
    const changed = [...created, ...updated];

    const productIds = await this.catalog.resolveListings(
      tx,
      marketplace.id,
      changed.map((sale) => sale.listingId),
    );
    await this.sales.importSales(
      tx,
      marketplace.id,
      changed.map(({ listingId, externalId, soldOn, qty, unitPrice, expenses }) => {
        const productId = productIds.get(listingId);
        if (productId === undefined) {
          throw new MarketplaceDataError(`Товар ${listingId} не связан ни с одним товаром каталога`);
        }
        return { externalId, productId, soldOn, qty, unitPrice, expenses };
      }),
    );
    return { received: sales.length, created: created.length, updated: updated.length, skipped };
  }

  private async fail(id: number, marketplace: Marketplace, cause: unknown): Promise<ApiException> {
    this.logger.error(cause);
    const reason =
      cause instanceof MarketplaceDataError ? cause.message : 'Площадка не ответила или ответила с ошибкой';
    await this.prisma.syncRun.updateMany({
      where: { id },
      data: { status: 'failed', finishedAt: new Date(), error: reason },
    });
    return new ApiException(
      HttpStatus.BAD_GATEWAY,
      'SYNC_FAILED',
      `Загрузка ${marketplace.name} не удалась. ${reason}`,
    );
  }
}
