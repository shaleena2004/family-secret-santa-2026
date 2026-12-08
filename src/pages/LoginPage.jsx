import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Gift, KeyRound, Lock, Smartphone, User } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { useAuth } from '../context/AuthContext';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { HollyCorner } from '../components/festive/HollyCorner';
import { SantaSleighSvg } from '../components/festive/SantaSleighSvg';
import { isApiConfigured } from '../lib/apiClient';

export function LoginPage() {
  const { isAuthenticated, isAdmin, login, authNotice, setAuthNotice } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isAdmin ? '/admin' : '/dashboard', { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setAuthNotice('');
    setSubmitting(true);

    try {
      const result = await login(username, password);
      const role = result?.profile?.role;
      navigate(role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to log in. Please check your username and password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="festive-card overflow-hidden"
        >
          <div className="festive-ribbon h-1.5 w-full" />
          <div className="relative overflow-hidden bg-gradient-to-r from-forest-900 via-forest-800 to-crimson-900 px-6 py-6 text-center text-cream-50">
            <HollyCorner className="pointer-events-none absolute left-1 top-1 h-10 w-10 opacity-85" />
            <HollyCorner
              flip
              className="pointer-events-none absolute right-1 top-1 h-10 w-10 opacity-85"
            />
            <div className="mx-auto flex justify-center">
              <SantaSleighSvg className="mb-1 h-9 w-36 opacity-90" />
            </div>
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-champagne-400/20 text-champagne-300 ring-1 ring-champagne-300/40">
              <Gift className="h-5 w-5" />
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-bold">🎄 Family Member Login</h1>
            <p className="mt-1 text-xs text-cream-200">
              Family Secret Santa 2026 &bull; Invite-Only Access ✨
            </p>
          </div>

          <div className="p-6 sm:p-7">
            {!isApiConfigured && (
              <div className="mb-4 rounded-xl border border-champagne-400 bg-champagne-50 p-3.5 text-xs text-champagne-900">
                <strong>Setup Required:</strong> Add <code>VITE_API_URL</code> to your{' '}
                <code>.env</code> file to connect to the Secret Santa backend server.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <ErrorAlert message={error || authNotice} />

              <div>
                <label
                  htmlFor="login-username"
                  className="block text-xs font-semibold uppercase tracking-wider text-forest-700"
                >
                  Username
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-500" />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase())}
                    placeholder="e.g., amma01 or putha01"
                    className="w-full rounded-xl border border-cream-300 bg-white py-3 pl-10 pr-3.5 text-sm text-forest-950 outline-none transition focus:border-forest-700 focus:ring-2 focus:ring-forest-700/15"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-forest-700"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-500" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your family password"
                    className="w-full rounded-xl border border-cream-300 bg-white py-3 pl-10 pr-10 text-sm text-forest-950 outline-none transition focus:border-forest-700 focus:ring-2 focus:ring-forest-700/15"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-forest-500 hover:text-forest-800"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-crimson-700 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-crimson-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                <span>{submitting ? 'Signing In...' : 'Sign In to Secret Santa'}</span>
              </button>
            </form>

            <div className="mt-6 space-y-2.5 rounded-xl border border-cream-300 bg-cream-100/80 p-3.5 text-xs text-forest-700">
              <div className="flex items-start gap-2">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-crimson-700" />
                <p>
                  <strong>Sharing one phone?</strong> Each family member (including children) has
                  their own username. Log out after checking yours so the next person can sign in.
                </p>
              </div>
              <p className="text-[11px] text-forest-600">
                Forgot your password? Ask the family organizer to reset it for you.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </PublicLayout>
  );
}
