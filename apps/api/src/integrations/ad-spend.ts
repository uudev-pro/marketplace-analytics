export interface DailyAdSpend {
  listingId: string;
  day: string;
  amount: number;
}

interface SoldUnits {
  listingId: string;
  soldOn: string;
  qty: number;
}

function dayKey(listingId: string, day: string): string {
  return `${listingId}|${day}`;
}

/**
 * Both marketplaces report ad spend per product and day, not per sale. The spend is shared between
 * that day's sales of the product by quantity, and the shares always add up to the whole amount.
 */
export function shareAdSpend(sales: SoldUnits[], spend: DailyAdSpend[]): number[] {
  const days = new Map<string, { amount: number; qty: number; seenQty: number }>();
  for (const { listingId, day, amount } of spend) {
    const key = dayKey(listingId, day);
    const entry = days.get(key) ?? { amount: 0, qty: 0, seenQty: 0 };
    entry.amount += amount;
    days.set(key, entry);
  }
  for (const { listingId, soldOn, qty } of sales) {
    const entry = days.get(dayKey(listingId, soldOn));
    if (entry) entry.qty += qty;
  }

  return sales.map(({ listingId, soldOn, qty }) => {
    const entry = days.get(dayKey(listingId, soldOn));
    if (!entry) return 0;
    const shareBefore = Math.floor((entry.amount * entry.seenQty) / entry.qty);
    entry.seenQty += qty;
    return Math.floor((entry.amount * entry.seenQty) / entry.qty) - shareBefore;
  });
}
