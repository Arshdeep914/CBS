import { router } from 'expo-router';
import { useRef } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { AppHeader, PageTitle } from '@/components/app-header';
import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { CategoryCardsSkeleton, CategoryFeatureCard } from '@/components/category/category-card';
import { toRows } from '@/components/product/product-grid';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icons } from '@/components/ui/icon';
import { HeaderButton, ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useInfiniteList } from '@/hooks/use-infinite-list';
import { useTheme } from '@/hooks/use-theme';
import { useLayout } from '@/lib/layout';
import { categoryHref, prefetchCategory } from '@/lib/category-nav';
import { plural } from '@/lib/format';
import { shop } from '@/services';
import type { Category } from '@/services/types';
import { useCartCount } from '@/store/cart';

/** Space between the cards. */
const GAP = Spacing.three - 4;

/**
 * The top-level categories, a page at a time as you scroll (a catalogue can
 * have hundreds), as colour cards with a peek at what's inside. Tapping one
 * opens its page, where its sub-categories are.
 */
export default function CategoriesScreen() {
  const theme = useTheme();
  const { contentWidth, isDesktop } = useLayout();
  const itemCount = useCartCount();
  // pull-to-refresh skips the app's cache of category pages
  const freshNext = useRef(false);
  const categories = useInfiniteList<Category>((page, signal) => {
    const fresh = page === 1 && freshNext.current;
    freshNext.current = false;
    return shop.catalog.categoryPage(null, page, { signal, fresh });
  }, 'roots');
  // the total is only on the first page (cached, so this costs no extra request)
  const first = useAsync((signal) => shop.catalog.categoryPage(null, 1, { signal }), []);
  const columns = contentWidth <= 480 ? 2 : contentWidth <= 768 ? 3 : contentWidth <= 1100 ? 4 : 5;
  const cardWidth = Math.floor((contentWidth - Spacing.three * 2 - GAP * (columns - 1)) / columns);
  const total = first.data?.totalCount ?? (categories.hasMore ? null : categories.items.length);
  const count = total != null && !categories.loading ? plural(total, 'category', 'categories') : undefined;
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
        data={categories.loading || (categories.error && categories.items.length === 0) ? [] : toRows(categories.items, columns)}
        keyExtractor={(row) => row[0].code}
        renderItem={({ item }) => (
          <View style={styles.row}>
            {item.map((category) => (
              <CategoryFeatureCard
                key={category.code}
                category={category}
                width={cardWidth}
                onPressIn={() => prefetchCategory(category)}
                onPress={() => router.push(categoryHref(category))}
              />
            ))}
          </View>
        )}
        ListEmptyComponent={
          categories.loading ? (
            <View style={styles.skeleton}>
              <CategoryCardsSkeleton feature columns={columns} width={cardWidth} gap={GAP} rows={3} />
            </View>
          ) : categories.error ? (
            <ErrorState message={categories.error} onRetry={categories.retry} />
          ) : (
            <EmptyState icon={Icons.categories} title="No categories yet" message="Check back soon." />
          )
        }
        onEndReached={categories.loadMore}
        onEndReachedThreshold={0.6}
        ListFooterComponent={
          categories.loadingMore ? (
            <View style={styles.skeleton}>
              <CategoryCardsSkeleton feature columns={columns} width={cardWidth} gap={GAP} rows={1} />
            </View>
          ) : categories.error && categories.items.length > 0 ? (
            <ErrorState compact message={categories.error} onRetry={categories.retry} />
          ) : null
        }
        initialNumToRender={6}
        windowSize={7}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={categories.refreshing}
            onRefresh={() => {
              freshNext.current = true;
              categories.refresh();
            }}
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
    gap: GAP,
    paddingHorizontal: Spacing.three,
    marginBottom: GAP,
  },
  skeleton: {
    paddingHorizontal: Spacing.three,
  },
});
