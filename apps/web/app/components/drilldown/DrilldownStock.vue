<script setup lang="ts">
import type { StockReport } from '#shared/types/api';
import type { DrilldownView } from '~/stores/drilldown';

const props = defineProps<{ view: Extract<DrilldownView, { kind: 'stock' }> }>();

const { data: stock, error, refresh } = useFetch<StockReport>('/api/reports/stock', {
  key: 'drilldown-stock',
  server: false,
  lazy: true,
  query: computed(() => ({ at: props.view.at })),
});
</script>

<template>
  <AsyncSection
    :error="error"
    :loaded="Boolean(stock)"
    :empty="stock?.products.length === 0"
    @retry="refresh()"
  >
    <template #empty>
      <UEmpty icon="i-lucide-package" title="Остатков нет" description="На эту дату на складе пусто." />
    </template>

    <template v-if="stock">
      <section v-for="item in stock.products" :key="item.product.id" class="mb-6">
        <h3 class="flex justify-between gap-4 font-medium text-highlighted">
          <span>{{ item.product.name }}, {{ formatQty(item.qty) }}</span>
          <span>{{ formatMoney(item.amount) }}</span>
        </h3>
        <ul class="mt-2 space-y-1.5 ps-4 text-sm text-muted">
          <li v-for="lot in item.lots" :key="lot.receiptId" class="flex justify-between gap-4">
            <span>Партия от {{ formatDate(lot.receivedOn) }}, {{ formatQty(lot.qty) }} по {{ formatMoney(lot.unitCost) }}</span>
            <span class="shrink-0">{{ formatMoney(lot.amount) }}</span>
          </li>
        </ul>
      </section>

      <div class="flex justify-between border-t-2 border-inverted pt-3 font-semibold text-highlighted">
        <span>Итого, {{ formatQty(stock.qty) }}</span>
        <span data-testid="drilldown-total">{{ formatMoney(stock.amount) }}</span>
      </div>
    </template>
  </AsyncSection>
</template>
