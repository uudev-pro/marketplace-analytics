<script setup lang="ts">
import type { FormError } from '@nuxt/ui';

const isOpen = defineModel<boolean>('open', { required: true });

const { productItems } = useDirectory();
const { saving, create } = useCreateOperation('/api/receipts');
const toast = useToast();

interface ReceiptFields {
  receivedOn: string;
  productId?: number;
  qty: string;
  unitCost: string;
}

const emptyFields = (): ReceiptFields => ({
  receivedOn: todayInMoscow(),
  productId: undefined,
  qty: '1',
  unitCost: '',
});

const state = reactive(emptyFields());
const form = useTemplateRef('form');
const formError = ref<string | null>(null);

watch(isOpen, (open) => {
  if (!open) return;
  Object.assign(state, emptyFields());
  formError.value = null;
});

function validate(): FormError[] {
  return [
    ...checkDate('receivedOn', state.receivedOn),
    ...checkChoice('productId', state.productId, 'Выберите товар'),
    ...checkQty('qty', state.qty),
    ...checkMoney('unitCost', state.unitCost),
  ];
}

async function submit() {
  formError.value = null;
  const error = await create({
    receivedOn: state.receivedOn,
    productId: state.productId,
    qty: Number(state.qty),
    unitCost: parseRubles(state.unitCost),
  });

  if (!error) {
    toast.add({ title: 'Поступление добавлено, показатели пересчитаны', color: 'success', icon: 'i-lucide-check' });
    isOpen.value = false;
  } else if (error.field && error.field in state) {
    form.value?.setErrors([{ name: error.field, message: error.message }]);
  } else {
    formError.value = error.message;
  }
}
</script>

<template>
  <UModal
    v-model:open="isOpen"
    title="Добавить поступление"
    description="Если дата в прошлом, себестоимость более поздних продаж пересчитается."
  >
    <template #body>
      <UForm id="receipt-form" ref="form" :state="state" :validate="validate" class="grid grid-cols-2 gap-4" @submit="submit">
        <UFormField name="receivedOn" label="Дата" class="col-span-2 sm:col-span-1">
          <UInput v-model="state.receivedOn" type="date" class="w-full" />
        </UFormField>
        <UFormField name="productId" label="Товар" class="col-span-2 sm:col-span-1">
          <USelect v-model="state.productId" :items="productItems" placeholder="Выберите" class="w-full" />
        </UFormField>
        <UFormField name="qty" label="Количество, шт.">
          <UInput v-model="state.qty" inputmode="numeric" autocomplete="off" class="w-full" />
        </UFormField>
        <UFormField name="unitCost" label="Закупочная цена за штуку">
          <MoneyInput v-model="state.unitCost" />
        </UFormField>
        <UAlert
          v-if="formError"
          class="col-span-2"
          color="error"
          variant="subtle"
          icon="i-lucide-triangle-alert"
          :description="formError"
        />
      </UForm>
    </template>
    <template #footer>
      <UButton type="submit" form="receipt-form" :loading="saving">Добавить поступление</UButton>
      <UButton color="neutral" variant="ghost" @click="isOpen = false">Отмена</UButton>
    </template>
  </UModal>
</template>
