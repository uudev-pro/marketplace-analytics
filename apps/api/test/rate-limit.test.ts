import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { startApi, type TestApi } from './helpers.js';

// The configuration is read when the application module is imported.
vi.hoisted(() => {
  process.env.WRITE_LIMIT_PER_MINUTE = '2';
});

let api: TestApi;

beforeAll(async () => {
  api = await startApi();
});

afterAll(async () => {
  await api.app.close();
});

it('limits writes per client and leaves reads alone', async () => {
  const write = (ip: string) =>
    api.http().post('/api/receipts').set('X-Forwarded-For', ip).send({});

  expect((await write('203.0.113.1')).status).toBe(400);
  expect((await write('203.0.113.1')).status).toBe(400);
  const limited = await write('203.0.113.1');

  expect(limited.status).toBe(429);
  expect(limited.body).toEqual({
    code: 'TOO_MANY_REQUESTS',
    message: 'Слишком много запросов. Повторите через минуту',
    field: null,
  });
  expect((await write('203.0.113.2')).status).toBe(400);
  await api.http().get('/api/products').set('X-Forwarded-For', '203.0.113.1').expect(200);
});
