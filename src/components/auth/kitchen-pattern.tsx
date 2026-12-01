import { Image, StyleSheet } from 'react-native';

const TILES = {
  /** White doodles, for the red brand areas. */
  light: require('@/assets/images/doodle-light.png'),
  /** Faint brand-red doodles, for white surfaces. */
  dark: require('@/assets/images/doodle-dark.png'),
  /** Larger, sparser extra-light line art of tableware (the welcome slides). */
  line: require('@/assets/images/doodle-line.png'),
};

/**
 * A WhatsApp-chat-style wallpaper of small kitchenware doodles (pans, kettles,
 * cups, pots, cutlery…) that fills its parent. It is one small image tile
 * repeated — drawn once by the platform, so it costs nothing to show.
 * The tiles are rendered from the icon font (scratchpad make_doodles.py / make_art.py).
 */
export function KitchenPattern({ variant = 'light' }: { variant?: keyof typeof TILES }) {
  return (
    <Image
      source={TILES[variant]}
      resizeMode="repeat"
      style={styles.fill}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFill,
    // the asset's own size would otherwise win (on the web)
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  },
});
