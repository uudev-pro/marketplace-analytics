import type { ApiError } from '#shared/types/api';

/** Sends a new operation and refreshes every figure on the screen once it is saved. */
export function useCreateOperation(path: '/api/sales' | '/api/receipts') {
  const saving = ref(false);

  async function create(body: Record<string, unknown>): Promise<ApiError | null> {
    saving.value = true;
    try {
      await $fetch(path, { method: 'POST', body });
      await refreshNuxtData();
      return null;
    } catch (error) {
      return toApiError(error);
    } finally {
      saving.value = false;
    }
  }

  return { saving, create };
}
