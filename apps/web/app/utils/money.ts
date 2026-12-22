const RUBLES = /^\d+(?:[.,]\d{1,2})?$/;

/** Reads what a person types as rubles, `1 500,50`, and returns kopecks. `null` if unreadable. */
export function parseRubles(text: string): number | null {
  const compact = text.replace(/[\s₽]/g, '');
  if (!RUBLES.test(compact)) return null;

  const [rubles = '0', kopecks = ''] = compact.split(/[.,]/);
  return Number(rubles) * 100 + Number(kopecks.padEnd(2, '0'));
}
