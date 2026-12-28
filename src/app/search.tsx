import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand-mark';
import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { FilterBar } from '@/components/filters/filter-bar';
import { CategoryTile, TILE_TINTS } from '@/components/home/category-tile';
import { RemoteImage } from '@/components/product/product-image';
import { PagedProductGrid } from '@/components/product/paged-grid';
import { ProductRow } from '@/components/product/product-row';
import { EndOfList, ProductRowSkeleton } from '@/components/product/skeletons';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icon, Icons } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SectionHeader } from '@/components/ui/section-header';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useInfiniteList } from '@/hooks/use-infinite-list';
import { useTheme } from '@/hooks/use-theme';
import { useLayout } from '@/lib/layout';
import { categoryHref, openCategory, prefetchCategory } from '@/lib/category-nav';
import { applyLocalFilters, EMPTY_FILTERS, type Filters } from '@/lib/filters';
import { formatINR, plural, shortProductTitle } from '@/lib/format';
import { shop } from '@/services';
import type { Brand, CategoryMatch, ProductSummary } from '@/services/types';
import { useCartCount } from '@/store/cart';

// Kept for the session so recent searches survive leaving the screen.
let recentSearches: string[] = [];

function remember(term: string) {
  const clean = term.trim();
  if (!clean) return;
  recentSearches = [clean, ...recentSearches.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
}

export default function SearchScreen() {
  const params = useLocalSearchParams<{ section?: string; title?: string; q?: string }>();
  // "See all" from a home section lists that section instead of searching
  if (params.section) return <SectionList code={params.section} title={params.title ?? 'Products'} />;
  return <SearchView key={params.q ?? ''} initialQuery={params.q ?? ''} />;
}

/* ------------------------------------------------------------------ */
/*  section listing                                                    */
/* ------------------------------------------------------------------ */

function SectionList({ code, title }: { code: string; title: string }) {
  const theme = useTheme();
  const itemCount = useCartCount();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const list = useInfiniteList((page, signal) => shop.catalog.sectionProducts(code, page, signal), code);
  const visible = applyLocalFilters([...list.items], filters);

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScreenHeader title={title} subtitle={list.loading ? 'Loading…' : (list.hasMore ? `${list.items.length}+ products` : plural(list.items.length, 'product'))} />
      <PagedProductGrid
        list={list}
        products={visible}
        loadedCount={list.items.length}
        // this endpoint has no server filters: sort and quick toggles only
        stickyHeader={
          <View style={{ backgroundColor: theme.background }}>
            <FilterBar filters={filters} onChange={setFilters} groups={[]} showPrice={false} sticky />
          </View>
        }
        onClearFilters={() => setFilters(EMPTY_FILTERS)}
        bottomPadding={itemCount > 0 ? CART_BAR_SPACE + Spacing.four : Spacing.five}
      />
      <CartBar />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  search                                                             */
/* ------------------------------------------------------------------ */

function SearchView({ initialQuery }: { initialQuery: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const itemCount = useCartCount();
  const { contentMax, isDesktop } = useLayout();

  const [query, setQuery] = useState(initialQuery);
  /** The term results are shown for; typing again switches back to suggestions. */
  const [submitted, setSubmitted] = useState(initialQuery);
  const [recent, setRecent] = useState(recentSearches);

  const typing = query.trim() !== submitted.trim() && query.trim().length > 0;
  const debounced = useDebounced(query.trim(), 300);
  const suggestions = useAsync(
    (signal) => (typing && debounced.length > 1 ? shop.catalog.suggestions(debounced, signal) : Promise.resolve([])),
    [typing, debounced],
  );
  // one lookup serves both the suggestions and the results: pressing search
  // after typing keeps the same term, so it isn't asked for again
  const term = typing ? debounced : submitted.trim();
  const matches = useAsync(async (signal): Promise<Matches> => {
    if (term.length < 2) return NO_MATCHES;
    const [categories, brands] = await Promise.all([
      shop.catalog.searchCategories(term, signal),
      shop.catalog.searchBrands(term, signal),
    ]);
    return { categories, brands };
  }, [term]);
  const suggesting = (suggestions.loading || matches.loading) && debounced.length > 1;

  function run(term: string) {
    const clean = term.trim();
    if (!clean) return;
    setQuery(clean);
    setSubmitted(clean);
    remember(clean);
    setRecent(recentSearches);
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two, borderBottomColor: theme.border }]}>
        <View style={[styles.field, { backgroundColor: theme.surface, borderColor: theme.primary }, isDesktop && styles.centred, { maxWidth: contentMax }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={10} onPress={() => router.back()}>
            <Icon name={Icons.back} color={theme.text} size={18} weight="semibold" />
          </Pressable>
          <TextInput
            autoFocus={!initialQuery}
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              if (!text.trim()) setSubmitted('');
            }}
            onSubmitEditing={() => run(query)}
            placeholder="Search products and brands"
            placeholderTextColor={theme.textMuted}
            selectionColor={theme.primary}
            returnKeyType="search"
            autoCorrect={false}
            style={[styles.input, { color: theme.text }]}
          />
          {suggesting && typing ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : query.length > 0 ? (
            <Pressable
              accessibilityLabel="Clear search"
              hitSlop={10}
              onPress={() => {
                setQuery('');
                setSubmitted('');
              }}>
              <View style={[styles.clear, { backgroundColor: theme.surfaceMuted }]}>
                <Icon name={Icons.close} color={theme.textSecondary} size={10} weight="bold" />
              </View>
            </Pressable>
          ) : (
            <Icon name={Icons.search} color={theme.primary} size={18} weight="semibold" />
          )}
        </View>
      </View>

      {typing ? (
        <Suggestions
          query={query.trim()}
          matches={matches.data ?? NO_MATCHES}
          // they sit below the categories and brands, so they wait for them:
          // rows mustn't move just as a finger comes down on one
          items={matches.loading ? [] : (suggestions.data ?? [])}
          loading={suggesting}
          onSearch={() => run(query)}
        />
      ) : submitted ? (
        <Results query={submitted} matches={matches.data ?? NO_MATCHES} grid={isDesktop} bottomPadding={itemCount > 0 ? CART_BAR_SPACE + Spacing.three : Spacing.five} />
      ) : (
        <Discover
          recent={recent}
          onPick={run}
          onClearRecent={() => {
            recentSearches = [];
            setRecent([]);
          }}
        />
      )}
      <CartBar />
    </View>
  );
}

/** Categories and brands whose name contains the search text. */
type Matches = { categories: CategoryMatch[]; brands: Brand[] };
const NO_MATCHES: Matches = { categories: [], brands: [] };
/** Of each, while typing: with the keyboard up there's room for only a few rows. */
const TYPING_MATCHES = 3;

function openBrand(brand: Brand) {
  router.push({ pathname: '/brand/[name]', params: { name: brand.name } });
}

function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

type SuggestionsProps = {
  query: string;
  matches: Matches;
  items: ProductSummary[];
  loading: boolean;
  onSearch: () => void;
};

function Suggestions({ query, matches, items, loading, onSearch }: SuggestionsProps) {
  const theme = useTheme();
  const categories = matches.categories.slice(0, TYPING_MATCHES);
  const brands = matches.brands.slice(0, TYPING_MATCHES);
  const nothing = categories.length + brands.length + items.length === 0;
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.suggestions}>
      <Pressable onPress={onSearch} style={[styles.suggestion, { borderBottomColor: theme.border }]}>
        <Icon name={Icons.search} color={theme.primary} size={16} />
        <AppText variant="bodyStrong" style={styles.flex}>
          Search for “{query}”
        </AppText>
        <Icon name={Icons.chevronRight} color={theme.textMuted} size={12} />
      </Pressable>
      {categories.map((category) => (
        <SuggestionRow
          key={`category-${category.code}`}
          picture={<RemoteImage uri={category.image} width={PICTURE} radius={PICTURE / 2} bordered />}
          title={category.name}
          detail={`Category · ${plural(category.productCount, 'product')}`}
          onPressIn={() => prefetchCategory(category)}
          onPress={() => openCategory(category, { parentId: category.parentId })}
        />
      ))}
      {brands.map((brand) => (
        <SuggestionRow
          key={`brand-${brand.name}`}
          picture={<BrandPicture brand={brand} size={PICTURE} />}
          title={brand.name}
          detail={brand.productCount ? `Brand · ${plural(brand.productCount, 'product')}` : 'Brand'}
          onPress={() => openBrand(brand)}
        />
      ))}
      {items.map((item) => {
        const { name, size } = shortProductTitle(item.name);
        const price = item.isOutOfStock ? 'Out of stock' : formatINR(item.price);
        return (
          <SuggestionRow
            key={item.id}
            picture={<RemoteImage uri={item.image} width={PICTURE} radius={Radius.sm} bordered dimmed={item.isOutOfStock} />}
            title={name}
            // screen readers get the whole name
            label={item.name}
            detail={size ? `${price} · ${size}` : price}
            onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.id } })}
          />
        );
      })}
      {!loading && nothing && query.length > 1 && (
        <AppText variant="caption" color="textMuted" style={styles.hint}>
          No quick matches — press search to look through everything.
        </AppText>
      )}
    </ScrollView>
  );
}

/** Every suggestion's picture is this size, so the names line up. */
const PICTURE = 44;

type SuggestionRowProps = {
  picture: ReactNode;
  title: string;
  detail: string;
  label?: string;
  onPress: () => void;
  onPressIn?: () => void;
};

function SuggestionRow({ picture, title, detail, label = title, onPress, onPressIn }: SuggestionRowProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${detail}`}
      onPress={onPress}
      onPressIn={onPressIn}
      style={({ pressed }) => [
        styles.match,
        { borderBottomColor: theme.border },
        pressed && { backgroundColor: theme.surfaceMuted },
      ]}>
      {picture}
      <View style={styles.flex}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="caption" color="textMuted" numberOfLines={1}>
          {detail}
        </AppText>
      </View>
      <Icon name={Icons.chevronRight} color={theme.textMuted} size={12} />
    </Pressable>
  );
}

/** A brand's logo in a circle, or its initials when it has none. */
function BrandPicture({ brand, size }: { brand: Brand; size: number }) {
  const logo = brand.thumb ?? brand.image;
  return logo ? (
    <RemoteImage uri={logo} width={size} radius={size / 2} bordered />
  ) : (
    <BrandMark name={brand.name} size={size} />
  );
}

/** Matching categories, then brands, above the search results in one scrolling row. */
function MatchPills({ matches: { categories, brands } }: { matches: Matches }) {
  if (categories.length + brands.length === 0) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.matches}
      contentContainerStyle={styles.hRow}>
      {categories.map((category) => (
        <MatchPill
          key={`category-${category.code}`}
          picture={<RemoteImage uri={category.image} width={32} radius={16} />}
          title={category.name}
          detail={plural(category.productCount, 'product')}
          onPressIn={() => prefetchCategory(category)}
          onPress={() => openCategory(category, { parentId: category.parentId })}
        />
      ))}
      {brands.map((brand) => (
        <MatchPill
          key={`brand-${brand.name}`}
          picture={<BrandPicture brand={brand} size={32} />}
          title={brand.name}
          detail={brand.productCount ? `Brand · ${plural(brand.productCount, 'product')}` : 'Brand'}
          onPress={() => openBrand(brand)}
        />
      ))}
    </ScrollView>
  );
}

function MatchPill({ picture, title, detail, onPress, onPressIn }: SuggestionRowProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${detail}`}
      onPress={onPress}
      onPressIn={onPressIn}
      style={({ pressed }) => [
        styles.brandPill,
        { backgroundColor: theme.surface, borderColor: theme.border },
        pressed && { backgroundColor: theme.surfaceMuted },
      ]}>
      {picture}
      <View>
        <AppText variant="captionStrong">{title}</AppText>
        <AppText variant="micro" color="textMuted">
          {detail}
        </AppText>
      </View>
    </Pressable>
  );
}

type ResultsProps = { query: string; matches: Matches; bottomPadding: number; grid: boolean };

function Results({ query, matches, bottomPadding, grid }: ResultsProps) {
  const theme = useTheme();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const list = useInfiniteList((page, signal) => shop.catalog.search(query, page, signal), query);
  const visible = applyLocalFilters([...list.items], filters);

  // the desktop website shows results as a grid of cards
  if (grid) {
    return (
      <PagedProductGrid
        list={list}
        products={visible}
        loadedCount={list.items.length}
        intro={
          matches.categories.length + matches.brands.length > 0 ? (
            <View style={styles.matchesIntro}>
              <MatchPills matches={matches} />
            </View>
          ) : undefined
        }
        stickyHeader={
          <View style={{ backgroundColor: theme.background }}>
            <FilterBar filters={filters} onChange={setFilters} groups={[]} showPrice={false} sticky />
            <View style={styles.resultsHeading}>
              <AppText variant="subheading">Results for “{query}”</AppText>
              {!list.loading && (
                <AppText variant="caption" color="textMuted">
                  {list.items.length}
                  {list.hasMore ? '+' : ''} found
                </AppText>
              )}
            </View>
          </View>
        }
        onClearFilters={() => setFilters(EMPTY_FILTERS)}
        emptyTitle="No matches"
        emptyMessage="Check the spelling or try a broader word."
        bottomPadding={bottomPadding}
      />
    );
  }

  return (
    <FlatList
      data={visible}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ProductRow product={item} />}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      onEndReached={list.loadMore}
      onEndReachedThreshold={0.6}
      initialNumToRender={6}
      windowSize={7}
      refreshControl={
        <RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={theme.primary} colors={[theme.primary]} />
      }
      contentContainerStyle={{ paddingBottom: bottomPadding }}
      ListHeaderComponent={
        <View>
          <FilterBar filters={filters} onChange={setFilters} groups={[]} showPrice={false} />
          <MatchPills matches={matches} />
          <View style={styles.resultsHeading}>
            <AppText variant="subheading">Results for “{query}”</AppText>
            {!list.loading && (
              <AppText variant="caption" color="textMuted">
                {list.items.length}
                {list.hasMore ? '+' : ''} found
              </AppText>
            )}
          </View>
        </View>
      }
      ListEmptyComponent={
        list.loading ? null : list.error ? (
          <ErrorState message={list.error} onRetry={list.retry} />
        ) : list.items.length > 0 ? (
          <EmptyState
            icon={Icons.filter}
            title="No products match"
            message="Your filters hid every result."
            action={{ label: 'Clear filters', onPress: () => setFilters(EMPTY_FILTERS) }}
          />
        ) : (
          <EmptyState icon={Icons.search} title="No matches" message="Check the spelling or try a broader word." />
        )
      }
      ListFooterComponent={
        list.loading ? (
          <ProductRowSkeleton count={4} />
        ) : list.error && list.items.length > 0 ? (
          <ErrorState compact message={list.error} onRetry={list.retry} />
        ) : list.loadingMore || (list.hasMore && visible.length > 0) ? (
          <ProductRowSkeleton count={list.loadingMore ? 2 : 1} />
        ) : visible.length > 0 ? (
          <EndOfList label="That’s everything we found" />
        ) : null
      }
    />
  );
}

function Discover({ recent, onPick, onClearRecent }: { recent: string[]; onPick: (term: string) => void; onClearRecent: () => void }) {
  const theme = useTheme();
  const categories = useAsync(() => shop.catalog.categories(), []);
  const brands = useAsync(() => shop.catalog.brands(), []);

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.discover}>
      {recent.length > 0 && (
        <View style={styles.block}>
          <SectionHeader title="Recent searches" actionLabel="Clear" onAction={onClearRecent} />
          <View style={styles.wrap}>
            {recent.map((term) => (
              <Pressable
                key={term}
                onPress={() => onPick(term)}
                style={[styles.pill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Icon name={Icons.history} color={theme.textMuted} size={14} />
                <AppText variant="caption">{term}</AppText>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {(categories.data?.length ?? 0) > 0 && (
        <View style={styles.block}>
          <SectionHeader title="Browse categories" onAction={() => router.navigate('/categories')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
            {categories.data!.map((category, index) => (
              <CategoryTile
                key={category.code}
                label={category.name}
                uri={category.image}
                tint={TILE_TINTS[index % TILE_TINTS.length]}
                width={84}
                onPressIn={() => prefetchCategory(category)}
                onPress={() => router.push(categoryHref(category))}
              />
            ))}
          </ScrollView>
        </View>
      )}

      {(brands.data?.length ?? 0) > 0 && (
        <View style={styles.block}>
          <SectionHeader title="Popular brands" onAction={() => router.push('/brands')} />
          <View style={styles.wrap}>
            {brands.data!.slice(0, 16).map((brand) => (
              <Pressable
                key={brand.name}
                onPress={() => router.push({ pathname: '/brand/[name]', params: { name: brand.name } })}
                style={[styles.brandPill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <BrandMark name={brand.name} image={brand.thumb} size={24} />
                <AppText variant="captionStrong">{brand.name}</AppText>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {(categories.loading || brands.loading) && <ProductRowSkeleton count={2} />}
      {categories.error && <ErrorState compact message={categories.error} onRetry={categories.reload} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three - 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  field: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    // the field draws its own focus border; hide the browser outline on web
    outlineWidth: 0,
  },
  centred: {
    width: '100%',
    alignSelf: 'center',
  },
  clear: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three - 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  suggestions: {
    // the last rows can be scrolled clear of the cart bar
    paddingBottom: CART_BAR_SPACE,
  },
  match: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  matches: {
    flexGrow: 0,
    paddingBottom: Spacing.three - 4,
  },
  matchesIntro: {
    paddingTop: Spacing.three,
  },
  hint: {
    padding: Spacing.three,
  },
  resultsHeading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.one,
  },
  discover: {
    paddingVertical: Spacing.four,
    gap: Spacing.five - 4,
    paddingBottom: CART_BAR_SPACE,
  },
  block: {
    gap: Spacing.three - 4,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.three - 4,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingLeft: 5,
    paddingRight: Spacing.three - 4,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  hRow: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
});
