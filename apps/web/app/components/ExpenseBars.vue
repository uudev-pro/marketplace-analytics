<script setup lang="ts">
import type { Summary } from '#shared/types/api';

const props = defineProps<{ expenses: Summary['expensesByType']; total: number }>();

const { openSales } = useFigureDetails();
const largest = computed(() => Math.max(...props.expenses.map((line) => line.amount), 1));
</script>

<template>
  <ul class="space-y-4">
    <li v-for="line in expenses" :key="line.type" :data-testid="`expense-${line.type}`">
      <div class="flex items-baseline justify-between gap-4 text-sm">
        <span class="text-highlighted">{{ EXPENSE_LABELS[line.type] }}</span>
        <span>
          <FigureButton
            class="font-semibold text-highlighted"
            :label="EXPENSE_LABELS[line.type]"
            @click="openSales(line.type)"
          >
            {{ formatMoney(line.amount) }}
          </FigureButton>
          <span class="ms-2 inline-block w-12 text-end text-muted">{{ formatPercent(line.amount / total) }}</span>
        </span>
      </div>
      <div class="mt-1.5 h-3" aria-hidden="true">
        <div class="h-full rounded-e-xs bg-spend" :style="{ width: `${(line.amount / largest) * 100}%` }" />
      </div>
    </li>
  </ul>
</template>
