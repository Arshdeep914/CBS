import { router } from 'expo-router';
import { useMemo, useRef } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { CategoryBreadcrumb } from '@/components/category/category-breadcrumb';
import { CategoryArt, CategoryCard, CategoryCardsSkeleton, SeeAllCard } from '@/components/category/category-card';
import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icon, Icons } from '@/components/ui/icon';
import { HeaderButton, ScreenHeader } from '@/components/ui/screen-header';
import { AppText } from '@/components/ui/text';
import { PageTitle } from '@/components/web/page-title';
import { Radius, Spacing } from '@/constants/theme';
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

type Row =
  /** A sub-category that has its own: a section with a swipeable row of them. */
  | { kind: 'group'; key: string; category: Category }
  /** Bottom-level sub-categories: a row of the grid. */
  | { kind: 'tiles'; key: string; items: Category[] }
  | { kind: 'heading'; key: string; title: string };

const PAGE_PADDING = Spacing.three;
const GRID_GAP = Spacing.two + 2;
/** Cards in a section's swipeable row. */
const RAIL_CARD = 108;

/**
 * Matches the API's sub-category page size (see the catalog service). Each
 * page is arranged on its own, so a page loading below never moves what's
 * already on screen; another size would only change where that happens.
 */
const ARRANGE_CHUNK = 50;

/**
 * A category's sub-categories, to drill down until the products.
 *
 * Products always sit on the bottom-level categories, so every tap here
 * either goes one level deeper or reaches products:
 * - bottom-level sub-categories are a grid of picture cards (one tap to products);
 * - those with their own are sections, each with a swipeable row of what's
 *   inside, so shoppers can skip a level, and "See all".
 * Loaded a page at a time and virtualised, so hundreds of sub-categories stay smooth.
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

  const columns = contentWidth <= 480 ? 3 : contentWidth <= 768 ? 4 : contentWidth <= 1100 ? 6 : 7;
  const cardWidth = Math.floor((contentWidth - PAGE_PADDING * 2 - GRID_GAP * (columns - 1)) / columns);

  const rows = useMemo(() => buildRows(list.items, columns, title), [list.items, columns, title]);

  const count = list.loading
    ? 'Loading…'
    : total != null
      ? plural(total, 'category', 'categories')
      : `${list.items.length}+ categories`;

  const open = (category: Category) => openCategory(category, { filters, parentId: category.parentId ?? id });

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
        keyExtractor={(row) => row.key}
        renderItem={({ item: row }) => {
          if (row.kind === 'heading') {
            return (
              <AppText variant="subheading" style={styles.heading}>
                {row.title}
              </AppText>
            );
          }
          if (row.kind === 'tiles') {
            return (
              <View style={styles.gridRow}>
                {row.items.map((category) => (
                  <CategoryCard
                    key={category.code}
                    category={category}
                    width={cardWidth}
                    onPressIn={() => prefetchCategory(category)}
                    onPress={() => open(category)}
                  />
                ))}
              </View>
            );
          }
          return <GroupSection category={row.category} onOpen={open} />;
        }}
        ListEmptyComponent={
          list.loading ? (
            <View style={styles.skeleton}>
              <CategoryCardsSkeleton columns={columns} width={cardWidth} gap={GRID_GAP} rows={3} />
            </View>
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
            <View style={styles.skeleton}>
              <CategoryCardsSkeleton columns={columns} width={cardWidth} gap={GRID_GAP} rows={1} />
            </View>
          ) : list.error && list.items.length > 0 ? (
            <ErrorState compact message={list.error} onRetry={list.retry} />
          ) : null
        }
        initialNumToRender={6}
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

/**
 * Within each page: bottom-level sub-categories first, as a grid (one tap to
 * products), then those with their own sub-categories, as sections.
 * Otherwise in API order.
 */
function buildRows(items: Category[], columns: number, title: string): Row[] {
  const rows: Row[] = [];
  for (let start = 0; start < items.length; start += ARRANGE_CHUNK) {
    const chunk = items.slice(start, start + ARRANGE_CHUNK);
    const tiles = chunk.filter((c) => (c.childCount ?? 0) === 0);
    const groups = chunk.filter((c) => (c.childCount ?? 0) > 0);
    if (tiles.length > 0) {
      // a grid after sections gets a heading, so it doesn't read as part of the last one
      if (rows.at(-1)?.kind === 'group') rows.push({ kind: 'heading', key: `h-${tiles[0].code}`, title: `More in ${title}` });
      for (let i = 0; i < tiles.length; i += columns) {
        rows.push({ kind: 'tiles', key: `t-${tiles[i].code}`, items: tiles.slice(i, i + columns) });
      }
    }
    for (const category of groups) rows.push({ kind: 'group', key: `g-${category.code}`, category });
  }
  return rows;
}

/** A sub-category with its own: its name and picture, then a swipeable row of what's inside. */
function GroupSection({ category, onOpen }: { category: Category; onOpen: (category: Category) => void }) {
  const theme = useTheme();
  const preview = category.children ?? [];
  const total = Math.max(category.childCount ?? 0, preview.length);
  const label = plural(total, 'category', 'categories');

  return (
    <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${category.name}, ${label}. See all`}
        onPressIn={() => prefetchCategory(category)}
        onPress={() => onOpen(category)}
        style={({ pressed, hovered }) => [styles.sectionHeader, (pressed || hovered) && { opacity: 0.75 }]}>
        <CategoryArt name={category.name} uri={category.image} size={46} radius={Radius.sm} />
        <View style={styles.flex}>
          <AppText variant="subheading" numberOfLines={1}>
            {category.name}
          </AppText>
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {label}
          </AppText>
        </View>
        <View style={[styles.seeAllPill, { backgroundColor: theme.primarySoft }]}>
          <AppText variant="captionStrong" color="primary">
            See all
          </AppText>
          <Icon name={Icons.chevronRight} color={theme.primary} size={10} weight="bold" />
        </View>
      </Pressable>

      {preview.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
          {preview.map((child) => (
            <CategoryCard
              key={child.code}
              category={child}
              width={RAIL_CARD}
              onPressIn={() => prefetchCategory(child)}
              // its parent is this section's category: the products page can show its siblings at once
              onPress={() => onOpen({ ...child, parentId: category.code })}
            />
          ))}
          {/* the preview holds the first few; the rest are on the category's own page */}
          {total > preview.length && <SeeAllCard count={total} width={RAIL_CARD} onPress={() => onOpen(category)} />}
        </ScrollView>
      )}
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
  skeleton: {
    paddingHorizontal: PAGE_PADDING,
  },
  heading: {
    paddingHorizontal: PAGE_PADDING,
    marginTop: Spacing.two,
    marginBottom: Spacing.three - 4,
  },
  gridRow: {
    flexDirection: 'row',
    gap: GRID_GAP,
    paddingHorizontal: PAGE_PADDING,
    marginBottom: GRID_GAP,
  },
  section: {
    marginHorizontal: PAGE_PADDING,
    marginTop: Spacing.two,
    marginBottom: Spacing.three - 4,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    padding: Spacing.three - 4,
  },
  seeAllPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  rail: {
    gap: Spacing.two + 2,
    paddingHorizontal: Spacing.three - 4,
    paddingBottom: Spacing.three - 4,
  },
});
