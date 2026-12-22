<script setup lang="ts">
import type { Summary } from '#shared/types/api';

const props = defineProps<{ summary: Summary }>();

const { openSales, openStock } = useFigureDetails();
const { stockLabel } = usePeriod();

const isLoss = computed(() => props.summary.profit < 0);

/** Revenue split into parts. In a loss, costs alone fill the bar and no profit part is left. */
const parts = computed(() => {
  const { cogs, expenses, profit } = props.summary;
  const all = [
    { metric: 'cogs' as const, amount: cogs, color: 'bg-cogs' },
    { metric: 'expenses' as const, amount: expenses, color: 'bg-spend' },
    { metric: 'profit' as const, amount: Math.max(profit, 0), color: 'bg-profit' },
  ];
  const whole = all.reduce((sum, part) => sum + part.amount, 0);
  return all
    .filter((part) => part.amount > 0)
    .map((part) => ({ ...part, share: part.amount / whole }));
});

const terms = computed(() => [
  { metric: 'revenue' as const, sign: '', color: '' },
  { metric: 'cogs' as const, sign: '\u2212', color: 'bg-cogs' },
  { metric: 'expenses' as const, sign: '\u2212', color: 'bg-spend' },
  { metric: 'profit' as const, sign: '=', color: isLoss.value ? 'bg-error' : 'bg-profit' },
]);
</script>

<template>
  <section aria-label="Итоги периода">
    <div class="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
      <div>
        <h1 class="text-muted">Прибыль</h1>
        <p
          :class="['text-5xl font-semibold tracking-tight sm:text-7xl', isLoss ? 'text-error' : 'text-highlighted']"
          data-testid="profit"
        >
          <FigureButton label="Прибыль" @click="openSales('profit')">
            {{ formatMoney(summary.profit) }}
          </FigureButton>
        </p>
      </div>

      <dl class="flex gap-x-10 gap-y-4">
        <div>
          <dt class="text-sm text-muted">Маржа</dt>
          <dd class="mt-1 text-2xl font-medium text-highlighted" data-testid="margin">
            <FigureButton label="Маржа" @click="openSales('margin')">
              {{ formatPercent(summary.margin) }}
            </FigureButton>
          </dd>
        </div>
        <div>
          <dt class="text-sm text-muted">Деньги в остатках {{ stockLabel }}</dt>
          <dd class="mt-1 text-2xl font-medium text-highlighted" data-testid="stock-amount">
            <FigureButton label="Деньги в остатках" @click="openStock()">
              {{ formatMoney(summary.stock.amount) }}
            </FigureButton>
          </dd>
        </div>
      </dl>
    </div>

    <div v-if="parts.length > 0" class="mt-8 flex h-12 gap-0.5 sm:h-14">
      <UTooltip
        v-for="part in parts"
        :key="part.metric"
        :text="`${METRIC_LABELS[part.metric]}: ${formatMoney(part.amount)}, ${formatPercent(part.share)}`"
      >
        <button
          type="button"
          :class="['min-w-1 cursor-pointer transition-[width,filter] duration-300 first:rounded-s-sm last:rounded-e-sm hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary', part.color]"
          :style="{ width: `${part.share * 100}%` }"
          :aria-label="`${METRIC_LABELS[part.metric]}: ${formatMoney(part.amount)}, показать операции`"
          @click="openSales(part.metric)"
        />
      </UTooltip>
    </div>

    <dl class="mt-4 sm:grid sm:grid-cols-4">
      <div
        v-for="term in terms"
        :key="term.metric"
        class="flex items-baseline justify-between gap-3 border-b border-default py-2.5 last:border-b-0 last:font-semibold sm:block sm:border-0 sm:py-0"
      >
        <dt class="flex items-center gap-2 text-sm text-muted">
          <span v-if="term.color" :class="['size-2.5 rounded-xs', term.color]" aria-hidden="true" />
          {{ METRIC_LABELS[term.metric] }}
        </dt>
        <dd class="text-lg text-highlighted sm:mt-1 sm:text-xl" :data-testid="`term-${term.metric}`">
          <span v-if="term.sign" class="me-1.5 text-dimmed" aria-hidden="true">{{ term.sign }}</span>
          <FigureButton :label="METRIC_LABELS[term.metric]" @click="openSales(term.metric)">
            {{ formatMoney(summary[term.metric]) }}
          </FigureButton>
        </dd>
      </div>
    </dl>
  </section>
</template>
