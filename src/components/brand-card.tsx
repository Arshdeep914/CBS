import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { brandColor, brandMonogram } from '@/components/brand-mark';
import { Icon, Icons } from '@/components/ui/icon';
import { RetryImage } from '@/components/ui/retry-image';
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
                <RetryImage
                  uri={brand.image}
                  placeholderView={<Monogram name={brand.name} size={artHeight - PLATE_INSET * 2} />}
                  contentFit="contain"
                  transition={180}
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

type BrandCircleProps = {
  brand: Brand;
  /** Width of the grid cell; the circle sits centred in it. */
  width: number;
};

/** The circle's diameter for a grid cell: the same size as the category circles. */
export function brandCircleSize(width: number) {
  return Math.min(width - 8, 76);
}

/**
 * Where a logo is drawn inside its circle, as big as it can be:
 * - square-ish files (most of them, with the mark centred on a white square)
 *   fill nearly the whole circle; only their blank corners fall outside it;
 * - wide or tall files get the largest box of their shape that fits inside
 *   the circle, so the ends of a wordmark never touch the curve.
 */
function logoBox(size: number, aspect: number) {
  if (aspect > 0.75 && aspect < 1.33) {
    const side = Math.round(size * 0.94);
    return { width: side, height: side };
  }
  const diagonal = Math.sqrt(1 + aspect * aspect);
  return {
    width: Math.round((size * aspect) / diagonal),
    height: Math.round(size / diagonal),
  };
}

/**
 * A brand on the Brands tab, laid out like the category circles: the logo alone
 * on a white circle, no label. A brand without a logo has its name written
 * inside the circle, on its colour (initials alone can clash: CELLO, Ceramic).
 */
export function BrandCircle({ brand, width }: BrandCircleProps) {
  const theme = useTheme();
  const size = brandCircleSize(width);
  // the small copy (256 px) is sharp at this size; originals are around 1 MB each
  const logo = brand.thumb ?? brand.image;
  // a square box until the logo loads and its real shape is known
  const [aspect, setAspect] = useState(1);
  const box = logoBox(size, aspect);

  return (
    <ScalePressable
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={brand.name}
      onPress={() => router.push({ pathname: '/brand/[name]', params: { name: brand.name } })}
      style={[styles.circleCell, { width }]}>
      {({ hovered }) => (
        <View
          style={[
            styles.circleFace,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: hovered ? theme.primary : theme.border,
            },
          ]}>
          {logo ? (
            <RetryImage
              uri={logo}
              placeholderView={<NameMark name={brand.name} size={size} />}
              contentFit="contain"
              transition={180}
              onLoad={({ source }) => {
                if (source.width > 0 && source.height > 0) setAspect(source.width / source.height);
              }}
              style={box}
            />
          ) : (
            <NameMark name={brand.name} size={size} />
          )}
        </View>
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
  // the small copy, as on the Brands tab
  const logo = brand.thumb ?? brand.image;
  const monogram = (
    <View style={[styles.bubbleMonogram, { width: logoHeight, height: logoHeight }]}>
      <Monogram name={brand.name} size={logoHeight} />
    </View>
  );
  return (
    <ScalePressable
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={brand.name}
      onPress={() => router.push({ pathname: '/brand/[name]', params: { name: brand.name } })}
      style={[styles.bubbleWrap, { width }]}>
      <View style={[styles.bubbleArt, { width, height: logoHeight }]}>
        {logo ? (
          <RetryImage
            uri={logo}
            placeholderView={<View style={[styles.fill, styles.bubbleArt]}>{monogram}</View>}
            contentFit="contain"
            transition={180}
            style={styles.fill}
          />
        ) : (
          monogram
        )}
      </View>
      <AppText variant="captionStrong" color="textSecondary" numberOfLines={1} style={styles.bubbleName}>
        {brand.name}
      </AppText>
    </ScalePressable>
  );
}

/** The no-logo stand-in in a circle: the brand's name on its colour. */
function NameMark({ name, size }: { name: string; size: number }) {
  // small enough for the longest word to fit on one line ("Dankotuwa" mustn't break mid-word)
  const longestWord = Math.max(...name.split(/\s+/).map((word) => word.length));
  // bold capitals are about 0.72 of the font size wide
  const fontSize = Math.max(8, Math.min(Math.round(size * 0.15), Math.floor((size * 0.74) / (longestWord * 0.72))));
  return (
    <View style={[styles.fill, styles.monogram, { backgroundColor: brandColor(name), padding: size * 0.12 }]}>
      <View style={[styles.circle, { width: size * 0.9, height: size * 0.9, top: -size * 0.35, right: -size * 0.3 }]} />
      <View style={[styles.circle, { width: size * 0.5, height: size * 0.5, bottom: -size * 0.2, left: -size * 0.1 }]} />
      <AppText
        color="#FFFFFF"
        numberOfLines={3}
        style={[styles.nameMark, { fontSize, lineHeight: Math.round(fontSize * 1.2) }]}>
        {name}
      </AppText>
    </View>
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
  circleCell: {
    alignItems: 'center',
  },
  nameMark: {
    fontWeight: '800',
    textAlign: 'center',
  },
  circleFace: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    // logos are made for white
    backgroundColor: '#FFFFFF',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05), 0 4px 10px -6px rgba(0, 0, 0, 0.18)',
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
