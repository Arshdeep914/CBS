import { useEffect } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthForms } from '@/components/auth/auth-forms';
import { BrandLogo } from '@/components/brand-logo';
import { Icon, Icons } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLayout } from '@/lib/layout';
import { authGate, useAuthGate } from '@/store/auth-gate';
import { useSession } from '@/store/session';

/**
 * The website's sign-in pop-up (log in, create account, verify, forgot
 * password), opened by `requireSignIn` / `authGate.open`. A centred card on
 * desktop, a sheet on phone-sized screens. When the session becomes signed in
 * it closes and the action that asked for it carries on.
 *
 * Mounted once at the root; renders nothing while closed.
 */
export function AuthModal() {
  const gate = useAuthGate();
  const { status } = useSession();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { isDesktop, height } = useLayout();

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

  return (
    <View style={[styles.root, isDesktop ? styles.centered : styles.bottom]} accessibilityViewIsModal>
      <Animated.View entering={FadeIn.duration(160)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => authGate.close()} accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View
        entering={FadeInDown.duration(220)}
        style={[
          styles.card,
          { backgroundColor: theme.background, maxHeight: height * (isDesktop ? 0.9 : 0.94) },
          isDesktop ? styles.cardDesktop : [styles.cardSheet, { paddingBottom: insets.bottom }],
        ]}>
        <View style={styles.top}>
          <BrandLogo size={isDesktop ? 190 : 160} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={12}
            onPress={() => authGate.close()}
            style={[styles.close, { backgroundColor: theme.surfaceMuted }]}>
            <Icon name={Icons.close} color={theme.text} size={14} weight="bold" />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* keyed so each opening starts on the requested form with empty fields */}
          <AuthForms key={`${gate.mode}-${gate.reason ?? ''}`} initialMode={gate.mode} reason={gate.reason} onLeave={() => authGate.close()} />
        </ScrollView>
      </Animated.View>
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
    backgroundColor: 'rgba(20, 10, 10, 0.55)',
  },
  card: {
    overflow: 'hidden',
    boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
  },
  cardDesktop: {
    width: 460,
    borderRadius: Radius.xl,
  },
  cardSheet: {
    width: '100%',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
  },
  top: {
    alignItems: 'center',
    paddingTop: Spacing.four,
    paddingBottom: Spacing.two,
  },
  close: {
    position: 'absolute',
    top: Spacing.three,
    right: Spacing.three,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
    paddingTop: Spacing.two,
  },
});
