<script setup lang="ts">
import type { Period } from '~/composables/usePeriod';

const { period, setPeriod } = usePeriod();

const today = todayInMoscow();
const presets: { label: string; period: Period }[] = [
  { label: 'Весь период', period: {} },
  { label: 'Сегодня', period: { from: today, to: today } },
  { label: '7 дней', period: { from: addDays(today, -6), to: today } },
  { label: 'Этот месяц', period: { from: startOfMonth(today), to: today } },
];

function isActive(preset: Period): boolean {
  return preset.from === period.value.from && preset.to === period.value.to;
}

/** An end that would cross the other one moves it along instead of failing. */
function changeFrom(value: string) {
  const from = value || undefined;
  const { to } = period.value;
  void setPeriod({ from, to: from && to && to < from ? from : to });
}

function changeTo(value: string) {
  const to = value || undefined;
  const { from } = period.value;
  void setPeriod({ from: from && to && from > to ? to : from, to });
}
</script>

<template>
  <section aria-label="Период" class="flex flex-wrap items-center gap-x-6 gap-y-3">
    <div class="-mx-1 flex flex-wrap gap-1">
      <UButton
        v-for="preset in presets"
        :key="preset.label"
        size="sm"
        color="neutral"
        :variant="isActive(preset.period) ? 'solid' : 'ghost'"
        :aria-pressed="isActive(preset.period)"
        @click="setPeriod(preset.period)"
      >
        {{ preset.label }}
      </UButton>
    </div>

    <div class="flex w-full items-center gap-2 text-sm text-muted sm:w-auto">
      <label for="period-from">с</label>
      <UInput
        id="period-from"
        type="date"
        size="sm"
        class="min-w-0 flex-1"
        :model-value="period.from ?? ''"
        @change="changeFrom(($event.target as HTMLInputElement).value)"
      />
      <label for="period-to">по</label>
      <UInput
        id="period-to"
        type="date"
        size="sm"
        class="min-w-0 flex-1"
        :model-value="period.to ?? ''"
        @change="changeTo(($event.target as HTMLInputElement).value)"
      />
    </div>
  </section>
</template>
