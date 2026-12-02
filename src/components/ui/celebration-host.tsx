import { Component, type ComponentType, type ReactNode } from 'react';
import { StyleSheet, UIManager } from 'react-native';
import type { LottieViewProps } from 'lottie-react-native';

import { celebrationDone, useCelebration } from '@/store/celebration';

const CONFETTI = require('@/assets/animations/confetti.json');

/**
 * Only when the installed app build really contains Lottie's native view.
 * A build made before lottie-react-native was added has the JavaScript but not
 * the native view, and rendering it would crash on the native side (where a
 * JS error boundary can't catch it) — so ask the native registry first, and
 * otherwise simply show no confetti.
 */
function hasNativeLottie() {
  try {
    return UIManager.hasViewManagerConfig('LottieAnimationView');
  } catch {
    return false;
  }
}

let LottieView: ComponentType<LottieViewProps> | null = null;
if (hasNativeLottie()) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- deliberate: only load it when the native view exists
    LottieView = require('lottie-react-native').default;
  } catch {
    LottieView = null;
  }
}

/**
 * Plays the confetti burst over everything when `celebrate()` is called.
 * Mount once at the app root. Touches pass straight through it.
 * (The website has its own no-op version: celebration-host.web.tsx.)
 */
export function CelebrationHost() {
  const id = useCelebration();
  if (!id || !LottieView) return null;
  return (
    // a new key restarts the animation if celebrate() is called again mid-burst
    <SkipOnError key={id} onError={() => celebrationDone(id)}>
      <LottieView
        source={CONFETTI}
        autoPlay
        loop={false}
        resizeMode="cover"
        onAnimationFinish={() => celebrationDone(id)}
        style={styles.overlay}
      />
    </SkipOnError>
  );
}

/** If the native view fails to render (an older app build), drop the confetti rather than the screen. */
class SkipOnError extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 2000,
    elevation: 2000,
    pointerEvents: 'none',
  },
});
