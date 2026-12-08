import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AUTH_INVALIDATED_EVENT, clearStoredToken, isApiConfigured } from '../lib/apiClient';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => authService.getAccessToken());
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState('');

  // Monotonic sequence + AbortController prevent out-of-order async auth overwrites
  const authSeqRef = useRef(0);
  const abortRef = useRef(null);

  const cancelPendingAuth = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const loadCurrentProfile = useCallback(async () => {
    cancelPendingAuth();
    const seq = ++authSeqRef.current;

    const storedToken = authService.getAccessToken();
    if (!storedToken || !isApiConfigured) {
      if (seq === authSeqRef.current) {
        setToken(null);
        setProfile(null);
        setLoading(false);
      }
      return null;
    }

    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    abortRef.current = controller;

    try {
      const currentProfile = await authService.getCurrentProfile(storedToken, controller?.signal);

      if (seq !== authSeqRef.current || authService.getAccessToken() !== storedToken) {
        return null;
      }

      if (!currentProfile) {
        clearStoredToken();
        setToken(null);
        setProfile(null);
        setAuthNotice('Your participant profile could not be loaded.');
        return null;
      }

      if (currentProfile.account_status !== 'active') {
        clearStoredToken();
        setToken(null);
        setProfile(null);
        setAuthNotice('Your account has been disabled by the family organizer.');
        return null;
      }

      setToken(storedToken);
      setProfile(currentProfile);
      return currentProfile;
    } catch (err) {
      if (err?.name === 'AbortError' || seq !== authSeqRef.current) {
        return null;
      }
      clearStoredToken();
      setToken(null);
      setProfile(null);
      if (err?.code === 'ACCOUNT_DISABLED') {
        setAuthNotice('Your account has been disabled by the family organizer.');
      }
      return null;
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      if (seq === authSeqRef.current) {
        setLoading(false);
      }
    }
  }, [cancelPendingAuth]);

  useEffect(() => {
    loadCurrentProfile();

    const handleAuthInvalidated = (event) => {
      cancelPendingAuth();
      authSeqRef.current += 1;
      setToken(null);
      setProfile(null);
      setLoading(false);
      if (event?.detail?.code === 'ACCOUNT_DISABLED') {
        setAuthNotice('Your account has been disabled by the family organizer.');
      } else if (event?.detail?.message) {
        setAuthNotice(event.detail.message);
      }
    };

    globalThis.addEventListener?.(AUTH_INVALIDATED_EVENT, handleAuthInvalidated);

    return () => {
      cancelPendingAuth();
      globalThis.removeEventListener?.(AUTH_INVALIDATED_EVENT, handleAuthInvalidated);
    };
  }, [loadCurrentProfile, cancelPendingAuth]);

  const login = useCallback(
    async (username, password) => {
      cancelPendingAuth();
      const seq = ++authSeqRef.current;
      setAuthNotice('');

      const result = await authService.loginWithUsername(username, password);
      if (seq === authSeqRef.current) {
        setToken(result.token);
        setProfile(result.profile);
        setLoading(false);
      }
      return result;
    },
    [cancelPendingAuth],
  );

  const logout = useCallback(async () => {
    cancelPendingAuth();
    authSeqRef.current += 1;
    await authService.logout();
    setToken(null);
    setProfile(null);
    setLoading(false);
  }, [cancelPendingAuth]);

  const refreshProfile = useCallback(async () => {
    return loadCurrentProfile();
  }, [loadCurrentProfile]);

  const value = {
    session: token ? { access_token: token } : null,
    user: profile,
    profile,
    loading,
    authNotice,
    setAuthNotice,
    isAuthenticated: Boolean(token && profile && profile.account_status === 'active'),
    isAdmin: profile?.role === 'admin',
    login,
    logout,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
