import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * The signed-in session, kept in the device keychain / keystore via
 * expo-secure-store and mirrored in memory so the API client can read it
 * synchronously on every request.
 */
export type StoredUser = {
  /** The backend's user code — the `uid` sent on cart, order and address calls. */
  code: string;
  name: string;
  /** Email on file; empty for mobile-only accounts. */
  email: string;
  /** 10-digit mobile number. */
  mobile?: string;
};

export type Session = {
  jwt: string;
  pksoftToken: string;
  /** Buys the next set of tokens; absent for sessions from before the app kept it. */
  refreshToken?: string;
  /** When `jwt` runs out, by this phone's clock. */
  expiresAt?: number;
  user: StoredUser;
};

const KEY = 'cbs.session';

let current: Session | null = null;

// expo-secure-store has no web implementation; fall back to localStorage there
// so the web preview still works.
const storage = {
  get: () =>
    Platform.OS === 'web'
      ? Promise.resolve(globalThis.localStorage?.getItem(KEY) ?? null)
      : SecureStore.getItemAsync(KEY),
  set: (value: string) =>
    Platform.OS === 'web'
      ? Promise.resolve(globalThis.localStorage?.setItem(KEY, value))
      : SecureStore.setItemAsync(KEY, value),
  remove: () =>
    Platform.OS === 'web'
      ? Promise.resolve(globalThis.localStorage?.removeItem(KEY))
      : SecureStore.deleteItemAsync(KEY),
};

type TokenTimes = { iat?: number; nbf?: number; exp?: number };

function readTimes(jwt: string): TokenTimes {
  try {
    return JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as TokenTimes;
  } catch {
    return {};
  }
}

/**
 * When a token received just now runs out. Counted from now by the token's
 * length, not taken from its own expiry time: phone clocks are often wrong.
 */
function expiryOf(jwt: string) {
  const { iat, nbf, exp } = readTimes(jwt);
  const start = iat ?? nbf;
  return start && exp && exp > start ? Date.now() + (exp - start) * 1000 : undefined;
}

/**
 * Development only: prints when the sign-in token was issued and when it
 * expires (never the token itself), to tell a short token life on the server
 * from a problem in the app.
 */
function logTokenLife(session: Session | null) {
  if (!__DEV__ || !session) return;
  const { iat, nbf, exp } = readTimes(session.jwt);
  const start = iat ?? nbf;
  const time = (seconds?: number) => (seconds ? new Date(seconds * 1000).toLocaleString() : 'unknown');
  const life = start && exp ? `${Math.round((exp - start) / 60)} minutes` : 'unknown';
  console.log(
    `[session] sign-in token: issued ${time(start)}, expires ${time(exp)}, valid for ${life}, ` +
      `refresh token: ${session.refreshToken ? 'yes' : 'no'}`,
  );
}

/** Reads the saved session once at startup. */
export async function loadSession() {
  try {
    const raw = await storage.get();
    current = raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    current = null;
  }
  logTokenLife(current);
  return current;
}

export async function saveSession(session: Session) {
  current = { ...session, expiresAt: expiryOf(session.jwt) };
  logTokenLife(current);
  await storage.set(JSON.stringify(current));
}

/** After a refresh: all the tokens change together, the customer stays the same. */
export async function replaceTokens(tokens: Pick<Session, 'jwt' | 'pksoftToken' | 'refreshToken'>) {
  if (!current) return;
  try {
    await saveSession({ ...current, ...tokens });
  } catch {
    // still good for as long as the app stays open
  }
}

/**
 * Website only: takes over newer tokens another tab has saved. True when there
 * were some.
 */
export async function syncSessionFromStorage() {
  try {
    const raw = await storage.get();
    const saved = raw ? (JSON.parse(raw) as Session) : null;
    if (!saved || !current || saved.user.code !== current.user.code || saved.jwt === current.jwt) return false;
    current = saved;
    return true;
  } catch {
    return false;
  }
}

export async function clearSession() {
  current = null;
  await storage.remove();
}

/** The in-memory session, for synchronous reads in the API layer. */
export function getSession() {
  return current;
}

/** The current user's code, used as `uid` in request bodies. */
export function currentUid() {
  return current?.user.code ?? '';
}
