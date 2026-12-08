import { router } from 'expo-router';
import { useMemo, useRef } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { CategoryBreadcrumb } from '@/components/category/category-breadcrumb';
import { cardHeight, CategoryHero, CategoryTileCard, GroupRow } from '@/components/category/browse-parts';
import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { Block } from '@/components/product/skeletons';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icons } from '@/components/ui/icon';
import { HeaderButton, ScreenHeader } from '@/components/ui/screen-header';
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
  | { kind: 'hero'; key: 'hero' }
  /** Bottom-level sub-categories: a row of cards. */
  | { kind: 'grid'; key: string; items: Category[] }
  /** A sub-category with its own: its card and a tray of them, on a row of its own. */
  | { kind: 'group'; key: string; category: Category };

const PAGE_PADDING = Spacing.three;
const GRID_GAP = Spacing.two + 2;
/** Rows faded in on first show; later ones simply appear (keeps scrolling light). */
const ANIMATED_ROWS = 6;

/**
 * Matches the API's sub-category page size (see the catalog service). Each
 * page is arranged on its own, so a page loading below never moves what's
 * already on screen; another size would only change where that happens.
 */
const ARRANGE_CHUNK = 50;

/**
 * A category's sub-categories, to drill down until the products.
 *
 *   hero         — name on its colour, a fan of pictures
 *   grid         — every sub-category the same card, three to a row on phones
 *   group rows   — last: each sub-category with its own on a row of its own,
 *                  its card beside a tray of its sub-categories to swipe through
 *
 * Products always sit on the bottom-level categories, so every tap either
 * reaches products or goes one level deeper. Loaded a page at a time and
 * virtualised, so hundreds of sub-categories stay smooth.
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

  const columns = contentWidth <= 480 ? 3 : contentWidth <= 768 ? 4 : contentWidth <= 960 ? 5 : 7;
  const cardWidth = Math.floor((contentWidth - PAGE_PADDING * 2 - GRID_GAP * (columns - 1)) / columns);

  const rows = useMemo(() => buildRows(list.items, columns), [list.items, columns]);
  const rowWidth = contentWidth - PAGE_PADDING * 2;

  const count = list.loading
    ? 'Loading…'
    : total != null
      ? plural(total, 'category', 'categories')
      : `${list.items.length}+ categories`;

  const open = (category: Category, parentId: string = id) => openCategory(category, { filters, parentId });

  function renderRow(row: Row) {
    switch (row.kind) {
      case 'hero':
        return <CategoryHero title={title} items={list.items} width={contentWidth} />;
      case 'grid':
        return (
          <View style={styles.gridRow}>
            {row.items.map((category) => (
              <CategoryTileCard
                key={category.code}
                category={category}
                width={cardWidth}
                onPressIn={() => prefetchCategory(category)}
                onPress={() => open(category)}
              />
            ))}
          </View>
        );
      case 'group':
        return (
          <View style={styles.rowPad}>
            <GroupRow
              category={row.category}
              width={cardWidth}
              rowWidth={rowWidth}
              gap={GRID_GAP + 4}
              onOpen={() => open(row.category)}
              // its parent is the group: the products page can show its siblings at once
              onOpenChild={(child) => open(child, row.category.code)}
              onPrefetch={prefetchCategory}
            />
          </View>
        );
    }
  }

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
        renderItem={({ item, index }) =>
          index < ANIMATED_ROWS ? (
            <Animated.View entering={FadeInDown.duration(260).delay(index * 45)}>{renderRow(item)}</Animated.View>
          ) : (
            renderRow(item)
          )
        }
        ListEmptyComponent={
          list.loading ? (
            <BrowseSkeleton columns={columns} cardWidth={cardWidth} />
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
            <View style={styles.gridRow}>
              {Array.from({ length: columns }, (_, i) => (
                <Block key={i} width={cardWidth} height={cardHeight(cardWidth)} radius={Radius.md} />
              ))}
            </View>
          ) : list.error && list.items.length > 0 ? (
            <ErrorState compact message={list.error} onRetry={list.retry} />
          ) : null
        }
        initialNumToRender={8}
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
 * The hero, then within each page of sub-categories: the bottom-level ones
 * as rows of cards, then each with its own on a row of its own.
 */
function buildRows(items: Category[], columns: number): Row[] {
  if (items.length === 0) return [];
  const rows: Row[] = [{ kind: 'hero', key: 'hero' }];
  for (let start = 0; start < items.length; start += ARRANGE_CHUNK) {
    const chunk = items.slice(start, start + ARRANGE_CHUNK);
    const tiles = chunk.filter((c) => (c.childCount ?? 0) === 0);
    for (let i = 0; i < tiles.length; i += columns) {
      rows.push({ kind: 'grid', key: `g-${tiles[i].code}`, items: tiles.slice(i, i + columns) });
    }
    for (const category of chunk) {
      if ((category.childCount ?? 0) > 0) rows.push({ kind: 'group', key: `r-${category.code}`, category });
    }
  }
  return rows;
}

/** Placeholders shaped like the page: the hero, a title, then cards. */
function BrowseSkeleton({ columns, cardWidth }: { columns: number; cardWidth: number }) {
  return (
    <View>
      <View style={styles.skeletonHero}>
        <Block width="100%" height={128} radius={Radius.xl} />
      </View>
      {[0, 1].map((r) => (
        <View key={r} style={styles.gridRow}>
          {Array.from({ length: columns }, (_, i) => (
            <Block key={i} width={cardWidth} height={cardHeight(cardWidth)} radius={Radius.md} />
          ))}
        </View>
      ))}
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
  gridRow: {
    flexDirection: 'row',
    gap: GRID_GAP,
    paddingHorizontal: PAGE_PADDING,
    marginBottom: GRID_GAP,
  },
  skeletonHero: {
    paddingHorizontal: PAGE_PADDING,
    marginBottom: Spacing.three,
  },
  rowPad: {
    paddingHorizontal: PAGE_PADDING,
    marginBottom: GRID_GAP + 4,
  },
});
