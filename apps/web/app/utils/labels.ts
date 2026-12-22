import type { ExpenseType } from '#shared/types/api';

export const EXPENSE_LABELS: Record<ExpenseType, string> = {
  commission: 'Комиссия',
  logistics: 'Логистика',
  ads: 'Реклама',
};

export type SaleMetric = 'revenue' | 'cogs' | 'expenses' | 'profit' | 'margin' | ExpenseType;

export const METRIC_LABELS: Record<SaleMetric, string> = {
  revenue: 'Выручка',
  cogs: 'Себестоимость',
  expenses: 'Расходы',
  profit: 'Прибыль',
  margin: 'Маржа',
  ...EXPENSE_LABELS,
};
