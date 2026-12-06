import { useAsync } from '@/hooks/use-async';
import { shop } from '@/services';
import type { Brand } from '@/services/types';

/**
 * A brand's details (logo, product count) by name, from the shared brand list:
 * no extra request when Home or the Brands tab already loaded it.
 *
 * `undefined` while the list is loading (so a logo doesn't flash in after a
 * monogram), `null` when the brand isn't listed or the list couldn't load.
 */
export function useBrand(name: string | null | undefined): Brand | null | undefined {
  const brands = useAsync(() => shop.catalog.brands(), []);
  const key = (name ?? '').trim().toLowerCase();
  if (!key) return null;
  if (!brands.data) return brands.error ? null : undefined;
  return brands.data.find((b) => b.name.toLowerCase() === key) ?? null;
}
