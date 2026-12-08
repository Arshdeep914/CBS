import { useAsync } from '@/hooks/use-async';
import { shop } from '@/services';
import type { Brand } from '@/services/types';

/**
 * A brand's details (logo, product count) by name. Usually answered by the
 * first page of brands, already loaded at launch; a brand further down the
 * A–Z list costs one small lookup, made once.
 *
 * `undefined` while loading (so a logo doesn't flash in after a monogram),
 * `null` when the brand isn't listed or the lookup failed.
 */
export function useBrand(name: string | null | undefined): Brand | null | undefined {
  const key = (name ?? '').trim();
  const brand = useAsync(() => (key ? shop.catalog.brand(key) : Promise.resolve(null)), [key]);
  if (!key) return null;
  if (brand.loading) return undefined;
  return brand.error ? null : (brand.data ?? null);
}
