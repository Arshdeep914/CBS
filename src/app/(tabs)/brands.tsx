import { router } from 'expo-router';
import { useRef } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { AppHeader, PageTitle } from '@/components/app-header';
import { BrandCircle } from '@/components/brand-card';
import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { CIRCLE_PAGE_PADDING, circleColumns, circleTileWidth } from '@/components/category/category-circles';
import { toRows } from '@/components/product/product-grid';
import { TileGridSkeleton } from '@/components/product/skeletons';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icons } from '@/components/ui/icon';
import { HeaderButton, ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useInfiniteList } from '@/hooks/use-infinite-list';
import { useTheme } from '@/hooks/use-theme';
import { useLayout } from '@/lib/layout';
import { plural } from '@/lib/format';
import { shop } from '@/services';
import type { Brand } from '@/services/types';

export default function BrandsScreen() {
  const theme = useTheme();
  const { contentWidth, isDesktop } = useLayout();
  // a page at a time as you scroll, however many brands the store has
  // (page 1 is the one Home already loaded: no extra request on opening)
  const freshNext = useRef(false);
  const brands = useInfiniteList<Brand>((page, signal) => {
    const fresh = page === 1 && freshNext.current;
    freshNext.current = false;
    return shop.catalog.brandPage(page, { signal, fresh });
  }, 'brands');
  // the total comes with page 1 (the same shared request)
  const first = useAsync((signal) => shop.catalog.brandPage(1, { signal }), []);
  // laid out like the Categories tab: four circles a row on phones
  const columns = circleColumns(contentWidth);
  const tileWidth = circleTileWidth(contentWidth, columns);
  const total = first.data?.totalCount ?? (brands.hasMore ? null : brands.items.length);
  const count = total != null && !brands.loading ? plural(total, 'brand') : undefined;
  const searchButton = <HeaderButton icon={Icons.search} label="Search" onPress={() => router.push('/search')} />;

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      {isDesktop ? (
        // the website has its own top bar, so just the page title here
        <ScreenHeader title="All brands" subtitle={count} updating={brands.updating} right={searchButton} />
      ) : (
        <View style={{ backgroundColor: theme.background }}>
          <AppHeader safeTop updating={brands.updating} />
          <PageTitle title="All brands" subtitle={count} right={searchButton} />
        </View>
      )}
      {/* a virtualised list: only the rows near the screen are drawn, however many brands there are */}
      <FlatList
        data={brands.loading || (brands.error && brands.items.length === 0) ? [] : toRows(brands.items, columns)}
        keyExtractor={(row) => row[0].name}
        renderItem={({ item }) => (
          <View style={styles.row}>
            {item.map((brand) => (
              <BrandCircle key={brand.name} brand={brand} width={tileWidth} />
            ))}
          </View>
        )}
        ListEmptyComponent={
          brands.loading ? (
            <TileGridSkeleton tileWidth={tileWidth} count={columns * 4} />
          ) : brands.error ? (
            <ErrorState message={brands.error} onRetry={brands.retry} />
          ) : (
            <EmptyState icon={Icons.store} title="No brands yet" message="Brands will appear here once listed." />
          )
        }
        onEndReached={brands.loadMore}
        onEndReachedThreshold={0.6}
        ListFooterComponent={
          brands.loadingMore ? (
            <TileGridSkeleton tileWidth={tileWidth} count={columns} />
          ) : brands.error && brands.items.length > 0 ? (
            <ErrorState compact message={brands.error} onRetry={brands.retry} />
          ) : null
        }
        initialNumToRender={6}
        windowSize={7}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={brands.refreshing}
            onRefresh={() => {
              freshNext.current = true;
              brands.refresh();
            }}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        contentContainerStyle={[styles.content, { width: '100%', maxWidth: contentWidth, alignSelf: 'center', paddingBottom: CART_BAR_SPACE }]}
      />
      <CartBar aboveTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingTop: Spacing.four,
  },
  row: {
    flexDirection: 'row',
    paddingHorizontal: CIRCLE_PAGE_PADDING,
    marginBottom: Spacing.three,
  },
});
