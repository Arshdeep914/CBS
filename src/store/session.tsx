import * as SplashScreen from 'expo-splash-screen';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { onSessionExpired } from '@/api/client';
import { toast } from '@/components/ui/toast';
import { pushActions } from '@/lib/push-token';
import { clearSession, getSession, loadSession, saveSession } from '@/lib/session-storage';
import { shop } from '@/services';
import type { SignInResult, UserProfile } from '@/services/types';
import { addressActions } from '@/store/addresses';
import { cartActions } from '@/store/cart';
import { countsActions } from '@/store/counts';
import { clearOrderCache } from '@/store/orders';
import { wishlistActions } from '@/store/wishlist';

SplashScreen.preventAutoHideAsync().catch(() => {});

export type SessionStatus = 'loading' | 'signed-out' | 'signed-in';

type SessionContextValue = {
  status: SessionStatus;
  user: UserProfile | null;
  /** Stores the session returned by OTP verification and loads the account. */
  signIn: (result: SignInResult) => Promise<void>;
  signOut: () => Promise<void>;
};

/**
 * The signed-in user's server-side state, fetched in the background, plus this
 * phone's push token. The permission prompt is shown on a fresh sign-in only,
 * not on every launch.
 */
function loadAccountData({ freshSignIn }: { freshSignIn: boolean }) {
  cartActions.refresh().catch(() => {});
  wishlistActions.refresh().catch(() => {});
  countsActions.refresh().catch(() => {});
  void pushActions.register({ prompt: freshSignIn });
}

const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Restores the saved session at launch (the splash screen stays up meanwhile —
 * see RootNavigator in app/_layout.tsx),
 * and owns sign-in / sign-out. The cart and wishlist follow the session: they
 * load on sign-in and are wiped on sign-out.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadSession().then((session) => {
      if (cancelled) return;
      setUser(session?.user ?? null);
      setStatus(session ? 'signed-in' : 'signed-out');
      if (session) loadAccountData({ freshSignIn: false });
      // the root layout hides the splash once the app configuration is ready too
    });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Forgets the customer on this phone. */
  async function clearAccount() {
    // while the session (JWT) is still valid: stop notifications to this phone
    await pushActions.unregister();
    await clearSession();
    cartActions.reset();
    wishlistActions.reset();
    countsActions.reset();
    addressActions.reset();
    clearOrderCache();
    setUser(null);
    setStatus('signed-out');
  }

  async function signOut() {
    const session = getSession();
    await clearAccount();
    // in the background: signing out shouldn't wait for the network
    if (session) void shop.auth.signOut(session);
  }

  // the backend refused our token and wouldn't renew it
  useEffect(
    () =>
      onSessionExpired((message) => {
        toast.show(message || 'Your session has expired. Please sign in again.', 'error');
        void clearAccount();
      }),
    [],
  );

  async function signIn(result: SignInResult) {
    await saveSession({ jwt: result.jwt, pksoftToken: result.pksoftToken, refreshToken: result.refreshToken, user: result.user });
    setUser(result.user);
    setStatus('signed-in');
    loadAccountData({ freshSignIn: true });
  }

  return <SessionContext value={{ status, user, signIn, signOut }}>{children}</SessionContext>;
}

export function useSession() {
  const context = use(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider');
  return context;
}
