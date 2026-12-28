import { create, isAxiosError } from 'axios';
import { Platform } from 'react-native';

import { ENDPOINTS } from '@/api/endpoints';
import { attachApiLogger } from '@/api/logger';
import { MESSAGE_CODE, type ApiEnvelope, type ApiLogin } from '@/api/types';
import { Env } from '@/config/env';
import { getSession, replaceTokens, syncSessionFromStorage, type Session } from '@/lib/session-storage';

/**
 * Keeping a customer signed in (Customer-OTP-Sign-In-and-Refresh-Token.pdf).
 *
 * The sign-in token lasts 10 minutes. The refresh token that comes with it
 * lasts 7 days and buys a new set of tokens, once: the server deletes it as it
 * is used, so there must never be two refreshes with the same one.
 *
 * These calls use their own client: they must not pass through the API
 * client's interceptors, which are what call them.
 */

const originHeader: Record<string, string> = Env.apiOrigin && Platform.OS !== 'web' ? { Origin: Env.apiOrigin } : {};

/* ------------------------------------------------------------------ */
/*  CSRF token                                                         */
/* ------------------------------------------------------------------ */

// The CSRF handshake goes through its own instance so it skips the API client's interceptors.
const csrfClient = create({ timeout: 10_000, withCredentials: true });
attachApiLogger(csrfClient);

let csrfRequest: Promise<string> | null = null;

/*
 * Writes carry a CSRF token from `verify-cs`. It's a one-time token ("ott"),
 * so each burst of writes fetches a fresh one; simultaneous writes share a
 * single in-flight fetch instead of each firing their own.
 */
export function getCsrfToken() {
  if (!csrfRequest) {
    csrfRequest = csrfClient
      .get<{ ott?: string }>(`${Env.apiUrl}/${ENDPOINTS.CUSTOMER.VERIFY_CSRF}`, { headers: originHeader })
      .then((res) => res.data?.ott ?? '')
      .finally(() => {
        // let a burst of writes reuse the token, then refetch
        setTimeout(() => {
          csrfRequest = null;
        }, 100);
      });
  }
  return csrfRequest;
}

export function forgetCsrfToken() {
  csrfRequest = null;
}

/* ------------------------------------------------------------------ */
/*  renewing                                                           */
/* ------------------------------------------------------------------ */

// Deliberately without the API logger: a refresh token must never be printed.
const authClient = create({
  baseURL: `${Env.apiUrl}/`,
  timeout: 15_000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

async function authHeaders(tokens: Pick<Session, 'jwt' | 'pksoftToken'>) {
  // the backend currently accepts writes without a CSRF token, so a failed handshake isn't fatal
  const csrf = await getCsrfToken().catch(() => '');
  return {
    ...originHeader,
    Authorization: `Bearer ${tokens.jwt}`,
    'X-AUTH': tokens.pksoftToken,
    ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}),
  };
}

export type Renewal =
  | { status: 'renewed' }
  /** The server said no: the customer has to sign in again. */
  | { status: 'refused'; message?: string }
  /** No answer (offline, server down): nothing is known, so the customer stays signed in. */
  | { status: 'unavailable' };

/** Renew this long before the token runs out, so it doesn't expire on the way. */
const RENEW_EARLY_MS = 60_000;
/** After no answer, requests stop waiting for a renewal for this long. */
const RETRY_AFTER_MS = 30_000;
let noAnswerAt = 0;

export function needsRenewal(session: Session) {
  if (!session.refreshToken || !session.expiresAt) return false;
  return Date.now() > session.expiresAt - RENEW_EARLY_MS && Date.now() - noAnswerAt > RETRY_AFTER_MS;
}

let renewal: Promise<Renewal> | null = null;

/** Gets new tokens. Everyone who asks while it's running shares the one call. Never throws. */
export function renewSession(): Promise<Renewal> {
  renewal ??= oneTabAtATime(renew)
    .catch((): Renewal => ({ status: 'unavailable' }))
    .then((result) => {
      noAnswerAt = result.status === 'unavailable' ? Date.now() : 0;
      return result;
    })
    .finally(() => {
      renewal = null;
    });
  return renewal;
}

/** Website only: tabs share one session, so they take turns (and see each other's new tokens). */
function oneTabAtATime<T>(task: () => Promise<T>): Promise<T> {
  const locks = Platform.OS === 'web' ? globalThis.navigator?.locks : undefined;
  return locks ? (locks.request('cbs.session', task) as Promise<T>) : task();
}

async function renew(): Promise<Renewal> {
  // another tab may have renewed while this one waited for its turn
  if (Platform.OS === 'web' && (await syncSessionFromStorage())) return { status: 'renewed' };

  const session = getSession();
  if (!session?.refreshToken) return { status: 'refused' };

  let answer: ApiEnvelope<ApiLogin | null>;
  try {
    const response = await authClient.post<ApiEnvelope<ApiLogin | null>>(
      ENDPOINTS.AUTH.REFRESH_TOKEN,
      { token: session.refreshToken },
      { headers: await authHeaders(session) },
    );
    answer = response.data;
  } catch (err) {
    const status = isAxiosError(err) ? err.response?.status : undefined;
    return { status: status === 401 ? 'refused' : 'unavailable' };
  }
  // not the API's own answer (a Wi-Fi sign-in page, say)
  if (typeof answer?.messageCode !== 'number') return { status: 'unavailable' };

  const { token, pksoft_token: pksoftToken, refreshToken } = answer.data ?? {};
  if (answer.messageCode !== MESSAGE_CODE.SUCCESS || !token || !pksoftToken) {
    // an inactive account is worth explaining; "invalid or expired refresh token" means nothing to a shopper
    return { status: 'refused', message: answer.messageCode === MESSAGE_CODE.ACCOUNT_INACTIVE ? answer.message : undefined };
  }

  // signed out while this was on its way: don't bring the session back, end it on the server too
  if (getSession() !== session) {
    void endServerSession({ jwt: token, pksoftToken });
    return { status: 'unavailable' };
  }
  await replaceTokens({ jwt: token, pksoftToken, refreshToken });
  return { status: 'renewed' };
}

/** Sign-out: the server forgets the session and its refresh token. Best effort, never throws. */
export async function endServerSession(tokens: Pick<Session, 'jwt' | 'pksoftToken'>) {
  try {
    await authClient.post(ENDPOINTS.AUTH.LOGOUT, undefined, { headers: await authHeaders(tokens) });
  } catch {
    // offline: the refresh token was only on this phone, which has just forgotten it
  }
}
