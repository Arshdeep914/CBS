import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { Luxe } from '@/components/auth/luxe';
import { useFocusOnMount } from '@/components/auth/use-focus-on-mount';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type OtpInputProps = {
  value: string;
  onChange: (code: string) => void;
  onSubmit?: () => void;
  length?: number;
  /** Red boxes. */
  invalid?: boolean;
  /** Bump to shake the boxes (e.g. after a wrong code). */
  shakeKey?: number;
};

/**
 * One box per digit, each showing a faint "0" until it's filled. A single
 * invisible TextInput sits on top and takes the typing, paste and SMS /
 * one-time-code autofill; the boxes only show it.
 */
export function OtpInput({ value, onChange, onSubmit, length = 6, invalid, shakeKey = 0 }: OtpInputProps) {
  const theme = useTheme();
  const ref = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, length - 1);

  useFocusOnMount(ref);

  const shake = useSharedValue(0);
  useEffect(() => {
    if (!shakeKey) return;
    shake.set(
      withSequence(
        withTiming(-10, { duration: 45 }),
        withTiming(10, { duration: 70 }),
        withTiming(-7, { duration: 60 }),
        withTiming(7, { duration: 60 }),
        withTiming(0, { duration: 45 }),
      ),
    );
  }, [shakeKey, shake]);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));

  return (
    <Animated.View style={shakeStyle}>
      <Pressable onPress={() => ref.current?.focus()} style={styles.row} accessible={false}>
        {Array.from({ length }, (_, i) => {
          const digit = value[i] ?? '';
          const isActive = focused && i === active;
          const borderColor = invalid
            ? theme.danger
            : isActive
              ? theme.primary
              : digit
                ? Luxe.brass
                : theme.border;
          return (
            <View
              key={i}
              style={[
                styles.box,
                {
                  borderColor,
                  backgroundColor: isActive || digit ? theme.surface : Luxe.ivory,
                  boxShadow: isActive ? Luxe.focusShadow(theme.primarySoft) : Luxe.restShadow,
                },
              ]}>
              {digit ? (
                <Text style={[styles.digit, { color: invalid ? theme.danger : theme.text }]}>{digit}</Text>
              ) : isActive ? (
                <Caret color={theme.primary} />
              ) : (
                <Text style={[styles.digit, styles.placeholder, { color: theme.textMuted }]}>0</Text>
              )}
            </View>
          );
        })}
        <TextInput
          ref={ref}
          value={value}
          onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, length))}
          maxLength={length}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          autoFocus
          caretHidden
          returnKeyType="go"
          onSubmitEditing={onSubmit}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={`${length}-digit OTP`}
          style={styles.hiddenInput}
        />
      </Pressable>
    </Animated.View>
  );
}

function Caret({ color }: { color: string }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(withRepeat(withSequence(withTiming(0, { duration: 450 }), withTiming(1, { duration: 450 })), -1));
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[styles.caret, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.two + 2,
  },
  box: {
    flex: 1,
    maxWidth: 52,
    height: 58,
    borderWidth: 1.5,
    borderRadius: Luxe.fieldRadius - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: {
    fontSize: 24,
    fontWeight: '700',
  },
  placeholder: {
    fontWeight: '500',
    opacity: 0.35,
  },
  caret: {
    width: 2,
    height: 26,
    borderRadius: 1,
  },
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0,
    color: 'transparent',
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
});
