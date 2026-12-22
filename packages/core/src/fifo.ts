/** Calendar date without time zone, `YYYY-MM-DD`. Lexicographic order equals chronological order. */
export type IsoDate = string;

export interface Receipt {
  id: number;
  date: IsoDate;
  createdAt: Date;
  qty: number;
  /** Kopecks per unit. */
  unitCost: number;
}

export interface Sale {
  id: number;
  date: IsoDate;
  createdAt: Date;
  qty: number;
}

export interface Allocation {
  saleId: number;
  receiptId: number;
  qty: number;
  /** Kopecks per unit, copied from the receipt. */
  unitCost: number;
}

export interface Shortage {
  saleId: number;
  date: IsoDate;
  qty: number;
}

export interface RemainingLot {
  receiptId: number;
  qty: number;
  unitCost: number;
}

export interface FifoResult {
  allocations: Allocation[];
  /** Sales that could not be fully covered by receipts dated on or before the sale. */
  shortages: Shortage[];
  /** Lots still in stock after the whole history is replayed, oldest first. */
  remaining: RemainingLot[];
}

type Operation = ({ kind: 'receipt' } & Receipt) | ({ kind: 'sale' } & Sale);

const KIND_ORDER: Record<Operation['kind'], number> = { receipt: 0, sale: 1 };

function compareOperations(a: Operation, b: Operation): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  return (
    KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
    a.createdAt.getTime() - b.createdAt.getTime() ||
    // Rows written in one transaction share created_at, so the id settles the order.
    a.id - b.id
  );
}

function assertPositiveInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new RangeError(`${label} must be a positive integer, got ${value}`);
  }
}

function assertKopecks(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative integer number of kopecks, got ${value}`);
  }
}

/** Replays the full history of one product and assigns every sold unit to a receipt lot. */
export function allocateFifo(receipts: readonly Receipt[], sales: readonly Sale[]): FifoResult {
  const operations: Operation[] = [
    ...receipts.map((receipt) => ({ kind: 'receipt' as const, ...receipt })),
    ...sales.map((sale) => ({ kind: 'sale' as const, ...sale })),
  ].sort(compareOperations);

  const lots: RemainingLot[] = [];
  const allocations: Allocation[] = [];
  const shortages: Shortage[] = [];
  let oldestLot = 0;

  for (const operation of operations) {
    assertPositiveInteger(operation.qty, `${operation.kind} ${operation.id} qty`);

    if (operation.kind === 'receipt') {
      assertKopecks(operation.unitCost, `receipt ${operation.id} unitCost`);
      lots.push({ receiptId: operation.id, qty: operation.qty, unitCost: operation.unitCost });
      continue;
    }

    let needed = operation.qty;
    while (needed > 0) {
      const lot = lots[oldestLot];
      if (!lot) break;

      const taken = Math.min(needed, lot.qty);
      allocations.push({
        saleId: operation.id,
        receiptId: lot.receiptId,
        qty: taken,
        unitCost: lot.unitCost,
      });
      lot.qty -= taken;
      needed -= taken;
      if (lot.qty === 0) oldestLot += 1;
    }

    if (needed > 0) {
      shortages.push({ saleId: operation.id, date: operation.date, qty: needed });
    }
  }

  return { allocations, shortages, remaining: lots.slice(oldestLot) };
}

/**
 * Shortages that appeared or grew compared with the previous state. Shortages left by earlier
 * marketplace imports stay out of the result unless the change made them worse.
 */
export function findNewShortages(
  before: readonly Shortage[],
  after: readonly Shortage[],
): Shortage[] {
  const previous = new Map(before.map((shortage) => [shortage.saleId, shortage.qty]));
  return after.flatMap((shortage) => {
    const grownBy = shortage.qty - (previous.get(shortage.saleId) ?? 0);
    return grownBy > 0 ? [{ ...shortage, qty: grownBy }] : [];
  });
}
