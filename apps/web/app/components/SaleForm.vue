<script setup lang="ts">
import type { FormError } from '@nuxt/ui';

const isOpen = defineModel<boolean>('open', { required: true });

const { productItems, marketplaceItems } = useDirectory();
const { pending, send } = useApiMutation();
const toast = useToast();

interface SaleFields {
  soldOn: string;
  marketplace?: string;
  productId?: number;
  qty: string;
  unitPrice: string;
  commission: string;
  logistics: string;
  ads: string;
}

const emptyFields = (): SaleFields => ({
  soldOn: todayInMoscow(),
  marketplace: undefined,
  productId: undefined,
  qty: '1',
  unitPrice: '',
  commission: '0',
  logistics: '0',
  ads: '0',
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
    ...checkDate('soldOn', state.soldOn),
    ...checkChoice('marketplace', state.marketplace, 'Выберите площадку'),
    ...checkChoice('productId', state.productId, 'Выберите товар'),
    ...checkQty('qty', state.qty),
    ...checkMoney('unitPrice', state.unitPrice),
    ...checkMoney('commission', state.commission),
    ...checkMoney('logistics', state.logistics),
    ...checkMoney('ads', state.ads),
  ];
}

async function submit() {
  formError.value = null;
  const { error } = await send('/api/sales', {
    soldOn: state.soldOn,
    marketplace: state.marketplace,
    productId: state.productId,
    qty: Number(state.qty),
    unitPrice: parseRubles(state.unitPrice),
    commission: parseRubles(state.commission),
    logistics: parseRubles(state.logistics),
    ads: parseRubles(state.ads),
  });

  if (!error) {
    toast.add({ title: 'Продажа добавлена, показатели пересчитаны', color: 'success', icon: 'i-lucide-check' });
    isOpen.value = false;
  } else if (error.field && error.field in state) {
    form.value?.setErrors([{ name: error.field, message: error.message }]);
  } else {
    formError.value = error.message;
  }
}
</script>

<template>
  <UModal v-model:open="isOpen" title="Добавить продажу" description="Себестоимость спишется с самых старых партий.">
    <template #body>
      <UForm id="sale-form" ref="form" :state="state" :validate="validate" class="grid grid-cols-2 gap-4" @submit="submit">
        <UFormField name="soldOn" label="Дата" class="col-span-2 sm:col-span-1">
          <UInput v-model="state.soldOn" type="date" class="w-full" />
        </UFormField>
        <UFormField name="marketplace" label="Площадка" class="col-span-2 sm:col-span-1">
          <USelect v-model="state.marketplace" :items="marketplaceItems" placeholder="Выберите" class="w-full" />
        </UFormField>
        <UFormField name="productId" label="Товар" class="col-span-2">
          <USelect v-model="state.productId" :items="productItems" placeholder="Выберите" class="w-full" />
        </UFormField>
        <UFormField name="qty" label="Количество, шт.">
          <UInput v-model="state.qty" inputmode="numeric" autocomplete="off" class="w-full" />
        </UFormField>
        <UFormField name="unitPrice" label="Цена за штуку">
          <MoneyInput v-model="state.unitPrice" />
        </UFormField>

        <fieldset class="col-span-2 grid gap-4 sm:grid-cols-3">
          <legend class="mb-3 text-sm text-muted">Расходы за всю продажу, а не за штуку</legend>
          <UFormField name="commission" label="Комиссия">
            <MoneyInput v-model="state.commission" />
          </UFormField>
          <UFormField name="logistics" label="Логистика">
            <MoneyInput v-model="state.logistics" />
          </UFormField>
          <UFormField name="ads" label="Реклама">
            <MoneyInput v-model="state.ads" />
          </UFormField>
        </fieldset>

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
      <UButton type="submit" form="sale-form" :loading="pending">Добавить продажу</UButton>
      <UButton color="neutral" variant="ghost" @click="isOpen = false">Отмена</UButton>
    </template>
  </UModal>
</template>
