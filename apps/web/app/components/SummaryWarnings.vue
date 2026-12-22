<script setup lang="ts">
import type { Summary } from '#shared/types/api';

defineProps<{ warnings: Summary['warnings'] }>();
</script>

<template>
  <div v-if="warnings.uncovered.salesCount > 0 || warnings.failedSyncs.length > 0" class="space-y-3">
    <UAlert
      v-if="warnings.uncovered.salesCount > 0"
      color="warning"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      title="Прибыль предварительная"
      :description="`${pluralize(warnings.uncovered.salesCount, ['продажа', 'продажи', 'продаж'])} без поступления, не хватает ${formatQty(warnings.uncovered.qty)} Добавьте поступление, и себестоимость пересчитается.`"
    />
    <UAlert
      v-for="run in warnings.failedSyncs"
      :key="run.runId"
      color="error"
      variant="subtle"
      icon="i-lucide-cloud-off"
      :title="`Последняя загрузка ${run.name} не удалась`"
      :description="`${formatDateTime(run.finishedAt)} МСК. Продаж этой площадки может не хватать.`"
    />
  </div>
</template>
