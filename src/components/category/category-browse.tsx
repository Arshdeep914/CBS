import { router } from 'expo-router';
import { useMemo, useRef } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { CategoryBreadcrumb } from '@/components/category/category-breadcrumb';
import { CategoryCircleRow, CategoryCirclesSkeleton, circleColumns, circleTileWidth } from '@/components/category/category-circles';
import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { toRows } from '@/components/product/product-grid';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icons } from '@/components/ui/icon';
import { HeaderButton, ScreenHeader } from '@/components/ui/screen-header';
import { PageTitle } from '@/components/web/page-title';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useInfiniteList } from '@/hooks/use-infinite-list';
import { useTheme } from '@/hooks/use-theme';
import { openCategory, prefetchCategory } from '@/lib/category-nav';
import { plural } from '@/lib/format';
import { useLayout } from '@/lib/layout';
import { shop } from '@/services';
import type { Category } from '@/services/types';
import { useCartCount } from '@/store/cart';

type CategoryBrowseProps = {
  id: string;
  title: string;
  /** The categories above, top level first. */
  ancestors: Category[];
  /** Filters chosen before arriving, handed on to the products page. */
  filters?: string;
};

/**
 * A category's sub-categories as round picture tiles, like Home's: tap one to
 * go a level deeper, until the products (which sit only on the bottom-level
 * categories). Loaded a page at a time and virtualised, so hundreds of
 * sub-categories stay smooth.
 */
export function CategoryBrowse({ id, title, ancestors, filters }: CategoryBrowseProps) {
  const theme = useTheme();
  const { contentWidth, isDesktop } = useLayout();
  const itemCount = useCartCount();

  const freshNext = useRef(false);
  const list = useInfiniteList<Category>((page, signal) => {
    const fresh = page === 1 && freshNext.current;
    freshNext.current = false;
    return shop.catalog.categoryPage(id, page, { signal, fresh });
  }, `browse|${id}`);
  // the total comes with page 1 only (the same cached request as the list's)
  const first = useAsync((signal) => shop.catalog.categoryPage(id, 1, { signal }), [id]);
  const total = first.data?.totalCount ?? (list.hasMore ? null : list.items.length);

  const columns = circleColumns(contentWidth);
  const tileWidth = circleTileWidth(contentWidth, columns);
  const rows = useMemo(() => toRows(list.items, columns), [list.items, columns]);

  const count = list.loading
    ? 'Loading…'
    : total != null
      ? plural(total, 'category', 'categories')
      : `${list.items.length}+ categories`;

  const open = (category: Category) => openCategory(category, { filters, parentId: id });

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <PageTitle title={title} description={`Shop ${title} online at TheBartanwala.`} />
      <ScreenHeader
        title={title}
        subtitle={count}
        bordered={false}
        updating={list.updating}
        right={<HeaderButton icon={Icons.search} label="Search" onPress={() => router.push('/search')} />}
      />
      <CategoryBreadcrumb ancestors={ancestors} current={title} />
      <FlatList
        data={list.loading || (list.error && list.items.length === 0) ? [] : rows}
        keyExtractor={(row) => row[0].code}
        renderItem={({ item, index }) => (
          <CategoryCircleRow items={item} startIndex={index * columns} tileWidth={tileWidth} onPrefetch={prefetchCategory} onOpen={open} />
        )}
        ListEmptyComponent={
          list.loading ? (
            <CategoryCirclesSkeleton columns={columns} tileWidth={tileWidth} rows={4} />
          ) : list.error ? (
            <ErrorState message={list.error} onRetry={list.retry} />
          ) : (
            <EmptyState icon={Icons.categories} title="Nothing here yet" message="Check back soon." />
          )
        }
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.6}
        ListFooterComponent={
          list.loadingMore ? (
            <CategoryCirclesSkeleton columns={columns} tileWidth={tileWidth} rows={1} />
          ) : list.error && list.items.length > 0 ? (
            <ErrorState compact message={list.error} onRetry={list.retry} />
          ) : null
        }
        initialNumToRender={8}
        windowSize={7}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={list.refreshing}
            onRefresh={() => {
              freshNext.current = true;
              list.refresh();
            }}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        contentContainerStyle={[
          styles.content,
          isDesktop && { width: '100%', maxWidth: contentWidth, alignSelf: 'center' },
          { paddingBottom: itemCount > 0 ? CART_BAR_SPACE + Spacing.three : Spacing.five },
        ]}
      />
      <CartBar />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingTop: Spacing.three,
  },
});
