import { StyleSheet, View } from 'react-native';

import { Block } from '@/components/product/skeletons';
import { RemoteImage } from '@/components/product/product-image';
import { Icon, Icons } from '@/components/ui/icon';
import { ScalePressable } from '@/components/ui/scale-pressable';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Category } from '@/services/types';

/**
 * Soft backgrounds for category cards, each with a deeper shade of itself for
 * letters drawn on it. Picked by name, so a category keeps its colour on
 * every screen.
 */
const TINTS = [
  { bg: '#FDECEA', ink: '#B5322B' },
  { bg: '#EAF2FB', ink: '#2F5F93' },
  { bg: '#EAF6EE', ink: '#2E7A47' },
  { bg: '#FFF4E0', ink: '#9A6410' },
  { bg: '#EFEAFB', ink: '#5B45A0' },
  { bg: '#FBEFE6', ink: '#A0522D' },
  { bg: '#E8F5F6', ink: '#2B7479' },
] as const;

/** Text on the tinted cards stays dark in dark mode too: the tints are light. */
const ON_TINT = { text: '#1B1A19', secondary: '#5E5852' } as const;

export function tintFor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return TINTS[Math.abs(hash) % TINTS.length];
}

/** "Cookware Set, Frying Pans +3": what's inside a category, from its preview. */
export function insideLabel(category: Category) {
  const names = (category.children ?? []).map((c) => c.name);
  const total = Math.max(category.childCount ?? 0, names.length);
  if (names.length === 0) return total > 0 ? `${total} categories` : 'Shop now';
  const shown = names.slice(0, 2);
  const rest = total - shown.length;
  return rest > 0 ? `${shown.join(', ')} +${rest}` : shown.join(' & ');
}

type ArtProps = { name: string; uri: string | null | undefined; size: number; radius?: number };

/** A category's picture, or — when it has none — its initial on its colour. */
export function CategoryArt({ name, uri, size, radius = size / 2 }: ArtProps) {
  if (uri) return <RemoteImage uri={uri} width={size} radius={radius} />;
  const tint = tintFor(name);
  return (
    <View style={[styles.letterBox, { width: size, height: size, borderRadius: radius, backgroundColor: tint.bg }]}>
      <AppText style={{ color: tint.ink, fontSize: Math.round(size * 0.42), lineHeight: Math.round(size * 0.5), fontWeight: '800' }}>
        {name.trim().charAt(0).toUpperCase()}
      </AppText>
    </View>
  );
}

type CardProps = {
  category: Category;
  width: number;
  onPress: () => void;
  onPressIn?: () => void;
};

/**
 * A sub-category: its picture on a white card, the name beneath. Used in
 * grids and in the swipeable rows of a category page.
 */
export function CategoryCard({ category, width, onPress, onPressIn }: CardProps) {
  const theme = useTheme();
  const inner = width - Spacing.two * 2;
  const hasMore = (category.childCount ?? 0) > 0;
  return (
    <ScalePressable
      scaleTo={0.95}
      accessibilityRole="button"
      accessibilityLabel={category.name}
      onPress={onPress}
      onPressIn={onPressIn}
      style={({ hovered }) => [
        styles.card,
        { width, backgroundColor: theme.surface, borderColor: hovered ? theme.primary : theme.border },
      ]}>
      <CategoryArt name={category.name} uri={category.image} size={inner} radius={Radius.sm} />
      <AppText variant="captionStrong" numberOfLines={2} style={styles.cardName}>
        {category.name}
      </AppText>
      {hasMore && (
        <AppText variant="micro" color="textMuted" numberOfLines={1} style={styles.cardMeta}>
          {category.childCount} types
        </AppText>
      )}
    </ScalePressable>
  );
}

/** The last card of a row: everything else in that category. */
export function SeeAllCard({ count, width, onPress }: { count: number; width: number; onPress: () => void }) {
  const theme = useTheme();
  const inner = width - Spacing.two * 2;
  return (
    <ScalePressable
      scaleTo={0.95}
      accessibilityRole="button"
      accessibilityLabel={`See all ${count}`}
      onPress={onPress}
      style={[styles.card, styles.seeAll, { width, backgroundColor: theme.primarySoft, borderColor: theme.primarySoft }]}>
      <View style={[styles.seeAllInner, { width: inner, height: inner }]}>
        <View style={[styles.seeAllIcon, { backgroundColor: theme.surface }]}>
          <Icon name={Icons.chevronRight} color={theme.primary} size={16} weight="bold" />
        </View>
        <AppText variant="captionStrong" color="primary">
          See all
        </AppText>
        <AppText variant="micro" color="primary">
          {count} types
        </AppText>
      </View>
    </ScalePressable>
  );
}

/**
 * A top-level category, on the Categories tab: a colour card with its name,
 * a peek at what's inside, and its picture.
 */
export function CategoryFeatureCard({ category, width, onPress, onPressIn }: CardProps) {
  const tint = tintFor(category.name);
  const height = Math.round(width * 1.18);
  const art = Math.round(width * 0.54);
  return (
    <ScalePressable
      scaleTo={0.96}
      accessibilityRole="button"
      accessibilityLabel={category.name}
      onPress={onPress}
      onPressIn={onPressIn}
      style={({ hovered }) => [styles.feature, { width, height, backgroundColor: tint.bg }, hovered && styles.featureHover]}>
      <AppText variant="subheading" numberOfLines={2} style={{ color: ON_TINT.text }}>
        {category.name}
      </AppText>
      <AppText variant="caption" numberOfLines={2} style={[styles.featureInside, { color: ON_TINT.secondary, maxWidth: width - Spacing.three * 2 }]}>
        {insideLabel(category)}
      </AppText>
      <View style={[styles.featureArt, { width: art, height: art }]}>
        {category.image ? (
          <RemoteImage uri={category.image} width={art} radius={Radius.md} />
        ) : (
          <View style={[styles.letterBox, styles.featureLetter, { width: art, height: art }]}>
            <AppText style={{ color: tint.ink, fontSize: Math.round(art * 0.45), lineHeight: Math.round(art * 0.55), fontWeight: '800' }}>
              {category.name.trim().charAt(0).toUpperCase()}
            </AppText>
          </View>
        )}
      </View>
      <View style={styles.featureGo}>
        <Icon name={Icons.chevronRight} color={tint.ink} size={13} weight="bold" />
      </View>
    </ScalePressable>
  );
}

/** Placeholders shaped like a grid of cards. */
export function CategoryCardsSkeleton({
  columns,
  width,
  gap,
  rows = 2,
  feature = false,
}: {
  columns: number;
  width: number;
  gap: number;
  rows?: number;
  feature?: boolean;
}) {
  return (
    <View style={{ gap }}>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={[styles.row, { gap }]}>
          {Array.from({ length: columns }, (_, c) =>
            feature ? (
              <Block key={c} width={width} height={Math.round(width * 1.18)} radius={Radius.lg} />
            ) : (
              <View key={c} style={{ width, gap: 6 }}>
                <Block width={width} height={width} radius={Radius.md} />
                <Block width={width * 0.7} height={10} />
              </View>
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  letterBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    padding: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardName: {
    marginTop: Spacing.two,
    minHeight: 32,
  },
  cardMeta: {
    marginTop: -2,
  },
  seeAll: {
    justifyContent: 'flex-start',
  },
  seeAllInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  seeAllIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  feature: {
    borderRadius: Radius.lg,
    padding: Spacing.three - 2,
    overflow: 'hidden',
  },
  featureHover: {
    opacity: 0.92,
  },
  featureInside: {
    marginTop: 2,
  },
  featureArt: {
    position: 'absolute',
    right: Spacing.three - 4,
    bottom: Spacing.three - 4,
    borderRadius: Radius.md,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  featureLetter: {
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderRadius: Radius.md,
  },
  featureGo: {
    position: 'absolute',
    left: Spacing.three - 2,
    bottom: Spacing.three - 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
