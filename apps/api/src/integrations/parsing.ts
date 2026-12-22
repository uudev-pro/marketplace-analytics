import { isCalendarDate } from '../common/dates.js';
import { MarketplaceDataError } from './marketplace-adapter.js';

const DECIMAL = /^(-?)(\d+)(?:[.,](\d+))?$/;

function asText(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
}

/** `"399.68"` -> `39968`. Goes through text because `1.005 * 100` is not `100.5` in floats. */
export function parseKopecks(value: unknown, field: string): number {
  const match = DECIMAL.exec(asText(value));
  if (!match) throw new MarketplaceDataError(`Поле ${field}: сумма не распознана`);

  const [, sign, rubles, fraction = ''] = match;
  const digits = fraction.padEnd(3, '0');
  const kopecks =
    Number(rubles) * 100 + Number(digits.slice(0, 2)) + (Number(digits[2]) >= 5 ? 1 : 0);
  if (!Number.isSafeInteger(kopecks)) {
    throw new MarketplaceDataError(`Поле ${field}: сумма слишком большая`);
  }
  return sign && kopecks > 0 ? -kopecks : kopecks;
}

/** Accepts a date or a timestamp and keeps the calendar day the marketplace reported. */
export function parseDay(value: unknown, field: string): string {
  const day = asText(value).slice(0, 10);
  if (!isCalendarDate(day)) throw new MarketplaceDataError(`Поле ${field}: дата не распознана`);
  return day;
}

export function parseQty(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) {
    throw new MarketplaceDataError(`Поле ${field}: количество должно быть целым и больше нуля`);
  }
  return value;
}

export function parseId(value: unknown, field: string): string {
  const id = asText(value);
  if (id === '') throw new MarketplaceDataError(`Поле ${field}: нет идентификатора`);
  return id;
}

export function requireRubles(currency: string): void {
  if (currency !== 'RUB') {
    throw new MarketplaceDataError(`Валюта ${currency} не поддерживается, нужны рубли`);
  }
}
