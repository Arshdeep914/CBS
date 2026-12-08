import { useCallback, useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { CategoryArt } from '@/components/category/category-card';
import { ScalePressable } from '@/components/ui/scale-pressable';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Category } from '@/services/types';

type SiblingChipsProps = {
  items: Category[];
  selectedCode: string;
  onSelect: (category: Category) => void;
  /** Next page of siblings, when there are many. */
  onEndReached?: () => void;
};

/**
 * The categories beside the one being shown ("Frying Pans · Grill Pans ·
 * Tawas"), to switch between them without going back. The chosen one is
 * scrolled into view.
 */
export function SiblingChips({ items, selectedCode, onSelect, onEndReached }: SiblingChipsProps) {
  const scroller = useRef<ScrollView>(null);
  // where each chip sits; read only when scrolling, so kept out of state
  const offsets = useRef<Record<string, number>>({});
  const scrolledTo = useRef<string | null>(null);

  const scrollToSelected = useCallback(() => {
    const x = offsets.current[selectedCode];
    if (x === undefined || scrolledTo.current === selectedCode) return;
    scrolledTo.current = selectedCode;
    scroller.current?.scrollTo({ x: Math.max(0, x - Spacing.five), animated: true });
  }, [selectedCode]);
  useEffect(scrollToSelected, [scrollToSelected]);

  function onScroll({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) {
    if (e.contentOffset.x + e.layoutMeasurement.width >= e.contentSize.width - 200) onEndReached?.();
  }

  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      onScroll={onScroll}
      scrollEventThrottle={64}
      contentContainerStyle={styles.row}>
      {items.map((category) => (
        <View
          key={category.code}
          onLayout={(e) => {
            offsets.current[category.code] = e.nativeEvent.layout.x;
            if (category.code === selectedCode) scrollToSelected();
          }}>
          <CategoryChip category={category} selected={category.code === selectedCode} onPress={() => onSelect(category)} />
        </View>
      ))}
    </ScrollView>
  );
}

/** A pill with the category's little picture, so neighbours are easy to tell apart. */
function CategoryChip({ category, selected, onPress }: { category: Category; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <ScalePressable
      scaleTo={0.95}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={category.name}
      onPress={onPress}
      style={({ hovered }) => [
        styles.chip,
        {
          backgroundColor: selected ? theme.primarySoft : theme.surface,
          borderColor: selected ? theme.primary : hovered ? theme.textMuted : theme.border,
        },
      ]}>
      <CategoryArt name={category.name} uri={category.image} size={26} />
      <AppText variant="captionStrong" color={selected ? 'primary' : 'text'} numberOfLines={1}>
        {category.name}
      </AppText>
    </ScalePressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 38,
    paddingLeft: 5,
    paddingRight: Spacing.three - 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  row: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.two + 2,
    paddingTop: Spacing.two,
  },
});
