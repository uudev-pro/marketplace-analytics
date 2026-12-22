<script setup lang="ts">
const props = defineProps<{
  error?: unknown;
  loaded: boolean;
  empty?: boolean;
  /** Dims the previous data while new data is on its way. */
  pending?: boolean;
}>();
defineEmits<{ retry: [] }>();

const message = computed(() => toApiError(props.error).message);
</script>

<template>
  <UAlert
    v-if="error"
    color="error"
    variant="subtle"
    icon="i-lucide-triangle-alert"
    title="Данные не загрузились"
    :description="message"
    :actions="[{ label: 'Повторить', color: 'error', variant: 'solid', onClick: () => $emit('retry') }]"
  />
  <div v-else-if="!loaded" role="status" aria-label="Загрузка">
    <slot name="loading">
      <div class="space-y-3 py-2">
        <USkeleton v-for="index in 3" :key="index" class="h-10 w-full" />
      </div>
    </slot>
  </div>
  <slot v-else-if="empty" name="empty" />
  <div v-else :class="['transition-opacity', pending && 'opacity-60']" :aria-busy="pending">
    <slot />
  </div>
</template>
