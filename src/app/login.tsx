import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Fragment } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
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

const PROMISES: { icon: IconName; title: string; detail: string; href?: Href }[] = [
  { icon: Icons.truck, title: 'Pan-India', detail: 'Delivery', href: '/shipping' },
  { icon: Icons.rupee, title: 'UPI', detail: 'Accepted' },
  { icon: Icons.shield, title: 'Secure', detail: 'Payments' },
];

/**
 * The phone app's sign-in screen (the app is sign-in-first; the website uses
 * the AuthModal pop-up instead): a red brand header and a white sheet with
 * the form, both on a WhatsApp-style kitchenware doodle wallpaper. The layout
 * stays put when the keyboard opens; the sheet simply scrolls.
 */
export default function LoginScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const heroHeight = Math.min(Math.max(height * 0.36, insets.top + 230), insets.top + 320);

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.flex, { backgroundColor: theme.surface }]}>
      <StatusBar style="light" />

      {/* brand header */}
      <View
        style={[
          styles.hero,
          { height: heroHeight, paddingTop: insets.top, paddingBottom: OVERLAP, backgroundColor: theme.primary },
        ]}>
        <KitchenPattern variant="light" />
        <View style={styles.glow} />
        <BrandLogo size={208} />
        <AppText variant="overline" color="rgba(255, 255, 255, 0.95)" style={styles.tagline}>
          STEEL · BRASS · COPPER · GLASSWARE
        </AppText>
      </View>

      {/* form sheet */}
      <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
        <KitchenPattern variant="dark" />
        <ScrollView
          contentContainerStyle={[styles.sheetContent, { paddingBottom: insets.bottom + Spacing.four }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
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
        </ScrollView>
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
  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    overflow: 'hidden',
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
    flex: 1,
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
