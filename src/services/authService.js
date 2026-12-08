import {
  ApiError,
  apiRequest,
  clearStoredToken,
  getStoredToken,
  isApiConfigured,
  setStoredToken,
} from '../lib/apiClient';

export const authService = {
  async loginWithUsername(username, password) {
    if (!isApiConfigured) {
      throw new ApiError(
        'API_NOT_CONFIGURED',
        'Backend API is not configured. Please add VITE_API_URL to .env.',
        503,
      );
    }

    const cleanUsername = String(username || '').trim().toLowerCase();
    if (!/^[a-z0-9_]{3,32}$/.test(cleanUsername) || !password) {
      throw new ApiError('INVALID_INPUT', 'Please enter a valid username and password.', 400);
    }

    clearStoredToken();

    const result = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { username: cleanUsername, password },
      includeAuth: false,
    });

    if (!result?.token || !result?.profile) {
      throw new ApiError('AUTH_FAILED', 'Unable to establish login session.', 401);
    }

    setStoredToken(result.token);
    return result;
  },

  async logout() {
    const token = getStoredToken();
    clearStoredToken();

    try {
      if (token && isApiConfigured) {
        await apiRequest('/api/auth/logout', {
          method: 'POST',
          token,
          includeAuth: true,
        });
      }
    } catch {
      // Local session is already cleared even if server logout fails
    }
  },

  async getCurrentProfile(tokenOverride = null, signal = undefined) {
    const token = tokenOverride || getStoredToken();
    if (!token || !isApiConfigured) return null;

    const result = await apiRequest('/api/auth/me', {
      method: 'GET',
      token,
      includeAuth: true,
      signal,
    });
    return result?.profile || null;
  },

  getAccessToken() {
    return getStoredToken();
  },
};
