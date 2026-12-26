import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, Icons } from '@/components/ui/icon';
import { RetryImage } from '@/components/ui/retry-image';
import { useTheme } from '@/hooks/use-theme';

type RemoteImageProps = {
  uri: string | null | undefined;
  width: number;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  dimmed?: boolean;
  /**
   * `contain` (default) shows the whole image, centred, with white around it —
   * products are never cropped, whatever their shape. `cover` fills the box and
   * crops the edges: only for decorative photos such as the Home banners.
   */
  fit?: 'cover' | 'contain';
  /** A hairline frame, for small thumbnails that sit on a white surface. */
  bordered?: boolean;
};

/** Breathing room around a contained image, as a share of the box. */
const INSET = 0.06;
/**
 * In a round frame the corners of the box are cut off, so the image is shrunk
 * to the square that fits inside the circle (side = diameter / √2).
 */
const ROUND_INSET = (1 - Math.SQRT1_2) / 2 + 0.02;

/**
 * A remote image (product, category or brand), with a placeholder when there's
 * none, or while one that failed to download is being tried again.
 */
export function RemoteImage({ uri, width, height = width, radius = 0, style, dimmed, fit = 'contain', bordered }: RemoteImageProps) {
  const theme = useTheme();
  const contain = fit === 'contain';
  const round = radius >= Math.min(width, height) / 2 - 0.5;
  const inset = contain && uri ? Math.round(Math.min(width, height) * (round ? ROUND_INSET : INSET)) : 0;
  const iconSize = Math.min(28, width / 3);

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: radius,
          // white behind a contained image, so the unused space reads as part of the photo
          backgroundColor: contain ? '#FFFFFF' : theme.surfaceMuted,
          padding: inset,
        },
        bordered && { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.border },
        styles.clip,
        style,
      ]}>
      {uri ? (
        <RetryImage
          uri={uri}
          placeholderView={<Placeholder iconSize={iconSize} />}
          style={[styles.fill, dimmed && styles.dimmed]}
          contentFit={fit}
          contentPosition="center"
          transition={150}
        />
      ) : (
        <Placeholder iconSize={iconSize} />
      )}
    </View>
  );
}

function Placeholder({ iconSize }: { iconSize: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.empty, { backgroundColor: theme.surfaceMuted }]}>
      <Icon name={Icons.box} color={theme.textMuted} size={iconSize} />
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
  fill: {
    flex: 1,
    alignSelf: 'stretch',
  },
  dimmed: {
    opacity: 0.45,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
