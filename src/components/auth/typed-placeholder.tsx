import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

/** Timings, in ms. Typing is a little slower than erasing, as a person would. */
const TYPE_MS = 65;
const ERASE_MS = 32;
const HOLD_MS = 1700;
const GAP_MS = 320;
const START_DELAY_MS = 450;

type TypedPlaceholderProps = {
  /** Shown in turn, letter by letter. The first one is where it comes to rest. */
  phrases: readonly string[];
  /** How many times to go through the phrases before resting on the first one. */
  rounds?: number;
  /** False stops the typing at once (e.g. the field gained focus) and shows phrases[0]. */
  active: boolean;
  color: string;
  style?: TextStyle;
};

/**
 * A placeholder that types itself out letter by letter, cycles through a few
 * hints, then rests on the first one — like a person filling in the field.
 * Drawn over an empty TextInput (touches pass through). It's one tiny Text
 * re-rendering on a timer, so it costs next to nothing, and it stops for good
 * after a couple of rounds, as soon as the field is focused, or straight away
 * when the phone's "reduce motion" setting is on.
 */
export function TypedPlaceholder({ phrases, rounds = 2, active, color, style }: TypedPlaceholderProps) {
  const reduceMotion = useReducedMotion();
  const animate = active && !reduceMotion;
  // only ever set from the timer; while not animating, the resting phrase is shown instead
  const [frame, setFrame] = useState({ text: '', typing: true });
  const text = animate ? frame.text : phrases[0];
  const typing = animate && frame.typing;

  useEffect(() => {
    if (!animate) return;

    // the whole performance as a list of steps: [text to show, then wait ms]
    const steps: [string, number][] = [];
    const typeOut = (p: string) => {
      for (let i = 1; i <= p.length; i++) steps.push([p.slice(0, i), TYPE_MS]);
    };
    const eraseOut = (p: string) => {
      for (let i = p.length - 1; i >= 0; i--) steps.push([p.slice(0, i), ERASE_MS]);
      steps.push(['', GAP_MS]);
    };
    for (let r = 0; r < rounds; r++) {
      for (const p of phrases) {
        typeOut(p);
        steps[steps.length - 1][1] = HOLD_MS;
        eraseOut(p);
      }
    }
    typeOut(phrases[0]);

    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      if (i >= steps.length) {
        setFrame((f) => ({ ...f, typing: false }));
        return;
      }
      const [value, wait] = steps[i++];
      setFrame({ text: value, typing: true });
      timer = setTimeout(next, wait);
    };
    timer = setTimeout(next, START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [animate, phrases, rounds]);

  return (
    <View style={styles.wrap} aria-hidden importantForAccessibility="no-hide-descendants">
      <Text style={[style, { color }]} numberOfLines={1}>
        {text}
      </Text>
      {typing && <Caret color={color} />}
    </View>
  );
}

/** A thin blinking bar after the typed text (grey, so it isn't mistaken for the real cursor). */
function Caret({ color }: { color: string }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(withRepeat(withSequence(withTiming(0.15, { duration: 420 }), withTiming(1, { duration: 420 })), -1));
  }, [opacity]);
  const blink = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[styles.caret, { backgroundColor: color }, blink]} />;
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'none',
    flexDirection: 'row',
    alignItems: 'center',
  },
  caret: {
    width: 1.5,
    height: 20,
    marginLeft: 2,
    borderRadius: 1,
  },
});
