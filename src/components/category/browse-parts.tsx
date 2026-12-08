import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { CategoryArt, tintFor } from '@/components/category/category-card';
import { RemoteImage } from '@/components/product/product-image';
import { Icon, Icons } from '@/components/ui/icon';
import { ScalePressable } from '@/components/ui/scale-pressable';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { plural } from '@/lib/format';
import type { Category } from '@/services/types';

/** Text on the tinted hero stays dark in dark mode too: the tints are light. */
const ON_TINT_TEXT = '#1B1A19';

const SHADOW = {
  shadowColor: '#000',
  shadowOpacity: 0.07,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
} as const;

/* ------------------------------------------------------------------ */
/*  hero                                                               */
/* ------------------------------------------------------------------ */

type CategoryHeroProps = {
  title: string;
  /** Sub-categories loaded so far: three of their pictures make the fan. */
  items: Category[];
  width: number;
};

/** The top of a category page: its name on its colour and a fan of pictures from inside it. */
export function CategoryHero({ title, items, width }: CategoryHeroProps) {
  const tint = tintFor(title);
  // pictures first; letter tiles only when there aren't three
  const fan = [...items.filter((c) => c.image), ...items.filter((c) => !c.image)].slice(0, 3);
  const tile = Math.min(72, Math.round(width * 0.19));

  return (
    <View style={[styles.hero, { backgroundColor: tint.bg }]}>
      {/* soft circles for depth */}
      <View style={[styles.heroBlob, { backgroundColor: tint.ink, right: -30, top: -40 }]} />
      <View style={[styles.heroBlob, styles.heroBlobSmall, { backgroundColor: tint.ink, right: tile * 2.2, bottom: -50 }]} />

      <View style={styles.heroText}>
        <AppText variant="overline" style={{ color: tint.ink }}>
          Explore
        </AppText>
        <AppText variant="title" numberOfLines={2} style={{ color: ON_TINT_TEXT }}>
          {title}
        </AppText>
      </View>

      <View style={{ width: tile * 1.9, height: tile * 1.5 }} pointerEvents="none">
        {/* drawn back to front: the first picture ends up in front, in the middle */}
        {fan
          .map((category, i) => ({ category, spot: FAN_SPOTS[i] }))
          .reverse()
          .map(({ category, spot }) => (
            <View
              key={category.code}
              style={[
                styles.fanTile,
                SHADOW,
                { width: tile, height: tile, left: tile * spot.left, top: tile * spot.top, transform: [{ rotate: `${spot.angle}deg` }] },
              ]}>
              <CategoryArt name={category.name} uri={category.image} size={tile - 8} radius={Radius.sm} />
            </View>
          ))}
      </View>
    </View>
  );
}

/** Where the fanned pictures sit, front first (in tile widths). */
const FAN_SPOTS = [
  { left: 0.45, top: 0.45, angle: 0 },
  { left: 0, top: 0.2, angle: -10 },
  { left: 0.9, top: 0.15, angle: 9 },
];

/* ------------------------------------------------------------------ */
/*  category cards                                                     */
/* ------------------------------------------------------------------ */

const CARD_PAD = 6;
const NAME_GAP = 6;
/** Two lines of captionStrong: every card the same height, one line or two. */
const NAME_HEIGHT = 32;
const BUTTON_GAP = 6;
const BUTTON_HEIGHT = 28;

/** A card's height for a width (square picture + name + button), so neighbours can be sized to it. */
export function cardHeight(width: number) {
  // the picture plus its padding is the full width; CARD_PAD of the width's padding sits below the button
  return width + NAME_GAP + NAME_HEIGHT + BUTTON_GAP + BUTTON_HEIGHT;
}

type CategoryTileCardProps = {
  category: Category;
  width: number;
  onPress: () => void;
  onPressIn?: () => void;
};

/**
 * A sub-category: square picture, name, and a button saying where it goes —
 * "Show products" for a bottom-level one, "View all" for one with its own
 * sub-categories (which also wears a "3 types" badge).
 */
export function CategoryTileCard({ category, width, onPress, onPressIn }: CategoryTileCardProps) {
  const theme = useTheme();
  const inner = width - CARD_PAD * 2;
  const types = category.childCount ?? 0;
  const group = types > 0;
  // "Show products" needs about 120 points; narrower cards say it shorter
  const label = group ? 'View all' : width >= 120 ? 'Show products' : 'Shop now';
  const { shrink, press, hovered } = useCardPress(onPressIn);

  return (
    // Two presses side by side, not one inside the other (a button can't hold a
    // button on the web): the picture and name, and the button. Either shrinks
    // the whole card; only the button itself turns red.
    <Animated.View
      style={[
        styles.card,
        SHADOW,
        shrink,
        { width, height: cardHeight(width), backgroundColor: theme.surface, borderColor: hovered ? theme.primary : theme.border },
      ]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={group ? `${category.name}, ${plural(types, 'type')}` : category.name}
        onPress={onPress}
        {...press}>
        <View>
          {category.image ? (
            <RemoteImage uri={category.image} width={inner} radius={Radius.sm} />
          ) : (
            <LetterPanel name={category.name} width={inner} height={inner} />
          )}
          {group && (
            <View style={[styles.badge, { backgroundColor: tintFor(category.name).ink }]}>
              <AppText variant="micro" style={styles.badgeText}>
                {plural(types, 'type')}
              </AppText>
            </View>
          )}
        </View>
        <AppText variant="captionStrong" numberOfLines={2} style={styles.name}>
          {category.name}
        </AppText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={group ? `View all in ${category.name}` : `Show products in ${category.name}`}
        onPress={onPress}
        {...press}
        style={({ hovered: on, pressed }) => [styles.button, { backgroundColor: on || pressed ? theme.primary : theme.primarySoft }]}>
        {({ hovered: on, pressed }) => (
          <>
            <AppText variant="captionStrong" color={on || pressed ? theme.onPrimary : 'primary'} numberOfLines={1}>
              {label}
            </AppText>
            <Icon name={Icons.arrowForward} color={on || pressed ? theme.onPrimary : theme.primary} size={10} weight="bold" />
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

/**
 * The shrink-on-press and hover outline for a card made of several presses:
 * spread `press` on each of them.
 */
function useCardPress(onPressIn?: () => void) {
  const scale = useSharedValue(1);
  const [hovers, setHovers] = useState(0);
  const shrink = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const press = {
    onPressIn: () => {
      scale.set(withTiming(0.96, { duration: 90 }));
      onPressIn?.();
    },
    onPressOut: () => scale.set(withSpring(1, { damping: 15, stiffness: 320, mass: 0.6 })),
    onHoverIn: () => setHovers((n) => n + 1),
    onHoverOut: () => setHovers((n) => Math.max(0, n - 1)),
  };
  return { shrink, press, hovered: hovers > 0 };
}

/** A picture-less category: its initial on its colour. */
function LetterPanel({ name, width, height }: { name: string; width: number; height: number }) {
  const tint = tintFor(name);
  const letter = Math.round(Math.min(width, height) * 0.36);
  return (
    <View style={[styles.letterPanel, { width, height, backgroundColor: tint.bg }]}>
      <View style={[styles.letterDisc, { width: letter * 1.6, height: letter * 1.6, borderRadius: letter }]}>
        <AppText style={{ color: tint.ink, fontSize: letter, lineHeight: Math.round(letter * 1.2), fontWeight: '800' }}>
          {name.trim().charAt(0).toUpperCase()}
        </AppText>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  a category with sub-categories: its card + a tray of them          */
/* ------------------------------------------------------------------ */

type GroupRowProps = {
  category: Category;
  width: number;
  /** The space the row has, card and tray together. */
  rowWidth: number;
  gap: number;
  onOpen: () => void;
  onOpenChild: (child: Category) => void;
  onPrefetch: (category: Category) => void;
};

const TRAY_PAD = Spacing.two;
/** The "Sub-categories 3" line at the top of a tray. */
const TRAY_LABEL = 22;
const POINTER = 14;
/** Cards in a tray: the grid's card, a little smaller and without the button. */
const MINI_SCALE = 0.88;

/** A tray card's height for its width: square picture + two-line name. */
function miniHeight(width: number) {
  return width + NAME_GAP + NAME_HEIGHT;
}

/**
 * A sub-category with its own: its card, and beside it a tinted tray —
 * pointing at the card — with its sub-categories as cards to swipe through,
 * a little smaller than the grid's.
 */
export function GroupRow({ category, width, rowWidth, gap, onOpen, onOpenChild, onPrefetch }: GroupRowProps) {
  const tint = tintFor(category.name);
  const preview = category.children ?? [];
  const total = Math.max(category.childCount ?? 0, preview.length);
  const mini = Math.round(width * MINI_SCALE);
  // the tray's colour alone is too pale on the page background: outline it in its ink, softly
  const outline = `${tint.ink}55`;
  const trayHeight = TRAY_LABEL + miniHeight(mini) + TRAY_PAD * 2;
  const trayWidth = rowWidth - width - gap;
  const cards = preview.length + (total > preview.length ? 1 : 0);
  const overflows = cards * (mini + Spacing.two) + TRAY_PAD > trayWidth;

  return (
    <View style={styles.groupRow}>
      <CategoryTileCard category={category} width={width} onPress={onOpen} onPressIn={() => onPrefetch(category)} />
      <View
        style={[
          styles.tray,
          { width: trayWidth, height: trayHeight, marginLeft: gap, backgroundColor: tint.bg, borderColor: outline },
        ]}>
        {/* drawn over the tray's own outline, which it continues around its tip */}
        <View style={[styles.pointer, { backgroundColor: tint.bg, borderColor: outline, top: trayHeight / 2 - POINTER / 2 }]} />
        <View style={styles.trayLabel}>
          <Icon name={Icons.categories} color={tint.ink} size={11} />
          <AppText variant="overline" numberOfLines={1} style={[styles.trayTitle, { color: tint.ink }]}>
            {total === 1 ? 'Sub-category' : 'Sub-categories'}
          </AppText>
          <View style={[styles.trayCount, { backgroundColor: tint.ink }]}>
            <AppText variant="micro" style={styles.badgeText}>
              {total}
            </AppText>
          </View>
          {/* more than fit: say the row moves */}
          {overflows && (
            <View style={styles.swipe}>
              <AppText variant="micro" style={{ color: tint.ink }}>
                Swipe
              </AppText>
              <Icon name={Icons.arrowForward} color={tint.ink} size={9} weight="bold" />
            </View>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.trayRow}>
          {preview.map((child) => (
            <MiniCard
              key={child.code}
              category={child}
              width={mini}
              onPress={() => onOpenChild(child)}
              onPressIn={() => onPrefetch(child)}
            />
          ))}
          {/* the preview holds the first few; the rest are on the category's own page */}
          {total > preview.length && <SeeAllCard count={total} width={mini} ink={tint.ink} onPress={onOpen} />}
        </ScrollView>
      </View>
    </View>
  );
}

type MiniCardProps = { category: Category; width: number; onPress: () => void; onPressIn: () => void };

/** A sub-category inside a tray: the same card as the grid's — square picture, name — without the button. */
function MiniCard({ category, width, onPress, onPressIn }: MiniCardProps) {
  const theme = useTheme();
  const inner = width - CARD_PAD * 2;
  const types = category.childCount ?? 0;
  return (
    <ScalePressable
      scaleTo={0.95}
      accessibilityRole="button"
      accessibilityLabel={types > 0 ? `${category.name}, ${plural(types, 'type')}` : `Show products in ${category.name}`}
      onPress={onPress}
      onPressIn={onPressIn}
      style={({ hovered }) => [
        styles.card,
        SHADOW,
        { width, height: miniHeight(width), backgroundColor: theme.surface, borderColor: hovered ? theme.primary : theme.border },
      ]}>
      <View>
        {category.image ? (
          <RemoteImage uri={category.image} width={inner} radius={Radius.sm} />
        ) : (
          <LetterPanel name={category.name} width={inner} height={inner} />
        )}
        {types > 0 && (
          <View style={[styles.badge, { backgroundColor: tintFor(category.name).ink }]}>
            <AppText variant="micro" style={styles.badgeText}>
              {types}
            </AppText>
          </View>
        )}
      </View>
      <AppText variant="captionStrong" numberOfLines={2} style={styles.name}>
        {category.name}
      </AppText>
    </ScalePressable>
  );
}

function SeeAllCard({ count, width, ink, onPress }: { count: number; width: number; ink: string; onPress: () => void }) {
  return (
    <ScalePressable
      scaleTo={0.95}
      accessibilityRole="button"
      accessibilityLabel={`See all ${count}`}
      onPress={onPress}
      style={[styles.card, styles.seeAll, { width, height: miniHeight(width), borderColor: ink }]}>
      <View style={[styles.seeAllIcon, { backgroundColor: ink }]}>
        <Icon name={Icons.arrowForward} color="#FFFFFF" size={14} weight="bold" />
      </View>
      <AppText variant="captionStrong" style={{ color: ink }}>
        See all {count}
      </AppText>
    </ScalePressable>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginHorizontal: Spacing.three,
    marginBottom: Spacing.three,
    borderRadius: Radius.xl,
    padding: Spacing.three + 2,
    minHeight: 128,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  heroBlob: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    opacity: 0.07,
  },
  heroBlobSmall: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  heroText: {
    flex: 1,
    gap: 2,
    paddingRight: Spacing.two,
  },
  fanTile: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },

  card: {
    padding: CARD_PAD,
    paddingBottom: 0,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  name: {
    marginTop: NAME_GAP,
    height: NAME_HEIGHT,
    marginHorizontal: 2,
  },
  button: {
    marginTop: BUTTON_GAP,
    height: BUTTON_HEIGHT,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 6,
  },
  badge: {
    position: 'absolute',
    top: 5,
    right: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  badgeText: {
    color: '#FFFFFF',
  },
  letterPanel: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
  },
  letterDisc: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.6)',
  },

  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tray: {
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  pointer: {
    position: 'absolute',
    left: -POINTER / 2 + 1,
    width: POINTER,
    height: POINTER,
    borderRadius: 3,
    // turned 45°, the top and left edges meet at the tip pointing at the card
    borderTopWidth: 1,
    borderLeftWidth: 1,
    transform: [{ rotate: '-45deg' }],
  },
  trayRow: {
    gap: Spacing.two,
    paddingHorizontal: TRAY_PAD,
    paddingBottom: TRAY_PAD,
    alignItems: 'center',
  },
  trayLabel: {
    height: TRAY_LABEL,
    marginTop: TRAY_PAD - 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: TRAY_PAD + 2,
  },
  trayTitle: {
    flexShrink: 1,
  },
  trayCount: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swipe: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  seeAll: {
    borderWidth: 1.5,
    paddingBottom: CARD_PAD,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderStyle: 'dashed',
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  seeAllIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
