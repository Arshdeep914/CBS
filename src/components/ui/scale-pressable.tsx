import { useState } from 'react';
import { Pressable, type GestureResponderEvent, type MouseEvent, type PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type ScalePressableProps = PressableProps & {
  /** How far it shrinks while held (1 = not at all). */
  scaleTo?: number;
};

/**
 * A Pressable that shrinks a touch while pressed and springs back on release,
 * so taps feel physical. Drop-in for Pressable: style and children may still be
 * functions of `{ pressed, hovered }`. Runs on the UI thread, and Reanimated
 * skips the motion when the phone's "Reduce motion" setting is on.
 *
 * Its own `transform` replaces any transform in `style`, so don't use it on
 * views that are rotated or skewed.
 */
export function ScalePressable({
  scaleTo = 0.97,
  style,
  children,
  disabled,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  ...rest
}: ScalePressableProps) {
  const scale = useSharedValue(1);
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const state = { pressed, hovered };
  const resolvedStyle = typeof style === 'function' ? style(state) : style;

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(event: GestureResponderEvent) => {
        setPressed(true);
        scale.set(withTiming(scaleTo, { duration: 90 }));
        onPressIn?.(event);
      }}
      onPressOut={(event: GestureResponderEvent) => {
        setPressed(false);
        scale.set(withSpring(1, { damping: 15, stiffness: 320, mass: 0.6 }));
        onPressOut?.(event);
      }}
      onHoverIn={(event: MouseEvent) => {
        setHovered(true);
        onHoverIn?.(event);
      }}
      onHoverOut={(event: MouseEvent) => {
        setHovered(false);
        onHoverOut?.(event);
      }}
      style={[resolvedStyle, animatedStyle]}>
      {typeof children === 'function' ? children(state) : children}
    </AnimatedPressable>
  );
}
