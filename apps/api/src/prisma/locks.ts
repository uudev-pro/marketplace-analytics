import type { Tx } from './prisma.service.js';

const LEDGER = 1;
const PRODUCT = 2;
const MARKETPLACE = 3;

/**
 * Serializes changes of the same products until the transaction ends. Ids are locked in ascending
 * order so that two transactions cannot wait for each other.
 */
export async function lockProducts(tx: Tx, productIds: Iterable<number>): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(${LEDGER}::int, 0)`;
  for (const id of [...new Set(productIds)].sort((a, b) => a - b)) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${PRODUCT}::int, ${id}::int)`;
  }
}

/** Waits for all writers and keeps new ones out. Used when the whole data set is replaced. */
export async function lockLedger(tx: Tx): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${LEDGER}::int, 0)`;
}

export async function lockMarketplaceSync(tx: Tx, marketplaceId: number): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${MARKETPLACE}::int, ${marketplaceId}::int)`;
}
