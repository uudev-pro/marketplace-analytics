import { describe, expect, it } from 'vitest';
import { addDays, isIsoDate, startOfMonth } from '../app/utils/dates';
import { formatMoney, formatPercent, pluralize } from '../app/utils/format';
import { parseRubles } from '../app/utils/money';

const plain = (text: string) => text.replace(/\s/g, ' ');

describe('parseRubles', () => {
  it.each([
    ['1500', 1_500_00],
    ['1 500,50', 1_500_50],
    ['1500.5', 1_500_50],
    ['0', 0],
    ['19,99 ₽', 19_99],
  ])('reads %s', (text, kopecks) => {
    expect(parseRubles(text)).toBe(kopecks);
  });

  it.each(['', '-5', 'abc', '1,234', '1,2,3'])('rejects "%s"', (text) => {
    expect(parseRubles(text)).toBeNull();
  });
});

describe('formatting', () => {
  it('shows kopecks only when there are any', () => {
    expect(plain(formatMoney(1_610_00))).toBe('1 610 ₽');
    expect(plain(formatMoney(1_610_50))).toBe('1 610,50 ₽');
    expect(plain(formatMoney(-200_00))).toBe('\u2212200 ₽');
  });

  it('shows a dash instead of a margin without revenue', () => {
    expect(formatPercent(0.2333)).toBe('23,3%');
    expect(formatPercent(null)).toBe('\u2013');
  });

  it('declines nouns', () => {
    const forms: [string, string, string] = ['продажа', 'продажи', 'продаж'];
    expect([1, 3, 5, 21].map((count) => plain(pluralize(count, forms)))).toEqual([
      '1 продажа',
      '3 продажи',
      '5 продаж',
      '21 продажа',
    ]);
  });
});

describe('dates', () => {
  it('accepts only real calendar dates', () => {
    expect(isIsoDate('2026-12-05')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate(['2026-12-05'])).toBe(false);
  });

  it('moves across months', () => {
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30');
    expect(startOfMonth('2026-12-22')).toBe('2026-12-01');
  });
});
