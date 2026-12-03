import { query } from '../db.js';
import { orderSlugBase } from '@santa/shared/slug';

export { slugify, transliterate } from '@santa/shared/slug';

/** "Арсен" → "arsen-from-santa", при совпадении → "arsen-from-santa-2" и т.д. */
export async function uniqueOrderSlug(childName) {
  const base = orderSlugBase(childName);
  const { rows } = await query(
    `SELECT slug FROM orders WHERE slug = $1 OR slug LIKE $1 || '-%'`,
    [base]
  );
  const taken = new Set(rows.map((r) => r.slug));
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}
