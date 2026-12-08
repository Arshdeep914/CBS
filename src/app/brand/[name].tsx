import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KitchenPattern } from '@/components/auth/kitchen-pattern';
import { Monogram } from '@/components/brand-card';
import { brandColor } from '@/components/brand-mark';
import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { FilterBar } from '@/components/filters/filter-bar';
import { PagedProductGrid } from '@/components/product/paged-grid';
import { Icon, Icons } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useBrand } from '@/hooks/use-brand';
import { useInfiniteList } from '@/hooks/use-infinite-list';
import { useTheme } from '@/hooks/use-theme';
import { applyLocalFilters, EMPTY_FILTERS, serverFilterKey, serverFilters, type Filters } from '@/lib/filters';
import { plural } from '@/lib/format';
import { shop } from '@/services';
import { useCartCount } from '@/store/cart';
import { PageTitle } from '@/components/web/page-title';

const HERO_HEIGHT = 128;
const LOGO_SIZE = 120;

export default function BrandScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { name = '' } = useLocalSearchParams<{ name: string }>();
  const itemCount = useCartCount();
  // logo and product count come from the shared brand list (no extra request)
  const brand = useBrand(name);
  const title = brand?.name ?? name;
  // under the blurred logo (and the status bar): a neutral dark tone; no logo: the brand's colour
  const heroColor = brand?.image ? '#3A3533' : brand === undefined ? theme.surfaceMuted : brandColor(title);

  const filterOptions = useAsync(() => shop.catalog.filters(), []);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);

  const list = useInfiniteList(
    (page, signal) => shop.catalog.brandProducts(name, page, serverFilters(filters), signal),
    `${name}|${serverFilterKey(filters)}`,
  );
  const visible = applyLocalFilters([...list.items], filters);
  // the brand is fixed on this page, so don't offer it as a filter
  const groups = (filterOptions.data?.groups ?? []).filter((g) => g.code.toUpperCase() !== 'BRAND');

  const count = brand?.productCount
    ? plural(brand.productCount, 'product')
    : list.loading
      ? 'Loading the range…'
      : (list.hasMore ? `${list.items.length}+ products` : plural(list.items.length, 'product'));

  const intro = (
    <View>
      <PageTitle title={title} description={`Shop ${title} kitchenware online at TheBartanwala.`} />
      <View style={[styles.hero, { backgroundColor: heroColor }]}>
        {brand?.image ? (
          // the brand's own logo, blown up and blurred, tints the banner in its colours
          <HeroBlur uri={brand.image} top={-insets.top} height={insets.top + HERO_HEIGHT} />
        ) : (
          brand !== undefined && <KitchenPattern variant="light" />
        )}
        <View style={styles.heroBar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.heroButton}>
            <Icon name={Icons.back} color="#FFFFFF" size={18} weight="semibold" />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Share ${title}`}
            onPress={() => Share.share({ message: `Shop ${title} at TheBartanwala` })}
            style={styles.heroButton}>
            <Icon name={Icons.share} color="#FFFFFF" size={17} weight="semibold" />
          </Pressable>
        </View>
      </View>
      <View style={styles.intro}>
        {/* the logo, large, on a white tile that overlaps the hero */}
        <View style={[styles.logo, { borderColor: theme.surface }]}>
          {brand?.image ? (
            <Image
              source={{ uri: brand.image }}
              contentFit="contain"
              transition={180}
              cachePolicy="memory-disk"
              style={StyleSheet.absoluteFill}
              accessibilityLabel={`${title} logo`}
            />
          ) : brand === undefined ? null : (
            <Monogram name={title} size={LOGO_SIZE - 8} />
          )}
        </View>
        <AppText variant="display" style={styles.name}>
          {title}
        </AppText>
        <View style={[styles.pill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Icon name={Icons.box} color={theme.primary} size={14} />
          <AppText variant="captionStrong" color="textSecondary">
            {count}
          </AppText>
        </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <StatusBar style="light" />
      {/* Content starts below the status bar so the sticky filters never slide under it. */}
      <View style={{ height: insets.top, backgroundColor: heroColor, overflow: 'hidden' }}>
        {/* the same blurred picture as the banner, so the status bar and banner read as one */}
        {brand?.image && <HeroBlur uri={brand.image} top={0} height={insets.top + HERO_HEIGHT} />}
      </View>
      <PagedProductGrid
        list={list}
        products={visible}
        loadedCount={list.items.length}
        intro={intro}
        stickyHeader={
          <View style={{ backgroundColor: theme.background }}>
            <FilterBar filters={filters} onChange={setFilters} groups={groups} sticky />
          </View>
        }
        onClearFilters={() => setFilters(EMPTY_FILTERS)}
        emptyTitle={`No ${name} products yet`}
        bottomPadding={itemCount > 0 ? CART_BAR_SPACE + Spacing.four : Spacing.five}
      />
      <CartBar />
    </View>
  );
}

/**
 * The brand's logo, blown up and blurred, as a backdrop. It's laid out over the
 * status bar and banner together (`top`/`height`), so the two slices line up.
 */
function HeroBlur({ uri, top, height }: { uri: string; top: number; height: number }) {
  return (
    <View style={[styles.heroBlur, { top, height, pointerEvents: 'none' }]}>
      <Image
        source={{ uri }}
        contentFit="cover"
        blurRadius={28}
        cachePolicy="memory-disk"
        transition={250}
        style={styles.heroImage}
        accessible={false}
      />
      {/* keeps the white buttons readable over pale logos */}
      <View style={styles.heroScrim} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  hero: {
    height: HERO_HEIGHT,
    overflow: 'hidden',
  },
  heroBlur: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    // scaled up so the blur's soft edges fall outside the banner
    transform: [{ scale: 1.4 }],
  },
  heroScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
  },
  heroBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
  heroButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  intro: {
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    marginTop: -LOGO_SIZE / 2,
    gap: Spacing.two,
    paddingBottom: Spacing.three,
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: Radius.xl,
    borderWidth: 4,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.06), 0 14px 28px -12px rgba(60, 20, 20, 0.35)',
    marginBottom: Spacing.one,
  },
  name: {
    textAlign: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    paddingHorizontal: Spacing.three - 4,
    paddingVertical: Spacing.one + 1,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
