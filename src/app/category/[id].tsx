import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { FilterBar } from '@/components/filters/filter-bar';
import { TILE_TINTS } from '@/components/home/category-tile';
import { PagedProductGrid } from '@/components/product/paged-grid';
import { RemoteImage } from '@/components/product/product-image';
import { Block } from '@/components/product/skeletons';
import { Icons } from '@/components/ui/icon';
import { HeaderButton, ScreenHeader } from '@/components/ui/screen-header';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useInfiniteList } from '@/hooks/use-infinite-list';
import { useTheme } from '@/hooks/use-theme';
import { useLayout } from '@/lib/layout';
import { PageTitle } from '@/components/web/page-title';
import { applyLocalFilters, decodeFilters, EMPTY_FILTERS, serverFilterKey, serverFilters, type Filters } from '@/lib/filters';
import { shop } from '@/services';
import { useCartCount } from '@/store/cart';

const RAIL_WIDTH = 84;
/** The desktop website lists categories with their names beside the picture. */
const DESKTOP_RAIL_WIDTH = 230;

/**
 * Blinkit-style category page: every category in a rail on the left, the
 * selected one's products on the right, loaded page by page.
 */
export default function CategoryScreen() {
  const theme = useTheme();
  const { contentWidth, contentMax, isDesktop } = useLayout();
  const railWidth = isDesktop ? DESKTOP_RAIL_WIDTH : RAIL_WIDTH;
  // `f`: filters chosen before arriving here (Home's filter sheet), see encodeFilters
  const params = useLocalSearchParams<{ id: string; name?: string; f?: string }>();
  const itemCount = useCartCount();

  const categories = useAsync(() => shop.catalog.categories(), []);
  const filterOptions = useAsync(() => shop.catalog.filters(), []);

  const [activeCode, setActiveCode] = useState(params.id);
  const [filters, setFilters] = useState<Filters>(() => decodeFilters(params.f));

  const active = categories.data?.find((c) => c.code === activeCode);
  // the listing endpoint is queried by category *name*
  const activeName = active?.name ?? (activeCode === params.id ? params.name : undefined) ?? '';

  const list = useInfiniteList(
    (page, signal) =>
      activeName
        ? shop.catalog.categoryProducts(activeName, page, serverFilters(filters), signal)
        : Promise.resolve([]),
    `${activeName}|${serverFilterKey(filters)}`,
  );
  const visible = applyLocalFilters([...list.items], filters);
  const gridWidth = contentWidth - railWidth;

  function select(code: string) {
    if (code === activeCode) return;
    setActiveCode(code);
    // filters like "brand" rarely carry over between categories
    setFilters(EMPTY_FILTERS);
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <PageTitle title={activeName || 'Category'} description={activeName ? `Shop ${activeName} online at TheBartanwala.` : undefined} />
      <ScreenHeader
        title={activeName || 'Category'}
        subtitle={list.loading ? 'Loading…' : `${list.items.length}${list.hasMore ? '+' : ''} products`}
        right={<HeaderButton icon={Icons.search} label="Search" onPress={() => router.push('/search')} />}
      />
      <View style={[styles.body, isDesktop && [styles.bodyDesktop, { maxWidth: contentMax, borderColor: theme.border }]]}>
        <ScrollView
          style={[styles.rail, { width: railWidth, backgroundColor: theme.surface, borderRightColor: theme.border }]}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: CART_BAR_SPACE }}>
          {categories.loading
            ? Array.from({ length: 7 }, (_, i) => (
                <View key={i} style={styles.railItem}>
                  <Block width={52} height={52} radius={26} />
                  <Block width={56} height={9} />
                </View>
              ))
            : (categories.data ?? []).map((item, index) => {
                const selected = item.code === activeCode;
                return (
                  <Pressable
                    key={item.code}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    onPress={() => select(item.code)}
                    style={({ hovered }) => [
                      styles.railItem,
                      isDesktop && styles.railItemDesktop,
                      hovered && !selected && { backgroundColor: theme.surfaceMuted },
                      selected && { backgroundColor: theme.primarySoft },
                    ]}>
                    {selected && <View style={[styles.railIndicator, { backgroundColor: theme.primary }]} />}
                    <View style={[styles.railImage, { backgroundColor: TILE_TINTS[index % TILE_TINTS.length] }]}>
                      <RemoteImage uri={item.image} width={44} radius={22} bordered />
                    </View>
                    <AppText
                      variant={isDesktop ? 'bodyStrong' : 'micro'}
                      color={selected ? 'primary' : isDesktop ? 'text' : 'textSecondary'}
                      numberOfLines={2}
                      style={isDesktop ? styles.flex : styles.railLabel}>
                      {item.name}
                    </AppText>
                  </Pressable>
                );
              })}
        </ScrollView>

        <View style={styles.flex}>
          <PagedProductGrid
            list={list}
            products={visible}
            loadedCount={list.items.length}
            width={gridWidth}
            padding={Spacing.two + 2}
            gap={Spacing.two + 2}
            stickyHeader={
              <View style={{ backgroundColor: theme.background }}>
                <FilterBar filters={filters} onChange={setFilters} groups={filterOptions.data?.groups ?? []} sticky />
              </View>
            }
            onClearFilters={() => setFilters(EMPTY_FILTERS)}
            emptyTitle="Nothing in this category yet"
            bottomPadding={itemCount > 0 ? CART_BAR_SPACE + Spacing.four : Spacing.five}
          />
        </View>
      </View>
      <CartBar />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
  },
  bodyDesktop: {
    width: '100%',
    alignSelf: 'center',
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  rail: {
    flexGrow: 0,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  railItem: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.three - 4,
    paddingHorizontal: Spacing.one,
  },
  railItemDesktop: {
    flexDirection: 'row',
    gap: Spacing.three - 4,
    paddingHorizontal: Spacing.three - 4,
    paddingVertical: Spacing.two,
  },
  railIndicator: {
    position: 'absolute',
    right: 0,
    top: 8,
    bottom: 8,
    width: 3,
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
  },
  railImage: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLabel: {
    textAlign: 'center',
  },
});
