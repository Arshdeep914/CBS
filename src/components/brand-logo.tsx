import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { useAppConfig } from '@/store/app-config';

const LOCAL_LOGO = require('@/assets/images/logo.png');
const LOCAL_ASPECT_RATIO = 1492 / 757;
/** The pot-and-utensils emblem, for spots too small for the wordmark. */
const LOCAL_MARK = require('@/assets/images/logo-mark.png');
const MARK_ASPECT_RATIO = 783 / 378;

type BrandLogoProps = {
  /** Width of the logo card in points. */
  size?: number;
  /** `full` = the TheBartanwala wordmark (remote-configurable); `mark` = just the emblem. */
  variant?: 'full' | 'mark';
  /** No white card or shadow — for places that are already white (the website header). */
  plain?: boolean;
};

/**
 * The brand logo on a white card. It comes from the backend's configuration
 * when there is one, otherwise the built-in TheBartanwala logo — which is
 * also used if the remote image fails to load. The card stays white in dark
 * mode because the artwork has black lettering. The `mark` variant always uses
 * the built-in emblem.
 */
export function BrandLogo({ size = 140, variant = 'full', plain = false }: BrandLogoProps) {
  const { config } = useAppConfig();
  const remote = variant === 'full' ? config.logo : null;
  const [failedUri, setFailedUri] = useState<string | null>(null);
  // learned from the image itself when the configuration doesn't say
  const [measured, setMeasured] = useState<{ uri: string; ratio: number } | null>(null);

  const useRemote = !!remote && failedUri !== remote.uri;
  const aspectRatio = useRemote
    ? (remote.aspectRatio ?? (measured?.uri === remote.uri ? measured.ratio : LOCAL_ASPECT_RATIO))
    : variant === 'mark'
      ? MARK_ASPECT_RATIO
      : LOCAL_ASPECT_RATIO;
  const padding = plain ? 0 : Math.round(size * (variant === 'mark' ? 0.1 : 0.06));

  return (
    <View style={[!plain && styles.card, { width: size, padding, borderRadius: size > 80 ? Radius.xl : Radius.sm }]}>
      <Image
        source={useRemote ? { uri: remote.uri } : variant === 'mark' ? LOCAL_MARK : LOCAL_LOGO}
        style={{ width: '100%', aspectRatio }}
        contentFit="contain"
        cachePolicy="memory-disk"
        transition={0}
        accessibilityLabel="TheBartanwala logo"
        onLoad={(event) => {
          const { width, height } = event.source;
          if (useRemote && !remote.aspectRatio && width > 0 && height > 0) {
            setMeasured({ uri: remote.uri, ratio: width / height });
          }
        }}
        onError={() => {
          if (useRemote) setFailedUri(remote.uri);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    boxShadow: '0 12px 32px rgba(40, 10, 10, 0.18)',
  },
});
