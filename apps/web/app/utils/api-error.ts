import type { ApiError } from '#shared/types/api';

const FALLBACK: ApiError = {
  code: 'UNKNOWN',
  message: 'Не удалось связаться с сервером. Проверьте соединение и повторите',
  field: null,
};

/** Reads the error body the API always returns out of whatever `$fetch` or `useFetch` threw. */
export function toApiError(error: unknown): ApiError {
  const data = (error as { data?: Partial<ApiError> } | null | undefined)?.data;
  return data?.message ? { ...FALLBACK, ...data } : FALLBACK;
}
