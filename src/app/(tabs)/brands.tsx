import { useRef } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { AppHeader, PageTitle } from '@/components/app-header';
import { BrandCard, brandCardHeight } from '@/components/brand-card';
import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { toRows } from '@/components/product/product-grid';
import { Block } from '@/components/product/skeletons';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icons } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Radius, Spacing } from '@/constants/theme';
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
  const available = contentWidth - Spacing.three * 2;
  const columns = available >= 1100 ? 6 : available > 600 ? 4 : 2;
  const gap = Spacing.three - 4;
  const cardWidth = Math.floor((available - gap * (columns - 1)) / columns);
  const total = first.data?.totalCount ?? (brands.hasMore ? null : brands.items.length);
  const count = total != null && !brands.loading ? plural(total, 'brand') : undefined;

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      {isDesktop ? (
        // the website has its own top bar, so just the page title here
        <ScreenHeader title="All brands" subtitle={count} updating={brands.updating} />
      ) : (
        <View style={{ backgroundColor: theme.background }}>
          <AppHeader safeTop updating={brands.updating} />
          <PageTitle title="All brands" subtitle={count} />
        </View>
      )}
      {/* a virtualised list: only the rows near the screen are drawn, however many brands there are */}
      <FlatList
        data={brands.loading || (brands.error && brands.items.length === 0) ? [] : toRows(brands.items, columns)}
        keyExtractor={(row) => row[0].name}
        renderItem={({ item }) => (
          <View style={[styles.row, { gap, marginBottom: gap }]}>
            {item.map((brand) => (
              <BrandCard key={brand.name} brand={brand} width={cardWidth} />
            ))}
          </View>
        )}
        ListEmptyComponent={
          brands.loading ? (
            <View style={{ gap }}>
              {[0, 1, 2].map((r) => (
                <View key={r} style={[styles.row, { gap }]}>
                  {Array.from({ length: columns }, (_, i) => (
                    <Block key={i} width={cardWidth} height={brandCardHeight(cardWidth)} radius={Radius.lg} />
                  ))}
                </View>
              ))}
            </View>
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
            <View style={[styles.row, { gap }]}>
              {Array.from({ length: columns }, (_, i) => (
                <Block key={i} width={cardWidth} height={brandCardHeight(cardWidth)} radius={Radius.lg} />
              ))}
            </View>
          ) : brands.error && brands.items.length > 0 ? (
            <ErrorState compact message={brands.error} onRetry={brands.retry} />
          ) : null
        }
        initialNumToRender={6}
        windowSize={7}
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
    padding: Spacing.three,
  },
  row: {
    flexDirection: 'row',
  },
});
