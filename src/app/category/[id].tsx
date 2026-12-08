import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CategoryBreadcrumb } from '@/components/category/category-breadcrumb';
import { CategoryBrowse } from '@/components/category/category-browse';
import { CategoryProducts } from '@/components/category/category-products';
import { TileGridSkeleton } from '@/components/product/skeletons';
import { ErrorState } from '@/components/ui/error-state';
import { Icons } from '@/components/ui/icon';
import { HeaderButton, ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { useLayout } from '@/lib/layout';
import { shop } from '@/services';
import type { Category } from '@/services/types';

type Params = {
  id: string;
  name?: string;
  /** '1' has sub-categories, '0' doesn't; absent when the link didn't know (see categoryHref). */
  kids?: string;
  /** The category it sits in, when the link knew. */
  parent?: string;
  /** Filters chosen before arriving (Home's filter sheet). */
  f?: string;
};

/**
 * A category: its sub-categories to drill into, or — at the bottom of the
 * tree, where the products are — its products.
 *
 *   Kitchen  →  Cookware, Bakeware…  →  Frying Pans, Tawas…  →  products
 *
 * Links from category tiles say which it is, so the right page appears at
 * once; other links (search, notifications, the website's menus) ask first.
 */
export default function CategoryScreen() {
  const theme = useTheme();
  const { contentWidth } = useLayout();
  const params = useLocalSearchParams<Params>();
  const id = params.id;

  // does it have sub-categories? Skipped when the link says it has none.
  // Page 1 is cached, so the browse view reuses this very request.
  const own = useAsync(
    (signal) => (params.kids === '0' ? Promise.resolve(null) : shop.catalog.categoryPage(id, 1, { signal })),
    [id, params.kids],
  );
  // where it sits, for the breadcrumb and its neighbours (cached)
  const path = useAsync((signal) => shop.catalog.categoryPath(id, signal), [id]);

  // Switching to a neighbouring category reloads the path; meanwhile the one
  // above it is the same, so keep showing it rather than flickering.
  const [lastTrail, setLastTrail] = useState<Category[]>([]);
  if (path.data && path.data !== lastTrail) setLastTrail(path.data);
  const trail = path.data ?? lastTrail;
  const opened = path.data?.at(-1);
  const title = opened?.name ?? params.name ?? 'Category';
  const ancestors = trail.slice(0, -1);
  const parentId: string | null | undefined =
    params.parent ?? (path.data ? (path.data.at(-2)?.code ?? null) : path.error ? null : trail.at(-2)?.code);

  const hasChildren = (own.data?.items.length ?? 0) > 0;
  const view: 'browse' | 'products' | 'deciding' | 'error' =
    params.kids === '0'
      ? 'products'
      : params.kids === '1'
        ? // trust the link until the answer arrives; a group whose sub-categories are all hidden shows its products
          own.loading || own.error || hasChildren
          ? 'browse'
          : 'products'
        : own.loading
          ? 'deciding'
          : own.error
            ? 'error'
            : hasChildren
              ? 'browse'
              : 'products';

  if (view === 'browse') {
    return <CategoryBrowse id={id} title={title} ancestors={ancestors} filters={params.f} />;
  }
  if (view === 'products') {
    return (
      <CategoryProducts
        id={id}
        title={title}
        // products are looked up by name: the link's, else the path's once it arrives
        productsName={params.name ?? opened?.name}
        ancestors={ancestors}
        parentId={parentId}
        initialFilters={params.f}
      />
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={title}
        bordered={false}
        right={<HeaderButton icon={Icons.search} label="Search" onPress={() => router.push('/search')} />}
      />
      <CategoryBreadcrumb ancestors={ancestors} current={title} />
      {view === 'error' ? (
        <ErrorState message={own.error ?? 'Something went wrong.'} onRetry={own.reload} />
      ) : (
        <View style={styles.skeleton}>
          <TileGridSkeleton tileWidth={(contentWidth - Spacing.three * 2) / 3} count={9} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  skeleton: {
    padding: Spacing.three,
  },
});
