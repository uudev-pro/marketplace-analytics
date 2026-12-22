<script setup lang="ts">
const { period } = usePeriod();

const sections = [
  { label: 'Обзор', path: '/' },
  { label: 'Продажи', path: '/sales' },
  { label: 'Поступления', path: '/receipts' },
  { label: 'Остатки', path: '/stock' },
  { label: 'Загрузки', path: '/sync' },
];

const route = useRoute();
const nav = useTemplateRef('nav');

// On a phone the sections do not fit in one row, so the current one could be out of sight.
function revealCurrentSection() {
  nav.value
    ?.querySelector('[aria-current="page"]')
    ?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

onMounted(revealCurrentSection);
watch(() => route.path, revealCurrentSection, { flush: 'post' });
</script>

<template>
  <header class="border-b border-default bg-default">
    <UContainer class="flex flex-wrap items-center gap-x-3 md:gap-x-8">
      <NuxtLink
        :to="{ path: '/', query: period }"
        class="flex h-(--ui-header-height) items-center font-semibold text-highlighted"
      >
        Аналитика продаж
      </NuxtLink>

      <div class="ms-auto flex items-center gap-1 md:order-last">
        <ResetData />
        <UColorModeButton aria-label="Сменить тему" />
      </div>

      <nav
        ref="nav"
        aria-label="Разделы"
        class="-mx-4 flex w-[calc(100%+2rem)] gap-5 overflow-x-auto px-4 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6 md:mx-0 md:w-auto md:px-0"
      >
        <NuxtLink
          v-for="section in sections"
          :key="section.path"
          :to="{ path: section.path, query: period }"
          class="-mb-px flex h-11 shrink-0 items-center border-b-2 border-transparent text-sm text-muted hover:text-highlighted md:h-(--ui-header-height)"
          exact-active-class="border-primary! text-highlighted! font-medium"
        >
          {{ section.label }}
        </NuxtLink>
      </nav>
    </UContainer>
  </header>
</template>
