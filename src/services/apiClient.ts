const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '') ?? '/api';
const AUTH_STORAGE_KEY = 'uptime_auth';
const REQUEST_TIMEOUT_MS = 60_000;

interface ApiRequestOptions {
  method?: string;
  body?: unknown;
  accessToken?: string;
  authenticated?: boolean;
}

export interface TokenData {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type?: string;
}

/** Envelope used by every backend response: `{ data: T }`. */
export interface ApiEnvelope<T> {
  data: T;
}

export interface ApiFieldError {
  field: string | null;
  message: string;
}

/**
 * Error thrown for every failed API call. `message` is always safe to show to
 * end users; the raw backend details are kept on the instance for code that
 * needs them (e.g. mapping field errors onto form inputs).
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly fieldErrors: ApiFieldError[];

  constructor(message: string, status: number, code: string | null = null, fieldErrors: ApiFieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const getStoredSession = (): Record<string, unknown> | null => {
  const rawSession = localStorage.getItem(AUTH_STORAGE_KEY);
  if (!rawSession) return null;
  try {
    const parsed: unknown = JSON.parse(rawSession);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

/* ------------------------------------------------------------------------ */
/* Turning backend errors into messages people can act on                    */
/* ------------------------------------------------------------------------ */

const FRIENDLY_CODES: Record<string, string> = {
  invalid_credentials: 'Incorrect email or password.',
  email_not_verified: 'Please verify your email address before signing in.',
  invalid_code: 'That code is incorrect or has expired. Request a new one and try again.',
  invalid_token: 'Your session has expired. Please sign in again.',
  token_expired: 'Your session has expired. Please sign in again.',
  forbidden: "You don't have permission to do that.",
  not_found: "We couldn't find what you were looking for. It may have been removed.",
  rate_limited: 'Too many attempts. Please wait a moment and try again.',
  conflict: 'That conflicts with something that already exists.',
};

const FIELD_LABELS: Record<string, string> = {
  full_name: 'Full name',
  email: 'Email',
  password: 'Password',
  new_password: 'New password',
  code: 'Code',
  name: 'Name',
  target: 'URL',
  interval_seconds: 'Check interval',
  timeout_seconds: 'Timeout',
  slug: 'Short name',
  role: 'Role',
  note: 'Note',
  config: 'Settings',
};

const humanizeField = (field: string) => {
  const leaf = field.split('.').filter((part) => !/^\d+$/.test(part) && part !== 'body').pop() ?? field;
  return FIELD_LABELS[leaf] ?? leaf.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
};

/** Rewrites Pydantic-style validation text into plain language. */
const humanizeValidationText = (text: string) =>
  text
    .replace(/^value is not a valid email address:.*$/i, 'Enter a valid email address.')
    .replace(/^String should have at least 1 characters?$/i, 'This field is required.')
    .replace(/^String should have at least (\d+) characters?$/i, 'Must be at least $1 characters.')
    .replace(/^String should match pattern '\^\\d\{6\}\$'$/i, 'Enter the 6-digit code from your email.')
    .replace(/^String should have at most (\d+) characters?$/i, 'Must be $1 characters or fewer.')
    .replace(/^Input should be greater than or equal to (\d+)$/i, 'Must be at least $1.')
    .replace(/^Input should be less than or equal to (\d+)$/i, 'Must be $1 or less.')
    .replace(/^Field required$/i, 'This field is required.')
    .replace(/^Input should be a valid URL.*$/i, 'Enter a valid URL, e.g. https://example.com.')
    .replace(/^String should match pattern.*$/i, 'The format is not valid.')
    .replace(/^Value error, /i, '');

const statusFallback = (status: number): string => {
  if (status === 400) return 'That request could not be completed. Please check your input and try again.';
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "We couldn't find what you were looking for. It may have been removed.";
  if (status === 409) return 'That conflicts with something that already exists.';
  if (status === 422) return 'Some of the information provided is not valid.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status >= 500) return 'Something went wrong on our side. Please try again in a moment.';
  return 'Something went wrong. Please try again.';
};

/** Backend messages that are technical and should never reach the UI as-is. */
const looksTechnical = (text: string) =>
  /traceback|exception|sqlalchemy|psycopg|internal server|uuid|stack|null value|violates|\bfk\b|constraint|request validation failed/i.test(
    text,
  );

const buildApiError = (payload: unknown, status: number): ApiError => {
  const fallback = statusFallback(status);
  if (!isRecord(payload)) return new ApiError(fallback, status);

  let code: string | null = null;
  let message: string | null = null;
  const fieldErrors: ApiFieldError[] = [];

  // Backend envelope: { error: { code, message, details: [{ field, message }] } }
  if (isRecord(payload.error)) {
    const err = payload.error;
    code = typeof err.code === 'string' ? err.code : null;
    message = typeof err.message === 'string' ? err.message : null;
    if (Array.isArray(err.details)) {
      for (const item of err.details) {
        if (isRecord(item) && typeof item.message === 'string') {
          fieldErrors.push({
            field: typeof item.field === 'string' ? item.field : null,
            message: humanizeValidationText(item.message),
          });
        }
      }
    }
  } else if (Array.isArray(payload.detail)) {
    // Plain FastAPI validation: { detail: [{ loc, msg }] }
    for (const item of payload.detail) {
      if (isRecord(item) && typeof item.msg === 'string') {
        const loc = Array.isArray(item.loc) ? item.loc.map(String).join('.') : null;
        fieldErrors.push({ field: loc, message: humanizeValidationText(item.msg) });
      }
    }
  } else if (typeof payload.detail === 'string') {
    message = payload.detail;
  } else if (typeof payload.message === 'string') {
    message = payload.message;
  }

  if (fieldErrors.length > 0) {
    const text = fieldErrors
      .map((fe) => (fe.field ? `${humanizeField(fe.field)}: ${fe.message}` : fe.message))
      .join(' ');
    return new ApiError(text, status, code, fieldErrors);
  }
  if (code && FRIENDLY_CODES[code]) return new ApiError(FRIENDLY_CODES[code], status, code);
  if (message && !looksTechnical(message) && status < 500) {
    const sentence = /[.!?]$/.test(message) ? message : `${message}.`;
    return new ApiError(sentence, status, code);
  }
  return new ApiError(fallback, status, code);
};

/**
 * Converts any thrown value into a message that is safe to show to users.
 * Use this in every `catch` that renders text.
 */
export const getUserMessage = (error: unknown, fallback = 'Something went wrong. Please try again.'): string => {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.name === 'UserFacingError') return error.message;
  return fallback;
};

export const isMissingEndpoint = (error: unknown): boolean =>
  error instanceof ApiError && (error.status === 404 || error.status === 405);

/**
 * Maps backend field errors onto form fields, e.g. `{ target: 'url' }`.
 * Returns an empty object when the error has no field-level details.
 */
export const getFieldErrors = (error: unknown, fieldMap: Record<string, string>): Record<string, string> => {
  if (!(error instanceof ApiError)) return {};
  const result: Record<string, string> = {};
  for (const fe of error.fieldErrors) {
    const leaf = fe.field?.split('.').pop();
    const target = leaf !== undefined ? fieldMap[leaf] : undefined;
    if (target && !result[target]) result[target] = fe.message;
  }
  return result;
};

/** An error whose message was written for end users (client-side validation etc.). */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserFacingError';
  }
}

/* ------------------------------------------------------------------------ */
/* Session handling                                                          */
/* ------------------------------------------------------------------------ */

const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please sign in again.';

const endSession = () => {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  if (typeof window !== 'undefined' && !/^\/(login|signup|forgot-password|admin\/login)/.test(window.location.pathname)) {
    const loginPath = window.location.pathname.startsWith('/admin') ? '/admin/login?expired=1' : '/login?expired=1';
    window.location.assign(loginPath);
  }
};

const parseTokenResponse = async (response: Response): Promise<TokenData> => {
  const payload: unknown = await response.json().catch(() => null);
  const tokenData = isRecord(payload) && isRecord(payload.data) ? payload.data : null;
  if (
    !tokenData ||
    typeof tokenData.access_token !== 'string' ||
    typeof tokenData.refresh_token !== 'string' ||
    typeof tokenData.expires_in !== 'number'
  ) {
    throw new ApiError('We could not sign you in right now. Please try again.', response.status);
  }
  return {
    access_token: tokenData.access_token,
    refresh_token: tokenData.refresh_token,
    expires_in: tokenData.expires_in,
    token_type: typeof tokenData.token_type === 'string' ? tokenData.token_type : 'bearer',
  };
};

let refreshInFlight: Promise<string> | null = null;

const refreshAccessToken = (): Promise<string> => {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const session = getStoredSession();
    if (typeof session?.refreshToken !== 'string') {
      endSession();
      throw new ApiError(SESSION_EXPIRED_MESSAGE, 401);
    }

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ refresh_token: session.refreshToken }),
      });
    } catch {
      throw new ApiError(NETWORK_MESSAGE, 0);
    }

    if (!response.ok) {
      endSession();
      throw new ApiError(SESSION_EXPIRED_MESSAGE, 401);
    }

    const tokens = await parseTokenResponse(response);
    saveAuthTokens(session, tokens);
    return tokens.access_token;
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
};

/* ------------------------------------------------------------------------ */
/* Request                                                                   */
/* ------------------------------------------------------------------------ */

const NETWORK_MESSAGE = "We couldn't reach the server. Check your internet connection and try again.";
const TIMEOUT_MESSAGE = 'The server is taking too long to respond. Please try again in a moment.';

/**
 * Returns an access token that is valid for at least another 30 seconds,
 * refreshing it first if needed. Used by the live-updates connection, which
 * can't rely on a 401 response to trigger a refresh.
 */
export const getValidAccessToken = async (forceRefresh = false): Promise<string> => {
  const session = getStoredSession();
  const token = typeof session?.accessToken === 'string' ? session.accessToken : null;
  const expiresAt = typeof session?.expiresAt === 'number' ? session.expiresAt : 0;
  if (!forceRefresh && token && expiresAt - Date.now() > 30_000) return token;
  return refreshAccessToken();
};

/**
 * WebSocket base URL. Uses VITE_WS_URL when set; otherwise derives it from the
 * API URL (absolute URLs) or the current origin (the dev/preview proxy).
 */
export const getWebSocketBaseUrl = (): string => {
  const explicit = import.meta.env.VITE_WS_URL?.replace(/\/+$/, '');
  if (explicit) return explicit;
  if (/^https?:\/\//i.test(API_BASE_URL)) return API_BASE_URL.replace(/^http/i, 'ws');
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${API_BASE_URL}`;
};

export const apiRequest = async <T>(path: string, options: ApiRequestOptions = {}): Promise<T> => {
  const authenticated = options.authenticated !== false;
  const session = authenticated ? getStoredSession() : null;
  let accessToken =
    options.accessToken ?? (typeof session?.accessToken === 'string' ? session.accessToken : undefined);

  const send = async (token?: string): Promise<Response> => {
    const headers = new Headers({ Accept: 'application/json' });
    if (options.body !== undefined) headers.set('Content-Type', 'application/json');
    if (token) headers.set('Authorization', `Bearer ${token}`);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await fetch(`${API_BASE_URL}${path}`, {
        method: options.method ?? 'GET',
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: controller.signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new ApiError(TIMEOUT_MESSAGE, 0, 'timeout');
      }
      throw new ApiError(NETWORK_MESSAGE, 0, 'network');
    } finally {
      clearTimeout(timer);
    }
  };

  let response = await send(accessToken);
  if (response.status === 401 && authenticated) {
    accessToken = await refreshAccessToken();
    response = await send(accessToken);
    if (response.status === 401) {
      endSession();
      throw new ApiError(SESSION_EXPIRED_MESSAGE, 401);
    }
  }

  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    throw buildApiError(payload, response.status);
  }

  if (response.status === 204) return undefined as T;
  const text = await response.text();
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError('We received an unexpected response from the server. Please try again.', response.status);
  }
};

export const saveAuthTokens = (session: Record<string, unknown>, tokens: TokenData) => {
  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      ...session,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: Date.now() + tokens.expires_in * 1000,
    }),
  );
};

/** Builds a query string, skipping empty values. */
export const buildQuery = (params: Record<string, string | number | boolean | null | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
};
