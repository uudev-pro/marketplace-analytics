import { createHash } from 'node:crypto';

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([key, item]) => [key, sortKeys(item)]),
  );
}

/** Marketplaces do not promise a stable key order, so it must not affect the hash. */
export function hashPayload(payload: object): string {
  return createHash('sha256').update(JSON.stringify(sortKeys(payload))).digest('hex');
}
