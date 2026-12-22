<script setup lang="ts">
import { ru } from '@nuxt/ui/locale';
</script>

<template>
  <UApp :locale="ru">
    <NuxtLoadingIndicator color="var(--ui-primary)" />
    <AppHeader />
    <UContainer as="main" class="space-y-8 py-6 sm:py-8">
      <NuxtPage />
    </UContainer>
    <DrilldownPanel />
  </UApp>
</template>
