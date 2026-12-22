const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const moscowDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Database `date` columns arrive as UTC midnight. */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function fromIsoDate(value: string): Date {
  return new Date(`${value}T00:00:00Z`);
}

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const parsed = fromIsoDate(value);
  return !Number.isNaN(parsed.getTime()) && toIsoDate(parsed) === value;
}

export function todayInMoscow(): string {
  return moscowDate.format(new Date());
}

/** `2026-12-05` -> `05.12.2026` */
export function formatRuDate(value: string): string {
  return value.split('-').reverse().join('.');
}
