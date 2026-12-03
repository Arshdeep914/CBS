import { useEffect, useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/text';

type TypewriterTextProps = {
  text: string;
  variant?: ComponentProps<typeof AppText>['variant'];
  color?: ComponentProps<typeof AppText>['color'];
  /** Colour of the blinking cursor while it types. */
  caretColor: string;
  /** Height of the cursor (about the font size). */
  caretHeight?: number;
  /** Milliseconds per letter. */
  speed?: number;
  /** Wait before the first letter. */
  delay?: number;
};

/**
 * Text that writes itself letter by letter once, when it first appears, with a
 * blinking cursor that goes away when it's done. The full text is laid out
 * invisibly underneath, so nothing around it shifts while it types; screen
 * readers get the whole text at once. It's one small Text updating on a timer,
 * and it is shown complete straight away when "Reduce motion" is on.
 */
export function TypewriterText({
  text,
  variant,
  color,
  caretColor,
  caretHeight = 18,
  speed = 70,
  delay = 250,
}: TypewriterTextProps) {
  const reduceMotion = useReducedMotion();
  const [count, setCount] = useState(0);
  const shown = reduceMotion ? text.length : count;
  const typing = shown < text.length;

  useEffect(() => {
    if (reduceMotion) return;
    let n = 0;
    let timer = setTimeout(function tick() {
      n += 1;
      setCount(n);
      if (n < text.length) timer = setTimeout(tick, speed);
    }, delay);
    return () => clearTimeout(timer);
  }, [text, speed, delay, reduceMotion]);

  return (
    <View accessible accessibilityRole="header" accessibilityLabel={text} style={styles.wrap}>
      {/* reserves the finished size */}
      <AppText variant={variant} numberOfLines={1} style={styles.ghost} aria-hidden>
        {text}
      </AppText>
      <View style={styles.typed}>
        <AppText variant={variant} color={color} numberOfLines={1}>
          {text.slice(0, shown)}
        </AppText>
        {typing && <Caret color={caretColor} height={caretHeight} />}
      </View>
    </View>
  );
}

function Caret({ color, height }: { color: string; height: number }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(withRepeat(withSequence(withTiming(0.2, { duration: 380 }), withTiming(1, { duration: 380 })), -1));
  }, [opacity]);
  const blink = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[styles.caret, { backgroundColor: color, height }, blink]} />;
}

const styles = StyleSheet.create({
  wrap: {
    flexShrink: 1,
  },
  ghost: {
    opacity: 0,
  },
  typed: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
  },
  caret: {
    width: 2,
    marginLeft: 2,
    borderRadius: 1,
  },
});
