<script setup lang="ts">
import type { Marketplace } from '#shared/types/api';

const props = defineProps<{ marketplace: Marketplace }>();

const KNOWN_COLORS: Record<string, string> = { ozon: 'bg-ozon', wb: 'bg-wb' };
const color = computed(() => KNOWN_COLORS[props.marketplace.code] ?? 'bg-inverted');
</script>

<template>
  <span class="inline-flex items-center gap-1.5 whitespace-nowrap">
    <span :class="['size-2 shrink-0 rounded-full', color]" aria-hidden="true" />
    {{ marketplace.name }}
  </span>
</template>
