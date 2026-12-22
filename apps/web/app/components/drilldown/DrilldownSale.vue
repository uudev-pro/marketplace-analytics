<script setup lang="ts">
import type { SaleBreakdown } from '#shared/types/api';

const props = defineProps<{ id: number }>();

const { data: sale, error, refresh } = useFetch<SaleBreakdown>(
  () => `/api/sales/${props.id}/breakdown`,
  { server: false, lazy: true },
);
</script>

<template>
  <AsyncSection :error="error" :loaded="Boolean(sale)" @retry="refresh()">
    <div v-if="sale" class="space-y-6">
      <div>
        <p class="font-medium text-highlighted">{{ sale.product.name }}</p>
        <p class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          {{ formatDate(sale.soldOn) }}
          <MarketplaceName :marketplace="sale.marketplace" />
          <span>{{ sale.source === 'import' ? `Загружена, № ${sale.externalId}` : 'Добавлена вручную' }}</span>
        </p>
      </div>

      <UAlert
        v-if="sale.uncoveredQty > 0"
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        title="Прибыль предварительная"
        :description="`Для ${formatQty(sale.uncoveredQty)} нет поступления. Добавьте его, и себестоимость пересчитается.`"
      />

      <dl class="text-sm">
        <div class="flex justify-between gap-4 py-2 font-medium text-highlighted">
          <dt>Выручка</dt>
          <dd>{{ formatMoney(sale.revenue) }}</dd>
        </div>
        <div class="flex justify-between gap-4 pb-3 ps-4 text-muted">
          <dt>{{ formatQty(sale.qty) }} по {{ formatMoney(sale.unitPrice) }}</dt>
          <dd>{{ formatMoney(sale.revenue) }}</dd>
        </div>

        <div class="flex justify-between gap-4 border-t border-default py-2 font-medium text-highlighted">
          <dt>Себестоимость</dt>
          <dd>{{ formatMoney(-sale.cogs) }}</dd>
        </div>
        <div
          v-for="lot in sale.lots"
          :key="lot.receiptId"
          class="flex justify-between gap-4 pb-2 ps-4 text-muted"
        >
          <dt>Партия от {{ formatDate(lot.receivedOn) }}, {{ formatQty(lot.qty) }} по {{ formatMoney(lot.unitCost) }}</dt>
          <dd>{{ formatMoney(lot.amount) }}</dd>
        </div>
        <div v-if="sale.uncoveredQty > 0" class="flex justify-between gap-4 pb-2 ps-4 text-warning">
          <dt>Без поступления, {{ formatQty(sale.uncoveredQty) }}</dt>
          <dd>{{ NO_VALUE }}</dd>
        </div>

        <div class="mt-1 flex justify-between gap-4 border-t border-default py-2 font-medium text-highlighted">
          <dt>Расходы</dt>
          <dd>{{ formatMoney(-sale.expenses) }}</dd>
        </div>
        <div
          v-for="line in sale.expenseLines"
          :key="line.type"
          class="flex justify-between gap-4 pb-2 ps-4 text-muted"
        >
          <dt>{{ EXPENSE_LABELS[line.type] }}</dt>
          <dd>{{ formatMoney(line.amount) }}</dd>
        </div>

        <div class="mt-1 flex justify-between gap-4 border-t-2 border-inverted pt-3 text-base font-semibold text-highlighted">
          <dt>Прибыль</dt>
          <dd :class="sale.profit < 0 && 'text-error'">{{ formatMoney(sale.profit) }}</dd>
        </div>
        <div class="flex justify-between gap-4 pt-1 text-muted">
          <dt>Маржа</dt>
          <dd>{{ formatPercent(sale.margin) }}</dd>
        </div>
      </dl>
    </div>
  </AsyncSection>
</template>
