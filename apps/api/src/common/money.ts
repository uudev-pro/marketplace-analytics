/** Kopecks are bigint in the database and safe integers everywhere else. */
export function toSafeNumber(value: bigint): number {
  const result = Number(value);
  if (!Number.isSafeInteger(result)) {
    throw new RangeError(`Value ${value} does not fit into a safe integer`);
  }
  return result;
}
