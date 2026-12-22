<script setup lang="ts">
import type { SalesPage, Totals } from '#shared/types/api';
import type { DrilldownView } from '~/stores/drilldown';
import type { SaleMetric } from '~/utils/labels';

const props = defineProps<{ view: Extract<DrilldownView, { kind: 'sales' }> }>();
defineEmits<{ select: [saleId: number] }>();

const PAGE_SIZE = 20;
const page = ref(1);

const { data, error, status, refresh } = useFetch<SalesPage>('/api/sales', {
  key: 'drilldown-sales',
  server: false,
  lazy: true,
  query: computed(() => ({
    ...props.view.period,
    productId: props.view.productId,
    marketplace: props.view.marketplace,
    page: page.value,
    pageSize: PAGE_SIZE,
  })),
});

function show(amounts: Totals & Record<Exclude<SaleMetric, 'margin'>, number>): string {
  const { metric } = props.view;
  return metric === 'margin' ? formatPercent(amounts.margin) : formatMoney(amounts[metric]);
}
</script>

<template>
  <AsyncSection
    :error="error"
    :loaded="Boolean(data)"
    :pending="status === 'pending'"
    :empty="data?.totals.count === 0"
    @retry="refresh()"
  >
    <template #empty>
      <UEmpty
        icon="i-lucide-receipt"
        title="Операций нет"
        description="За выбранный период продаж не было. Выберите другой период."
      />
    </template>

    <template v-if="data">
      <ul class="divide-y divide-default">
        <li v-for="sale in data.items" :key="sale.id">
          <button
            type="button"
            class="flex w-full cursor-pointer items-start justify-between gap-4 rounded-xs py-3 text-start hover:bg-stripe focus-visible:outline-2 focus-visible:outline-primary"
            @click="$emit('select', sale.id)"
          >
            <span class="min-w-0 text-sm">
              <span class="block font-medium text-highlighted">
                {{ sale.product.name }}, {{ formatQty(sale.qty) }} по {{ formatMoney(sale.unitPrice) }}
              </span>
              <span class="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
                {{ formatDate(sale.soldOn) }}
                <MarketplaceName :marketplace="sale.marketplace" />
                <ProvisionalBadge :uncovered-qty="sale.uncoveredQty" />
              </span>
            </span>
            <span class="shrink-0 font-medium text-highlighted">{{ show(sale) }}</span>
          </button>
        </li>
      </ul>

      <div class="mt-1 flex justify-between border-t-2 border-inverted pt-3 font-semibold text-highlighted">
        <span>{{ view.metric === 'margin' ? 'По всем операциям' : 'Итого' }}, {{ pluralize(data.totals.count, ['продажа', 'продажи', 'продаж']) }}</span>
        <span data-testid="drilldown-total">{{ show(data.totals) }}</span>
      </div>
      <p v-if="view.metric === 'margin'" class="mt-2 text-sm text-muted">
        Прибыль {{ formatMoney(data.totals.profit) }} / выручка {{ formatMoney(data.totals.revenue) }}
      </p>

      <UPagination
        v-if="data.totals.count > PAGE_SIZE"
        v-model:page="page"
        class="mt-6"
        size="sm"
        :total="data.totals.count"
        :items-per-page="PAGE_SIZE"
      />
    </template>
  </AsyncSection>
</template>
