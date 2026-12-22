<script setup lang="ts">
defineProps<{ uncoveredQty: number }>();
</script>

<template>
  <UTooltip
    v-if="uncoveredQty > 0"
    :text="`Для ${formatQty(uncoveredQty)} нет поступления. Себестоимость неполная, прибыль может стать меньше`"
  >
    <UBadge color="warning" variant="subtle" size="sm" icon="i-lucide-triangle-alert">
      Предварительно
    </UBadge>
  </UTooltip>
</template>
