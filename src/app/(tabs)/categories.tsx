import { router } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { AppHeader, PageTitle } from '@/components/app-header';
import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { CategoryTile, TILE_TINTS } from '@/components/home/category-tile';
import { toRows } from '@/components/product/product-grid';
import { TileGridSkeleton } from '@/components/product/skeletons';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icons } from '@/components/ui/icon';
import { HeaderButton, ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { useLayout } from '@/lib/layout';
import { plural } from '@/lib/format';
import { shop } from '@/services';
import { useCartCount } from '@/store/cart';

export default function CategoriesScreen() {
  const theme = useTheme();
  const { contentWidth, isDesktop } = useLayout();
  const itemCount = useCartCount();
  const categories = useAsync((_, options) => shop.catalog.categories(options), [], { refetchOnFocus: true });
  const columns = contentWidth >= 1100 ? 8 : contentWidth > 600 ? 5 : 3;
  const tileWidth = (contentWidth - Spacing.three * 2) / columns;
  const count = categories.data ? plural(categories.data.length, 'category', 'categories') : undefined;
  const searchButton = <HeaderButton icon={Icons.search} label="Search" onPress={() => router.push('/search')} />;

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      {isDesktop ? (
        // the website has its own top bar, so just the page title here
        <ScreenHeader
          title="Categories"
          subtitle={count}
          showBack={false}
          updating={categories.updating}
          right={searchButton}
        />
      ) : (
        <View style={{ backgroundColor: theme.background }}>
          <AppHeader safeTop updating={categories.updating} />
          <PageTitle title="Categories" subtitle={count} right={searchButton} />
        </View>
      )}
      {/* a virtualised list: only the rows near the screen are drawn */}
      <FlatList
        data={categories.loading || categories.error ? [] : toRows(categories.data ?? [], columns)}
        keyExtractor={(row) => row[0].code}
        renderItem={({ item, index: rowIndex }) => (
          <View style={styles.row}>
            {item.map((category, i) => (
              <CategoryTile
                key={category.code}
                label={category.name}
                uri={category.image}
                tint={TILE_TINTS[(rowIndex * columns + i) % TILE_TINTS.length]}
                width={tileWidth}
                onPress={() =>
                  router.push({ pathname: '/category/[id]', params: { id: category.code, name: category.name } })
                }
              />
            ))}
          </View>
        )}
        ListEmptyComponent={
          categories.loading ? (
            <TileGridSkeleton tileWidth={tileWidth} count={12} />
          ) : categories.error ? (
            <ErrorState message={categories.error} onRetry={categories.reload} />
          ) : (
            <EmptyState icon={Icons.categories} title="No categories yet" message="Check back soon." />
          )
        }
        initialNumToRender={6}
        windowSize={7}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={categories.refreshing}
            onRefresh={categories.refresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        contentContainerStyle={[styles.content, { width: '100%', maxWidth: contentWidth, alignSelf: 'center', paddingBottom: itemCount > 0 ? CART_BAR_SPACE : Spacing.four }]}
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
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.four,
  },
});
