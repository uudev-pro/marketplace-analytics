import { describe, expect, it } from 'vitest';
import { calculateTotals, margin } from '../src/index.js';

describe('calculateTotals', () => {
  it('subtracts cost and expenses from revenue', () => {
    const totals = calculateTotals(6_900_00, 4_000_00, 1_290_00);

    expect(totals.profit).toBe(1_610_00);
    expect(totals.margin).toBeCloseTo(0.2333, 4);
  });

  it('has no margin when revenue is zero', () => {
    expect(margin(-100, 0)).toBeNull();
  });
});
