<script setup lang="ts">
import type { SalesPage } from '#shared/types/api';

useHead({ title: 'Продажи' });

const PAGE_SIZE = 20;
const ALL = 'all';

const route = useRoute();
const router = useRouter();
const { period, setPeriod } = usePeriod();
const { openSale } = useFigureDetails();
const { productItems, marketplaceItems } = useDirectory();

const isFormOpen = ref(false);

function positiveInteger(value: unknown): number | undefined {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

const productId = computed(() => positiveInteger(route.query.productId));
const marketplace = computed(() =>
  typeof route.query.marketplace === 'string' ? route.query.marketplace : undefined,
);
const page = computed(() => positiveInteger(route.query.page) ?? 1);

function setQuery(patch: Record<string, string | number | undefined>) {
  return router.replace({ query: { ...route.query, page: undefined, ...patch } });
}

const productFilter = computed({
  get: () => productId.value ?? ALL,
  set: (value) => void setQuery({ productId: value === ALL ? undefined : value }),
});
const marketplaceFilter = computed({
  get: () => marketplace.value ?? ALL,
  set: (value) => void setQuery({ marketplace: value === ALL ? undefined : value }),
});

const hasFilters = computed(() =>
  Boolean(productId.value || marketplace.value || period.value.from || period.value.to),
);

async function clearFilters() {
  await setPeriod({});
  await setQuery({ productId: undefined, marketplace: undefined });
}

const { data, error, status, refresh } = useFetch<SalesPage>('/api/sales', {
  key: 'sales',
  lazy: true,
  query: computed(() => ({
    ...period.value,
    productId: productId.value,
    marketplace: marketplace.value,
    page: page.value,
    pageSize: PAGE_SIZE,
  })),
});

const details = ['revenue', 'cogs', 'expenses'] as const;
</script>

<template>
  <div class="space-y-6">
    <PageHeading title="Продажи">
      <UButton icon="i-lucide-plus" @click="isFormOpen = true">Добавить продажу</UButton>
    </PageHeading>

    <PeriodPicker />
    <div class="grid grid-cols-2 gap-3 sm:flex">
      <USelect
        v-model="productFilter"
        aria-label="Товар"
        class="sm:w-48"
        :items="[{ label: 'Все товары', value: ALL }, ...productItems]"
      />
      <USelect
        v-model="marketplaceFilter"
        aria-label="Площадка"
        class="sm:w-48"
        :items="[{ label: 'Все площадки', value: ALL }, ...marketplaceItems]"
      />
    </div>

    <AsyncSection
      :error="error"
      :loaded="Boolean(data)"
      :pending="status === 'pending'"
      :empty="data?.totals.count === 0"
      @retry="refresh()"
    >
      <template #empty>
        <UEmpty
          icon="i-lucide-receipt"
          title="Продаж нет"
          :description="hasFilters ? 'По выбранным условиям ничего не нашлось.' : 'Добавьте первую продажу или загрузите их с площадок.'"
          :actions="hasFilters ? [{ label: 'Сбросить фильтры', color: 'neutral', variant: 'subtle', onClick: clearFilters }] : []"
        />
      </template>

      <template v-if="data">
        <table class="w-full text-sm" data-testid="sales">
          <caption class="sr-only">Продажи, новые сверху. Нажмите на строку, чтобы увидеть расчёт</caption>
          <thead class="text-muted">
            <tr class="border-b border-accented">
              <th scope="col" class="py-2 ps-3 text-start font-normal">Продажа</th>
              <th v-for="metric in details" :key="metric" scope="col" class="hidden py-2 ps-3 text-end font-normal md:table-cell">
                {{ METRIC_LABELS[metric] }}
              </th>
              <th scope="col" class="py-2 pe-3 ps-3 text-end font-normal sm:pe-0">Прибыль</th>
              <th scope="col" class="hidden px-3 py-2 text-end font-normal sm:table-cell">Маржа</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="sale in data.items"
              :key="sale.id"
              class="cursor-pointer odd:bg-stripe hover:bg-elevated"
              @click="openSale(sale.id)"
            >
              <th scope="row" class="py-3 ps-3 text-start font-normal">
                <button
                  type="button"
                  class="cursor-pointer rounded-xs text-start font-medium text-highlighted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  @click.stop="openSale(sale.id)"
                >
                  {{ sale.product.name }}, {{ formatQty(sale.qty) }} по {{ formatMoney(sale.unitPrice) }}
                </button>
                <span class="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
                  {{ formatDate(sale.soldOn) }}
                  <MarketplaceName :marketplace="sale.marketplace" />
                  <ProvisionalBadge :uncovered-qty="sale.uncoveredQty" />
                </span>
              </th>
              <td v-for="metric in details" :key="metric" class="hidden py-3 ps-3 text-end md:table-cell">
                {{ formatMoney(sale[metric]) }}
              </td>
              <td :class="['whitespace-nowrap py-3 pe-3 ps-3 text-end font-semibold sm:pe-0', sale.profit < 0 ? 'text-error' : 'text-highlighted']">
                {{ formatMoney(sale.profit) }}
              </td>
              <td class="hidden px-3 py-3 text-end sm:table-cell">{{ formatPercent(sale.margin) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="border-t-2 border-inverted font-semibold text-highlighted">
              <th scope="row" class="py-3 ps-3 text-start">
                Итого, {{ pluralize(data.totals.count, ['продажа', 'продажи', 'продаж']) }}
              </th>
              <td v-for="metric in details" :key="metric" class="hidden py-3 ps-3 text-end md:table-cell">
                {{ formatMoney(data.totals[metric]) }}
              </td>
              <td class="whitespace-nowrap py-3 pe-3 ps-3 text-end sm:pe-0">{{ formatMoney(data.totals.profit) }}</td>
              <td class="hidden px-3 py-3 text-end sm:table-cell">{{ formatPercent(data.totals.margin) }}</td>
            </tr>
          </tfoot>
        </table>

        <UPagination
          v-if="data.totals.count > PAGE_SIZE"
          class="mt-6"
          :page="page"
          :total="data.totals.count"
          :items-per-page="PAGE_SIZE"
          @update:page="(value: number) => setQuery({ page: value === 1 ? undefined : value })"
        />
      </template>
    </AsyncSection>

    <SaleForm v-model:open="isFormOpen" />
  </div>
</template>
