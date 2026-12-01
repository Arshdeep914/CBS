import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactElement } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandCard } from '@/components/brand-card';
import { BrandLogo } from '@/components/brand-logo';
import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { BannerCarousel } from '@/components/home/banner-carousel';
import { CategoryTile, TILE_TINTS } from '@/components/home/category-tile';
import { ProductRail } from '@/components/home/product-rail';
import { RailSkeleton, TileGridSkeleton } from '@/components/product/skeletons';
import { FilterSheet } from '@/components/filters/filter-sheet';
import { SearchLauncher } from '@/components/search-launcher';
import { SiteFooter } from '@/components/web/site-footer';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icon, Icons } from '@/components/ui/icon';
import { HeaderButton, UpdatingHint } from '@/components/ui/screen-header';
import { DividerTitle, SectionHeader } from '@/components/ui/section-header';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { EMPTY_FILTERS, encodeFilters, type Filters } from '@/lib/filters';
import { useLayout } from '@/lib/layout';
import { shop } from '@/services';
import { authGate, isSignedIn, requireSignIn } from '@/store/auth-gate';
import { useCartCount } from '@/store/cart';
import { countsActions, useCounts } from '@/store/counts';
import { useSession } from '@/store/session';
import { useWishlist } from '@/store/wishlist';

type HomeItem = { key: 'header' | 'search' | 'discover' | 'sections' | 'footer' };

const ITEMS: HomeItem[] = [{ key: 'header' }, { key: 'search' }, { key: 'discover' }, { key: 'sections' }, { key: 'footer' }];
// the desktop website has its own header with search, so Home starts at the banners
const DESKTOP_ITEMS: HomeItem[] = [{ key: 'discover' }, { key: 'sections' }, { key: 'footer' }];

// the search bar sticks to the top while scrolling
const STICKY_INDEXES = [1];
const NO_STICKY: number[] = [];

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

export default function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { contentWidth, isDesktop } = useLayout();
  const itemCount = useCartCount();

  const categories = useAsync((_, options) => shop.catalog.categories(options), [], { refetchOnFocus: true });
  const brands = useAsync((_, options) => shop.catalog.brands(options), [], { refetchOnFocus: true });
  // brand / colour / price groups for the filter sheet (same request as the brands, shared)
  const filterOptions = useAsync((_, options) => shop.catalog.filters(options), []);
  const [filterOpen, setFilterOpen] = useState(false);

  /** Filter sheet → the chosen category's product list, already filtered. */
  function showFiltered(filters: Filters, categoryCode?: string) {
    setFilterOpen(false);
    const category = categories.data?.find((c) => c.code === categoryCode);
    if (!category) return;
    router.push({
      pathname: '/category/[id]',
      params: { id: category.code, name: category.name, f: encodeFilters(filters) },
    });
  }
  const sections = useAsync((signal) => shop.catalog.home(signal), [], { refetchOnFocus: true });
  const updating = categories.updating || brands.updating || sections.updating;

  // cart and wishlist badges come from the Count API, re-read whenever Home is shown
  const counts = useCounts();
  const wishlist = useWishlist();
  useFocusEffect(
    useCallback(() => {
      // the website can be browsed signed out; counts belong to an account
      if (isSignedIn()) countsActions.refresh().catch(() => {});
    }, []),
  );

  /** Pull-to-refresh: re-fetches everything on the page from the API. */
  function refreshAll() {
    sections.refresh();
    categories.refresh();
    brands.refresh();
  }

  function renderItem({ item }: { item: HomeItem }): ReactElement | null {
    if (item.key === 'footer' && isDesktop) return <SiteFooter />;
    // content is a centred column on wide screens
    return <View style={[styles.column, { maxWidth: contentWidth }]}>{renderContent(item)}</View>;
  }

  function renderContent(item: HomeItem): ReactElement | null {
    switch (item.key) {
      case 'header':
        return (
          <HomeHeader
            cartCount={counts.cart ?? itemCount}
            wishlistCount={counts.wishlist ?? wishlist.items.length}
            updating={updating}
          />
        );
      case 'search':
        return (
          <View style={[styles.searchWrap, { backgroundColor: theme.background }]}>
            <SearchLauncher hints={categories.data?.map((c) => c.name)} onFilterPress={() => setFilterOpen(true)} />
          </View>
        );
      case 'discover':
        return (
          <View style={styles.sections}>
            <BannerCarousel />
            <CategoriesBlock state={categories} contentWidth={contentWidth} perRow={isDesktop ? 8 : 4} />
            <BrandsBlock state={brands} />
          </View>
        );
      case 'sections':
        if (sections.loading) {
          return (
            <View style={styles.sections}>
              <RailSkeleton />
              <RailSkeleton />
            </View>
          );
        }
        if (sections.error) return <ErrorState message={sections.error} onRetry={sections.reload} />;
        if (!sections.data?.length) {
          return (
            <EmptyState icon={Icons.box} title="No products yet" message="New products will show up here soon." />
          );
        }
        return (
          <View style={styles.sections}>
            {sections.data.map((section) => (
              <ProductRail
                key={section.code}
                title={section.title}
                products={section.products}
                cardWidth={isDesktop ? 210 : undefined}
                onSeeAll={() =>
                  router.push({ pathname: '/search', params: { section: section.code, title: section.title } })
                }
              />
            ))}
          </View>
        );
      case 'footer':
        return (
          <View style={styles.footer}>
            <AppText variant="display" color="textMuted" style={styles.footerTitle}>
              Your kitchen,{'\n'}our priority.
            </AppText>
            <AppText variant="caption" color="textMuted">
              TheBartanwala · Steel · Brass · Copper · Glassware
            </AppText>
          </View>
        );
      default:
        return null;
    }
  }

  return (
    // The top inset lives outside the list so the sticky search bar stops below the status bar.
    <View style={[styles.flex, { backgroundColor: theme.background, paddingTop: isDesktop ? 0 : insets.top }]}>
      <FlatList
        data={isDesktop ? DESKTOP_ITEMS : ITEMS}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        // re-render rows when any of the three data sources changes
        extraData={[categories.data, categories.loading, categories.error, brands.data, brands.loading, sections.data, sections.loading, sections.error, itemCount, counts, wishlist.items.length, updating, contentWidth, isDesktop]}
        stickyHeaderIndices={isDesktop ? NO_STICKY : STICKY_INDEXES}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={sections.refreshing || categories.refreshing || brands.refreshing} onRefresh={refreshAll} tintColor={theme.primary} colors={[theme.primary]} />
        }
        contentContainerStyle={{ paddingBottom: isDesktop ? 0 : itemCount > 0 ? CART_BAR_SPACE : Spacing.four }}
      />
      {!isDesktop && <CartBar aboveTabBar />}
      <FilterSheet
        visible={filterOpen}
        mode="filters"
        title="Filter products"
        applyLabel="Show products"
        filters={EMPTY_FILTERS}
        categories={categories.data ?? []}
        groups={filterOptions.data?.groups ?? []}
        showPrice
        onClose={() => setFilterOpen(false)}
        onApply={showFiltered}
      />
    </View>
  );
}

function HomeHeader({ cartCount, wishlistCount, updating }: { cartCount: number; wishlistCount: number; updating: boolean }) {
  const theme = useTheme();
  const { user } = useSession();
  const firstName = user?.name.trim().split(/\s+/)[0];
  const initials = (user?.name || user?.email || user?.mobile || '?')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <View style={styles.header}>
      <BrandLogo size={64} variant="mark" />
      <View style={styles.flex}>
        <AppText variant="caption" color="textSecondary">
          {greeting()}
          {firstName ? `, ${firstName}` : ''}
        </AppText>
        <View style={styles.titleRow}>
          <AppText variant="subheading" numberOfLines={1} style={styles.shrink}>
            TheBartanwala
          </AppText>
          {updating && <UpdatingHint />}
        </View>
      </View>
      <HeaderButton icon={Icons.heart} label="Wishlist" badge={wishlistCount} onPress={() => requireSignIn('Sign in to see your wishlist', () => router.push('/wishlist'))} />
      <HeaderButton icon={Icons.cart} label="Cart" badge={cartCount} onPress={() => requireSignIn('Sign in to see your cart', () => router.push('/cart'))} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Account"
        onPress={() => (user ? router.navigate('/account') : authGate.open())}
        style={[styles.avatar, { backgroundColor: theme.primarySoft }]}>
        {user ? (
          <AppText variant="captionStrong" color="primary">
            {initials}
          </AppText>
        ) : (
          // signed out (website only): opens the sign-in pop-up
          <Icon name={Icons.account} color={theme.primary} size={20} />
        )}
      </Pressable>
    </View>
  );
}

type AsyncList<T> = { data: T[] | undefined; loading: boolean; error: string | null; reload: () => void };

function CategoriesBlock({
  state,
  contentWidth,
  perRow,
}: {
  state: AsyncList<{ code: string; name: string; image: string | null }>;
  contentWidth: number;
  perRow: number;
}) {
  const theme = useTheme();
  const tileWidth = (contentWidth - Spacing.three * 2) / perRow;
  const list = state.data ?? [];
  // two rows, the last tile being "See all" when there are more
  const limit = perRow * 2 - 1;
  const shown = list.length > limit + 1 ? list.slice(0, limit) : list;

  return (
    <View style={styles.section}>
      <DividerTitle title="WHAT ARE YOU LOOKING FOR?" />
      {state.loading ? (
        <TileGridSkeleton tileWidth={tileWidth} count={perRow * 2} />
      ) : state.error ? (
        <ErrorState compact message={state.error} onRetry={state.reload} />
      ) : (
        <View style={styles.categoryGrid}>
          {shown.map((category, index) => (
            <CategoryTile
              key={category.code}
              label={category.name}
              uri={category.image}
              tint={TILE_TINTS[index % TILE_TINTS.length]}
              width={tileWidth}
              onPress={() =>
                router.push({ pathname: '/category/[id]', params: { id: category.code, name: category.name } })
              }
            />
          ))}
          {shown.length < list.length && (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.navigate('/categories')}
              style={[styles.moreTile, { width: tileWidth }]}>
              <View style={[styles.moreCircle, { backgroundColor: theme.surfaceMuted }]}>
                <Icon name={Icons.categories} color={theme.textSecondary} size={26} />
              </View>
              <AppText variant="caption" style={styles.moreLabel}>
                See all
              </AppText>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

function BrandsBlock({ state }: { state: AsyncList<{ name: string }> }) {
  // brands are a nice-to-have on home: hide quietly when unavailable
  if (state.error || (!state.loading && !state.data?.length)) return null;

  return (
    <View style={styles.section}>
      <SectionHeader title="Top brands" subtitle="Shop by your favourite makers" onAction={() => router.push('/brands')} />
      {state.loading ? (
        <RailSkeleton cardWidth={132} showTitle={false} />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
          {state.data!.slice(0, 12).map((brand) => (
            <BrandCard key={brand.name} brand={brand} width={132} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  column: {
    width: '100%',
    alignSelf: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  shrink: {
    flexShrink: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three - 4,
  },
  sections: {
    gap: Spacing.five - 4,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  section: {
    gap: Spacing.three,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  moreTile: {
    alignItems: 'center',
    gap: 6,
  },
  moreCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreLabel: {
    fontWeight: '600',
  },
  rail: {
    gap: Spacing.three - 4,
    paddingHorizontal: Spacing.three,
  },
  footer: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.four,
    gap: Spacing.two,
  },
  footerTitle: {
    fontSize: 40,
    lineHeight: 44,
    opacity: 0.5,
  },
});
