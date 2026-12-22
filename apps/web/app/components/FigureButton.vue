<script setup lang="ts">
defineProps<{
  /** Read by screen readers before the value, for example "Прибыль, Товар А". */
  label: string;
}>();
defineEmits<{ click: [] }>();
</script>

<template>
  <button
    type="button"
    class="cursor-pointer rounded-xs text-inherit decoration-dotted decoration-1 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    title="Показать операции"
    @click.stop="$emit('click')"
  >
    <span class="sr-only">{{ label }}: </span>
    <slot />
  </button>
</template>
