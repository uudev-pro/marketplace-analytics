<script setup lang="ts">
import type { NuxtError } from '#app';

const props = defineProps<{ error: NuxtError }>();

const isMissing = computed(() => props.error.statusCode === 404);
</script>

<template>
  <UContainer as="main" class="py-24">
    <h1 class="text-2xl font-semibold text-highlighted">
      {{ isMissing ? 'Такой страницы нет' : 'Страница не открылась' }}
    </h1>
    <p class="mt-2 text-muted">
      {{ isMissing ? 'Проверьте адрес или вернитесь к обзору.' : 'Обновите страницу. Если не поможет, вернитесь к обзору.' }}
    </p>
    <UButton class="mt-6" @click="clearError({ redirect: '/' })">Открыть обзор</UButton>
  </UContainer>
</template>
