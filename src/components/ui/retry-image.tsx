import { Image, type ImageProps } from 'expo-image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/** Waits before trying a failed download again (a weak connection often recovers). */
const RETRY_DELAYS_MS = [1000, 3000, 8000];

type RetryImageProps = Omit<ImageProps, 'source' | 'onError'> & {
  uri: string;
  /** Shown behind the image, filling the parent, from a failed download until one succeeds. */
  placeholderView: ReactNode;
};

/**
 * expo-image tries a download once and then leaves the box blank, so a single
 * dropped request on a weak connection would hide a picture until the screen
 * is reopened. This tries again a few times, showing a stand-in meanwhile.
 */
export function RetryImage(props: RetryImageProps) {
  // keyed by address, so a new picture starts with a clean slate
  return <Attempts key={props.uri} {...props} />;
}

function Attempts({ uri, placeholderView, onLoad, ...rest }: RetryImageProps) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function handleError() {
    setFailed(true);
    if (timer.current || attempt >= RETRY_DELAYS_MS.length) return;
    timer.current = setTimeout(() => {
      timer.current = null;
      setAttempt(attempt + 1);
    }, RETRY_DELAYS_MS[attempt]);
  }

  return (
    <>
      {failed && <View style={styles.behind}>{placeholderView}</View>}
      <Image
        cachePolicy="memory-disk"
        recyclingKey={uri}
        {...rest}
        // a new key starts the download afresh
        key={attempt}
        source={{ uri }}
        onLoad={(event) => {
          setFailed(false);
          onLoad?.(event);
        }}
        onError={handleError}
      />
    </>
  );
}

const styles = StyleSheet.create({
  behind: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
});
