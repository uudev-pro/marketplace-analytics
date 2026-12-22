import { isIsoDate } from '~/utils/dates';

export type Period = {
  from?: string;
  to?: string;
};

/** The selected period. The page address is the only place it is stored. */
export function usePeriod() {
  const route = useRoute();
  const router = useRouter();

  const period = computed<Period>(() => {
    const from = isIsoDate(route.query.from) ? route.query.from : undefined;
    const to = isIsoDate(route.query.to) ? route.query.to : undefined;
    return from && to && from > to ? { from: to, to: from } : { from, to };
  });

  const periodLabel = computed(() => {
    const { from, to } = period.value;
    if (from && from === to) return `за ${formatDate(from)}`;
    if (from && to) return `с ${formatDate(from)} по ${formatDate(to)}`;
    if (from) return `с ${formatDate(from)}`;
    if (to) return `по ${formatDate(to)}`;
    return 'за весь период';
  });

  const stockLabel = computed(() =>
    period.value.to ? `на конец ${formatDate(period.value.to)}` : 'на сегодня',
  );

  function setPeriod({ from, to }: Period) {
    return router.replace({ query: { ...route.query, from, to, page: undefined } });
  }

  return { period, periodLabel, stockLabel, setPeriod };
}
