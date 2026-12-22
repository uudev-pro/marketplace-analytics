<script setup lang="ts">
import type { StockReport } from '#shared/types/api';

useHead({ title: 'Остатки' });

const { period, stockLabel } = usePeriod();

const { data: stock, error, status, refresh } = useFetch<StockReport>('/api/reports/stock', {
  key: 'stock',
  lazy: true,
  query: computed(() => ({ at: period.value.to })),
});

const opened = ref(new Set<number>());

function toggle(productId: number) {
  if (!opened.value.delete(productId)) opened.value.add(productId);
}
</script>

<template>
  <div class="space-y-6">
    <PageHeading title="Остатки" />
    <PeriodPicker />

    <AsyncSection
      :error="error"
      :loaded="Boolean(stock)"
      :pending="status === 'pending'"
      :empty="stock?.products.length === 0"
      @retry="refresh()"
    >
      <template #empty>
        <UEmpty icon="i-lucide-package" title="Остатков нет" :description="`Товара ${stockLabel} на складе не было.`" />
      </template>

      <template v-if="stock">
        <p class="mb-6">
          <span class="text-sm text-muted">Деньги в остатках {{ stockLabel }}</span>
          <span class="mt-1 block text-4xl font-semibold tracking-tight text-highlighted" data-testid="stock-total">
            {{ formatMoney(stock.amount) }}
          </span>
        </p>

        <table class="w-full text-sm" data-testid="stock">
          <caption class="sr-only">Остатки по товарам. Раскройте товар, чтобы увидеть партии</caption>
          <thead class="text-muted">
            <tr class="border-b border-accented">
              <th scope="col" class="py-2 ps-3 text-start font-normal">Товар</th>
              <th scope="col" class="py-2 ps-3 text-end font-normal">Количество</th>
              <th scope="col" class="px-3 py-2 text-end font-normal">Стоимость</th>
            </tr>
          </thead>
          <tbody v-for="item in stock.products" :key="item.product.id" class="odd:bg-stripe">
            <tr class="cursor-pointer" @click="toggle(item.product.id)">
              <th scope="row" class="py-3 ps-3 text-start font-medium text-highlighted">
                <button
                  type="button"
                  class="flex cursor-pointer items-center gap-2 rounded-xs text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  :aria-expanded="opened.has(item.product.id)"
                  @click.stop="toggle(item.product.id)"
                >
                  <UIcon
                    name="i-lucide-chevron-right"
                    :class="['size-4 text-muted transition-transform', opened.has(item.product.id) && 'rotate-90']"
                  />
                  {{ item.product.name }}
                </button>
              </th>
              <td class="py-3 ps-3 text-end">{{ formatQty(item.qty) }}</td>
              <td class="px-3 py-3 text-end font-semibold text-highlighted">{{ formatMoney(item.amount) }}</td>
            </tr>
            <template v-if="opened.has(item.product.id)">
              <tr v-for="lot in item.lots" :key="lot.receiptId" class="text-muted">
                <td class="pb-3 ps-9">Партия от {{ formatDate(lot.receivedOn) }} по {{ formatMoney(lot.unitCost) }}</td>
                <td class="pb-3 ps-3 text-end">{{ formatQty(lot.qty) }}</td>
                <td class="px-3 pb-3 text-end">{{ formatMoney(lot.amount) }}</td>
              </tr>
            </template>
          </tbody>
        </table>
      </template>
    </AsyncSection>
  </div>
</template>
