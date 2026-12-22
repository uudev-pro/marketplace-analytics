import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { shareAdSpend } from '../src/integrations/ad-spend.js';
import type { SyncRunDto } from '../src/integrations/dto/sync.dto.js';
import { OzonClient } from '../src/integrations/ozon/ozon.client.js';
import { parseDay, parseKopecks } from '../src/integrations/parsing.js';
import { hashPayload } from '../src/integrations/payload-hash.js';
import { WildberriesClient } from '../src/integrations/wildberries/wildberries.client.js';
import type { SummaryDto } from '../src/reports/dto/report.dto.js';
import { snapshot, startApi, type TestApi } from './helpers.js';

let api: TestApi;

beforeAll(async () => {
  api = await startApi();
});

afterAll(async () => {
  await api.app.close();
});

beforeEach(async () => {
  await api.resetToSeed();
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function sync(marketplace: string, scenario: string): Promise<SyncRunDto> {
  const response = await api
    .http()
    .post(`/api/sync/${marketplace}`)
    .send({ scenario })
    .expect(200);
  return response.body as SyncRunDto;
}

async function summary(): Promise<SummaryDto> {
  return (await api.http().get('/api/reports/summary').expect(200)).body as SummaryDto;
}

async function runs(): Promise<SyncRunDto[]> {
  return (await api.http().get('/api/sync/runs').expect(200)).body as SyncRunDto[];
}

describe('marketplace sync', () => {
  it('creates the demo sales through both adapters', async () => {
    expect(await runs()).toMatchObject([
      { marketplace: { code: 'wb' }, status: 'success', received: 1, created: 1 },
      { marketplace: { code: 'ozon' }, status: 'success', received: 2, created: 2 },
    ]);
    expect(await api.prisma.sale.count({ where: { source: 'import' } })).toBe(3);
  });

  it('skips a repeated report and changes nothing', async () => {
    const before = await snapshot(api.prisma);

    expect(await sync('ozon', 'initial')).toMatchObject({ received: 2, created: 0, skipped: 2 });
    expect(await sync('wb', 'initial')).toMatchObject({ received: 1, created: 0, skipped: 1 });

    expect(await snapshot(api.prisma)).toEqual(before);
    expect(await api.prisma.rawEvent.count()).toBe(3);
  });

  it('applies a corrected report once and keeps the previous event', async () => {
    expect(await sync('wb', 'corrected')).toMatchObject({ updated: 1, created: 0, skipped: 0 });
    expect(await sync('wb', 'corrected')).toMatchObject({ updated: 0, created: 0, skipped: 1 });

    expect(await summary()).toMatchObject({ salesCount: 3, expenses: 1_320_00, profit: 1_580_00 });
    const events = await api.prisma.rawEvent.findMany({ where: { marketplace: { code: 'wb' } } });
    expect(events.map((event) => event.payload)).toMatchObject([
      { rows: [{ forPay: '1350' }, {}] },
      { rows: [{ forPay: '1320' }, {}] },
    ]);
  });

  it('returns to the first report when the marketplace takes the correction back', async () => {
    await sync('wb', 'corrected');

    expect(await sync('wb', 'initial')).toMatchObject({ updated: 1, skipped: 0 });

    expect((await summary()).profit).toBe(1_610_00);
    expect(await api.prisma.rawEvent.count({ where: { marketplace: { code: 'wb' } } })).toBe(2);
  });

  it('does not duplicate sales when the same report is loaded twice at once', async () => {
    await api.resetToReceipts();

    const results = await Promise.all([sync('ozon', 'initial'), sync('ozon', 'initial')]);

    expect(results.map((run) => run.created).sort()).toEqual([0, 2]);
    expect(await api.prisma.sale.count()).toBe(2);
  });

  it('keeps an imported sale without stock and warns that the profit is provisional', async () => {
    const client = api.app.get(WildberriesClient);
    const [sale, ...rest] = await client.salesReport('initial');
    vi.spyOn(client, 'salesReport').mockResolvedValue([
      { ...sale!, quantity: 4, forPay: '5850' },
      ...rest,
    ]);

    expect(await sync('wb', 'initial')).toMatchObject({ status: 'success', updated: 1 });

    const report = await summary();
    expect(report.warnings.uncovered).toEqual({ salesCount: 1, qty: 2 });
    // The two covered units are written off, nothing of product A is left.
    expect(report.stock.amount).toBe(1_800_00);
  });

  it('removes the shortage when the missing receipt is added', async () => {
    const client = api.app.get(WildberriesClient);
    const [sale, ...rest] = await client.salesReport('initial');
    vi.spyOn(client, 'salesReport').mockResolvedValue([{ ...sale!, quantity: 4 }, ...rest]);
    await sync('wb', 'initial');

    await api
      .http()
      .post('/api/receipts')
      .send({
        productId: await api.productId('A'),
        receivedOn: '2026-12-06',
        qty: 2,
        unitCost: 900_00,
      })
      .expect(201);

    expect((await summary()).warnings.uncovered).toEqual({ salesCount: 0, qty: 0 });
  });
});

describe('failed sync', () => {
  it('is logged, shown as a warning and leaves sales untouched', async () => {
    const before = await snapshot(api.prisma);
    vi.spyOn(api.app.get(OzonClient), 'accruals').mockRejectedValue(new Error('timeout'));

    const response = await api
      .http()
      .post('/api/sync/ozon')
      .send({ scenario: 'initial' })
      .expect(502);

    expect(response.body).toEqual({
      code: 'SYNC_FAILED',
      message: 'Загрузка Ozon не удалась. Площадка не ответила или ответила с ошибкой',
      field: null,
    });
    expect((await runs())[0]).toMatchObject({ status: 'failed', created: 0 });
    expect((await summary()).warnings.failedSyncs).toMatchObject([{ marketplace: 'ozon' }]);
    expect(await snapshot(api.prisma)).toEqual(before);
  });

  it('stops being a warning after a successful run', async () => {
    vi.spyOn(api.app.get(OzonClient), 'accruals').mockRejectedValueOnce(new Error('timeout'));
    await api.http().post('/api/sync/ozon').send({ scenario: 'initial' }).expect(502);

    await sync('ozon', 'initial');

    expect((await summary()).warnings.failedSyncs).toEqual([]);
  });

  it('rejects the whole report when one product is unknown', async () => {
    const client = api.app.get(WildberriesClient);
    const [sale] = await client.salesReport('initial');
    vi.spyOn(client, 'salesReport').mockResolvedValue([
      { ...sale!, srid: 'new-1' },
      { ...sale!, srid: 'new-2', nmId: 1 },
    ]);
    const before = await snapshot(api.prisma);

    const response = await api
      .http()
      .post('/api/sync/wb')
      .send({ scenario: 'initial' })
      .expect(502);

    expect((response.body as { message: string }).message).toContain(
      'Товар 1 не связан ни с одним товаром каталога',
    );
    expect(await snapshot(api.prisma)).toEqual(before);
    expect(await api.prisma.rawEvent.count()).toBe(3);
  });

  it('validates the marketplace and the scenario', async () => {
    await api.http().post('/api/sync/unknown').send({ scenario: 'initial' }).expect(404);
    const response = await api.http().post('/api/sync/wb').send({ scenario: 'x' }).expect(400);
    expect(response.body).toMatchObject({ code: 'VALIDATION_ERROR', field: 'scenario' });
  });
});

describe('demo reset', () => {
  it('brings back the initial figures and keeps product ids', async () => {
    const productId = await api.productId('A');
    await sync('wb', 'corrected');
    await api
      .http()
      .post('/api/receipts')
      .send({ productId, receivedOn: '2026-12-02', qty: 1, unitCost: 900_00 })
      .expect(201);

    await api.http().post('/api/demo/reset').expect(204);

    expect(await summary()).toMatchObject({
      revenue: 6_900_00,
      cogs: 4_000_00,
      expenses: 1_290_00,
      profit: 1_610_00,
      stock: { qty: 4, amount: 2_800_00 },
    });
    expect(await api.productId('A')).toBe(productId);
    expect(await runs()).toHaveLength(2);
    expect(await sync('wb', 'initial')).toMatchObject({ skipped: 1, created: 0, updated: 0 });
  });

  it('survives syncs and receipts that run at the same time', async () => {
    const productId = await api.productId('A');
    const responses = await Promise.all([
      api.http().post('/api/demo/reset'),
      api.http().post('/api/sync/wb').send({ scenario: 'corrected' }),
      api.http().post('/api/demo/reset'),
      api.http().post('/api/sync/ozon').send({ scenario: 'initial' }),
      api
        .http()
        .post('/api/receipts')
        .send({ productId, receivedOn: '2026-12-02', qty: 1, unitCost: 900_00 }),
    ]);

    for (const { status } of responses) expect([200, 201, 204, 409]).toContain(status);
    expect((await summary()).salesCount).toBe(3);
  });
});

describe('ad spend sharing', () => {
  const sale = (qty: number, soldOn = '2026-12-05') => ({ listingId: '1', soldOn, qty });

  it('splits the spend of a day by quantity without losing a kopeck', () => {
    const spend = [{ listingId: '1', day: '2026-12-05', amount: 100_00 }];
    const shares = shareAdSpend([sale(1), sale(1), sale(1), sale(2, '2026-12-06')], spend);

    expect(shares).toEqual([33_33, 33_33, 33_34, 0]);
  });

  it('adds up several campaigns of the same day', () => {
    const spend = [
      { listingId: '1', day: '2026-12-05', amount: 10_00 },
      { listingId: '1', day: '2026-12-05', amount: 5_50 },
      { listingId: '2', day: '2026-12-05', amount: 99_00 },
    ];
    expect(shareAdSpend([sale(3)], spend)).toEqual([15_50]);
  });
});

describe('parsing', () => {
  it.each([
    ['399.68', 399_68],
    ['-300.00', -300_00],
    ['1.349', 1_35],
    ['1.005', 1_01],
    ['150,5', 150_50],
    [165.1, 165_10],
    ['0', 0],
    ['-0.001', 0],
  ])('reads %s rubles as %i kopecks', (value, kopecks) => {
    expect(parseKopecks(value, 'sum')).toBe(kopecks);
  });

  it.each([undefined, null, '', 'abc', '1 500', '1e3', {}])('rejects %s as an amount', (value) => {
    expect(() => parseKopecks(value, 'sum')).toThrow('Поле sum: сумма не распознана');
  });

  it('keeps the reported calendar day', () => {
    expect(parseDay('2026-12-06T23:30:00Z', 'saleDt')).toBe('2026-12-06');
    expect(() => parseDay('2026-02-30', 'saleDt')).toThrow('дата не распознана');
  });

  it('hashes equal payloads equally whatever the key order', () => {
    expect(hashPayload({ a: 1, b: { c: 2, d: [3] } })).toBe(hashPayload({ b: { d: [3], c: 2 }, a: 1 }));
    expect(hashPayload({ a: 1 })).not.toBe(hashPayload({ a: 2 }));
  });
});
