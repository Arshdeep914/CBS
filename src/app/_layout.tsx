import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRootNavigationState } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthModal } from '@/components/auth/auth-modal';
import { BrandSplash } from '@/components/brand-splash';
import { PortalHost } from '@/components/ui/portal';
import { DesktopHeader } from '@/components/web/desktop-header';
import { RouteTitle } from '@/components/web/page-title';
import { CelebrationHost } from '@/components/ui/celebration-host';
import { ToastHost } from '@/components/ui/toast';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { IS_WEB, useLayout } from '@/lib/layout';
import { configureNotifications, listenForTaps } from '@/lib/notifications';
import { loadAppConfig, useAppConfig } from '@/store/app-config';
import { loadOnboarding, useOnboarding } from '@/store/onboarding';
import { SessionProvider, useSession } from '@/store/session';

const LightNavTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.light.primary,
    background: Colors.light.background,
    card: Colors.light.surface,
    border: Colors.light.border,
    text: Colors.light.text,
  },
};

const DarkNavTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.dark.primary,
    background: Colors.dark.background,
    card: Colors.dark.surface,
    border: Colors.dark.border,
    text: Colors.dark.text,
  },
};

// foreground banners and Android channels, before any notification can arrive
void configureNotifications();
// logo + tabs from the backend; the splash screen waits for it (max 3 s)
void loadAppConfig();
// first launch on this phone? (the welcome slides show once, before sign-in)
void loadOnboarding();
// the native splash fades into the branded one (iOS; Android always cuts)
SplashScreen.setOptions({ duration: 250, fade: true });

/** The phone's branded splash stays at least this long, so it reads as a screen rather than a flicker. */
const BRAND_SPLASH_MIN_MS = 1200;

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkNavTheme : LightNavTheme}>
        <SessionProvider>
          <StatusBar style="dark" />
          <RootNavigator />
          {/* bottom sheets and other overlays, above every screen and the tab bar */}
          <PortalHost />
          {/* website sign-in pop-up (the phone app signs in on its own screen first) */}
          <AuthModal />
          <ToastHost />
          {/* confetti after signing in and when an order is placed (phone only) */}
          <CelebrationHost />
        </SessionProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Phone app: sign-in first — every shopping screen sits behind the session,
 * and Expo Router redirects when the status changes.
 *
 * Website: browsing is open to everyone. Screens that need an account (cart,
 * orders, wishlist, account…) show a sign-in prompt themselves, and actions
 * that need one open the sign-in pop-up (see store/auth-gate.ts). There is no
 * separate login page on the web.
 *
 * While the saved session is being restored the phone shows the branded
 * splash (BrandSplash) and the website keeps the native splash up.
 */
function RootNavigator() {
  const { status } = useSession();
  const config = useAppConfig();
  const onboarding = useOnboarding();
  const { isDesktop } = useLayout();
  const ready = status !== 'loading' && config.ready && onboarding.ready;
  const signedIn = status === 'signed-in';
  const [splashShown, setSplashShown] = useState(IS_WEB);

  // phone: the branded splash (which hides the native one) shows for a moment at least
  useEffect(() => {
    if (IS_WEB) return;
    const timer = setTimeout(() => setSplashShown(true), BRAND_SPLASH_MIN_MS);
    return () => clearTimeout(timer);
  }, []);

  // website: no branded splash — hide the native one once ready
  useEffect(() => {
    if (IS_WEB && ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready || !splashShown) return IS_WEB ? null : <BrandSplash />;

  return (
    <>
      {signedIn && <NotificationTaps />}
      {/* desktop website: top navigation instead of the bottom tab bar */}
      <RouteTitle />
      {isDesktop && <DesktopHeader />}
      <View style={{ flex: 1 }}>
      {/* The app opens on the first screen here that's allowed, so welcome / login / (tabs) must come first. */}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!signedIn && !IS_WEB && !onboarding.seen}>
          <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
        </Stack.Protected>

        <Stack.Protected guard={!signedIn && !IS_WEB}>
          <Stack.Screen name="login" options={{ animation: 'fade' }} />
        </Stack.Protected>

        <Stack.Protected guard={signedIn || IS_WEB}>
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="search" options={{ animation: 'fade' }} />
          <Stack.Screen name="category/[id]" />
          <Stack.Screen name="brand/[name]" />
          <Stack.Screen name="orders" />
          <Stack.Screen name="product/[id]" />
          <Stack.Screen name="cart" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="wishlist" />
          <Stack.Screen name="order/[id]" />
          <Stack.Screen name="order-placed" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="addresses" />
          <Stack.Screen name="address-form" options={{ presentation: 'modal' }} />
        </Stack.Protected>

        {/* static pages, open signed in or out — kept last so they're never the starting screen */}
        <Stack.Screen name="help" />
        <Stack.Screen name="returns" />
        <Stack.Screen name="shipping" />
        <Stack.Screen name="delete-account" />
        <Stack.Screen name="legal" />
        {/* short web addresses that open the legal page on the right part */}
        <Stack.Screen name="privacy-policy" options={{ animation: 'none' }} />
        <Stack.Screen name="terms" options={{ animation: 'none' }} />
        <Stack.Screen name="about" />
      </Stack>
      </View>
    </>
  );
}

/** Opens the screen a tapped notification points at, once navigation is ready. */
function NotificationTaps() {
  const ready = !!useRootNavigationState()?.key;
  useEffect(() => (ready ? listenForTaps() : undefined), [ready]);
  return null;
}
