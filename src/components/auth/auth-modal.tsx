import { useEffect } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthForms } from '@/components/auth/auth-forms';
import { KitchenPattern } from '@/components/auth/kitchen-pattern';
import { BrandLogo } from '@/components/brand-logo';
import { Icon, Icons, type IconName } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { COMPANY } from '@/constants/company';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLayout } from '@/lib/layout';
import { authGate, useAuthGate } from '@/store/auth-gate';
import { useSession } from '@/store/session';

const BENEFITS: { icon: IconName; text: string }[] = [
  { icon: Icons.orders, text: 'Track every order in one place' },
  { icon: Icons.heart, text: 'Save favourites to your wishlist' },
  { icon: Icons.bolt, text: 'Faster checkout with saved addresses' },
];

/**
 * The website's sign-in pop-up, opened by `requireSignIn` / `authGate.open`.
 * A two-panel card on desktop (brand panel + form), a bottom sheet on
 * phone-sized screens. When the session becomes signed in it closes and the
 * action that asked for it carries on.
 *
 * Mounted once at the root; renders nothing while closed.
 */
export function AuthModal() {
  const gate = useAuthGate();
  const { status } = useSession();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { isDesktop, width, height } = useLayout();

  // signed in while the pop-up was open → continue with what the customer was doing
  useEffect(() => {
    if (gate.open && status === 'signed-in') authGate.completed();
  }, [gate.open, status]);

  // Esc closes it on the web
  useEffect(() => {
    if (!gate.open || Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') authGate.close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gate.open]);

  if (!gate.open) return null;

  const close = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={12}
      onPress={() => authGate.close()}
      style={({ pressed, hovered }) => [
        styles.close,
        { backgroundColor: pressed || hovered ? theme.border : theme.surfaceMuted },
      ]}>
      <Icon name={Icons.close} color={theme.text} size={14} weight="bold" />
    </Pressable>
  );

  // keyed so each opening starts on the requested form with empty fields
  const form = (
    <AuthForms key={`${gate.mode}-${gate.reason ?? ''}`} initialMode={gate.mode} reason={gate.reason} onLeave={() => authGate.close()} />
  );

  return (
    <View style={[styles.root, isDesktop ? styles.centered : styles.bottom]} accessibilityViewIsModal>
      <Animated.View entering={FadeIn.duration(160)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => authGate.close()} accessibilityLabel="Close" />
      </Animated.View>

      {isDesktop ? (
        <Animated.View
          entering={FadeInDown.duration(220)}
          style={[
            styles.card,
            styles.cardDesktop,
            { backgroundColor: theme.surface, width: Math.min(880, width - Spacing.five * 2), maxHeight: height * 0.92 },
          ]}>
          <BrandPanel />
          <View style={styles.formSide}>
            {close}
            <ScrollView
              contentContainerStyle={styles.desktopBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {form}
            </ScrollView>
          </View>
        </Animated.View>
      ) : (
        <Animated.View
          entering={FadeInDown.duration(220)}
          style={[
            styles.card,
            styles.cardSheet,
            { backgroundColor: theme.surface, maxHeight: height * 0.94, paddingBottom: insets.bottom },
          ]}>
          <View style={[styles.handle, { backgroundColor: theme.border }]} />
          {close}
          <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.sheetLogo}>
              <BrandLogo size={150} plain />
            </View>
            {form}
          </ScrollView>
        </Animated.View>
      )}
    </View>
  );
}

/** Left half of the desktop pop-up: brand, promise and what an account gets you. */
function BrandPanel() {
  const theme = useTheme();
  return (
    <View style={[styles.brandPanel, { backgroundColor: theme.primary }]}>
      <KitchenPattern />
      <View style={[styles.circle, styles.circleTop]} />
      <View style={[styles.circle, styles.circleBottom]} />

      <BrandLogo size={168} />

      <View style={styles.brandCopy}>
        <AppText style={styles.brandTitle}>{COMPANY.tagline}</AppText>
        <AppText style={styles.brandText}>
          Sign in to shop stainless steel, brass, copper and more — delivered to your door.
        </AppText>
      </View>

      <View style={styles.benefits}>
        {BENEFITS.map((b) => (
          <View key={b.text} style={styles.benefit}>
            <View style={styles.benefitIcon}>
              <Icon name={b.icon} color="#FFFFFF" size={16} />
            </View>
            <AppText style={styles.benefitText}>{b.text}</AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 1500,
    elevation: 1500,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: {
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(20, 10, 10, 0.6)',
  },
  card: {
    overflow: 'hidden',
    boxShadow: '0 30px 80px rgba(0, 0, 0, 0.3)',
  },
  cardDesktop: {
    flexDirection: 'row',
    minHeight: 560,
    borderRadius: Radius.xl,
  },
  cardSheet: {
    width: '100%',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
  },
  close: {
    position: 'absolute',
    top: Spacing.three,
    right: Spacing.three,
    zIndex: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // desktop
  formSide: {
    flex: 1,
  },
  desktopBody: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.six - Spacing.three,
    paddingVertical: Spacing.five + Spacing.three,
  },
  brandPanel: {
    width: 340,
    padding: Spacing.five + 4,
    gap: Spacing.five,
    overflow: 'hidden',
  },
  circle: {
    position: 'absolute',
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  circleTop: {
    width: 300,
    height: 300,
    top: -150,
    right: -130,
  },
  circleBottom: {
    width: 240,
    height: 240,
    bottom: -110,
    left: -90,
  },
  brandCopy: {
    gap: Spacing.three - 4,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  brandText: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 15,
    lineHeight: 22,
  },
  benefits: {
    gap: Spacing.three,
    marginTop: 'auto',
  },
  benefit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
  },
  benefitIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },

  // phone-sized sheet
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginTop: Spacing.two + 2,
  },
  sheetBody: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four + Spacing.two,
  },
  sheetLogo: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
  },
});
