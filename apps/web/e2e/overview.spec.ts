import { expect, type Page, test } from '@playwright/test';

/** Prices are formatted with non-breaking spaces. */
const rub = (text: string) => new RegExp(`${text.replaceAll(' ', '\\s')}\\s₽`);

async function resetData(page: Page) {
  await page.getByRole('button', { name: 'Сбросить данные' }).click();
  const dialog = page.getByRole('dialog', { name: 'Сбросить данные?' });
  await dialog.getByRole('button', { name: 'Сбросить данные' }).click();
  await expect(dialog).toBeHidden();
}

test('a new receipt changes the stock and a reset takes it back', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await resetData(page);
  await expect(page.getByTestId('profit')).toHaveText(rub('1 610'));
  await expect(page.getByTestId('stock-amount')).toHaveText(rub('2 800'));

  await page.getByRole('link', { name: 'Поступления' }).click();
  await page.getByRole('button', { name: 'Добавить поступление' }).click();
  const form = page.getByRole('dialog', { name: 'Добавить поступление' });
  await form.getByLabel('Товар').click();
  await page.getByRole('option', { name: 'Товар А' }).click();
  await form.getByLabel('Количество, шт.').fill('2');
  await form.getByLabel('Закупочная цена за штуку').fill('500');
  await form.getByRole('button', { name: 'Добавить поступление' }).click();
  await expect(form).toBeHidden();
  await expect(page.getByTestId('receipts').getByRole('row')).toHaveCount(5);

  await page.getByRole('link', { name: 'Обзор' }).click();
  await expect(page.getByTestId('stock-amount')).toHaveText(rub('3 800'));

  await resetData(page);
  await expect(page.getByTestId('stock-amount')).toHaveText(rub('2 800'));
});

test('no page scrolls sideways', async ({ page }) => {
  for (const path of ['/', '/sales', '/receipts', '/stock', '/sync']) {
    await page.goto(path, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBe(0);
  }
});
