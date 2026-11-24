import { useSyncExternalStore } from 'react';

import { getSession } from '@/lib/session-storage';

/**
 * Sign-in on demand, for the website (where browsing doesn't need an account):
 * actions that do — adding to cart, the wishlist, checkout, orders — call
 * `requireSignIn(...)`. Signed in, the action runs straight away; otherwise
 * the sign-in pop-up (AuthModal) opens and the action runs right after the
 * customer signs in, so they carry on where they were.
 *
 * The phone app is sign-in-first, so there the action always just runs.
 */
export type AuthMode = 'signin' | 'register';

type GateState = { open: boolean; mode: AuthMode; reason: string | null };

let state: GateState = { open: false, mode: 'signin', reason: null };
let pending: (() => void) | null = null;
const listeners = new Set<() => void>();

function setState(next: GateState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const authGate = {
  /** Opens the pop-up. `then` runs once the customer has signed in. */
  open({ mode = 'signin', reason = null, then }: { mode?: AuthMode; reason?: string | null; then?: () => void } = {}) {
    pending = then ?? null;
    setState({ open: true, mode, reason });
  },

  /** Closed without signing in: the pending action is dropped. */
  close() {
    pending = null;
    setState({ ...state, open: false });
  },

  /** Signed in: close and continue with what the customer was doing. */
  completed() {
    const next = pending;
    pending = null;
    setState({ ...state, open: false });
    // after the pop-up's close has rendered, so navigation lands cleanly
    if (next) setTimeout(next, 0);
  },
};

export function useAuthGate() {
  return useSyncExternalStore(subscribe, () => state);
}

export const isSignedIn = () => getSession() !== null;

/**
 * Runs `action` now if signed in; otherwise asks the customer to sign in first.
 * `reason` is shown in the pop-up, e.g. "Sign in to add items to your cart".
 */
export function requireSignIn(reason: string, action: () => void) {
  if (isSignedIn()) {
    action();
    return true;
  }
  authGate.open({ reason, then: action });
  return false;
}
