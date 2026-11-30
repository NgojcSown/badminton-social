/** i18n key for a count label: the singular key at exactly 1 (en "1 comment"), otherwise the base key. */
export function countKey<K extends string, S extends string>(
  count: number,
  base: K,
  singular: S,
): K | S {
  return count === 1 ? singular : base;
}
