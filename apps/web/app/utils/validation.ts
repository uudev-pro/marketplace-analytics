import type { FormError } from '@nuxt/ui';

const MAX_KOPECKS = 1_000_000_000;
const MAX_QTY = 100_000;

export function checkDate(name: string, value: string): FormError[] {
  if (!isIsoDate(value)) return [{ name, message: 'Укажите дату' }];
  return value > todayInMoscow() ? [{ name, message: 'Дата не может быть в будущем' }] : [];
}

export function checkChoice(name: string, value: unknown, message: string): FormError[] {
  return value === undefined || value === '' ? [{ name, message }] : [];
}

export function checkQty(name: string, value: string): FormError[] {
  const qty = Number(value);
  if (!/^\d+$/.test(value.trim()) || qty < 1) {
    return [{ name, message: 'Укажите целое число больше нуля' }];
  }
  return qty > MAX_QTY ? [{ name, message: 'Не больше 100 000' }] : [];
}

export function checkMoney(name: string, value: string): FormError[] {
  const kopecks = parseRubles(value);
  if (kopecks === null) return [{ name, message: 'Укажите сумму, например 1 500 или 99,90' }];
  return kopecks > MAX_KOPECKS ? [{ name, message: 'Не больше 10 000 000 ₽' }] : [];
}
