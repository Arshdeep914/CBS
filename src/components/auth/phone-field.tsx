import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Luxe } from '@/components/auth/luxe';
import { TypedPlaceholder } from '@/components/auth/typed-placeholder';
import { useFocusOnMount } from '@/components/auth/use-focus-on-mount';
import { Icon, Icons } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** "9876543210" → "98765 43210" (how Indian numbers are usually written). */
export function formatMobile(digits: string) {
  return digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
}

/** The placeholder types these out in turn, then rests on the first. */
const HINTS = ['Enter mobile number', 'e.g. 98765 43210'] as const;

type PhoneFieldProps = {
  /** Digits only, at most 10. */
  value: string;
  onChangeText: (raw: string) => void;
  onSubmitEditing: () => void;
  /** A complete, valid number: shows a green tick. */
  valid: boolean;
  invalid?: boolean;
  /** Focus (and open the keyboard) straight away. */
  autoFocus?: boolean;
};

/**
 * Mobile number input: India flag and +91 (the sign-in API accepts Indian
 * numbers only), the number grouped as 5 + 5 digits, and a clear button.
 */
export function PhoneField({ value, onChangeText, onSubmitEditing, valid, invalid, autoFocus = true }: PhoneFieldProps) {
  const theme = useTheme();
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  // once the customer has tapped into the field, the typing hint has done its job
  const [engaged, setEngaged] = useState(autoFocus);
  const borderColor = invalid ? theme.danger : focused ? theme.primary : theme.border;

  useFocusOnMount(inputRef, autoFocus);

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Icon name={Icons.contactPhone} color={theme.primary} size={16} />
        <AppText color="textSecondary" style={Luxe.label}>
          Mobile Number
        </AppText>
      </View>

      <View
        style={[
          styles.field,
          {
            borderColor,
            backgroundColor: focused ? theme.surface : Luxe.ivory,
            boxShadow: focused ? Luxe.focusShadow(theme.primarySoft) : Luxe.restShadow,
          },
        ]}>
        <View style={styles.country} accessible accessibilityLabel="Country code: India, plus 91">
          <IndiaFlag />
          <AppText variant="subheading">+91</AppText>
        </View>
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <View style={styles.inputWrap}>
          {!value && (
            <TypedPlaceholder phrases={HINTS} active={!engaged} color={theme.textMuted} style={styles.placeholder} />
          )}
          <TextInput
            ref={inputRef}
            value={formatMobile(value)}
            onChangeText={onChangeText}
            selectionColor={theme.primary}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            autoFocus={autoFocus}
            maxLength={16}
            returnKeyType="go"
            onSubmitEditing={onSubmitEditing}
            onFocus={() => {
              setFocused(true);
              setEngaged(true);
            }}
            onBlur={() => setFocused(false)}
            accessibilityLabel="Mobile number"
            accessibilityHint="Enter your 10-digit mobile number"
            style={[styles.input, { color: theme.text }]}
          />
        </View>
        {valid ? (
          <Icon name={Icons.checkCircle} color={theme.success} size={20} />
        ) : value.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear mobile number"
            hitSlop={12}
            onPress={() => onChangeText('')}
            style={[styles.clear, { backgroundColor: theme.surfaceMuted }]}>
            <Icon name={Icons.close} color={theme.textSecondary} size={12} weight="bold" />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** Drawn rather than an emoji: Windows shows the flag emoji as the letters "IN". */
function IndiaFlag() {
  return (
    <View style={styles.flag}>
      <View style={[styles.stripe, { backgroundColor: '#FF9933' }]} />
      <View style={[styles.stripe, { backgroundColor: '#FFFFFF' }]}>
        <View style={styles.chakra} />
      </View>
      <View style={[styles.stripe, { backgroundColor: '#138808' }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.two,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
  },
  field: {
    height: Luxe.fieldHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    paddingHorizontal: Spacing.three,
    borderWidth: 1.5,
    borderRadius: Luxe.fieldRadius,
  },
  country: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  divider: {
    width: 1,
    height: 24,
  },
  inputWrap: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
  },
  input: {
    height: '100%',
    paddingHorizontal: 0,
    paddingVertical: 0,
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.6,
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  placeholder: {
    fontSize: 17,
    fontWeight: '400',
  },
  clear: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flag: {
    width: 22,
    height: 15,
    borderRadius: 3,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0, 0, 0, 0.18)',
  },
  stripe: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chakra: {
    width: 4,
    height: 4,
    borderRadius: 2,
    borderWidth: 0.8,
    borderColor: '#000080',
  },
});
