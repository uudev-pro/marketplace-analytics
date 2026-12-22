import type { SaleMetric } from '~/utils/labels';

interface FigureFilter {
  productId?: number;
  marketplace?: string;
  subject?: string;
}

/** Opens the operations behind a figure for the period selected on the page. */
export function useFigureDetails() {
  const drilldown = useDrilldownStore();
  const { period, periodLabel, stockLabel } = usePeriod();

  function openSales(metric: SaleMetric, filter: FigureFilter = {}) {
    drilldown.open({
      kind: 'sales',
      metric,
      period: period.value,
      periodLabel: periodLabel.value,
      ...filter,
    });
  }

  function openStock() {
    drilldown.open({ kind: 'stock', at: period.value.to, stockLabel: stockLabel.value });
  }

  function openSale(id: number) {
    drilldown.open({ kind: 'sale', id });
  }

  return { openSales, openStock, openSale };
}
