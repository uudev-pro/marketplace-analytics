export interface SaleTotals {
  revenue: number;
  cogs: number;
  expenses: number;
  profit: number;
  /** Share of revenue, e.g. 0.233. `null` when there is no revenue to divide by. */
  margin: number | null;
}

export function margin(profit: number, revenue: number): number | null {
  return revenue === 0 ? null : profit / revenue;
}

/** All amounts are kopecks. */
export function calculateTotals(revenue: number, cogs: number, expenses: number): SaleTotals {
  const profit = revenue - cogs - expenses;
  return { revenue, cogs, expenses, profit, margin: margin(profit, revenue) };
}
