import { StyleSheet, View } from 'react-native';

import { CategoryTile, TILE_TINTS } from '@/components/home/category-tile';
import { TileGridSkeleton } from '@/components/product/skeletons';
import { Spacing } from '@/constants/theme';
import type { Category } from '@/services/types';

export const CIRCLE_PAGE_PADDING = Spacing.three;

/** Circles per row: four on phones, as on Home, more on wider screens. */
export function circleColumns(contentWidth: number) {
  return contentWidth <= 480 ? 4 : contentWidth <= 768 ? 6 : 8;
}

export function circleTileWidth(contentWidth: number, columns: number) {
  return (contentWidth - CIRCLE_PAGE_PADDING * 2) / columns;
}

type RowProps = {
  items: Category[];
  /** Position of the row's first item in the whole list (keeps the colours cycling evenly). */
  startIndex: number;
  tileWidth: number;
  onOpen: (category: Category) => void;
  onPrefetch?: (category: Category) => void;
};

/** One row of category circles, the same tiles as Home's "What are you looking for?". */
export function CategoryCircleRow({ items, startIndex, tileWidth, onOpen, onPrefetch }: RowProps) {
  return (
    <View style={styles.row}>
      {items.map((category, i) => (
        <CategoryTile
          key={category.code}
          label={category.name}
          uri={category.image}
          tint={TILE_TINTS[(startIndex + i) % TILE_TINTS.length]}
          width={tileWidth}
          onPressIn={onPrefetch ? () => onPrefetch(category) : undefined}
          onPress={() => onOpen(category)}
        />
      ))}
    </View>
  );
}

/** Placeholder circles while the first page loads. */
export function CategoryCirclesSkeleton({ columns, tileWidth, rows = 3 }: { columns: number; tileWidth: number; rows?: number }) {
  // already padded like the rows
  return <TileGridSkeleton tileWidth={tileWidth} count={columns * rows} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingHorizontal: CIRCLE_PAGE_PADDING,
    marginBottom: Spacing.three,
  },
});
