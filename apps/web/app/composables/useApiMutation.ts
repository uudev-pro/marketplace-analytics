import type { ApiError } from '#shared/types/api';

type MutationResult<Data> = { data: Data; error: null } | { data: null; error: ApiError };

/** Sends a change and refreshes every figure on the screen once it is saved. */
export function useApiMutation() {
  const pending = ref(false);

  async function send<Data = unknown>(
    path: string,
    body?: Record<string, unknown>,
  ): Promise<MutationResult<Data>> {
    pending.value = true;
    try {
      const data = await $fetch<unknown>(path, { method: 'POST', body });
      await refreshNuxtData();
      return { data: data as Data, error: null };
    } catch (error) {
      return { data: null, error: toApiError(error) };
    } finally {
      pending.value = false;
    }
  }

  return { pending, send };
}
