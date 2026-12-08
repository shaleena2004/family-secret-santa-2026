import { Link } from 'react-router-dom';
import { Gift, LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Snowfall } from '../components/festive/Snowfall';
import { ChristmasLights } from '../components/festive/ChristmasLights';

export function PublicLayout({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <div className="relative min-h-screen flex flex-col bg-gradient-to-b from-forest-950 via-forest-900 to-forest-950 text-cream-50">
      <Snowfall count={22} />

      <header className="sticky top-0 z-30 border-b border-champagne-400/20 bg-forest-950/90 backdrop-blur-md">
        <div className="festive-ribbon h-1 w-full" />
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-crimson-700 text-champagne-200 shadow-sm transition group-hover:bg-crimson-600">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <span className="block font-display text-base font-bold leading-tight text-cream-50 sm:text-lg">
                Family Secret Santa
              </span>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-champagne-300">
                Christmas 2026
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="inline-flex items-center gap-2 rounded-xl bg-champagne-400 px-4 py-2 text-sm font-semibold text-forest-950 shadow-sm transition hover:bg-champagne-300"
              >
                <Sparkles className="h-4 w-4 text-crimson-800" />
                <span>{isAdmin ? 'Organizer Console' : 'My Dashboard'}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-crimson-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-crimson-600"
              >
                <LogIn className="h-4 w-4" />
                <span>Family Login</span>
              </Link>
            )}
          </nav>
        </div>
      </header>

      <ChristmasLights />

      <main className="relative z-10 flex-1">{children}</main>

      <footer className="relative z-10 border-t border-champagne-400/20 bg-forest-950 text-cream-200">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-center text-xs sm:flex-row sm:px-6 sm:text-left">
          <p className="font-medium text-cream-100">
            🎄 Family Secret Santa 2026 &bull; Private Sri Lankan Family Christmas Exchange
          </p>
          <p className="text-cream-300/80">
            Invite-only access &bull; Protected by end-to-end server-side privacy ✨
          </p>
        </div>
        <div className="tartan-border h-2.5 w-full" />
      </footer>
    </div>
  );
}
