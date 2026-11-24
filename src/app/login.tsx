import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthForms } from '@/components/auth/auth-forms';
import { BrandLogo } from '@/components/brand-logo';
import { AppText } from '@/components/ui/text';
import { MaxFormWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** The phone app's sign-in screen (the app is sign-in-first). The website uses the AuthModal pop-up instead. */
export default function LoginScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.flex, { backgroundColor: theme.background }]}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + Spacing.four }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { backgroundColor: theme.primary, paddingTop: insets.top }]}>
          <View style={[styles.heroCircle, styles.heroCircleLarge]} />
          <View style={[styles.heroCircle, styles.heroCircleSmall]} />
          <AppText variant="overline" color="rgba(255,255,255,0.85)" style={styles.heroEyebrow}>
            YOUR KITCHEN · OUR PRIORITY
          </AppText>
        </View>

        <View style={styles.logo}>
          <BrandLogo size={240} />
        </View>

        <View style={styles.body}>
          <AuthForms />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const HERO_HEIGHT = 210;
const LOGO_OVERLAP = 84;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
  hero: {
    minHeight: HERO_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: LOGO_OVERLAP - Spacing.three,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
  },
  heroCircle: {
    position: 'absolute',
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  heroCircleLarge: {
    width: 320,
    height: 320,
    top: -170,
    right: -110,
  },
  heroCircleSmall: {
    width: 180,
    height: 180,
    bottom: -90,
    left: -60,
  },
  heroEyebrow: {
    letterSpacing: 3,
  },
  logo: {
    alignItems: 'center',
    marginTop: -LOGO_OVERLAP,
  },
  body: {
    flex: 1,
    width: '100%',
    maxWidth: MaxFormWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
  },
});
