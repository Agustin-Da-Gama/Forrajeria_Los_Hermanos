import type { CategorySlug, Product } from '@/types/domain';

export type StoreRoute = 'inicio' | 'catalogo' | 'admin';

export function getRouteFromHash(hash: string): StoreRoute {
  const normalized = hash.trim().toLowerCase();
  if (normalized === '#/admin' || normalized.startsWith('#/admin/') || normalized === '#admin') {
    return 'admin';
  }
  if (normalized === '#/catalogo' || normalized.startsWith('#/catalogo/') || normalized === '#catalogo') {
    return 'catalogo';
  }
  return 'inicio';
}

const RUBRIC_ORDER: CategorySlug[] = [
  'mascotas',
  'granja',
  'semillas-jardin',
  'ferreteria-rural',
];

/**
 * Selects a balanced curated showcase (default 8 items) representing
 * Mascotas, Granja, Control de Plagas and Rural y Varios, prioritizing
 * featured and in-stock products.
 */
export function selectFeaturedShowcaseProducts(
  products: Product[],
  limit = 8
): Product[] {
  const activeProducts = products.filter((p) => p.active);
  const selected: Product[] = [];
  const usedIds = new Set<string>();

  const prioritize = (list: Product[]): Product[] =>
    [...list].sort((a, b) => {
      const aFeatured = Number(Boolean(a.featured));
      const bFeatured = Number(Boolean(b.featured));
      if (aFeatured !== bFeatured) return bFeatured - aFeatured;
      const aStock = Number(a.stockBulkUnits > 0 || a.stockLooseKg > 0);
      const bStock = Number(b.stockBulkUnits > 0 || b.stockLooseKg > 0);
      return bStock - aStock;
    });

  const buckets = new Map<CategorySlug, Product[]>();
  for (const slug of RUBRIC_ORDER) {
    buckets.set(
      slug,
      prioritize(activeProducts.filter((p) => p.category === slug))
    );
  }

  for (let round = 0; round < 2 && selected.length < limit; round += 1) {
    for (const slug of RUBRIC_ORDER) {
      if (selected.length >= limit) break;
      const bucket = buckets.get(slug) ?? [];
      const candidate = bucket.find((item) => !usedIds.has(item.id));
      if (candidate) {
        selected.push(candidate);
        usedIds.add(candidate.id);
      }
    }
  }

  if (selected.length < limit) {
    for (const candidate of prioritize(activeProducts)) {
      if (selected.length >= limit) break;
      if (!usedIds.has(candidate.id)) {
        selected.push(candidate);
        usedIds.add(candidate.id);
      }
    }
  }

  return selected;
}
