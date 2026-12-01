import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Image, Platform, StyleSheet, View, type ViewStyle } from 'react-native';

const LOGO = require('@/assets/images/splash-logo.png');
const WALLPAPER = require('@/assets/images/doodle-splash.png');

/** Same size as the native splash image (app.json → expo-splash-screen → imageWidth), so the logo doesn't move. */
const LOGO_SIZE = 288;

/** A soft white clearing behind the logo, so the doodles never touch it. */
const CLEARING = (Platform.OS === 'web'
  ? { backgroundImage: 'radial-gradient(circle, #FFFFFF 45%, rgba(255,255,255,0) 70%)' }
  : { experimental_backgroundImage: 'radial-gradient(circle, #FFFFFF 45%, rgba(255,255,255,0) 70%)' }) as ViewStyle;

/**
 * The phone's splash, continued: Android only lets the system splash show a
 * plain colour and one small icon, so this screen takes over straight away —
 * the same white and the same logo in the same place, now with a faint
 * kitchenware wallpaper — while the app gets ready.
 */
export function BrandSplash() {
  // safety net in case the image load callback never comes
  useEffect(() => {
    const timer = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 600);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <Image source={WALLPAPER} resizeMode="repeat" style={styles.wallpaper} />
      <View style={[styles.clearing, CLEARING]} />
      <Image source={LOGO} style={styles.logo} onLoadEnd={() => SplashScreen.hideAsync().catch(() => {})} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  wallpaper: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  clearing: {
    position: 'absolute',
    width: 360,
    height: 360,
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
});
