import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Whether this phone has been through the welcome slides. They show once, on
 * the first launch, before sign-in; the website never shows them.
 */
type State = { ready: boolean; seen: boolean };

const KEY = 'cbs.onboarding-seen';
const IS_WEB = Platform.OS === 'web';

let state: State = { ready: IS_WEB, seen: IS_WEB };
const listeners = new Set<() => void>();

function setState(next: State) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useOnboarding() {
  return useSyncExternalStore(subscribe, () => state);
}

/** Reads the saved flag once at startup (the splash screen waits for it). */
export async function loadOnboarding() {
  if (IS_WEB) return;
  try {
    setState({ ready: true, seen: (await SecureStore.getItemAsync(KEY)) === '1' });
  } catch {
    setState({ ready: true, seen: false });
  }
}

/** Done with the slides (finished or skipped): the navigator moves on to sign-in. */
export function finishOnboarding() {
  setState({ ready: true, seen: true });
  if (!IS_WEB) SecureStore.setItemAsync(KEY, '1').catch(() => {});
}
