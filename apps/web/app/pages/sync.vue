<script setup lang="ts">
import type { SyncRun, SyncScenario } from '#shared/types/api';

useHead({ title: 'Загрузки' });

const { data: runs, error, status, refresh } = useFetch<SyncRun[]>('/api/sync/runs', {
  key: 'sync-runs',
  lazy: true,
});

interface LoadButton {
  marketplace: string;
  scenario: SyncScenario;
  label: string;
}

const loadButtons: LoadButton[] = [
  { marketplace: 'ozon', scenario: 'initial', label: 'Загрузить Ozon' },
  { marketplace: 'wb', scenario: 'initial', label: 'Загрузить Wildberries' },
  { marketplace: 'wb', scenario: 'corrected', label: 'Wildberries с новой комиссией' },
];

const { pending, send } = useApiMutation();
const active = ref<LoadButton | null>(null);
const toast = useToast();

async function load(button: LoadButton) {
  active.value = button;
  const { data: run, error: failure } = await send<SyncRun>(`/api/sync/${button.marketplace}`, {
    scenario: button.scenario,
  });
  if (run) {
    toast.add({
      title: `${run.marketplace.name}: загрузка завершена`,
      description: `Новых ${run.created}, изменённых ${run.updated}, пропущенных ${run.skipped}`,
      color: 'success',
      icon: 'i-lucide-check',
    });
  } else {
    toast.add({ title: failure?.message, color: 'error', icon: 'i-lucide-cloud-off' });
    // A failed run is also a line in the log and a warning on the overview page.
    await refreshNuxtData();
  }
  active.value = null;
}
</script>

<template>
  <div class="space-y-6">
    <PageHeading title="Загрузки" />

    <div class="space-y-4">
      <p class="max-w-prose text-sm text-muted">
        Ответы API Ozon и Wildberries имитируются: загружаются заготовленные отчёты. Повторная загрузка
        не создаёт дублей. В отчёте с новой комиссией Wildberries меняет комиссию продажи от 06.12.2026
        со 150 ₽ на 180 ₽.
      </p>
      <div class="flex flex-wrap gap-2">
        <UButton
          v-for="button in loadButtons"
          :key="button.label"
          icon="i-lucide-cloud-download"
          :color="button.scenario === 'initial' ? 'primary' : 'neutral'"
          :variant="button.scenario === 'initial' ? 'solid' : 'outline'"
          :loading="active === button"
          :disabled="pending"
          @click="load(button)"
        >
          {{ button.label }}
        </UButton>
      </div>
    </div>

    <AsyncSection
      :error="error"
      :loaded="Boolean(runs)"
      :pending="status === 'pending'"
      :empty="runs?.length === 0"
      @retry="refresh()"
    >
      <template #empty>
        <UEmpty
          icon="i-lucide-cloud-download"
          title="Загрузок ещё не было"
          description="Загрузите продажи с одной из площадок."
        />
      </template>

      <table v-if="runs" class="w-full text-sm" data-testid="sync-runs">
        <caption class="sr-only">Журнал загрузок, новые сверху</caption>
        <thead class="text-muted">
          <tr class="border-b border-accented">
            <th scope="col" class="py-2 ps-3 text-start font-normal">Загрузка</th>
            <th scope="col" class="hidden py-2 ps-3 text-end font-normal sm:table-cell">Получено</th>
            <th scope="col" class="py-2 ps-3 text-end font-normal">Новых</th>
            <th scope="col" class="py-2 ps-3 text-end font-normal">
              <span class="sm:hidden">Изм.</span><span class="hidden sm:inline">Изменённых</span>
            </th>
            <th scope="col" class="px-3 py-2 text-end font-normal">
              <span class="sm:hidden">Проп.</span><span class="hidden sm:inline">Пропущенных</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="run in runs" :key="run.id" class="odd:bg-stripe">
            <th scope="row" class="py-3 ps-3 text-start font-medium text-highlighted">
              <MarketplaceName :marketplace="run.marketplace" />
              <span class="mt-0.5 block font-normal text-muted">{{ formatDateTime(run.startedAt) }}</span>
              <span v-if="run.status === 'failed'" class="mt-0.5 block font-normal text-error">
                Не удалась. {{ run.error }}
              </span>
              <span v-else-if="run.status === 'running'" class="mt-0.5 block font-normal text-muted">
                Выполняется
              </span>
            </th>
            <template v-if="run.status === 'success'">
              <td class="hidden py-3 ps-3 text-end sm:table-cell">{{ run.received }}</td>
              <td class="py-3 ps-3 text-end">{{ run.created }}</td>
              <td class="py-3 ps-3 text-end">{{ run.updated }}</td>
              <td class="px-3 py-3 text-end">{{ run.skipped }}</td>
            </template>
            <template v-else>
              <td class="hidden py-3 ps-3 text-end text-muted sm:table-cell">{{ NO_VALUE }}</td>
              <td v-for="column in 3" :key="column" class="py-3 ps-3 text-end text-muted last:pe-3">
                {{ NO_VALUE }}
              </td>
            </template>
          </tr>
        </tbody>
      </table>
    </AsyncSection>
  </div>
</template>
