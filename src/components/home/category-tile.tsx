import { StyleSheet, View } from 'react-native';

import { RemoteImage } from '@/components/product/product-image';
import { AppText } from '@/components/ui/text';
import { ScalePressable } from '@/components/ui/scale-pressable';

type CategoryTileProps = {
  label: string;
  uri: string | null;
  tint: string;
  width: number;
  onPress: () => void;
  /** Fires as the finger lands, before the tap completes (e.g. to start loading the next page). */
  onPressIn?: () => void;
};

/** Soft pastel backgrounds that cycle across category tiles. */
export const TILE_TINTS = ['#FDECEA', '#EAF2FB', '#EAF6EE', '#FFF4E0', '#EFEAFB', '#FBEFE6', '#E8F5F6'];

/** Round photo tile with a label. */
export function CategoryTile({ label, uri, tint, width, onPress, onPressIn }: CategoryTileProps) {
  const size = Math.min(width - 8, 76);

  return (
    <ScalePressable scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={onPressIn}
      style={({ pressed }) => [styles.tile, { width }, pressed && styles.pressed]}>
      <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: tint }]}>
        <RemoteImage uri={uri} width={size - 8} radius={(size - 8) / 2} />
      </View>
      <AppText variant="caption" numberOfLines={2} style={styles.label}>
        {label}
      </AppText>
    </ScalePressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    gap: 6,
  },
  pressed: {
    opacity: 0.85,
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
    fontWeight: '600',
  },
});
