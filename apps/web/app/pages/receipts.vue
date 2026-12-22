<script setup lang="ts">
import type { Receipt } from '#shared/types/api';

useHead({ title: 'Поступления' });

const isFormOpen = ref(false);

const { data: receipts, error, status, refresh } = useFetch<Receipt[]>('/api/receipts', {
  key: 'receipts',
  lazy: true,
});
</script>

<template>
  <div class="space-y-6">
    <PageHeading title="Поступления">
      <UButton icon="i-lucide-plus" @click="isFormOpen = true">Добавить поступление</UButton>
    </PageHeading>

    <AsyncSection
      :error="error"
      :loaded="Boolean(receipts)"
      :pending="status === 'pending'"
      :empty="receipts?.length === 0"
      @retry="refresh()"
    >
      <template #empty>
        <UEmpty
          icon="i-lucide-package-plus"
          title="Поступлений нет"
          description="Добавьте первую партию, чтобы считать себестоимость продаж."
        />
      </template>

      <table v-if="receipts" class="w-full text-sm" data-testid="receipts">
        <caption class="sr-only">Партии товара, новые сверху</caption>
        <thead class="text-muted">
          <tr class="border-b border-accented">
            <th scope="col" class="py-2 ps-3 text-start font-normal">Партия</th>
            <th scope="col" class="hidden py-2 ps-3 text-end font-normal sm:table-cell">Количество</th>
            <th scope="col" class="hidden py-2 ps-3 text-end font-normal sm:table-cell">Цена за штуку</th>
            <th scope="col" class="py-2 ps-3 text-end font-normal">Осталось</th>
            <th scope="col" class="px-3 py-2 text-end font-normal">На сумму</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="receipt in receipts" :key="receipt.id" class="odd:bg-stripe">
            <th scope="row" class="py-3 ps-3 text-start font-medium text-highlighted">
              {{ receipt.product.name }}
              <span class="mt-0.5 block font-normal text-muted">
                {{ formatDate(receipt.receivedOn) }}<span class="sm:hidden">, {{ formatQty(receipt.qty) }} по {{ formatMoney(receipt.unitCost) }}</span>
              </span>
            </th>
            <td class="hidden py-3 ps-3 text-end sm:table-cell">{{ formatQty(receipt.qty) }}</td>
            <td class="hidden py-3 ps-3 text-end sm:table-cell">{{ formatMoney(receipt.unitCost) }}</td>
            <td class="whitespace-nowrap py-3 ps-3 text-end">
              <span v-if="receipt.remainingQty === 0" class="text-muted">Продано</span>
              <template v-else>{{ receipt.remainingQty }} из {{ receipt.qty }}</template>
            </td>
            <td class="whitespace-nowrap px-3 py-3 text-end font-semibold text-highlighted">
              {{ formatMoney(receipt.remainingAmount) }}
            </td>
          </tr>
        </tbody>
      </table>
    </AsyncSection>

    <ReceiptForm v-model:open="isFormOpen" />
  </div>
</template>
