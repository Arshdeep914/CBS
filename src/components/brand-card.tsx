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

/** The logo stage is a little wider than tall: most logos are wide. */
const ART_RATIO = 0.8;
/** Name, then the product count and "Shop" pill. */
const BODY_HEIGHT = 72;
const PLATE_INSET = 10;

/** A brand card's height for a given width (for skeletons and rows). */
export function brandCardHeight(width: number) {
  return Math.round(width * ART_RATIO) + BODY_HEIGHT;
}

/**
 * Brand tile: the logo on a white plate raised on a soft stage, so every logo
 * (square or wide, with or without its own white box) sits the same way; then
 * the name, how many products, and a "Shop" pill. Logos are drawn whole, never
 * cropped. Brands without a logo get their monogram on their colour.
 */
export function BrandCard({ brand, width }: BrandCardProps) {
  const theme = useTheme();
  const artHeight = Math.round(width * ART_RATIO);
  const count = brand.productCount ? plural(brand.productCount, 'product') : null;

  return (
    <ScalePressable
      scaleTo={0.97}
      accessibilityRole="button"
      accessibilityLabel={count ? `${brand.name}, ${count}` : brand.name}
      onPress={() => router.push({ pathname: '/brand/[name]', params: { name: brand.name } })}
      style={({ hovered }) => [
        styles.card,
        { width, backgroundColor: theme.surface, borderColor: hovered ? theme.primary : theme.border },
      ]}>
      {({ hovered }) => (
        <>
          <View style={[styles.stage, { height: artHeight, backgroundColor: theme.surfaceMuted }]}>
            <View style={[styles.plate, brand.image ? styles.platePaper : null]}>
              {brand.image ? (
                <Image
                  source={{ uri: brand.image }}
                  contentFit="contain"
                  transition={180}
                  cachePolicy="memory-disk"
                  style={styles.logo}
                />
              ) : (
                <Monogram name={brand.name} size={artHeight - PLATE_INSET * 2} />
              )}
            </View>
          </View>
          <View style={styles.body}>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {brand.name}
            </AppText>
            <View style={styles.footer}>
              <AppText variant="caption" color="textMuted" numberOfLines={1} style={styles.count}>
                {count ?? 'New range'}
              </AppText>
              {/* turns red on hover only: a tap on the card shouldn't flash it */}
              <View style={[styles.shop, { backgroundColor: hovered ? theme.primary : theme.primarySoft }]}>
                <AppText variant="captionStrong" color={hovered ? theme.onPrimary : 'primary'}>
                  Shop
                </AppText>
                <Icon name={Icons.arrowForward} color={hovered ? theme.onPrimary : theme.primary} size={10} weight="bold" />
              </View>
            </View>
          </View>
        </>
      )}
    </ScalePressable>
  );
}

type BrandTileProps = {
  brand: Brand;
  width: number;
};

/** Brand tiles per row: three on phones. */
export function brandTileColumns(contentWidth: number) {
  return contentWidth <= 480 ? 3 : contentWidth <= 768 ? 4 : 6;
}

const TILE_PAD = 6;
/** The logo plate is wider than tall: most logos are wide. */
const PLATE_RATIO = 1.5;
const COUNT_HEIGHT = 18;

/** A brand tile's height for its width (rows, skeletons). */
export function brandTileHeight(width: number) {
  return Math.round(TILE_PAD + (width - TILE_PAD * 2) / PLATE_RATIO + TILE_PAD + COUNT_HEIGHT + TILE_PAD);
}

/**
 * A brand on the Brands tab: its logo on a white plate inside a card, with the
 * number of products beneath. The logo is the name, so it isn't repeated;
 * a brand without a logo shows its name on its colour in the same plate.
 */
export function BrandTile({ brand, width }: BrandTileProps) {
  const theme = useTheme();
  const plateWidth = width - TILE_PAD * 2;
  const plateHeight = Math.round(plateWidth / PLATE_RATIO);
  const count = brand.productCount ? plural(brand.productCount, 'product') : null;

  return (
    <ScalePressable
      scaleTo={0.96}
      accessibilityRole="button"
      accessibilityLabel={count ? `${brand.name}, ${count}` : brand.name}
      onPress={() => router.push({ pathname: '/brand/[name]', params: { name: brand.name } })}
      style={({ hovered }) => [
        styles.tile,
        // a shade darker than white, so the logo's white plate stands out
        { width, height: brandTileHeight(width), backgroundColor: theme.surfaceMuted, borderColor: hovered ? theme.primary : theme.border },
      ]}>
      <View
        style={[
          styles.tilePlate,
          { height: plateHeight, backgroundColor: brand.image ? '#FFFFFF' : brandColor(brand.name) },
        ]}>
        {brand.image ? (
          <Image
            source={{ uri: brand.image }}
            contentFit="contain"
            transition={180}
            cachePolicy="memory-disk"
            style={styles.tileLogo}
          />
        ) : (
          <AppText
            numberOfLines={2}
            color="#FFFFFF"
            style={[styles.tileName, { fontSize: Math.max(12, Math.round(plateHeight * 0.2)), lineHeight: Math.max(15, Math.round(plateHeight * 0.25)) }]}>
            {brand.name}
          </AppText>
        )}
      </View>
      <AppText variant="caption" color="textSecondary" numberOfLines={1} style={styles.tileCount}>
        {count ?? 'Shop now'}
      </AppText>
    </ScalePressable>
  );
}

type BrandCircleProps = {
  brand: Brand;
  /** Width of the grid cell; the circle sits centred in it. */
  width: number;
};

/** Brands per row in the circle grid. */
export function brandCircleColumns(contentWidth: number) {
  return contentWidth <= 480 ? 3 : contentWidth <= 768 ? 5 : 7;
}

/** The circle's diameter for a grid cell. */
export function brandCircleSize(width: number) {
  return Math.min(width - Spacing.three, 112);
}

/**
 * A brand as a circle, for the Brands tab: the logo alone on white when it has
 * one (the logo already says the name), otherwise its monogram on its colour
 * with the name beneath. Logos are drawn whole, never cropped.
 */
export function BrandCircle({ brand, width }: BrandCircleProps) {
  const theme = useTheme();
  const size = brandCircleSize(width);
  const count = brand.productCount ? plural(brand.productCount, 'product') : null;

  return (
    <ScalePressable
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={count ? `${brand.name}, ${count}` : brand.name}
      onPress={() => router.push({ pathname: '/brand/[name]', params: { name: brand.name } })}
      style={[styles.circleCell, { width }]}>
      {({ hovered }) => (
        <>
          <View
            style={[
              styles.circleFace,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: hovered ? theme.primary : theme.border,
              },
              brand.image ? styles.circlePaper : null,
            ]}>
            {brand.image ? (
              <Image
                source={{ uri: brand.image }}
                contentFit="contain"
                transition={180}
                cachePolicy="memory-disk"
                // inset so wide logos clear the curve
                style={{ position: 'absolute', top: size * 0.16, bottom: size * 0.16, left: size * 0.12, right: size * 0.12 }}
              />
            ) : (
              <Monogram name={brand.name} size={size} />
            )}
          </View>
          {!brand.image && (
            <AppText variant="captionStrong" numberOfLines={2} style={styles.circleName}>
              {brand.name}
            </AppText>
          )}
        </>
      )}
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
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04), 0 8px 18px -10px rgba(0, 0, 0, 0.14)',
  },
  stage: {
    padding: PLATE_INSET,
  },
  plate: {
    flex: 1,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  platePaper: {
    backgroundColor: '#FFFFFF',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
  },
  logo: {
    position: 'absolute',
    top: 10,
    right: 12,
    bottom: 10,
    left: 12,
  },
  body: {
    height: BODY_HEIGHT,
    paddingHorizontal: Spacing.two + 4,
    paddingTop: Spacing.two + 2,
    paddingBottom: Spacing.two + 4,
    justifyContent: 'space-between',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  count: {
    flex: 1,
  },
  shop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 24,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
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
  tile: {
    padding: TILE_PAD,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: TILE_PAD,
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04), 0 6px 14px -8px rgba(0, 0, 0, 0.12)',
  },
  tilePlate: {
    borderRadius: Radius.sm,
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tileLogo: {
    position: 'absolute',
    top: 6,
    right: 8,
    bottom: 6,
    left: 8,
  },
  tileName: {
    fontWeight: '800',
    textAlign: 'center',
  },
  tileCount: {
    height: COUNT_HEIGHT,
    textAlign: 'center',
  },
  circleCell: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  circleFace: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  circlePaper: {
    backgroundColor: '#FFFFFF',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04), 0 6px 14px -8px rgba(0, 0, 0, 0.16)',
  },
  circleName: {
    width: '100%',
    textAlign: 'center',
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
});
