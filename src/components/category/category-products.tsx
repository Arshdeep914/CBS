import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CategoryBreadcrumb } from '@/components/category/category-breadcrumb';
import { CategoryRail } from '@/components/category/category-rail';
import { SiblingChips } from '@/components/category/sibling-chips';
import { CART_BAR_SPACE, CartBar } from '@/components/cart-bar';
import { FilterBar } from '@/components/filters/filter-bar';
import { PagedProductGrid } from '@/components/product/paged-grid';
import { Icons } from '@/components/ui/icon';
import { HeaderButton, ScreenHeader } from '@/components/ui/screen-header';
import { PageTitle } from '@/components/web/page-title';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useInfiniteList } from '@/hooks/use-infinite-list';
import { useTheme } from '@/hooks/use-theme';
import { openCategory } from '@/lib/category-nav';
import { applyLocalFilters, decodeFilters, EMPTY_FILTERS, serverFilterKey, serverFilters, type Filters } from '@/lib/filters';
import { plural } from '@/lib/format';
import { useLayout } from '@/lib/layout';
import { shop } from '@/services';
import type { Category, ProductSummary } from '@/services/types';
import { useCartCount } from '@/store/cart';

/** Never settles: keeps the list loading until the category's name is known. */
const pending = <T,>() => new Promise<T>(() => {});

/** The desktop website lists the neighbouring categories down the left. */
const DESKTOP_RAIL_WIDTH = 230;

type CategoryProductsProps = {
  id: string;
  title: string;
  /** The name products are listed under; undefined until known. */
  productsName: string | undefined;
  /** The categories above, top level first. */
  ancestors: Category[];
  /** The category it sits in: null at the top level, undefined while finding out. */
  parentId: string | null | undefined;
  /** Filters chosen before arriving (Home's filter sheet), see encodeFilters. */
  initialFilters?: string;
};

/**
 * A bottom-level category's products — where every category path ends, as
 * products are always attached to the lowest category.
 *
 * The categories beside it are one tap away (chips on phones, a list down
 * the left on the desktop website), so shoppers comparing "Frying Pans" and
 * "Tawas" don't have to go back and forth.
 */
export function CategoryProducts({ id, title, productsName, ancestors, parentId, initialFilters }: CategoryProductsProps) {
  const theme = useTheme();
  const { contentWidth, contentMax, isDesktop } = useLayout();
  const itemCount = useCartCount();
  const filterOptions = useAsync(() => shop.catalog.filters(), []);
  const [filters, setFilters] = useState<Filters>(() => decodeFilters(initialFilters));

  const siblings = useInfiniteList<Category>(
    (page, signal) =>
      parentId ? shop.catalog.categoryPage(parentId, page, { signal }) : Promise.resolve({ items: [], hasMore: false }),
    `siblings|${parentId}`,
  );
  // only worth showing when there's somewhere else to go
  const showSiblings = !!parentId && siblings.items.length > 1;

  const list = useInfiniteList<ProductSummary>(
    (page, signal) =>
      productsName ? shop.catalog.categoryProducts(productsName, page, serverFilters(filters), signal) : pending(),
    `${id}|${productsName ?? ''}|${serverFilterKey(filters)}`,
  );
  const visible = applyLocalFilters([...list.items], filters);
  const count = list.loading
    ? 'Loading…'
    : list.hasMore
      ? `${list.items.length}+ products`
      : plural(list.items.length, 'product');

  function selectSibling(category: Category) {
    if (category.code === id) return;
    // filters like "brand" rarely carry over between categories
    setFilters(EMPTY_FILTERS);
    if ((category.childCount ?? 0) > 0) {
      // it has sub-categories of its own: browse them
      openCategory(category, { parentId });
    } else {
      // switch in place, so Back still goes to where the shopper came from
      router.setParams({ id: category.code, name: category.name, kids: '0', f: undefined });
    }
  }

  const railWidth = isDesktop && showSiblings ? DESKTOP_RAIL_WIDTH : 0;

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <PageTitle title={title} description={`Shop ${title} online at TheBartanwala.`} />
      <ScreenHeader
        title={title}
        subtitle={count}
        bordered={false}
        right={<HeaderButton icon={Icons.search} label="Search" onPress={() => router.push('/search')} />}
      />
      <CategoryBreadcrumb ancestors={ancestors} current={title} />
      <View style={[styles.body, isDesktop && [styles.bodyDesktop, { maxWidth: contentMax, borderColor: theme.border }]]}>
        {isDesktop && showSiblings && (
          <CategoryRail
            items={siblings.items}
            selectedCode={id}
            onSelect={selectSibling}
            width={DESKTOP_RAIL_WIDTH}
            wide
            onEndReached={siblings.loadMore}
            loadingMore={siblings.loadingMore}
            bottomPadding={CART_BAR_SPACE}
          />
        )}
        <View style={styles.flex}>
          <PagedProductGrid
            list={list}
            products={visible}
            loadedCount={list.items.length}
            width={contentWidth - railWidth}
            padding={Spacing.two + 2}
            gap={Spacing.two + 2}
            stickyHeader={
              <View style={{ backgroundColor: theme.background }}>
                {!isDesktop && showSiblings && (
                  <SiblingChips items={siblings.items} selectedCode={id} onSelect={selectSibling} onEndReached={siblings.loadMore} />
                )}
                <FilterBar filters={filters} onChange={setFilters} groups={filterOptions.data?.groups ?? []} sticky />
              </View>
            }
            onClearFilters={() => setFilters(EMPTY_FILTERS)}
            emptyTitle={`No ${title} yet`}
            emptyMessage={showSiblings ? `Try one of the categories ${isDesktop ? 'on the left' : 'above'}.` : 'New products are added often. Check back soon.'}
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
});
