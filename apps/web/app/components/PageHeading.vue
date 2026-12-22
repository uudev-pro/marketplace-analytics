<script setup lang="ts">
defineProps<{ title: string }>();
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h1 class="text-2xl font-semibold text-highlighted">{{ title }}</h1>
    <slot />
  </div>
</template>
