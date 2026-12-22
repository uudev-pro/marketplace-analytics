import { describe, expect, it } from 'vitest';
import {
  allocateFifo,
  findNewShortages,
  type Allocation,
  type Receipt,
  type RemainingLot,
  type Sale,
} from '../src/index.js';

const createdAt = new Date('2026-12-08T00:00:00Z');

function receipt(id: number, date: string, qty: number, unitCost: number): Receipt {
  return { id, date, qty, unitCost, createdAt };
}

function sale(id: number, date: string, qty: number): Sale {
  return { id, date, qty, createdAt };
}

function cost(lines: readonly (Allocation | RemainingLot)[]): number {
  return lines.reduce((sum, line) => sum + line.qty * line.unitCost, 0);
}

const receiptsA = [receipt(1, '2026-12-01', 1, 800_00), receipt(2, '2026-12-03', 3, 1_000_00)];
const salesA = [sale(1, '2026-12-05', 2), sale(2, '2026-12-06', 1)];

describe('allocateFifo', () => {
  it('takes the oldest lot first and splits a sale across lots', () => {
    const { allocations } = allocateFifo(receiptsA, salesA);
    const firstSale = allocations.filter((line) => line.saleId === 1);

    expect(firstSale).toEqual([
      { saleId: 1, receiptId: 1, qty: 1, unitCost: 800_00 },
      { saleId: 1, receiptId: 2, qty: 1, unitCost: 1_000_00 },
    ]);
    expect(cost(firstSale)).toBe(1_800_00);
  });

  it('keeps the unsold part of a lot', () => {
    const { remaining, shortages } = allocateFifo(receiptsA, salesA);

    expect(remaining).toEqual([{ receiptId: 2, qty: 1, unitCost: 1_000_00 }]);
    expect(shortages).toEqual([]);
  });

  it('re-costs later sales when a receipt is added in the past', () => {
    const backdated = receipt(3, '2026-12-02', 1, 900_00);
    const { allocations, remaining } = allocateFifo([...receiptsA, backdated], salesA);

    expect(cost(allocations.filter((line) => line.saleId === 1))).toBe(1_700_00);
    expect(cost(allocations.filter((line) => line.saleId === 2))).toBe(1_000_00);
    expect(cost(remaining)).toBe(2_000_00);
  });

  it('never uses a receipt dated after the sale', () => {
    const result = allocateFifo(
      [receipt(1, '2026-12-10', 5, 100)],
      [sale(1, '2026-12-09', 2)],
    );

    expect(result.allocations).toEqual([]);
    expect(result.shortages).toEqual([{ saleId: 1, date: '2026-12-09', qty: 2 }]);
    expect(result.remaining).toEqual([{ receiptId: 1, qty: 5, unitCost: 100 }]);
  });

  it('processes receipts before sales within one day', () => {
    const result = allocateFifo([receipt(9, '2026-12-05', 1, 100)], [sale(1, '2026-12-05', 1)]);

    expect(result.shortages).toEqual([]);
    expect(result.allocations).toHaveLength(1);
  });

  it('orders operations of one day by creation time, then by id', () => {
    const later = new Date('2026-12-08T01:00:00Z');
    const receipts = [
      { ...receipt(1, '2026-12-01', 1, 300), createdAt: later },
      receipt(3, '2026-12-01', 1, 200),
      receipt(2, '2026-12-01', 1, 100),
    ];
    const { allocations } = allocateFifo(receipts, [sale(1, '2026-12-02', 3)]);

    expect(allocations.map((line) => line.receiptId)).toEqual([2, 3, 1]);
  });

  it('covers what it can and reports the rest', () => {
    const result = allocateFifo([receipt(1, '2026-12-01', 1, 100)], [sale(1, '2026-12-02', 3)]);

    expect(result.allocations).toEqual([{ saleId: 1, receiptId: 1, qty: 1, unitCost: 100 }]);
    expect(result.shortages).toEqual([{ saleId: 1, date: '2026-12-02', qty: 2 }]);
  });

  it('does not depend on input order and does not mutate the input', () => {
    const reversed = [...receiptsA].reverse();
    const snapshot = structuredClone(reversed);

    expect(allocateFifo(reversed, [...salesA].reverse())).toEqual(allocateFifo(receiptsA, salesA));
    expect(reversed).toEqual(snapshot);
  });

  it('keeps purchases equal to cost of goods sold plus stock', () => {
    const { allocations, remaining } = allocateFifo(receiptsA, salesA);
    const purchased = receiptsA.reduce((sum, lot) => sum + lot.qty * lot.unitCost, 0);

    expect(cost(allocations) + cost(remaining)).toBe(purchased);
  });

  it.each([0, -1, 1.5, Number.NaN])('rejects quantity %s', (qty) => {
    expect(() => allocateFifo([receipt(1, '2026-12-01', qty, 100)], [])).toThrow(RangeError);
    expect(() => allocateFifo([], [sale(1, '2026-12-01', qty)])).toThrow(RangeError);
  });

  it.each([-1, 0.5])('rejects unit cost %s', (unitCost) => {
    expect(() => allocateFifo([receipt(1, '2026-12-01', 1, unitCost)], [])).toThrow(RangeError);
  });
});

describe('findNewShortages', () => {
  const shortage = (saleId: number, qty: number) => ({ saleId, date: '2026-12-06', qty });

  it('detects that a backdated sale leaves a later sale without stock', () => {
    const before = allocateFifo(receiptsA, salesA);
    const after = allocateFifo(receiptsA, [...salesA, sale(3, '2026-12-04', 2)]);

    expect(findNewShortages(before.shortages, after.shortages)).toEqual([
      { saleId: 2, date: '2026-12-06', qty: 1 },
    ]);
  });

  it('ignores shortages that already existed', () => {
    expect(findNewShortages([shortage(1, 2)], [shortage(1, 2)])).toEqual([]);
  });

  it('reports only the growth of an existing shortage', () => {
    expect(findNewShortages([shortage(1, 2)], [shortage(1, 5)])).toEqual([shortage(1, 3)]);
  });
});
