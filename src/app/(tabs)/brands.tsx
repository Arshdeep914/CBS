import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { AppHeader, PageTitle } from '@/components/app-header';
import { BrandCard } from '@/components/brand-card';
import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { toRows } from '@/components/product/product-grid';
import { CardListSkeleton } from '@/components/product/skeletons';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icons } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { useLayout } from '@/lib/layout';
import { plural } from '@/lib/format';
import { shop } from '@/services';

export default function BrandsScreen() {
  const theme = useTheme();
  const { contentWidth, isDesktop } = useLayout();
  const brands = useAsync((_, options) => shop.catalog.brands(options), [], { refetchOnFocus: true });
  const available = contentWidth - Spacing.three * 2;
  const columns = available >= 1100 ? 6 : available > 600 ? 4 : 2;
  const gap = Spacing.three - 4;
  const cardWidth = Math.floor((available - gap * (columns - 1)) / columns);
  const count = brands.data ? plural(brands.data.length, 'brand') : undefined;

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
        data={brands.loading || brands.error ? [] : toRows(brands.data ?? [], columns)}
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
            <CardListSkeleton count={4} height={110} />
          ) : brands.error ? (
            <ErrorState message={brands.error} onRetry={brands.reload} />
          ) : (
            <EmptyState icon={Icons.store} title="No brands yet" message="Brands will appear here once listed." />
          )
        }
        initialNumToRender={6}
        windowSize={7}
        refreshControl={
          <RefreshControl refreshing={brands.refreshing} onRefresh={brands.refresh} tintColor={theme.primary} colors={[theme.primary]} />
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
