import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useState } from 'react';
import { KeyboardAvoidingView, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthForms } from '@/components/auth/auth-forms';
import { KitchenPattern } from '@/components/auth/kitchen-pattern';
import { BrandLogo } from '@/components/brand-logo';
import { Icon, Icons, type IconName } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { MaxFormWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** How far the white sheet sits over the red header. */
const OVERLAP = 30;
/** Height of the slim red bar the header folds into (below the status bar). */
const BAR = 58;
/** Width of the big logo in the header. */
const LOGO_WIDTH = 208;
/** Its approximate height, until it has been measured. */
const LOGO_HEIGHT_GUESS = 118;

const PROMISES: { icon: IconName; title: string; detail: string; href?: Href }[] = [
  { icon: Icons.truck, title: 'Pan-India', detail: 'Delivery', href: '/shipping' },
  { icon: Icons.rupee, title: 'UPI', detail: 'Accepted' },
  { icon: Icons.shield, title: 'Secure', detail: 'Payments' },
];

/**
 * The phone app's sign-in screen (the app is sign-in-first; the website uses
 * the AuthModal pop-up instead): a red brand header and a white sheet with
 * the form, both on a WhatsApp-style kitchenware doodle wallpaper.
 *
 * Nothing moves when the keyboard opens. When the screen is scrolled (which
 * only becomes possible once the keyboard takes up room), the header folds
 * into a slim bar: the logo glides to the top-left corner and shrinks, and the
 * tagline fades out. It follows the finger exactly and runs on the UI thread
 * using transforms and opacity only, so it never re-lays out the screen.
 */
export default function LoginScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const heroHeight = Math.min(Math.max(height * 0.36, insets.top + 230), insets.top + 320);

  // where the logo sits in the header, measured once it's laid out
  const [logo, setLogo] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const rest = logo ?? {
    w: LOGO_WIDTH,
    h: LOGO_HEIGHT_GUESS,
    x: (width - LOGO_WIDTH) / 2,
    y: insets.top + (heroHeight - insets.top - OVERLAP - LOGO_HEIGHT_GUESS) / 2 - 16,
  };

  // the fold: how far the screen scrolls until the header is fully tucked under the bar
  const fold = Math.max(heroHeight - insets.top - BAR, 1);
  const logoScale = (BAR - 16) / rest.h;
  const moveX = Spacing.four + (rest.w * logoScale) / 2 - (rest.x + rest.w / 2);
  const moveY = insets.top + BAR / 2 - (rest.y + rest.h / 2);

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  const logoStyle = useAnimatedStyle(() => {
    // the logo arrives a little before the fold ends, so it never meets the sheet
    const p = interpolate(scrollY.get(), [0, fold * 0.8], [0, 1], Extrapolation.CLAMP);
    return {
      transform: [{ translateX: moveX * p }, { translateY: moveY * p }, { scale: 1 + (logoScale - 1) * p }],
    };
  });
  const taglineStyle = useAnimatedStyle(() => {
    const y = scrollY.get();
    return {
      opacity: interpolate(y, [0, fold * 0.35], [1, 0], Extrapolation.CLAMP),
      transform: [{ translateY: -Math.max(y, 0) }],
    };
  });
  const barStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [fold * 0.75, fold], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.flex, { backgroundColor: theme.surface }]}>
      <StatusBar style="light" />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        bounces={false}
        overScrollMode="never"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* brand header: just the backdrop; its logo and tagline are drawn on top (below) */}
        <View
          style={[
            styles.hero,
            { height: heroHeight, paddingTop: insets.top, paddingBottom: OVERLAP, backgroundColor: theme.primary },
          ]}>
          <KitchenPattern variant="light" />
          <View style={styles.glow} />
        </View>

        {/* form sheet */}
        <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
          <KitchenPattern variant="dark" />
          <View style={[styles.sheetContent, { paddingBottom: insets.bottom + Spacing.four }]}>
            <View style={styles.column}>
              <AuthForms autoFocus={false} showReassurance={false} />

              <View style={styles.footer}>
                <Promises />
                <AppText color="textSecondary" style={styles.help}>
                  Need help?{' '}
                  <AppText variant="bodyStrong" color="primary" accessibilityRole="link" onPress={() => router.push('/help')}>
                    Contact Support
                  </AppText>
                </AppText>
              </View>
            </View>
          </View>
        </View>
      </Animated.ScrollView>

      {/* the slim bar the header folds into */}
      <Animated.View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.bar, { height: insets.top + BAR, paddingTop: insets.top, backgroundColor: theme.primary }, barStyle]}>
        <KitchenPattern variant="light" />
        <View style={styles.barBadge}>
          <Icon name={Icons.lock} color="rgba(255, 255, 255, 0.95)" size={14} />
          <AppText variant="captionStrong" color="rgba(255, 255, 255, 0.95)">
            Secure Sign-In
          </AppText>
        </View>
      </Animated.View>

      {/* the header's logo and tagline, laid out exactly where the header puts them */}
      <View
        style={[styles.heroFront, { height: heroHeight, paddingTop: insets.top, paddingBottom: OVERLAP }]}>
        {/* measured on a wrapper that never moves: on the web, onLayout would include the logo's own transform */}
        <View
          onLayout={(e) => {
            const { x, y, width: w, height: h } = e.nativeEvent.layout;
            setLogo((prev) =>
              prev && prev.x === x && prev.y === y && prev.w === w && prev.h === h ? prev : { x, y, w, h },
            );
          }}>
          <Animated.View style={logoStyle}>
            <BrandLogo size={LOGO_WIDTH} />
          </Animated.View>
        </View>
        <Animated.View style={taglineStyle}>
          <AppText variant="overline" color="rgba(255, 255, 255, 0.95)" style={styles.tagline}>
            STEEL · BRASS · COPPER · GLASSWARE
          </AppText>
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** What shopping here gets you; links to the policy behind it where there is one. */
function Promises() {
  const theme = useTheme();
  return (
    <View style={[styles.promises, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {PROMISES.map((p, i) => (
        <Fragment key={p.title}>
          {i > 0 && <View style={[styles.promiseDivider, { backgroundColor: theme.border }]} />}
          <Pressable
            accessibilityRole={p.href ? 'link' : undefined}
            accessibilityLabel={`${p.title} ${p.detail}`}
            disabled={!p.href}
            onPress={() => p.href && router.push(p.href)}
            style={({ pressed }) => [styles.promise, pressed && styles.pressed]}>
            <View style={[styles.promiseIcon, { backgroundColor: theme.primarySoft }]}>
              <Icon name={p.icon} color={theme.primary} size={18} />
            </View>
            <View style={styles.promiseText}>
              <AppText variant="captionStrong">{p.title}</AppText>
              <AppText variant="caption" color="textSecondary">
                {p.detail}
              </AppText>
            </View>
          </Pressable>
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroFront: {
    position: 'absolute',
    pointerEvents: 'none',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  bar: {
    position: 'absolute',
    pointerEvents: 'none',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.four,
    overflow: 'hidden',
    boxShadow: '0 2px 12px rgba(60, 10, 10, 0.22)',
  },
  barBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    paddingHorizontal: Spacing.three - 2,
    paddingVertical: Spacing.one + 2,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  glow: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  tagline: {
    letterSpacing: 2,
  },
  sheet: {
    flexGrow: 1,
    marginTop: -OVERLAP,
    borderTopLeftRadius: Radius.xl + 4,
    borderTopRightRadius: Radius.xl + 4,
    overflow: 'hidden',
  },
  sheetContent: {
    flexGrow: 1,
    paddingTop: Spacing.five,
    paddingHorizontal: Spacing.four,
  },
  column: {
    flexGrow: 1,
    width: '100%',
    maxWidth: MaxFormWidth,
    alignSelf: 'center',
  },
  footer: {
    marginTop: 'auto',
    paddingTop: Spacing.five,
    gap: Spacing.three + 2,
  },
  promises: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: '0 4px 14px rgba(60, 20, 20, 0.06)',
  },
  promise: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.two,
  },
  pressed: {
    opacity: 0.6,
  },
  promiseDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    marginVertical: Spacing.two,
  },
  promiseIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promiseText: {
    alignItems: 'center',
  },
  help: {
    textAlign: 'center',
  },
});
