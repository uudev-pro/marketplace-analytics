<script setup lang="ts">
import type { MarketplaceReport, ProductReport, Summary } from '#shared/types/api';
import type { ProfitTableRow } from '~/components/ProfitTable.vue';

useHead({ title: 'Обзор' });

const { period, setPeriod } = usePeriod();
const { openSales } = useFigureDetails();

const summary = useFetch<Summary>('/api/reports/summary', { query: period, lazy: true });
const byProduct = useFetch<ProductReport[]>('/api/reports/by-product', { query: period, lazy: true });
const byMarketplace = useFetch<MarketplaceReport[]>('/api/reports/by-marketplace', {
  query: period,
  lazy: true,
});

const { data: totals, error, status, refresh } = summary;
const { data: products, error: productsError, status: productsStatus, refresh: refreshProducts } = byProduct;
const { data: marketplaces, error: marketplacesError, status: marketplacesStatus, refresh: refreshMarketplaces } = byMarketplace;

const hasPeriod = computed(() => Boolean(period.value.from || period.value.to));

const productRows = computed<ProfitTableRow[]>(() =>
  (products.value ?? []).map(({ product, ...row }) => ({
    ...row,
    key: String(product.id),
    name: product.name,
  })),
);
const marketplaceRows = computed<ProfitTableRow[]>(() =>
  (marketplaces.value ?? []).map(({ marketplace, ...row }) => ({
    ...row,
    key: marketplace.code,
    name: marketplace.name,
  })),
);
</script>

<template>
  <div class="space-y-10">
    <PeriodPicker />

    <AsyncSection
      :error="error"
      :loaded="Boolean(totals)"
      :pending="status === 'pending'"
      @retry="refresh()"
    >
      <template #loading>
        <USkeleton class="h-16 w-64" />
        <USkeleton class="mt-8 h-14 w-full" />
        <USkeleton class="mt-4 h-12 w-full" />
      </template>
      <div v-if="totals" class="space-y-8">
        <SummaryWarnings :warnings="totals.warnings" />
        <ProfitEquation :summary="totals" />
        <UAlert
          v-if="totals.salesCount === 0"
          color="neutral"
          variant="subtle"
          icon="i-lucide-calendar-x"
          :title="hasPeriod ? 'За этот период продаж нет' : 'Продаж пока нет'"
          :description="hasPeriod ? 'Остатки показаны на конец периода.' : 'Добавьте продажу или загрузите их с площадок.'"
          :actions="hasPeriod ? [{ label: 'Показать весь период', color: 'neutral', variant: 'solid', onClick: () => void setPeriod({}) }] : []"
        />
        <p v-else class="text-sm text-muted">
          Нажмите на любую сумму, чтобы увидеть операции, из которых она сложилась.
        </p>
      </div>
    </AsyncSection>

    <section v-if="totals?.salesCount !== 0">
      <h2 class="mb-3 text-lg font-semibold text-highlighted">Товары по прибыли</h2>
      <AsyncSection
        :error="productsError"
        :loaded="Boolean(products)"
        :pending="productsStatus === 'pending'"
        @retry="refreshProducts()"
      >
        <ProfitTable
          caption="Товары по убыванию прибыли"
          name-label="Товар"
          :rows="productRows"
          data-testid="products"
          @open="(row, metric) => openSales(metric, { productId: Number(row.key), subject: row.name })"
        />
      </AsyncSection>
    </section>

    <div v-if="totals?.salesCount !== 0" class="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-14">
      <section>
        <h2 class="mb-3 text-lg font-semibold text-highlighted">Расходы по видам</h2>
        <AsyncSection :error="error" :loaded="Boolean(totals)" :empty="totals?.expensesByType.length === 0" @retry="refresh()">
          <template #empty>
            <p class="text-sm text-muted">Расходов за период нет.</p>
          </template>
          <ExpenseBars v-if="totals" :expenses="totals.expensesByType" :total="totals.expenses" />
        </AsyncSection>
      </section>

      <section>
        <h2 class="mb-3 text-lg font-semibold text-highlighted">Площадки</h2>
        <AsyncSection
          :error="marketplacesError"
          :loaded="Boolean(marketplaces)"
          :pending="marketplacesStatus === 'pending'"
          @retry="refreshMarketplaces()"
        >
          <ProfitTable
            caption="Сравнение площадок"
            name-label="Площадка"
            :rows="marketplaceRows"
            data-testid="marketplaces"
            @open="(row, metric) => openSales(metric, { marketplace: row.key, subject: row.name })"
          >
            <template #name="{ row }">
              <MarketplaceName :marketplace="{ code: row.key, name: row.name }" />
            </template>
          </ProfitTable>
        </AsyncSection>
      </section>
    </div>
  </div>
</template>
