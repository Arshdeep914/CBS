import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { brandColor, brandMonogram } from '@/components/brand-mark';
import { Icon, Icons } from '@/components/ui/icon';
import { ScalePressable } from '@/components/ui/scale-pressable';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { plural } from '@/lib/format';
import type { Brand } from '@/services/types';

type BrandCardProps = {
  brand: Brand;
  width: number;
};

/**
 * Brand tile: the logo large, filling a square, with the name and product count
 * beneath. Logos are shown whole (never cropped) on white, so square logos run
 * edge to edge and wide ones sit centred. Brands without a logo get a large
 * monogram on their colour instead.
 */
export function BrandCard({ brand, width }: BrandCardProps) {
  const theme = useTheme();

  return (
    <ScalePressable
      accessibilityRole="button"
      accessibilityLabel={brand.productCount ? `${brand.name}, ${plural(brand.productCount, 'product')}` : brand.name}
      onPress={() => router.push({ pathname: '/brand/[name]', params: { name: brand.name } })}
      style={[styles.card, { width, backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={[styles.art, { width, height: width }]}>
        {brand.image ? (
          <Image
            source={{ uri: brand.image }}
            contentFit="contain"
            transition={180}
            cachePolicy="memory-disk"
            style={styles.fill}
          />
        ) : (
          <Monogram name={brand.name} size={width} />
        )}
      </View>
      <View style={[styles.body, { borderTopColor: theme.border }]}>
        <View style={styles.text}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {brand.name}
          </AppText>
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {brand.productCount ? plural(brand.productCount, 'product') : 'Shop the range'}
          </AppText>
        </View>
        <View style={[styles.go, { backgroundColor: theme.primarySoft }]}>
          <Icon name={Icons.chevronRight} color={theme.primary} size={11} weight="bold" />
        </View>
      </View>
    </ScalePressable>
  );
}

type BrandBubbleProps = {
  brand: Brand;
  /** Width of the tile; every tile is the same size whatever the logo's shape. */
  width?: number;
  /** Height of the logo area. */
  logoHeight?: number;
};

/**
 * Just the logo, for the Home rail: no box or frame, drawn whole (never
 * cropped) inside a fixed area, so square and wide logos take the same space
 * and every tile lines up. The name sits beneath in small type. Brands without
 * a logo show their monogram, the same height as a logo.
 */
export function BrandBubble({ brand, width = 96, logoHeight = 72 }: BrandBubbleProps) {
  return (
    <ScalePressable
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={brand.name}
      onPress={() => router.push({ pathname: '/brand/[name]', params: { name: brand.name } })}
      style={[styles.bubbleWrap, { width }]}>
      <View style={[styles.bubbleArt, { width, height: logoHeight }]}>
        {brand.image ? (
          <Image
            source={{ uri: brand.image }}
            contentFit="contain"
            transition={180}
            cachePolicy="memory-disk"
            style={styles.fill}
          />
        ) : (
          <View style={[styles.bubbleMonogram, { width: logoHeight, height: logoHeight }]}>
            <Monogram name={brand.name} size={logoHeight} />
          </View>
        )}
      </View>
      <AppText variant="captionStrong" color="textSecondary" numberOfLines={1} style={styles.bubbleName}>
        {brand.name}
      </AppText>
    </ScalePressable>
  );
}

/** The no-logo stand-in: the brand's colour with its initials, large. */
export function Monogram({ name, size }: { name: string; size: number }) {
  const monogram = brandMonogram(name);
  const fontSize = size * (monogram.length > 1 ? 0.3 : 0.38);
  return (
    <View style={[styles.fill, styles.monogram, { backgroundColor: brandColor(name) }]}>
      <View style={[styles.circle, { width: size * 0.9, height: size * 0.9, top: -size * 0.35, right: -size * 0.3 }]} />
      <View style={[styles.circle, { width: size * 0.5, height: size * 0.5, bottom: -size * 0.2, left: -size * 0.1 }]} />
      <AppText
        variant="display"
        color="#FFFFFF"
        style={{ fontSize, lineHeight: fontSize * 1.15, fontWeight: '900', letterSpacing: 1 }}>
        {monogram}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04), 0 6px 14px -8px rgba(0, 0, 0, 0.12)',
  },
  art: {
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  monogram: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  circle: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
  },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: Spacing.two + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  text: {
    flex: 1,
    gap: 1,
  },
  bubbleWrap: {
    alignItems: 'center',
    gap: Spacing.one + 2,
  },
  bubbleArt: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleMonogram: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  bubbleName: {
    width: '100%',
    textAlign: 'center',
  },
  go: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
