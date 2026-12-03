import { useState, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Luxe } from '@/components/auth/luxe';
import { Icon, Icons, type IconName } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type TextFieldProps = TextInputProps & {
  label: string;
  /** Drawn inside the field, before the text. */
  icon?: IconName;
  /** Drawn beside the label above the field. */
  labelIcon?: IconName;
  error?: string;
  ref?: Ref<TextInput>;
  /** Shown inside the field before the text, e.g. a country code. */
  prefix?: ReactNode;
  /** The sign-in flow's finer look: spaced capital label, ivory fill, soft shadows. */
  luxe?: boolean;
};

export function TextField({
  label,
  icon,
  labelIcon,
  error,
  secureTextEntry,
  onFocus,
  onBlur,
  style,
  prefix,
  luxe = false,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  const borderColor = error ? theme.danger : focused ? theme.primary : theme.border;
  const iconColor = error ? theme.danger : focused ? theme.primary : theme.textMuted;

  return (
    <View style={styles.wrapper}>
      <View style={styles.labelRow}>
        {labelIcon && <Icon name={labelIcon} color={error ? theme.danger : theme.primary} size={luxe ? 16 : 18} />}
        <Text style={luxe ? [Luxe.label, { color: theme.textSecondary }] : [styles.label, { color: theme.text }]}>
          {label}
        </Text>
      </View>

      <View
        style={[
          styles.field,
          { backgroundColor: theme.surface, borderColor },
          luxe
            ? [
                styles.fieldLuxe,
                {
                  backgroundColor: focused ? theme.surface : Luxe.ivory,
                  boxShadow: focused ? Luxe.focusShadow(theme.primarySoft) : Luxe.restShadow,
                },
              ]
            : focused && styles.fieldFocused,
        ]}>
        {icon && <Icon name={icon} color={iconColor} size={18} />}
        {prefix}
        <TextInput
          {...rest}
          accessibilityLabel={label}
          secureTextEntry={secureTextEntry && hidden}
          placeholderTextColor={theme.textMuted}
          selectionColor={theme.primary}
          style={[styles.input, { color: theme.text }, style]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={12}
            onPress={() => setHidden((value) => !value)}>
            <Icon name={hidden ? Icons.eye : Icons.eyeOff} color={theme.textSecondary} size={18} />
          </Pressable>
        )}
      </View>

      {error && (
        <View style={styles.errorRow}>
          <Icon name={Icons.alert} color={theme.danger} size={14} />
          <Text style={[styles.error, { color: theme.danger }]}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.two,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  field: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  fieldLuxe: {
    height: Luxe.fieldHeight,
    borderRadius: Luxe.fieldRadius,
  },
  fieldFocused: {
    borderWidth: 2,
    paddingHorizontal: Spacing.three - 0.5,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    // The field draws its own focus border; hide the browser outline on web.
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
  },
  error: {
    fontSize: 13,
    fontWeight: '500',
  },
});
