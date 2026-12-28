import { create, isAxiosError, isCancel as isAxiosCancel, type AxiosError, type AxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';

import { ENDPOINTS } from '@/api/endpoints';
import { attachApiLogger } from '@/api/logger';
import { forgetCsrfToken, getCsrfToken, needsRenewal, renewSession, type Renewal } from '@/api/session';
import { MESSAGE_CODE, type ApiEnvelope } from '@/api/types';
import { Env } from '@/config/env';
import { getSession, type Session } from '@/lib/session-storage';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** The customer whose tokens the request carries. */
    sentAs?: string;
    /** Sent a second time, after its token was refused and renewed. */
    resent?: boolean;
  }
}

/* ------------------------------------------------------------------ */
/*  errors                                                             */
/* ------------------------------------------------------------------ */

export class ApiError extends Error {
  readonly messageCode: number;
  readonly status: number;
  /** The envelope's `data`, which some refusals use (e.g. a resend wait). */
  readonly data: unknown;

  constructor(message: string, messageCode = 0, status = 0, data: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.messageCode = messageCode;
    this.status = status;
    this.data = data;
  }
}

const SESSION_EXPIRED = 'Your session has expired. Please sign in again.';

/** A readable message for any error the API layer can throw. */
export function errorMessage(err: unknown, fallback = 'Something went wrong. Please try again.') {
  if (err instanceof ApiError) return err.message;
  if (isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (typeof data?.message === 'string' && data.message) return data.message;
    if (err.response?.status === 401) {
      // signed out there's no session to expire: the server refused the app itself
      return getSession() ? SESSION_EXPIRED : fallback;
    }
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return 'The server is taking too long to respond. Please try again.';
    }
    if (err.code === 'ERR_NETWORK') return 'Network error — please check your connection.';
    // any other HTTP failure: axios's own text ("Request failed with status code 400") means nothing to a shopper
    if (err.response) return fallback;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

/** True when a request was aborted on purpose (screen closed, query changed). */
export function isCancel(err: unknown) {
  return isAxiosCancel(err) || (err instanceof Error && err.name === 'AbortError');
}

/* ------------------------------------------------------------------ */
/*  session expiry                                                     */
/* ------------------------------------------------------------------ */

type ExpiryListener = (message?: string) => void;
const expiryListeners = new Set<ExpiryListener>();
let endedSession: Session | null = null;

/**
 * Called when a session can't go on: the backend refused its token and
 * wouldn't renew it. `message` is the server's reason, when it's worth showing.
 */
export function onSessionExpired(listener: ExpiryListener) {
  expiryListeners.add(listener);
  return () => {
    expiryListeners.delete(listener);
  };
}

/* ------------------------------------------------------------------ */
/*  instance                                                           */
/* ------------------------------------------------------------------ */

/**
 * For the few calls the backend is known to answer slowly (the Bag builds the
 * whole cart with live stock and prices, and has been seen taking 20 s+).
 * Everything else keeps the normal 20 s limit.
 */
export const SLOW_REQUEST_TIMEOUT = 60_000;

export const api = create({
  baseURL: `${Env.apiUrl}/`,
  timeout: 20_000,
  // lets the native cookie jar carry any cookies the backend sets
  withCredentials: true,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

// EXPO_PUBLIC_LOGS=true: print every request and response. Attached first so it
// sees the final headers (request interceptors run last-added-first).
attachApiLogger(api);

/**
 * The backend authorises every request by its `Origin` header and answers 401
 * to anything not on its allow-list. Browsers set Origin themselves; a native
 * app sends none, so it's added here on every call. The value comes from
 * EXPO_PUBLIC_API_ORIGIN (`http://localhost` = dev client).
 */
api.interceptors.request.use((config) => {
  // Browsers forbid scripts from setting Origin (they send the page's own), so
  // on web the page must itself be served from an allowed origin.
  if (Env.apiOrigin && Platform.OS !== 'web') config.headers.set('Origin', Env.apiOrigin);
  return config;
});

const WRITE_METHODS = new Set(['post', 'put', 'patch', 'delete']);

api.interceptors.request.use(async (config) => {
  if (WRITE_METHODS.has((config.method ?? '').toLowerCase())) {
    try {
      const token = await getCsrfToken();
      if (token) config.headers.set('X-CSRF-TOKEN', token);
    } catch {
      // the backend currently accepts writes without one, so a failed
      // handshake shouldn't take the request down with it
      forgetCsrfToken();
    }
  }
  return config;
});

/**
 * The catalogue and sign-in answer the same whoever is asking, so they never
 * wait for a renewal: opening the app after a break stays as quick as before.
 */
const PUBLIC_PATHS: string[] = [
  ENDPOINTS.APP.CONFIGURATION,
  ENDPOINTS.CUSTOMER.CATEGORIES,
  ENDPOINTS.CUSTOMER.DETAILS,
  ENDPOINTS.CUSTOMER.CATEGORY_PRODUCTS,
  ENDPOINTS.CUSTOMER.TAG_PRODUCTS,
  ENDPOINTS.CUSTOMER.PRODUCT,
  ENDPOINTS.CUSTOMER.FILTERS,
  ENDPOINTS.CUSTOMER.BRAND,
  ...Object.values(ENDPOINTS.MARKETPLACE),
  ...Object.values(ENDPOINTS.MOBILE_SIGN_IN),
];
const isPublic = (url = '') => PUBLIC_PATHS.some((path) => url === path || url.startsWith(`${path}/`));

/**
 * Signed-in requests carry the JWT plus the backend's own `X-AUTH` token,
 * renewed first when they're about to run out. Added last so it runs first:
 * the one-time CSRF token above is then fetched right before it's used.
 */
api.interceptors.request.use(async (config) => {
  const before = getSession();
  if (before && needsRenewal(before) && !isPublic(config.url)) {
    const result = await renewSession();
    if (result.status === 'refused') {
      endSession(before, result.message);
      throw new ApiError(SESSION_EXPIRED, 0, 401);
    }
  }
  const session = getSession();
  config.sentAs = session?.user.code;
  if (session?.jwt) config.headers.set('Authorization', `Bearer ${session.jwt}`);
  if (session?.pksoftToken) config.headers.set('X-AUTH', session.pksoftToken);
  return config;
});

/** Tells the app to sign out. Requests that fail together report it once. */
function endSession(session: Session, message?: string) {
  if (getSession() !== session || endedSession === session) return;
  endedSession = session;
  expiryListeners.forEach((listener) => listener(message));
}

/** A 401 while signed in: renew the tokens and send the request again, once. */
async function recover(error: AxiosError, session: Session) {
  const config = error.config!;
  // sent before signing in, or by a customer who has since signed out
  if (config.sentAs !== session.user.code) throw error;

  let result: Renewal = { status: 'refused' };
  const elsewhere = (error.response?.data as Partial<ApiEnvelope<unknown>> | undefined)?.messageCode === MESSAGE_CODE.SIGNED_IN_ELSEWHERE;
  if (!config.resent && !elsewhere) {
    // when the tokens have changed since it was sent, another request already renewed them
    const renewed = config.headers.get('Authorization') !== `Bearer ${session.jwt}`;
    result = renewed ? { status: 'renewed' } : await renewSession();
  }
  if (result.status === 'renewed') return api.request({ ...config, resent: true });
  if (result.status === 'unavailable') {
    throw new ApiError('Couldn’t reach the server. Please check your connection and try again.');
  }
  endSession(session, result.message);
  throw error;
}

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    if (status === 401 || status === 403) forgetCsrfToken();
    if (status === 401 && error.config) {
      const session = getSession();
      if (session) return recover(error, session);
      // signed out, a 401 means the server doesn't accept our Origin
      if (__DEV__) {
        console.warn(
          `[api] 401 from ${error.config.url} while signed out: ${Env.apiUrl} doesn't accept the Origin "${Env.apiOrigin}". ` +
            'Check that EXPO_PUBLIC_API_URL and EXPO_PUBLIC_API_ORIGIN in .env are a matching pair.',
        );
      }
    }
    return Promise.reject(error);
  },
);

/* ------------------------------------------------------------------ */
/*  envelope helpers                                                   */
/* ------------------------------------------------------------------ */

type UnwrapOptions = {
  /** Message codes to accept besides 100 (e.g. 101 "no record" = empty page). */
  accept?: number[];
  fallbackMessage?: string;
};

/**
 * Runs a request and returns `data`, throwing an ApiError when the envelope
 * reports failure. The backend signals real outcomes through `messageCode`.
 */
export async function request<T>(config: AxiosRequestConfig, options: UnwrapOptions = {}): Promise<T> {
  const response = await api.request<ApiEnvelope<T>>(config);
  const envelope = response.data;
  const accepted: number[] = [MESSAGE_CODE.SUCCESS, ...(options.accept ?? [])];

  if (!envelope || !accepted.includes(envelope.messageCode)) {
    throw new ApiError(
      envelope?.message || options.fallbackMessage || 'Request failed.',
      envelope?.messageCode ?? 0,
      envelope?.status ?? response.status,
    );
  }
  return envelope.data;
}

/** Hands back the whole envelope, for callers that branch on `messageCode`. */
export async function requestEnvelope<T>(config: AxiosRequestConfig): Promise<ApiEnvelope<T>> {
  const response = await api.request<ApiEnvelope<T>>(config);
  return response.data;
}

export function get<T>(url: string, config: AxiosRequestConfig = {}, options?: UnwrapOptions) {
  return request<T>({ ...config, method: 'get', url }, options);
}

export function post<T>(url: string, data?: unknown, config: AxiosRequestConfig = {}, options?: UnwrapOptions) {
  return request<T>({ ...config, method: 'post', url, data }, options);
}

/* ------------------------------------------------------------------ */
/*  images                                                             */
/* ------------------------------------------------------------------ */

const apiHost = (() => {
  try {
    return new URL(Env.apiUrl).host;
  } catch {
    return '';
  }
})();

/**
 * Turns an image path from the API into a loadable URL. The backend returns
 * `http://` links to its own host, which Android blocks in release builds, so
 * those are upgraded to `https://` (verified to serve the same files). File
 * names can contain spaces, so the URL is encoded too.
 */
/**
 * The small copy of an image for cards, lists and rows, falling back to the
 * original when the API sent no thumbnail. Keep the original for large views.
 */
export function thumbnailUrl(thumb?: string | null, original?: string | null): string | null {
  return resolveImageUrl(thumb) ?? resolveImageUrl(original);
}

export function resolveImageUrl(url?: string | null): string | null {
  // order images come back as Windows paths: http://host\Uploads\107\…
  const trimmed = (url ?? '').trim().replace(/\\/g, '/');
  if (!trimmed) return null;
  if (/^(data|blob|file):/i.test(trimmed)) return trimmed;

  let absolute = /^https?:/i.test(trimmed)
    ? trimmed
    : `${Env.apiUrl}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;

  if (apiHost && absolute.toLowerCase().startsWith(`http://${apiHost.toLowerCase()}`)) {
    absolute = `https://${absolute.slice('http://'.length)}`;
  }
  // encodeURI leaves already-valid characters alone; decode first so `%20` isn't double-encoded
  try {
    return encodeURI(decodeURI(absolute));
  } catch {
    return encodeURI(absolute);
  }
}
