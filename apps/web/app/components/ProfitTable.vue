<script setup lang="ts">
import type { Totals } from '#shared/types/api';
import type { SaleMetric } from '~/utils/labels';

export interface ProfitTableRow extends Totals {
  key: string;
  name: string;
  qty: number;
  uncoveredQty: number;
}

const props = defineProps<{ caption: string; nameLabel: string; rows: ProfitTableRow[] }>();
defineEmits<{ open: [row: ProfitTableRow, metric: SaleMetric] }>();

const largest = computed(() => Math.max(...props.rows.map((row) => Math.abs(row.profit)), 1));

const details = ['revenue', 'cogs', 'expenses'] as const;
</script>

<template>
  <table class="w-full text-sm">
    <caption class="sr-only">{{ caption }}</caption>
    <thead class="text-muted">
      <tr class="border-b border-accented">
        <th scope="col" class="py-2 ps-3 text-start font-normal">{{ nameLabel }}</th>
        <th scope="col" class="py-2 ps-3 text-end font-normal">
          <span class="block sm:w-24">Прибыль</span>
        </th>
        <th
          v-for="metric in details"
          :key="metric"
          scope="col"
          class="hidden py-2 ps-3 text-end font-normal md:table-cell"
        >
          {{ METRIC_LABELS[metric] }}
        </th>
        <th scope="col" class="py-2 px-3 text-end font-normal">Маржа</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in rows" :key="row.key" class="odd:bg-stripe">
        <th scope="row" class="py-3 ps-3 text-start font-medium text-highlighted">
          <slot name="name" :row="row">{{ row.name }}</slot>
          <span class="mt-0.5 block text-xs font-normal text-muted">{{ formatQty(row.qty) }}</span>
          <ProvisionalBadge class="mt-1" :uncovered-qty="row.uncoveredQty" />
        </th>
        <td class="py-3 ps-3 sm:w-2/5">
          <div class="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
            <span
              :class="['w-24 shrink-0 text-end font-semibold', row.profit < 0 ? 'text-error' : 'text-highlighted']"
            >
              <FigureButton :label="`Прибыль, ${row.name}`" @click="$emit('open', row, 'profit')">
                {{ formatMoney(row.profit) }}
              </FigureButton>
            </span>
            <span class="hidden h-3 grow sm:block" aria-hidden="true">
              <span
                :class="['block h-full rounded-e-xs', row.profit < 0 ? 'bg-error' : 'bg-profit']"
                :style="{ width: `${(Math.abs(row.profit) / largest) * 100}%` }"
              />
            </span>
          </div>
        </td>
        <td v-for="metric in details" :key="metric" class="hidden py-3 ps-3 text-end md:table-cell">
          <FigureButton :label="`${METRIC_LABELS[metric]}, ${row.name}`" @click="$emit('open', row, metric)">
            {{ formatMoney(row[metric]) }}
          </FigureButton>
        </td>
        <td class="px-3 py-3 text-end">
          <FigureButton :label="`Маржа, ${row.name}`" @click="$emit('open', row, 'margin')">
            {{ formatPercent(row.margin) }}
          </FigureButton>
        </td>
      </tr>
    </tbody>
  </table>
</template>
