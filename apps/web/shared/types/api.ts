/** Response shapes of the API. Every amount is an integer number of kopecks. */

export type ExpenseType = 'commission' | 'logistics' | 'ads';

export interface ProductRef {
  id: number;
  sku: string;
  name: string;
}

export interface Marketplace {
  code: string;
  name: string;
}

export interface Totals {
  revenue: number;
  cogs: number;
  expenses: number;
  profit: number;
  margin: number | null;
}

export interface Summary extends Totals {
  salesCount: number;
  qty: number;
  expensesByType: { type: ExpenseType; amount: number }[];
  stock: { qty: number; amount: number };
  warnings: {
    uncovered: { salesCount: number; qty: number };
    failedSyncs: { runId: number; marketplace: string; name: string; finishedAt: string }[];
  };
}

export interface ProductReport extends Totals {
  product: ProductRef;
  qty: number;
  uncoveredQty: number;
}

export interface MarketplaceReport extends Totals {
  marketplace: Marketplace;
  qty: number;
  uncoveredQty: number;
}

export interface StockLot {
  receiptId: number;
  receivedOn: string;
  qty: number;
  unitCost: number;
  amount: number;
}

export interface ProductStock {
  product: ProductRef;
  qty: number;
  amount: number;
  lots: StockLot[];
}

export interface StockReport {
  qty: number;
  amount: number;
  products: ProductStock[];
}

export interface Receipt {
  id: number;
  product: ProductRef;
  receivedOn: string;
  qty: number;
  unitCost: number;
  remainingQty: number;
  remainingAmount: number;
}

export type SaleExpenses = Record<ExpenseType, number>;

export interface SaleRow extends Totals, SaleExpenses {
  id: number;
  soldOn: string;
  marketplace: Marketplace;
  product: ProductRef;
  source: 'manual' | 'import';
  externalId: string | null;
  qty: number;
  unitPrice: number;
  uncoveredQty: number;
}

export interface SalesPage {
  items: SaleRow[];
  page: number;
  pageSize: number;
  totals: Totals & SaleExpenses & { count: number; qty: number };
}

export interface SaleBreakdown extends Totals {
  id: number;
  soldOn: string;
  marketplace: Marketplace;
  product: ProductRef;
  source: 'manual' | 'import';
  externalId: string | null;
  qty: number;
  unitPrice: number;
  uncoveredQty: number;
  lots: StockLot[];
  expenseLines: { type: ExpenseType; amount: number }[];
}

export type SyncScenario = 'initial' | 'corrected';

export interface SyncRun {
  id: number;
  marketplace: Marketplace;
  startedAt: string;
  finishedAt: string | null;
  status: 'running' | 'success' | 'failed';
  received: number;
  created: number;
  updated: number;
  skipped: number;
  error: string | null;
}

export interface ApiError {
  code: string;
  message: string;
  field: string | null;
}
