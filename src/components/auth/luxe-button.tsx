import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { gradient, Luxe } from '@/components/auth/luxe';
import { Icon, Icons } from '@/components/ui/icon';
import { ScalePressable } from '@/components/ui/scale-pressable';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type LuxeButtonProps = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
};

const SHEEN_WIDTH = 70;

/**
 * The sign-in flow's main button: satin crimson with a lit top edge and a
 * soft glow, a spaced-out capital label and an arrow. When it turns ready
 * (e.g. the 10th digit is typed) a single streak of light glides across it,
 * like light on polished steel. Disabled, it's a quiet warm grey.
 */
export function LuxeButton({ title, onPress, loading = false, disabled = false }: LuxeButtonProps) {
  const theme = useTheme();
  const ready = !disabled && !loading;
  const [width, setWidth] = useState(0);

  const sheen = useSharedValue(-1);
  useEffect(() => {
    if (!ready || !width) return;
    sheen.set(-1);
    sheen.set(withDelay(120, withTiming(1, { duration: 950, easing: Easing.inOut(Easing.cubic) })));
  }, [ready, width, sheen]);
  const sheenStyle = useAnimatedStyle(() => ({
    // -1 = parked off the left edge, 1 = gone off the right edge
    transform: [{ translateX: ((sheen.get() + 1) / 2) * (width + SHEEN_WIDTH * 2) - SHEEN_WIDTH * 1.5 }, { skewX: '-20deg' }],
  }));

  const foreground = disabled ? theme.textMuted : theme.onPrimary;

  return (
    <ScalePressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !ready, busy: loading }}
      disabled={!ready}
      onPress={onPress}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
      style={({ pressed }) => [
        // The border width must stay the same in every state: on Android, a border
        // that comes and goes leaves its width undefined (NaN), and React Native's
        // gradient code then hands Android an invalid gradient, which crashes the app.
        styles.base,
        disabled
          ? { backgroundColor: theme.surfaceMuted, borderColor: theme.border }
          : [
              { backgroundColor: theme.primary, borderColor: 'transparent', boxShadow: Luxe.buttonShadow },
              gradient(pressed ? Luxe.buttonGradientPressed : Luxe.buttonGradient),
            ],
      ]}>
      {!disabled && <Animated.View style={[styles.sheen, gradient(Luxe.sheenGradient), sheenStyle]} />}
      {loading ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <View style={styles.content}>
          <Text style={[styles.label, { color: foreground }]} numberOfLines={1}>
            {title.toUpperCase()}
          </Text>
          {!disabled && (
            <View style={styles.arrow}>
              <Icon name={Icons.arrowForward} color={theme.onPrimary} size={15} weight="bold" />
            </View>
          )}
        </View>
      )}
    </ScalePressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 56,
    borderRadius: Luxe.fieldRadius,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  sheen: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    left: 0,
    width: SHEEN_WIDTH,
    pointerEvents: 'none',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
  },
  label: {
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
  arrow: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
});
