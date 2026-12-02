import { Platform } from 'react-native';

import { Env } from '@/config/env';

type HapticsModule = typeof import('expo-haptics');

/**
 * Loaded defensively: an app build made before expo-haptics was added has no
 * native module for it, and a plain import would crash at startup.
 */
let Haptics: HapticsModule | null = null;
if (Env.haptics && Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- deliberate: a static import would crash older app builds
    Haptics = require('expo-haptics') as HapticsModule;
  } catch {
    Haptics = null;
  }
}

/** Vibration feedback for the moments that matter. Off with EXPO_PUBLIC_HAPTICS=false; never throws. */
export const haptic = {
  /** A wrong OTP (or another failure the customer should feel). */
  error() {
    Haptics?.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  },
  /** An order placed (or another success worth celebrating). */
  success() {
    Haptics?.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
};
