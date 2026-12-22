<script setup lang="ts">
const drilldown = useDrilldownStore();
const { isOpen, current, canGoBack } = storeToRefs(drilldown);

const title = computed(() => {
  const view = current.value;
  switch (view?.kind) {
    case 'sales':
      return view.subject
        ? `${METRIC_LABELS[view.metric]}: ${view.subject}`
        : METRIC_LABELS[view.metric];
    case 'stock':
      return 'Деньги в остатках';
    case 'sale':
      return 'Расчёт продажи';
    default:
      return '';
  }
});

const description = computed(() => {
  const view = current.value;
  switch (view?.kind) {
    case 'sales':
      return `Операции ${view.periodLabel}`;
    case 'stock':
      return `Партии ${view.stockLabel}`;
    case 'sale':
      return 'Партии, расходы и прибыль';
    default:
      return '';
  }
});
</script>

<template>
  <USlideover
    v-model:open="isOpen"
    :title="title"
    :description="description"
    :ui="{ content: 'sm:max-w-lg' }"
  >
    <template #body>
      <UButton
        v-if="canGoBack"
        class="-ms-2 mb-4"
        size="sm"
        color="neutral"
        variant="ghost"
        icon="i-lucide-arrow-left"
        @click="drilldown.back()"
      >
        К списку операций
      </UButton>

      <DrilldownSales
        v-if="current?.kind === 'sales'"
        :view="current"
        @select="drilldown.push({ kind: 'sale', id: $event })"
      />
      <DrilldownStock v-else-if="current?.kind === 'stock'" :view="current" />
      <DrilldownSale v-else-if="current?.kind === 'sale'" :id="current.id" :key="current.id" />
    </template>
  </USlideover>
</template>
