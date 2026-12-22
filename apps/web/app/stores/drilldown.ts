import { defineStore } from 'pinia';
import type { Period } from '~/composables/usePeriod';
import type { SaleMetric } from '~/utils/labels';

export type DrilldownView
  = | {
    kind: 'sales';
    metric: SaleMetric;
    period: Period;
    periodLabel: string;
    productId?: number;
    marketplace?: string;
    /** What the figure is about, for example a product name. */
    subject?: string;
  }
  | { kind: 'stock'; at?: string; stockLabel: string }
  | { kind: 'sale'; id: number };

/** The side panel that explains a figure. Views stack up: figure -> sale -> back to the figure. */
export const useDrilldownStore = defineStore('drilldown', () => {
  const isOpen = ref(false);
  const stack = ref<DrilldownView[]>([]);

  const current = computed(() => stack.value.at(-1));
  const canGoBack = computed(() => stack.value.length > 1);

  function open(view: DrilldownView) {
    stack.value = [view];
    isOpen.value = true;
  }

  function push(view: DrilldownView) {
    stack.value.push(view);
  }

  function back() {
    if (canGoBack.value) stack.value.pop();
  }

  return { isOpen, current, canGoBack, open, push, back };
});
