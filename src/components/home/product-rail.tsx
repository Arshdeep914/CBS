import { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { ProductCard } from '@/components/product/product-card';
import { Icon, Icons } from '@/components/ui/icon';
import { SectionHeader } from '@/components/ui/section-header';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLayout } from '@/lib/layout';
import type { ProductSummary } from '@/services/types';

type ProductRailProps = {
  title: string;
  subtitle?: string;
  products: ProductSummary[];
  onSeeAll?: () => void;
  /** Card width; larger on the desktop website. */
  cardWidth?: number;
};

const CARD_WIDTH = 152;
const GAP = Spacing.three - 4;

/** Horizontal, virtualised row of product cards with a section title. */
export function ProductRail({ title, subtitle, products, onSeeAll, cardWidth = CARD_WIDTH }: ProductRailProps) {
  const { isDesktop } = useLayout();
  const listRef = useRef<FlatList<ProductSummary>>(null);
  const [offset, setOffset] = useState(0);
  const [viewport, setViewport] = useState(0);

  if (products.length === 0) return null;

  const contentLength = Spacing.three * 2 + products.length * (cardWidth + GAP) - GAP;
  const canBack = offset > 4;
  const canForward = offset + viewport < contentLength - 4;

  // a mouse can't swipe the rail, so the desktop website pages it with arrows
  function page(direction: 1 | -1) {
    const step = Math.max(cardWidth + GAP, Math.floor(viewport / (cardWidth + GAP)) * (cardWidth + GAP));
    const next = Math.max(0, Math.min(contentLength - viewport, offset + direction * step));
    listRef.current?.scrollToOffset({ offset: next, animated: true });
  }

  return (
    <View style={styles.root}>
      <SectionHeader title={title} subtitle={subtitle} onAction={onSeeAll} />
      <View>
        <FlatList
          ref={listRef}
          horizontal
          data={products}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ProductCard product={item} width={cardWidth} />}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.track}
          initialNumToRender={isDesktop ? 7 : 3}
          maxToRenderPerBatch={isDesktop ? 7 : 3}
          windowSize={isDesktop ? 5 : 3}
          onLayout={(e: LayoutChangeEvent) => setViewport(e.nativeEvent.layout.width)}
          onScroll={isDesktop ? (e: NativeSyntheticEvent<NativeScrollEvent>) => setOffset(e.nativeEvent.contentOffset.x) : undefined}
          scrollEventThrottle={64}
          getItemLayout={(_, index) => ({
            length: cardWidth + GAP,
            offset: Spacing.three + (cardWidth + GAP) * index,
            index,
          })}
        />
        {isDesktop && canBack && <Arrow side="left" onPress={() => page(-1)} />}
        {isDesktop && canForward && <Arrow side="right" onPress={() => page(1)} />}
      </View>
    </View>
  );
}

function Arrow({ side, onPress }: { side: 'left' | 'right'; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={side === 'left' ? 'Previous products' : 'More products'}
      onPress={onPress}
      style={({ hovered }) => [
        styles.arrow,
        side === 'left' ? styles.arrowLeft : styles.arrowRight,
        { backgroundColor: theme.surface, borderColor: theme.border },
        hovered && { transform: [{ scale: 1.08 }] },
      ]}>
      <Icon name={side === 'left' ? Icons.back : Icons.chevronRight} color={theme.text} size={16} weight="bold" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: Spacing.three - 4,
  },
  track: {
    gap: GAP,
    paddingHorizontal: Spacing.three,
  },
  arrow: {
    position: 'absolute',
    top: '38%',
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 14px rgba(0,0,0,0.16)',
  },
  arrowLeft: {
    left: 0,
  },
  arrowRight: {
    right: 0,
  },
});
