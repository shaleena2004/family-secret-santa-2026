import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../src/lib/apiClient', async () => {
  const actual = await vi.importActual('../src/lib/apiClient');
  return {
    ...actual,
    isApiConfigured: true,
    apiBaseUrl: 'http://localhost:5001',
  };
});

const { AuthProvider, useAuth } = await import('../src/context/AuthContext');
const { ProtectedRoute } = await import('../src/components/common/ProtectedRoute');

const user01Profile = {
  id: 'u1',
  full_name: 'User One',
  username: 'user01',
  role: 'member',
  participant_type: 'adult',
  account_status: 'active',
  has_revealed: false,
};

const user02Profile = {
  id: 'u2',
  full_name: 'User Two',
  username: 'user02',
  role: 'member',
  participant_type: 'adult',
  account_status: 'active',
  has_revealed: false,
};

function TestSessionConsumer() {
  const { isAuthenticated, loading, profile, login, logout } = useAuth();
  if (loading) return <div>Auth Loading...</div>;
  return (
    <div>
      <div data-testid="auth-state">
        {isAuthenticated ? `${profile.id}:${profile.username}` : 'logged-out'}
      </div>
      <button type="button" onClick={() => login('user01', 'Pass01!2026')}>
        Login User 01
      </button>
      <button type="button" onClick={() => login('user02', 'Pass02!2026')}>
        Login User 02
      </button>
      <button type="button" onClick={() => logout()}>
        Logout
      </button>
    </div>
  );
}

describe('AuthContext Session Persistence & Refresh Regression Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('retains User 01 across browser refresh, logs out cleanly, and retains User 02 across refresh', async () => {
    const fetchMock = vi.fn(async (url, init = {}) => {
      const authHeader = init?.headers?.Authorization || '';
      if (String(url).endsWith('/api/auth/login')) {
        const body = JSON.parse(init.body);
        if (body.username === 'user01') {
          return {
            ok: true,
            status: 200,
            json: async () => ({ token: 'jwt-user-01', profile: user01Profile }),
          };
        }
        if (body.username === 'user02') {
          return {
            ok: true,
            status: 200,
            json: async () => ({ token: 'jwt-user-02', profile: user02Profile }),
          };
        }
      }
      if (String(url).endsWith('/api/auth/me')) {
        if (authHeader === 'Bearer jwt-user-01') {
          return { ok: true, status: 200, json: async () => ({ profile: user01Profile }) };
        }
        if (authHeader === 'Bearer jwt-user-02') {
          return { ok: true, status: 200, json: async () => ({ profile: user02Profile }) };
        }
        return {
          ok: false,
          status: 401,
          json: async () => ({ error: { code: 'UNAUTHORIZED', message: 'Invalid token' } }),
        };
      }
      if (String(url).endsWith('/api/auth/logout')) {
        return { ok: true, status: 200, json: async () => ({ success: true }) };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    // 1. User 01 logs in (wrapped in StrictMode to simulate double mount effects)
    const firstMount = render(
      <StrictMode>
        <AuthProvider>
          <TestSessionConsumer />
        </AuthProvider>
      </StrictMode>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('logged-out');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Login User 01' }));

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('u1:user01');
    });
    expect(window.sessionStorage.getItem('family_secret_santa_2026_token')).toBe('jwt-user-01');
    expect(window.localStorage.getItem('family_secret_santa_2026_token')).toBeNull();
    firstMount.unmount();

    // 2. Simulate full browser refresh: remount AuthProvider from sessionStorage
    const secondMount = render(
      <StrictMode>
        <AuthProvider>
          <TestSessionConsumer />
        </AuthProvider>
      </StrictMode>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('u1:user01');
    });

    // 3. Logout ends session
    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('logged-out');
    });
    expect(window.sessionStorage.getItem('family_secret_santa_2026_token')).toBeNull();

    // 4. User 02 logs in
    fireEvent.click(screen.getByRole('button', { name: 'Login User 02' }));
    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('u2:user02');
    });
    secondMount.unmount();

    // 5. Refresh again -> remains User 02
    render(
      <StrictMode>
        <AuthProvider>
          <TestSessionConsumer />
        </AuthProvider>
      </StrictMode>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('u2:user02');
    });
  });

  it('prevents an out-of-order /api/auth/me response from overwriting a newer login', async () => {
    // Seed an older token in sessionStorage
    window.sessionStorage.setItem('family_secret_santa_2026_token', 'jwt-user-01');

    let resolveSlowMe;
    const slowMePromise = new Promise((resolve) => {
      resolveSlowMe = resolve;
    });

    const fetchMock = vi.fn((url, init = {}) => {
      if (String(url).endsWith('/api/auth/me')) {
        return slowMePromise;
      }
      if (String(url).endsWith('/api/auth/login')) {
        const body = JSON.parse(init.body);
        if (body.username === 'user02') {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ token: 'jwt-user-02', profile: user02Profile }),
          });
        }
      }
      return Promise.resolve({ ok: false, status: 404, json: async () => ({}) });
    });
    vi.stubGlobal('fetch', fetchMock);

    function RaceTestHarness() {
      const { profile, login } = useAuth();
      return (
        <div>
          <div data-testid="race-user">{profile ? profile.username : 'none'}</div>
          <button type="button" onClick={() => login('user02', 'Pass02!2026')}>
            Switch To User 02
          </button>
        </div>
      );
    }

    render(
      <AuthProvider>
        <RaceTestHarness />
      </AuthProvider>,
    );

    // Trigger login for User 02 while User 01's /api/auth/me is still in-flight
    fireEvent.click(screen.getByRole('button', { name: 'Switch To User 02' }));

    await waitFor(() => {
      expect(screen.getByTestId('race-user')).toHaveTextContent('user02');
    });

    // Now resolve the stale User 01 /api/auth/me response
    await act(async () => {
      resolveSlowMe({
        ok: true,
        status: 200,
        json: async () => ({ profile: user01Profile }),
      });
    });

    // Must STILL be user02, never overwritten by stale user01 response!
    expect(screen.getByTestId('race-user')).toHaveTextContent('user02');
  });

  it('clears invalid JWT tokens safely and blocks protected routes', async () => {
    window.sessionStorage.setItem('family_secret_santa_2026_token', 'corrupt-or-expired-jwt');

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 401,
        json: async () => ({ error: { code: 'UNAUTHORIZED', message: 'Invalid token' } }),
      })),
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute memberOnly>
                  <div>Secret Dashboard</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Login Page')).toBeInTheDocument();
    });
    expect(screen.queryByText('Secret Dashboard')).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem('family_secret_santa_2026_token')).toBeNull();
  });
});
