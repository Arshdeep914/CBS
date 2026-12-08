import { StyleSheet, View } from 'react-native';

import { Block } from '@/components/product/skeletons';
import { RemoteImage } from '@/components/product/product-image';
import { Icon, Icons } from '@/components/ui/icon';
import { ScalePressable } from '@/components/ui/scale-pressable';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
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

/** Placeholders shaped like a grid of feature cards. */
export function CategoryCardsSkeleton({ columns, width, gap, rows = 2 }: { columns: number; width: number; gap: number; rows?: number }) {
  return (
    <View style={{ gap }}>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={[styles.row, { gap }]}>
          {Array.from({ length: columns }, (_, c) => (
            <Block key={c} width={width} height={Math.round(width * 1.18)} radius={Radius.lg} />
          ))}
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
