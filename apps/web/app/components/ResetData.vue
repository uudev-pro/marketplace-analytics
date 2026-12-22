<script setup lang="ts">
const isOpen = ref(false);
const errorMessage = ref<string | null>(null);
const { pending, send } = useApiMutation();
const toast = useToast();

watch(isOpen, () => {
  errorMessage.value = null;
});

async function reset() {
  errorMessage.value = null;
  const { error } = await send('/api/demo/reset');
  if (error) {
    errorMessage.value = error.message;
    return;
  }
  toast.add({ title: 'Данные сброшены', color: 'success', icon: 'i-lucide-check' });
  isOpen.value = false;
}
</script>

<template>
  <UModal
    v-model:open="isOpen"
    title="Сбросить данные?"
    description="Все добавленные продажи, поступления и журнал загрузок удалятся. Останутся исходные данные из задания."
  >
    <UButton color="neutral" variant="ghost" icon="i-lucide-rotate-ccw" size="sm" aria-label="Сбросить данные">
      Сбросить<span class="hidden sm:inline"> данные</span>
    </UButton>
    <template v-if="errorMessage" #body>
      <UAlert color="error" variant="subtle" icon="i-lucide-triangle-alert" :description="errorMessage" />
    </template>
    <template #footer>
      <UButton color="error" :loading="pending" @click="reset">Сбросить данные</UButton>
      <UButton color="neutral" variant="ghost" @click="isOpen = false">Отмена</UButton>
    </template>
  </UModal>
</template>
