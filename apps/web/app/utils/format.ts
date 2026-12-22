const wholeRubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const rublesAndKopecks = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2 });
const percent = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const dateTime = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const NBSP = '\u00A0';
const MINUS = '\u2212';
export const NO_VALUE = '\u2013';

function withMinus(value: string): string {
  return value.replace('-', MINUS);
}

/** `161000` kopecks -> `1 610 ₽`. Kopecks are shown only when there are any. */
export function formatMoney(kopecks: number): string {
  const format = kopecks % 100 === 0 ? wholeRubles : rublesAndKopecks;
  return `${withMinus(format.format(kopecks / 100))}${NBSP}₽`;
}

/** `0.2333` -> `23,3%`. A missing margin means there was no revenue to divide by. */
export function formatPercent(share: number | null): string {
  return share === null ? NO_VALUE : `${withMinus(percent.format(share * 100))}%`;
}

export function formatQty(qty: number): string {
  return `${wholeRubles.format(qty)}${NBSP}шт.`;
}

/** `2026-12-05` -> `05.12.2026` */
export function formatDate(isoDate: string): string {
  return isoDate.split('-').reverse().join('.');
}

export function formatDateTime(value: string): string {
  return dateTime.format(new Date(value));
}

export function pluralize(count: number, forms: [one: string, few: string, many: string]): string {
  const rule = new Intl.PluralRules('ru-RU').select(count);
  const form = rule === 'one' ? forms[0] : rule === 'few' ? forms[1] : forms[2];
  return `${wholeRubles.format(count)}${NBSP}${form}`;
}
