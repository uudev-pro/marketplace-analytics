import type { ApiError } from '#shared/types/api';

/** The browser talks to one origin; this route passes `/api/**` on to the API container. */
export default defineEventHandler(async (event) => {
  const { apiUrl } = useRuntimeConfig(event);
  const forwardedFor
    = getRequestHeader(event, 'x-forwarded-for') ?? event.node.req.socket.remoteAddress;

  try {
    return await proxyRequest(event, `${apiUrl}${event.path}`, {
      headers: forwardedFor ? { 'x-forwarded-for': forwardedFor } : {},
    });
  } catch (error) {
    console.error('API is unavailable:', error);
    setResponseStatus(event, 502);
    return {
      code: 'API_UNAVAILABLE',
      message: 'Сервер данных недоступен. Попробуйте ещё раз через минуту',
      field: null,
    } satisfies ApiError;
  }
});
