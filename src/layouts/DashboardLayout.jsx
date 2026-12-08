import { Link, useNavigate } from 'react-router-dom';
import { Gift, LogOut, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Snowfall } from '../components/festive/Snowfall';
import { ChristmasLights } from '../components/festive/ChristmasLights';

export function DashboardLayout({ children }) {
  const { profile, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-gradient-to-b from-forest-950 via-forest-900 to-forest-950 text-cream-50">
      <Snowfall count={14} />

      <header className="sticky top-0 z-30 border-b border-champagne-400/20 bg-forest-950/90 backdrop-blur-md">
        <div className="festive-ribbon h-1 w-full" />
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-crimson-700 text-champagne-200 shadow-sm">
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

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-champagne-400/25 bg-champagne-400 px-3 py-1.5 text-xs font-semibold text-forest-950"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Organizer Console</span>
              </Link>
            )}

            <div className="hidden items-center gap-2 rounded-xl border border-forest-700 bg-forest-900/80 px-3 py-1.5 text-xs sm:flex">
              <User className="h-3.5 w-3.5 text-champagne-300" />
              <span className="font-semibold text-cream-50">{profile?.full_name}</span>
              <span className="text-cream-300/70">@{profile?.username}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-crimson-500/40 bg-crimson-800/80 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-crimson-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </header>

      <ChristmasLights />

      <main className="relative z-10 flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
