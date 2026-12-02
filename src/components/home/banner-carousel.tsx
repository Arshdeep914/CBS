import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { RemoteImage } from '@/components/product/product-image';
import { Icon, Icons } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { imageUrl, type ImageKey } from '@/data/images';
import { useTheme } from '@/hooks/use-theme';
import { useLayout } from '@/lib/layout';
import { ScalePressable } from '@/components/ui/scale-pressable';

const HEIGHT = 168;

/** Static promotional banners. Swap for CMS-driven banners once the backend has them. */
const BANNERS: { id: string; eyebrow: string; title: string; cta: string; image: ImageKey; color: string }[] = [
  { id: 'festive', eyebrow: 'FESTIVE OFFERS', title: 'Up to 40% off\nfor your kitchen', cta: 'Shop now', image: 'hangingPots', color: '#8E1014' },
  { id: 'new', eyebrow: 'JUST LANDED', title: 'New arrivals\nevery week', cta: 'Explore', image: 'cookSet3', color: '#1E2A36' },
  { id: 'dining', eyebrow: 'MAKE IT SPECIAL', title: 'Dinnerware for\nevery table', cta: 'Browse', image: 'plates2', color: '#6B4A2B' },
];

const GAP = Spacing.three - 4;

export function BannerCarousel() {
  const theme = useTheme();
  const { contentWidth, isDesktop } = useLayout();
  const width = contentWidth - Spacing.three * 2;
  const height = isDesktop ? 340 : HEIGHT;
  const scrollRef = useRef<ScrollView>(null);
  const [active, setActive] = useState(0);

  // Auto-advance every few seconds.
  useEffect(() => {
    const timer = setInterval(() => {
      setActive((current) => {
        const next = (current + 1) % BANNERS.length;
        scrollRef.current?.scrollTo({ x: next * (width + GAP), animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [width]);

  return (
    <View style={styles.root}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={width + GAP}
        decelerationRate="fast"
        contentContainerStyle={styles.track}
        onMomentumScrollEnd={(event) =>
          setActive(Math.round(event.nativeEvent.contentOffset.x / (width + GAP)))
        }>
        {BANNERS.map((banner) => (
          <ScalePressable scaleTo={0.985}
            key={banner.id}
            accessibilityRole="button"
            accessibilityLabel={banner.title.replace('\n', ' ')}
            onPress={() => router.navigate('/categories')}
            style={[styles.banner, { width, height, backgroundColor: banner.color }]}>
            <RemoteImage uri={imageUrl(banner.image, isDesktop ? 1200 : 600, isDesktop ? 800 : 400)} width={width * 0.5} height={height} fit="cover" style={styles.image} />
            <View style={[styles.fade, { backgroundColor: banner.color }]} />
            <View style={[styles.copy, isDesktop && styles.copyDesktop]}>
              <AppText variant="overline" color="rgba(255,255,255,0.8)">
                {banner.eyebrow}
              </AppText>
              <AppText variant={isDesktop ? 'display' : 'title'} color="#FFFFFF">
                {banner.title}
              </AppText>
              <View style={styles.cta}>
                <AppText variant="captionStrong" color={banner.color}>
                  {banner.cta}
                </AppText>
                <Icon name={Icons.chevronRight} color={banner.color} size={10} weight="bold" />
              </View>
            </View>
          </ScalePressable>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {BANNERS.map((banner, index) => (
          <View
            key={banner.id}
            style={[
              styles.dot,
              { backgroundColor: index === active ? theme.primary : theme.border },
              index === active && styles.dotActive,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: Spacing.two + 2,
  },
  track: {
    gap: GAP,
    paddingHorizontal: Spacing.three,
  },
  banner: {
    height: HEIGHT,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  image: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '50%',
  },
  fade: {
    position: 'absolute',
    right: '38%',
    top: 0,
    bottom: 0,
    width: 60,
    opacity: 0.9,
    transform: [{ skewX: '-12deg' }],
  },
  copy: {
    width: '62%',
    paddingHorizontal: Spacing.four - 4,
    gap: Spacing.two,
  },
  copyDesktop: {
    width: '50%',
    paddingHorizontal: Spacing.six,
    gap: Spacing.three,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.three - 4,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    marginTop: 2,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 18,
  },
});
