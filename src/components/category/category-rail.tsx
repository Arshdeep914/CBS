import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { TILE_TINTS } from '@/components/home/category-tile';
import { RemoteImage } from '@/components/product/product-image';
import { Block } from '@/components/product/skeletons';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Category } from '@/services/types';

type CategoryRailProps = {
  items: Category[];
  selectedCode: string | undefined;
  onSelect: (category: Category) => void;
  width: number;
  /** Desktop website: names beside the pictures instead of under them. */
  wide?: boolean;
  loading?: boolean;
  /** Next page of sub-categories, when the list is long. */
  onEndReached?: () => void;
  loadingMore?: boolean;
  bottomPadding?: number;
};

/**
 * The left-hand list on the desktop products page: the categories beside the
 * one shown, with it highlighted. Virtualised and paged, so a category with
 * hundreds of neighbours costs no more than one with five.
 */
export function CategoryRail({
  items,
  selectedCode,
  onSelect,
  width,
  wide = false,
  loading = false,
  onEndReached,
  loadingMore = false,
  bottomPadding = 0,
}: CategoryRailProps) {
  const theme = useTheme();

  return (
    <FlatList
      style={[styles.rail, { width, backgroundColor: theme.surface, borderRightColor: theme.border }]}
      data={loading ? [] : items}
      keyExtractor={(item) => item.code}
      showsVerticalScrollIndicator={false}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.6}
      initialNumToRender={12}
      windowSize={7}
      contentContainerStyle={{ paddingBottom: bottomPadding }}
      renderItem={({ item, index }) => {
        const selected = item.code === selectedCode;
        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={item.name}
            onPress={() => onSelect(item)}
            style={({ hovered }) => [
              styles.item,
              wide && styles.itemWide,
              hovered && !selected && { backgroundColor: theme.surfaceMuted },
              selected && { backgroundColor: theme.primarySoft },
            ]}>
            {selected && <View style={[styles.indicator, { backgroundColor: theme.primary }]} />}
            <View style={[styles.image, { backgroundColor: TILE_TINTS[index % TILE_TINTS.length] }]}>
              <RemoteImage uri={item.image} width={44} radius={22} bordered />
            </View>
            <AppText
              variant={wide ? 'bodyStrong' : 'micro'}
              color={selected ? 'primary' : wide ? 'text' : 'textSecondary'}
              numberOfLines={2}
              style={wide ? styles.flex : styles.label}>
              {item.name}
            </AppText>
          </Pressable>
        );
      }}
      ListEmptyComponent={loading ? <RailSkeleton /> : null}
      ListFooterComponent={loadingMore ? <RailSkeleton count={2} /> : null}
    />
  );
}

function RailSkeleton({ count = 7 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.item}>
          <Block width={52} height={52} radius={26} />
          <Block width={56} height={9} />
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  rail: {
    flexGrow: 0,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  item: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.three - 4,
    paddingHorizontal: Spacing.one,
  },
  itemWide: {
    flexDirection: 'row',
    gap: Spacing.three - 4,
    paddingHorizontal: Spacing.three - 4,
    paddingVertical: Spacing.two,
  },
  indicator: {
    position: 'absolute',
    right: 0,
    top: 8,
    bottom: 8,
    width: 3,
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
  },
  image: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
  },
});
