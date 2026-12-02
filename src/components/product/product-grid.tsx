import { StyleSheet, View } from 'react-native';

import { ProductCard } from '@/components/product/product-card';
import { Spacing } from '@/constants/theme';
import type { ProductSummary as Product } from '@/services/types';
import { useLayout } from '@/lib/layout';

const DEFAULT_GAP = Spacing.three - 4;

/** Column count and card width for a product grid of the given width. */
export function useGridLayout(width?: number, padding: number = Spacing.three, gap: number = DEFAULT_GAP) {
  const { contentWidth } = useLayout();
  const available = (width ?? contentWidth) - padding * 2;
  // about 220px per card on wide screens, never fewer than two
  const columns = available >= 1100 ? 5 : available >= 860 ? 4 : available > 600 ? 3 : 2;
  const cardWidth = Math.floor((available - gap * (columns - 1)) / columns);
  return { columns, cardWidth, padding, gap };
}

/** Splits products into rows for a grid. */
/** Splits a list into rows of `columns` items, for grids drawn as virtualised lists. */
export function toRows<T>(items: T[], columns: number) {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += columns) rows.push(items.slice(i, i + columns));
  return rows;
}

type ProductGridRowProps = {
  products: Product[];
  cardWidth: number;
  padding: number;
  gap: number;
};

export function ProductGridRow({ products, cardWidth, padding, gap }: ProductGridRowProps) {
  return (
    <View style={[styles.row, { gap, paddingHorizontal: padding, paddingBottom: gap + 4 }]}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} width={cardWidth} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
});
