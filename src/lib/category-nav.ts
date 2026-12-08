import { router, useNavigation } from 'expo-router';
import { useCallback } from 'react';

import { shop } from '@/services';
import type { Category } from '@/services/types';

type CategoryLink = Pick<Category, 'code' | 'name' | 'childCount'>;

type LinkOptions = {
  /** Filters chosen before arriving (Home's filter sheet), see encodeFilters. */
  filters?: string;
  /** The category it sits in, when known: its siblings can load straight away. */
  parentId?: string | null;
};

/**
 * The link to a category's page. When the sub-category count is known it
 * travels with the link (`kids`), so the page draws the right layout at once —
 * sub-categories to browse, or products — instead of asking first.
 */
export function categoryHref(category: CategoryLink, { filters, parentId }: LinkOptions = {}) {
  const params: { id: string } & Record<string, string> = { id: category.code, name: category.name };
  if (typeof category.childCount === 'number') params.kids = category.childCount > 0 ? '1' : '0';
  if (parentId) params.parent = parentId;
  if (filters) params.f = filters;
  return { pathname: '/category/[id]' as const, params };
}

export function openCategory(category: CategoryLink, options?: LinkOptions) {
  router.push(categoryHref(category, options));
}

/**
 * Start loading a category's sub-categories as a finger touches its tile, so
 * the next page usually has them by the time it opens. Cached, so a tap that
 * follows costs nothing extra; categories known to have none are skipped.
 */
export function prefetchCategory(category: CategoryLink) {
  if (category.childCount === 0) return;
  shop.catalog.categoryPage(category.code, 1).catch(() => {});
}

/**
 * Go to a category above the one on screen (a breadcrumb tap). When it's
 * already open further back, return to it, as Back would — the shopper's
 * path stays tidy. Otherwise (they arrived by a link) open it.
 */
export function useGoToAncestor() {
  const navigation = useNavigation();
  return useCallback(
    (category: Pick<Category, 'code' | 'name'>) => {
      const state = navigation.getState();
      const routes = state?.routes ?? [];
      const current = state?.index ?? routes.length - 1;
      for (let i = current - 1; i >= 0; i--) {
        const route = routes[i];
        const id = (route.params as { id?: string } | undefined)?.id;
        if (route.name === 'category/[id]' && id === category.code) {
          router.dismiss(current - i);
          return;
        }
      }
      // categories above another always have sub-categories
      router.push(categoryHref({ ...category, childCount: 1 }));
    },
    [navigation],
  );
}

/** The Categories tab, from a breadcrumb's first step. */
export function goToAllCategories() {
  router.navigate('/categories');
}
