const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

export const apiBaseUrl = rawApiUrl;

export const isApiConfigured =
  Boolean(rawApiUrl) && !rawApiUrl.includes('your-backend-url');

const TOKEN_STORAGE_KEY = 'family_secret_santa_2026_token';
export const AUTH_INVALIDATED_EVENT = 'santa:auth-invalidated';

export class ApiError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

function removeLegacyLocalToken() {
  try {
    globalThis.localStorage?.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Stores the JWT in sessionStorage so each browser tab maintains an isolated
 * session across refreshes without another tab overwriting the logged-in user.
 */
export function getStoredToken() {
  try {
    removeLegacyLocalToken();
    return globalThis.sessionStorage?.getItem(TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    removeLegacyLocalToken();
    if (token) {
      globalThis.sessionStorage?.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      globalThis.sessionStorage?.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function clearStoredToken() {
  setStoredToken(null);
}

/**
 * Calls the Express REST API with clean JSON error extraction and no HTTP caching.
 */
export async function apiRequest(
  path,
  {
    method = 'GET',
    body = undefined,
    token = undefined,
    includeAuth = true,
    signal = undefined,
  } = {},
) {
  if (!isApiConfigured) {
    throw new ApiError(
      'API_NOT_CONFIGURED',
      'Backend API URL is not configured yet. Please set VITE_API_URL in your .env file.',
      503,
    );
  }

  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const authToken = token !== undefined ? token : includeAuth ? getStoredToken() : null;
  if (includeAuth && authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers,
      cache: 'no-store',
      signal,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      'NETWORK_ERROR',
      'Unable to reach the server. Please check your internet connection and try again.',
      0,
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const code = data?.error?.code || 'REQUEST_FAILED';
    const message =
      data?.error?.message ||
      data?.message ||
      'Something went wrong while contacting the server.';

    if (
      includeAuth &&
      authToken &&
      authToken === getStoredToken() &&
      (response.status === 401 || code === 'ACCOUNT_DISABLED') &&
      typeof globalThis.dispatchEvent === 'function' &&
      typeof CustomEvent === 'function'
    ) {
      clearStoredToken();
      globalThis.dispatchEvent(
        new CustomEvent(AUTH_INVALIDATED_EVENT, { detail: { code, message } }),
      );
    }

    throw new ApiError(code, message, response.status);
  }

  return data;
}
