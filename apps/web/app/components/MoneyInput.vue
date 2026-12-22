<script setup lang="ts">
const text = defineModel<string>({ required: true });
</script>

<template>
  <UInput v-model="text" class="w-full" inputmode="decimal" autocomplete="off" placeholder="0">
    <template #trailing>
      <span class="text-muted">₽</span>
    </template>
  </UInput>
</template>
