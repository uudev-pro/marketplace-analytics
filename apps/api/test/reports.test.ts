import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type {
  MarketplaceReportDto,
  ProductReportDto,
  SalesPageDto,
  StockReportDto,
  SummaryDto,
} from '../src/reports/dto/report.dto.js';
import { startApi, type TestApi } from './helpers.js';

let api: TestApi;

const rub = (value: number) => value * 100;

async function get<T>(path: string): Promise<T> {
  const response = await api.http().get(`/api/${path}`).expect(200);
  return response.body as T;
}

async function post(path: string, body: Record<string, unknown>): Promise<void> {
  await api.http().post(`/api/${path}`).send(body).expect(201);
}

beforeAll(async () => {
  api = await startApi();
});

afterAll(async () => {
  await api.app.close();
});

beforeEach(async () => {
  await api.resetToSeed();
  const [a, b] = await Promise.all([api.productId('A'), api.productId('B')]);
  const sales = [
    ['2026-12-05', 'ozon', a, 2, 1500, 300, 100, 150],
    ['2026-12-06', 'wb', a, 1, 1500, 150, 50, 100],
    ['2026-12-07', 'ozon', b, 2, 1200, 240, 120, 80],
  ] as const;
  for (const [soldOn, marketplace, productId, qty, price, commission, logistics, ads] of sales) {
    await post('sales', {
      soldOn,
      marketplace,
      productId,
      qty,
      unitPrice: rub(price),
      commission: rub(commission),
      logistics: rub(logistics),
      ads: rub(ads),
    });
  }
});

describe('whole period', () => {
  it('matches the control figures', async () => {
    const summary = await get<SummaryDto>('reports/summary');

    expect(summary).toMatchObject({
      salesCount: 3,
      revenue: rub(6900),
      cogs: rub(4000),
      expenses: rub(1290),
      profit: rub(1610),
      stock: { qty: 4, amount: rub(2800) },
      warnings: { uncovered: { salesCount: 0, qty: 0 }, failedSyncs: [] },
    });
    expect(summary.margin).toBeCloseTo(0.233, 3);
    expect(summary.expensesByType).toEqual([
      { type: 'commission', amount: rub(690) },
      { type: 'ads', amount: rub(330) },
      { type: 'logistics', amount: rub(270) },
    ]);
  });

  it('ranks products by profit', async () => {
    const report = await get<ProductReportDto[]>('reports/by-product');

    expect(report).toMatchObject([
      {
        product: { name: 'Товар А' },
        revenue: rub(4500),
        cogs: rub(2800),
        expenses: rub(850),
        profit: rub(850),
      },
      {
        product: { name: 'Товар Б' },
        revenue: rub(2400),
        cogs: rub(1200),
        expenses: rub(440),
        profit: rub(760),
      },
    ]);
    expect(report.map((row) => row.margin?.toFixed(3))).toEqual(['0.189', '0.317']);
  });

  it('compares marketplaces', async () => {
    const report = await get<MarketplaceReportDto[]>('reports/by-marketplace');

    expect(report).toMatchObject([
      {
        marketplace: { code: 'ozon' },
        revenue: rub(5400),
        cogs: rub(3000),
        expenses: rub(990),
        profit: rub(1410),
      },
      {
        marketplace: { code: 'wb' },
        revenue: rub(1500),
        cogs: rub(1000),
        expenses: rub(300),
        profit: rub(200),
      },
    ]);
    expect(report.map((row) => row.margin?.toFixed(3))).toEqual(['0.261', '0.133']);
  });

  it('lists stock by product and lot', async () => {
    const stock = await get<StockReportDto>('reports/stock');

    expect(stock).toMatchObject({
      qty: 4,
      amount: rub(2800),
      products: [
        { product: { name: 'Товар А' }, qty: 1, amount: rub(1000), lots: [{ qty: 1 }] },
        { product: { name: 'Товар Б' }, qty: 3, amount: rub(1800), lots: [{ qty: 3 }] },
      ],
    });
  });

  it('keeps purchases equal to cost of goods sold plus stock', async () => {
    const { cogs, stock } = await get<SummaryDto>('reports/summary');
    const receipts = await api.prisma.receipt.findMany();
    const purchased = receipts.reduce((sum, r) => sum + r.qty * Number(r.unitCost), 0);

    expect(cogs + stock.amount).toBe(purchased);
  });
});

describe('period filter', () => {
  it('keeps the cost based on the full history', async () => {
    const summary = await get<SummaryDto>('reports/summary?from=2026-12-06&to=2026-12-07');

    expect(summary).toMatchObject({
      revenue: rub(3900),
      cogs: rub(2200),
      expenses: rub(740),
      profit: rub(960),
    });
    expect(summary.margin).toBeCloseTo(0.246, 3);
  });

  it('shows stock at the end of the period', async () => {
    const summary = await get<SummaryDto>('reports/summary?from=2026-12-05&to=2026-12-05');
    const stock = await get<StockReportDto>('reports/stock?at=2026-12-05');

    expect(summary).toMatchObject({ profit: rub(650), stock: { amount: rub(5000) } });
    expect(stock.amount).toBe(rub(5000));
  });

  it('returns zeros without a margin when nothing was sold', async () => {
    const period = 'from=2026-11-01&to=2026-11-30';

    expect(await get(`reports/summary?${period}`)).toMatchObject({
      salesCount: 0,
      revenue: 0,
      profit: 0,
      margin: null,
      expensesByType: [],
      stock: { qty: 0, amount: 0 },
    });
    expect(await get(`reports/by-product?${period}`)).toEqual([]);
    expect(await get(`reports/by-marketplace?${period}`)).toMatchObject([
      { marketplace: { code: 'ozon' }, revenue: 0, margin: null },
      { marketplace: { code: 'wb' }, revenue: 0, margin: null },
    ]);
  });

  it.each([
    ['from=2026-12-07&to=2026-12-06', 'to', 'Конец периода не может быть раньше начала'],
    ['from=07.12.2026', 'from', 'Укажите дату в формате ГГГГ-ММ-ДД'],
  ])('rejects %s', async (query, field, message) => {
    const response = await api.http().get(`/api/reports/summary?${query}`).expect(400);

    expect(response.body).toEqual({ code: 'VALIDATION_ERROR', message, field });
  });
});

it('moves profit and stock when a receipt is added in the past', async () => {
  await post('receipts', {
    productId: await api.productId('A'),
    receivedOn: '2026-12-02',
    qty: 1,
    unitCost: rub(900),
  });

  expect(await get('reports/summary')).toMatchObject({
    profit: rub(1710),
    stock: { amount: rub(3800) },
  });
});

describe('sales list', () => {
  it('shows the amounts of every sale, newest first', async () => {
    const page = await get<SalesPageDto>('sales');

    expect(page.items.map((sale) => [sale.soldOn, sale.profit])).toEqual([
      ['2026-12-07', rub(760)],
      ['2026-12-06', rub(200)],
      ['2026-12-05', rub(650)],
    ]);
    expect(page.items[2]).toMatchObject({
      cogs: rub(1800),
      commission: rub(300),
      logistics: rub(100),
      ads: rub(150),
      expenses: rub(550),
    });
    expect(page.totals).toMatchObject({
      count: 3,
      profit: rub(1610),
      commission: rub(690),
      logistics: rub(270),
      ads: rub(330),
    });
  });

  it('filters by product and marketplace', async () => {
    const productId = await api.productId('A');
    const page = await get<SalesPageDto>(`sales?productId=${productId}&marketplace=ozon`);

    expect(page.totals).toMatchObject({ count: 1, profit: rub(650) });
  });

  it('keeps totals for the whole selection on every page', async () => {
    const page = await get<SalesPageDto>('sales?page=2&pageSize=2');

    expect(page.items.map((sale) => sale.soldOn)).toEqual(['2026-12-05']);
    expect(page.totals).toMatchObject({ count: 3, profit: rub(1610) });
  });
});

it('sums a sale that is larger than int4 kopecks', async () => {
  const productId = await api.productId('B');
  await post('receipts', { productId, receivedOn: '2026-12-08', qty: 1000, unitCost: rub(90000) });
  await post('sales', {
    soldOn: '2026-12-09',
    marketplace: 'wb',
    productId,
    qty: 1000,
    unitPrice: rub(100000),
  });

  expect(await get('reports/summary?from=2026-12-09')).toMatchObject({
    revenue: rub(100_000_000),
  });
});
