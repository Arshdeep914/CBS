import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KitchenPattern } from '@/components/auth/kitchen-pattern';
import { BrandLogo } from '@/components/brand-logo';
import { Icon, Icons, type IconName } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { imageUrl, type ImageKey } from '@/data/images';
import { useTheme } from '@/hooks/use-theme';
import { finishOnboarding } from '@/store/onboarding';

/** A highlight under the copy: with an icon, or a colour swatch (the metals). */
type Highlight = { label: string; icon?: IconName; swatch?: string };
type Slide = { image: ImageKey; title: string; text: string; highlights: Highlight[] };

const SLIDES: Slide[] = [
  {
    image: 'stockPot2',
    title: 'Everything for\nYour Kitchen',
    text: 'Cookware, storage, dining and everyday kitchen essentials, all in one store.',
    highlights: [
      { label: 'Cookware', icon: Icons.cookware },
      { label: 'Storage', icon: Icons.box },
      { label: 'Dining', icon: Icons.dining },
    ],
  },
  {
    image: 'hangingPots',
    title: 'Steel, Brass\nand Copper',
    text: 'From everyday stainless steel to traditional brass and copper, picked for Indian kitchens.',
    highlights: [
      { label: 'Stainless Steel', swatch: '#A7AFB8' },
      { label: 'Brass', swatch: '#C9A227' },
      { label: 'Copper', swatch: '#B87333' },
      { label: 'Glassware', swatch: '#8FCBE6' },
    ],
  },
  {
    image: 'handi1',
    title: 'Easy to Order,\nDelivered to You',
    text: 'Pay by UPI or card at a secure checkout, and get your order delivered anywhere in India.',
    highlights: [
      { label: 'UPI', icon: Icons.rupee },
      { label: 'Cards', icon: Icons.card },
      { label: 'Pan-India Delivery', icon: Icons.truck },
    ],
  },
];

/** A soft shade so the status bar, logo and Skip stay readable on any photo. */
function gradient(css: string): ViewStyle {
  return (Platform.OS === 'web' ? { backgroundImage: css } : { experimental_backgroundImage: css }) as ViewStyle;
}
function photoUris(width: number, photoHeight: number) {
  return SLIDES.map((s) => imageUrl(s.image, 1080, Math.round((1080 * photoHeight) / width)));
}

const TOP_SHADE = gradient('linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0))');

/**
 * First-launch welcome slides, shown once before sign-in (see store/onboarding).
 * Full-bleed kitchenware photography with the copy on a white panel; swipe or
 * tap Next, and Skip / Get Started go on to sign-in. No animations beyond the
 * native page swipe.
 */
export default function WelcomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);

  const photoHeight = Math.round(height * 0.6);
  const last = index === SLIDES.length - 1;
  const uris = photoUris(width, photoHeight);

  // fetch every photo up front so swiping never shows an empty frame
  useEffect(() => {
    Image.prefetch(photoUris(width, photoHeight), 'memory-disk').catch(() => {});
  }, [width, photoHeight]);

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const page = Math.round(event.nativeEvent.contentOffset.x / width);
    if (page !== index && page >= 0 && page < SLIDES.length) setIndex(page);
  }

  function next() {
    if (last) return finishOnboarding();
    scrollRef.current?.scrollTo({ x: (index + 1) * width, animated: true });
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.surface }]}>
      <StatusBar style="light" />

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={32}
        bounces={false}
        overScrollMode="never">
        {SLIDES.map((slide, i) => (
          <View key={slide.image} style={{ width, height }}>
            <Image
              source={{ uri: uris[i] }}
              style={{ width, height: photoHeight, backgroundColor: theme.surfaceMuted }}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={0}
              accessibilityIgnoresInvertColors
            />
            <View style={[styles.panel, { backgroundColor: theme.surface }]}>
              <KitchenPattern variant="line" />
              <AppText style={[styles.title, { color: theme.text }]}>{slide.title}</AppText>
              <AppText color="textSecondary" style={styles.body}>
                {slide.text}
              </AppText>
              <View style={styles.highlights}>
                {slide.highlights.map((h) => (
                  <View key={h.label} style={[styles.highlight, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    {h.icon ? (
                      <Icon name={h.icon} color={theme.primary} size={16} />
                    ) : (
                      <View style={[styles.swatch, { backgroundColor: h.swatch }]} />
                    )}
                    <AppText variant="captionStrong" style={styles.highlightText}>
                      {h.label}
                    </AppText>
                  </View>
                ))}
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* top: shade, logo and Skip, fixed over the photos */}
      <View style={[styles.topShade, TOP_SHADE, { height: insets.top + 110 }]} />
      <View style={[styles.topBar, { top: insets.top + Spacing.three }]}>
        <BrandLogo size={104} />
        {!last && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip"
            hitSlop={12}
            onPress={finishOnboarding}
            style={({ pressed }) => [styles.skip, pressed && styles.pressed]}>
            <AppText variant="bodyStrong" color="#FFFFFF">
              Skip
            </AppText>
          </Pressable>
        )}
      </View>

      {/* bottom: progress and the button */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.four }]}>
        <View style={styles.progress} accessibilityLabel={`Step ${index + 1} of ${SLIDES.length}`}>
          {SLIDES.map((slide, i) => (
            <View
              key={slide.image}
              style={[styles.segment, { backgroundColor: i === index ? theme.primary : theme.border }, i === index && styles.segmentActive]}
            />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={last ? 'Get started' : 'Next'}
          onPress={next}
          style={({ pressed }) => [
            styles.cta,
            last && styles.ctaWide,
            { backgroundColor: pressed ? theme.primaryPressed : theme.primary },
          ]}>
          <AppText variant="subheading" color="#FFFFFF">
            {last ? 'Get Started' : 'Next'}
          </AppText>
          <Icon name={Icons.arrowForward} color="#FFFFFF" size={18} weight="semibold" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  panel: {
    flex: 1,
    overflow: 'hidden',
    marginTop: -Radius.xl,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.four + 4,
    paddingTop: Spacing.five,
    gap: Spacing.three - 4,
  },
  title: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    maxWidth: 360,
  },
  highlights: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  highlight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.three - 4,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: '0 2px 8px rgba(60, 20, 20, 0.06)',
  },
  highlightText: {
    fontSize: 13,
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0, 0, 0, 0.2)',
  },
  topShade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    pointerEvents: 'none',
  },
  topBar: {
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    pointerEvents: 'box-none',
  },
  skip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.four,
    paddingHorizontal: Spacing.four + 4,
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  segment: {
    width: 10,
    height: 4,
    borderRadius: 2,
  },
  segmentActive: {
    width: 28,
  },
  cta: {
    height: 54,
    paddingHorizontal: Spacing.four + 4,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  ctaWide: {
    flex: 1,
  },
});
