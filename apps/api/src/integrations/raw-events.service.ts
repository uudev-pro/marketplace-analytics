import { Injectable } from '@nestjs/common';
import type { Tx } from '../prisma/prisma.service.js';
import type { MarketplaceSale } from './marketplace-adapter.js';
import { hashPayload } from './payload-hash.js';

export interface EventChanges {
  created: MarketplaceSale[];
  updated: MarketplaceSale[];
  skipped: number;
}

/** Keeps every version of every event and tells which of the received ones carry news. */
@Injectable()
export class RawEventsService {
  /** The caller must hold the marketplace lock, otherwise two runs could both see an event as new. */
  async record(tx: Tx, marketplaceId: number, sales: MarketplaceSale[]): Promise<EventChanges> {
    const latest = await tx.rawEvent.findMany({
      where: { marketplaceId, externalId: { in: sales.map((sale) => sale.externalId) } },
      orderBy: [{ externalId: 'asc' }, { lastSeenAt: 'desc' }, { id: 'desc' }],
      distinct: ['externalId'],
      select: { externalId: true, payloadHash: true },
    });
    const latestHashes = new Map(latest.map((event) => [event.externalId, event.payloadHash]));

    const changes: EventChanges = { created: [], updated: [], skipped: 0 };
    const seenAt = new Date();
    for (const sale of sales) {
      const { externalId, payload } = sale;
      const payloadHash = hashPayload(payload);
      await tx.rawEvent.upsert({
        where: {
          marketplaceId_externalId_payloadHash: { marketplaceId, externalId, payloadHash },
        },
        create: {
          marketplaceId,
          externalId,
          payload,
          payloadHash,
          receivedAt: seenAt,
          lastSeenAt: seenAt,
        },
        update: { lastSeenAt: seenAt },
      });

      const known = latestHashes.get(externalId);
      if (known === undefined) changes.created.push(sale);
      else if (known !== payloadHash) changes.updated.push(sale);
      else changes.skipped += 1;
    }
    return changes;
  }

  async clear(tx: Tx): Promise<void> {
    await tx.rawEvent.deleteMany();
  }
}
