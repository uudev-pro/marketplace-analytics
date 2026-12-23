import { setTimeout } from 'node:timers/promises';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { lockProducts } from '../src/prisma/locks.js';
import type { SaleBreakdownDto } from '../src/sales/dto/sale.dto.js';
import { snapshot, startApi, type TestApi } from './helpers.js';

let api: TestApi;
let productA: number;

beforeAll(async () => {
  api = await startApi();
});

afterAll(async () => {
  await api.app.close();
});

beforeEach(async () => {
  await api.resetToReceipts();
  productA = await api.productId('A');
});

function saleBody(overrides: Record<string, unknown> = {}) {
  return {
    soldOn: '2026-12-05',
    marketplace: 'ozon',
    productId: productA,
    qty: 2,
    unitPrice: 1_500_00,
    commission: 300_00,
    logistics: 100_00,
    ads: 150_00,
    ...overrides,
  };
}

async function createSale(overrides: Record<string, unknown> = {}): Promise<number> {
  const response = await api.http().post('/api/sales').send(saleBody(overrides)).expect(201);
  return (response.body as { id: number }).id;
}

async function breakdown(id: number): Promise<SaleBreakdownDto> {
  const response = await api.http().get(`/api/sales/${id}/breakdown`).expect(200);
  return response.body as SaleBreakdownDto;
}

describe('sales', () => {
  it('writes the sale off the oldest lots and explains the profit', async () => {
    const sale = await breakdown(await createSale());

    expect(sale.lots).toMatchObject([
      { receivedOn: '2026-12-01', qty: 1, unitCost: 800_00, amount: 800_00 },
      { receivedOn: '2026-12-03', qty: 1, unitCost: 1_000_00, amount: 1_000_00 },
    ]);
    expect(sale).toMatchObject({
      revenue: 3_000_00,
      cogs: 1_800_00,
      expenses: 550_00,
      profit: 650_00,
      uncoveredQty: 0,
      source: 'manual',
    });
    expect(sale.expenseLines.map((line) => line.type)).toEqual(['commission', 'ads', 'logistics']);
  });

  it('rejects a sale above the stock and changes nothing', async () => {
    await createSale({ qty: 3 });
    const before = await snapshot(api.prisma);

    const response = await api
      .http()
      .post('/api/sales')
      .send(saleBody({ soldOn: '2026-12-08', qty: 2 }))
      .expect(422);

    expect(response.body).toEqual({
      code: 'INSUFFICIENT_STOCK',
      message: 'Недостаточно товара: на 08.12.2026 доступно 1 шт., в продаже 2 шт.',
      field: 'qty',
    });
    expect(await snapshot(api.prisma)).toEqual(before);
  });

  it('rejects a backdated sale that takes stock from a later one', async () => {
    await createSale({ qty: 4 });
    const before = await snapshot(api.prisma);

    const response = await api
      .http()
      .post('/api/sales')
      .send(saleBody({ soldOn: '2026-12-04', qty: 1 }))
      .expect(422);

    expect(response.body).toEqual({
      code: 'INSUFFICIENT_STOCK_LATER',
      message:
        'Нельзя добавить продажу задним числом: более поздней продаже от 05.12.2026 не хватит 1 шт.',
      field: 'qty',
    });
    expect(await snapshot(api.prisma)).toEqual(before);
  });

  it('does not sell goods that arrive later', async () => {
    const response = await api
      .http()
      .post('/api/sales')
      .send(saleBody({ soldOn: '2026-12-02', qty: 2 }))
      .expect(422);

    expect(response.body).toMatchObject({
      message: 'Недостаточно товара: на 02.12.2026 доступно 1 шт., в продаже 2 шт.',
    });
  });

  it('waits for a parallel change of the same product before checking the stock', async () => {
    const wb = await api.prisma.marketplace.findUniqueOrThrow({ where: { code: 'wb' } });
    let settled = false;

    const pending = await api.prisma.write(async (tx) => {
      await lockProducts(tx, [productA]);
      await tx.sale.create({
        data: {
          productId: productA,
          marketplaceId: wb.id,
          soldOn: new Date('2026-12-05T00:00:00Z'),
          qty: 4,
          unitPrice: 1_500_00n,
          source: 'manual',
        },
      });

      const request = api.http().post('/api/sales').send(saleBody({ qty: 1 })).then((response) => {
        settled = true;
        return response;
      });
      await setTimeout(300);
      expect(settled).toBe(false);
      return { request };
    });

    expect((await pending.request).status).toBe(422);
  });
});

describe('receipts', () => {
  it('re-costs existing sales when a receipt is added in the past', async () => {
    const saleId = await createSale();
    await api
      .http()
      .post('/api/receipts')
      .send({ productId: productA, receivedOn: '2026-12-02', qty: 1, unitCost: 900_00 })
      .expect(201);

    expect((await breakdown(saleId)).cogs).toBe(1_700_00);
  });

  it('shows what is left of each lot', async () => {
    await createSale();
    const response = await api.http().get('/api/receipts').expect(200);

    expect(response.body).toMatchObject([
      { receivedOn: '2026-12-04', remainingQty: 5, remainingAmount: 3_000_00 },
      { receivedOn: '2026-12-03', remainingQty: 2, remainingAmount: 2_000_00 },
      { receivedOn: '2026-12-01', remainingQty: 0, remainingAmount: 0 },
    ]);
  });

  it.each([
    ['from=2026-12-03&to=2026-12-04', ['2026-12-04', '2026-12-03']],
    ['from=2026-12-04', ['2026-12-04']],
    ['to=2026-12-01', ['2026-12-01']],
    ['from=2026-12-05', []],
  ])('filters by period, both ends included: %s', async (query, dates) => {
    const response = await api.http().get(`/api/receipts?${query}`).expect(200);

    expect(response.body).toMatchObject(dates.map((receivedOn) => ({ receivedOn })));
  });

  it('rejects a period that ends before it starts', async () => {
    const response = await api.http().get('/api/receipts?from=2026-12-04&to=2026-12-01').expect(400);

    expect(response.body).toMatchObject({ code: 'VALIDATION_ERROR', field: 'to' });
  });
});

describe('validation', () => {
  it.each([
    [{ qty: 0 }, 'qty', 'Количество должно быть больше нуля'],
    [{ qty: 1.5 }, 'qty', 'Количество должно быть целым числом'],
    [{ qty: undefined }, 'qty', 'Количество должно быть целым числом'],
    [{ unitPrice: -1 }, 'unitPrice', 'Сумма не может быть отрицательной'],
    [{ commission: null }, 'commission', 'Сумма указывается целым числом копеек'],
    [{ soldOn: '2026-02-30' }, 'soldOn', 'Укажите дату в формате ГГГГ-ММ-ДД'],
    [{ soldOn: '2999-01-01' }, 'soldOn', 'Дата не может быть в будущем'],
    [{ discount: 10 }, 'discount', 'Неизвестное поле'],
  ])('rejects %o', async (overrides, field, message) => {
    const response = await api.http().post('/api/sales').send(saleBody(overrides)).expect(400);

    expect(response.body).toEqual({ code: 'VALIDATION_ERROR', message, field });
  });

  it.each([
    [{ productId: 999 }, 'UNKNOWN_PRODUCT', 'productId'],
    [{ marketplace: 'amazon' }, 'UNKNOWN_MARKETPLACE', 'marketplace'],
  ])('rejects unknown references %o', async (overrides, code, field) => {
    const response = await api.http().post('/api/sales').send(saleBody(overrides)).expect(422);

    expect(response.body).toMatchObject({ code, field });
  });

  it('answers in the same format for a missing sale and an unknown address', async () => {
    const sale = await api.http().get('/api/sales/999/breakdown').expect(404);
    const address = await api.http().get('/api/nothing').expect(404);

    expect(sale.body).toEqual({ code: 'NOT_FOUND', message: 'Продажа не найдена', field: 'id' });
    expect(address.body).toEqual({ code: 'NOT_FOUND', message: 'Адрес не найден', field: null });
  });
});
