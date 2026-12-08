import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Modal, Platform, Pressable, ScrollView, StatusBar, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon, Icons, type IconName } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';

type ImageViewerProps = {
  visible: boolean;
  /** Full-size pictures. */
  images: string[];
  /** Small versions for the strip at the bottom (falls back to the full ones). */
  thumbs?: string[];
  /** The picture to open on. */
  index: number;
  title?: string;
  onClose: () => void;
  /** Reports the picture shown when the viewer closes, so the page can follow. */
  onIndexChange?: (index: number) => void;
};

const BACKDROP = '#0E0D0C';
const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.5;
const STRIP_THUMB = 56;

/**
 * Product pictures full screen: swipe between them, pinch or double-tap to
 * zoom (drag to look around), thumbnails to jump. On the website: arrow
 * buttons, ← → keys and Esc as well.
 */
export function ImageViewer({ visible, images, thumbs, index, title, onClose, onIndexChange }: ImageViewerProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const list = useRef<FlatList<string>>(null);
  const strip = useRef<ScrollView>(null);
  const [current, setCurrent] = useState(index);
  const [zoomed, setZoomed] = useState(false);
  const many = images.length > 1;
  const pointer = Platform.OS === 'web';

  // each opening starts on the picture that was tapped (state reset during render)
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  if (visible && openedAt !== index) {
    setOpenedAt(index);
    setCurrent(index);
    setZoomed(false);
  }
  if (!visible && openedAt !== null) setOpenedAt(null);

  const stripHeight = many ? STRIP_THUMB + Spacing.three * 2 : 0;
  const pageHeight = height - insets.top - insets.bottom - TOP_BAR - stripHeight;

  function go(to: number) {
    const next = Math.max(0, Math.min(images.length - 1, to));
    setCurrent(next);
    setZoomed(false);
    list.current?.scrollToIndex({ index: next, animated: true });
    strip.current?.scrollTo({ x: Math.max(0, next * (STRIP_THUMB + Spacing.two) - width / 2 + STRIP_THUMB), animated: true });
  }

  function close() {
    onIndexChange?.(current);
    onClose();
  }

  // the website: ← → to move, Esc to close
  const keys = useRef({ go, close, current });
  useEffect(() => {
    keys.current = { go, close, current };
  });
  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') keys.current.close();
      if (e.key === 'ArrowRight') keys.current.go(keys.current.current + 1);
      if (e.key === 'ArrowLeft') keys.current.go(keys.current.current - 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible]);

  return (
    <Modal visible={visible} animationType="fade" transparent statusBarTranslucent onRequestClose={close}>
      <GestureHandlerRootView style={[styles.root, { backgroundColor: BACKDROP }]}>
        <StatusBar barStyle="light-content" />
        <View style={[styles.topBar, { marginTop: insets.top }]}>
          <View style={styles.topSide}>
            {many && (
              <View style={styles.counter}>
                <AppText variant="captionStrong" style={styles.light}>
                  {current + 1} / {images.length}
                </AppText>
              </View>
            )}
          </View>
          {title ? (
            <AppText variant="bodyStrong" numberOfLines={1} style={[styles.light, styles.title]}>
              {title}
            </AppText>
          ) : (
            <View style={styles.title} />
          )}
          <View style={[styles.topSide, styles.topRight]}>
            <RoundButton icon={Icons.close} label="Close" onPress={close} />
          </View>
        </View>

        <FlatList
          ref={list}
          data={images}
          keyExtractor={(uri, i) => `${i}-${uri}`}
          horizontal
          pagingEnabled
          scrollEnabled={!zoomed}
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={Math.min(index, Math.max(0, images.length - 1))}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          onMomentumScrollEnd={(e) => {
            const next = Math.round(e.nativeEvent.contentOffset.x / width);
            if (next !== current) {
              setCurrent(next);
              setZoomed(false);
            }
          }}
          renderItem={({ item, index: i }) => (
            <ZoomableImage uri={item} width={width} height={pageHeight} active={i === current} onZoomChange={setZoomed} />
          )}
        />

        {/* a mouse can't swipe: arrows on the website */}
        {pointer && many && current > 0 && (
          <View style={[styles.arrow, styles.arrowLeft, { top: insets.top + TOP_BAR + pageHeight / 2 - 22 }]}>
            <RoundButton icon={Icons.back} label="Previous picture" onPress={() => go(current - 1)} />
          </View>
        )}
        {pointer && many && current < images.length - 1 && (
          <View style={[styles.arrow, styles.arrowRight, { top: insets.top + TOP_BAR + pageHeight / 2 - 22 }]}>
            <RoundButton icon={Icons.chevronRight} label="Next picture" onPress={() => go(current + 1)} />
          </View>
        )}

        {many && (
          <ScrollView
            ref={strip}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ maxHeight: stripHeight, marginBottom: insets.bottom }}
            contentContainerStyle={styles.strip}>
            {images.map((uri, i) => (
              <Pressable
                key={`${i}-${uri}`}
                accessibilityRole="button"
                accessibilityLabel={`Picture ${i + 1}`}
                accessibilityState={{ selected: i === current }}
                onPress={() => go(i)}
                style={[styles.stripThumb, { borderColor: i === current ? '#FFFFFF' : 'transparent', opacity: i === current ? 1 : 0.6 }]}>
                <Image source={{ uri: thumbs?.[i] ?? uri }} style={styles.fill} contentFit="contain" cachePolicy="memory-disk" />
              </Pressable>
            ))}
          </ScrollView>
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

const TOP_BAR = 56;

type ZoomableImageProps = {
  uri: string;
  width: number;
  height: number;
  /** On screen: leaving it resets the zoom. */
  active: boolean;
  onZoomChange: (zoomed: boolean) => void;
};

/** One picture that can be pinched or double-tapped to zoom, and dragged once zoomed. */
function ZoomableImage({ uri, width, height, active, onZoomChange }: ZoomableImageProps) {
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const [zoomed, setZoomed] = useState(false);

  // swiped away: back to the whole picture
  useEffect(() => {
    if (active) return;
    scale.set(1);
    x.set(0);
    y.set(0);
  }, [active, scale, x, y]);

  function report(isZoomed: boolean) {
    setZoomed(isZoomed);
    onZoomChange(isZoomed);
  }

  /** How far the zoomed picture may move before its edge leaves the screen. */
  const bound = (s: number, size: number) => {
    'worklet';
    return (size * (s - 1)) / 2;
  };
  const clamp = (value: number, limit: number) => {
    'worklet';
    return Math.min(limit, Math.max(-limit, value));
  };

  const pinch = Gesture.Pinch()
    .onStart(() => {
      startScale.set(scale.get());
    })
    .onUpdate((e) => {
      scale.set(Math.min(MAX_ZOOM, Math.max(0.8, startScale.get() * e.scale)));
    })
    .onEnd(() => {
      if (scale.get() <= 1.02) {
        scale.set(withTiming(1));
        x.set(withTiming(0));
        y.set(withTiming(0));
        scheduleOnRN(report, false);
      } else {
        x.set(withTiming(clamp(x.get(), bound(scale.get(), width))));
        y.set(withTiming(clamp(y.get(), bound(scale.get(), height))));
        scheduleOnRN(report, true);
      }
    });

  // only while zoomed: otherwise a drag is a swipe to the next picture
  const pan = Gesture.Pan()
    .enabled(zoomed)
    .averageTouches(true)
    .onStart(() => {
      startX.set(x.get());
      startY.set(y.get());
    })
    .onUpdate((e) => {
      x.set(clamp(startX.get() + e.translationX, bound(scale.get(), width)));
      y.set(clamp(startY.get() + e.translationY, bound(scale.get(), height)));
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e) => {
      if (scale.get() > 1) {
        scale.set(withTiming(1));
        x.set(withTiming(0));
        y.set(withTiming(0));
        scheduleOnRN(report, false);
      } else {
        // zoom in on the spot that was tapped
        const s = DOUBLE_TAP_ZOOM;
        scale.set(withTiming(s));
        x.set(withTiming(clamp((width / 2 - e.x) * (s - 1), bound(s, width))));
        y.set(withTiming(clamp((height / 2 - e.y) * (s - 1), bound(s, height))));
        scheduleOnRN(report, true);
      }
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  return (
    <GestureDetector gesture={Gesture.Race(doubleTap, Gesture.Simultaneous(pinch, pan))}>
      <View style={[styles.page, { width, height }]} collapsable={false}>
        <Animated.View style={[{ width, height }, style]}>
          <Image
            source={{ uri }}
            style={styles.fill}
            contentFit="contain"
            transition={150}
            cachePolicy="memory-disk"
            accessibilityLabel="Product picture"
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed, hovered }) => [styles.round, (pressed || hovered) && styles.roundActive]}>
      <Icon name={icon} color="#FFFFFF" size={18} weight="semibold" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  light: {
    color: '#FFFFFF',
  },
  topBar: {
    height: TOP_BAR,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  topSide: {
    width: 72,
  },
  topRight: {
    alignItems: 'flex-end',
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  counter: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  page: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  arrow: {
    position: 'absolute',
  },
  arrowLeft: {
    left: Spacing.three,
  },
  arrowRight: {
    right: Spacing.three,
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  roundActive: {
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  strip: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    flexGrow: 1,
    justifyContent: 'center',
  },
  stripThumb: {
    width: STRIP_THUMB,
    height: STRIP_THUMB,
    borderRadius: Radius.sm,
    borderWidth: 2,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
});
