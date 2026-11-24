import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { AppText } from '@/components/ui/text';
import { MaxFormWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { authGate } from '@/store/auth-gate';
import { useSession } from '@/store/session';

type Options = {
  /** Screen title in the header. */
  title: string;
  icon: IconName;
  heading: string;
  message: string;
  /** Tab screens have no back button. */
  showBack?: boolean;
};

/** What an account-only screen shows on the website to someone who isn't signed in. */
export function SignInRequired({ title, icon, heading, message, showBack = true }: Options) {
  const theme = useTheme();
  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScreenHeader title={title} showBack={showBack} />
      <View style={styles.center}>
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.icon, { backgroundColor: theme.primarySoft }]}>
            <Icon name={icon} color={theme.primary} size={30} />
          </View>
          <AppText variant="title" style={styles.text}>
            {heading}
          </AppText>
          <AppText color="textSecondary" style={styles.text}>
            {message}
          </AppText>
          <View style={styles.buttons}>
            <Button title="Sign in" onPress={() => authGate.open({ reason: message })} />
            <Button title="Create an account" variant="secondary" onPress={() => authGate.open({ mode: 'register' })} />
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * Wraps an account-only screen: signed in, the screen renders as usual (always
 * the case in the phone app, which is sign-in-first); signed out on the
 * website, a sign-in prompt shows instead — the screen and its data loading
 * never run without an account.
 */
export function withSignIn<P extends object>(Screen: ComponentType<P>, options: Options) {
  function SignedInOnly(props: P) {
    const { status } = useSession();
    if (status !== 'signed-in') return <SignInRequired {...options} />;
    return <Screen {...props} />;
  }
  SignedInOnly.displayName = `withSignIn(${Screen.displayName ?? Screen.name ?? 'Screen'})`;
  return SignedInOnly;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: {
    width: '100%',
    maxWidth: MaxFormWidth,
    alignItems: 'center',
    gap: Spacing.three - 4,
    padding: Spacing.five,
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  text: {
    textAlign: 'center',
  },
  buttons: {
    alignSelf: 'stretch',
    gap: Spacing.three - 4,
    marginTop: Spacing.three,
  },
});
