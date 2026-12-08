import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar,
  Gift,
  Lock,
  LogIn,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { ChristmasTreeSvg } from '../components/festive/ChristmasTreeSvg';
import { GiftBoxSvg } from '../components/festive/GiftBoxSvg';
import { SantaSleighSvg } from '../components/festive/SantaSleighSvg';
import { HollyCorner } from '../components/festive/HollyCorner';
import { useEventInfo } from '../hooks/useEventInfo';
import { useAuth } from '../context/AuthContext';
import { formatBudgetRange, formatEventDate } from '../utils/formatters';

export function HomePage() {
  const { eventInfo } = useEventInfo();
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden px-4 pb-14 pt-10 sm:px-6 sm:pb-20 sm:pt-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="space-y-6 text-center lg:col-span-7 lg:text-left"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-champagne-400/40 bg-forest-900/90 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-champagne-200 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-champagne-300" />
              <span>🎄 Perera cousin&apos;s Christmas Celebration ✨</span>
            </div>

            <h1 className="font-display text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
              Family Secret Santa{' '}
              <span className="text-champagne-300">2026</span>
            </h1>

            <p className="mx-auto max-w-xl text-base leading-relaxed text-cream-200/90 sm:text-lg lg:mx-0">
              A little mystery, a lot of love, and the magic of Christmas. Let the excitement of Secret Santa bring our family together for a celebration filled with surprises and happiness.
            </p>

            <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row lg:justify-start">
              {isAuthenticated ? (
                <Link
                  to={isAdmin ? '/admin' : '/dashboard'}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-champagne-400 px-7 py-3.5 text-base font-semibold text-forest-950 shadow-festive transition hover:bg-champagne-300 sm:w-auto"
                >
                  <Sparkles className="h-5 w-5 text-crimson-800" />
                  <span>{isAdmin ? 'Open Organizer Console' : 'Open My Secret Santa'}</span>
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-crimson-700 px-7 py-3.5 text-base font-semibold text-white shadow-festive transition hover:bg-crimson-600 sm:w-auto"
                >
                  <LogIn className="h-5 w-5" />
                  <span>Family Member Login</span>
                </Link>
              )}
            </div>

            <p className="text-xs text-cream-300/80">
              Invite-only platform. Use the username &amp; password shared by your family organizer.
            </p>
          </motion.div>

          {/* Hero Festive Showcase Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="relative overflow-hidden rounded-3xl border-2 border-champagne-300/60 bg-gradient-to-br from-forest-900 via-forest-900 to-crimson-950 p-7 text-cream-50 shadow-festive">
              <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-champagne-400/15 blur-2xl" />
              <div className="absolute -bottom-10 -left-10 h-44 w-44 rounded-full bg-crimson-600/25 blur-2xl" />
              <div className="absolute left-1/2 top-1/3 h-36 w-36 -translate-x-1/2 rounded-full bg-champagne-300/10 blur-2xl" />

              <div className="relative flex flex-col items-center text-center">
                <HollyCorner className="pointer-events-none absolute -left-3 -top-3 h-12 w-12 opacity-90" />
                <HollyCorner
                  flip
                  className="pointer-events-none absolute -right-3 -top-3 h-12 w-12 opacity-90"
                />
                <SantaSleighSvg className="mb-1 h-12 w-44 opacity-90" />
                <div className="flex items-end justify-center gap-2">
                  <ChristmasTreeSvg className="h-44 w-36" />
                  <GiftBoxSvg className="-ml-6 h-28 w-28" />
                </div>

                <div className="mt-4 w-full overflow-hidden rounded-2xl border border-champagne-400/25 bg-forest-950/65 text-left">
                  <div className="p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-champagne-300">
                      Gift Budget
                    </p>
                    <p className="mt-1 font-display text-2xl font-bold text-white">
                      {formatBudgetRange(
                        eventInfo.gift_budget_min,
                        eventInfo.gift_budget_max,
                        eventInfo.currency,
                      )}
                    </p>
                    <p className="mt-1 text-xs text-cream-200/85">
                      Thoughtful gifts within budget keep the exchange warm and joyful for everyone.
                    </p>
                  </div>
                  <div className="tartan-border h-2 w-full" />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Party Information Section */}
      <section className="px-4 pb-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="festive-card-dark p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-crimson-800/80 text-champagne-200 ring-1 ring-champagne-400/30">
                <Calendar className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-white">
                Gift Exchange Date
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-cream-200/90">
                {formatEventDate(eventInfo.event_date)}
              </p>
            </div>

            <div className="festive-card-dark p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-800 text-champagne-200 ring-1 ring-champagne-400/30">
                <MapPin className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-white">
                Christmas Gathering Venue
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-cream-200/90">
                {eventInfo.venue || 'To be announced by the family organizer'}
              </p>
            </div>

            <div className="festive-card-dark p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-champagne-400/20 text-champagne-300 ring-1 ring-champagne-400/30">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-white">
                {eventInfo.event_name}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-cream-200/90">
                Approximately {eventInfo.target_participants || 32} family members — adults and
                children united in one fair Secret Santa draw.
              </p>
            </div>
          </div>

          {/* How It Works */}
          <div className="mt-8 rounded-3xl border border-champagne-400/25 bg-forest-900/85 p-6 shadow-festive backdrop-blur-md sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  How Our Secret Santa Works
                </h2>
                <p className="mt-1 text-sm text-cream-200/85">
                  Simple enough for everyone on mobile, including parents &amp; children sharing a
                  phone.
                </p>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-champagne-400/50 bg-forest-950/60 px-4 py-2.5 text-sm font-semibold text-champagne-200 transition hover:bg-champagne-400 hover:text-forest-950"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In Now</span>
              </Link>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              <div className="rounded-2xl border border-champagne-400/20 bg-forest-950/70 p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-champagne-300">
                  <Lock className="h-4 w-4 text-crimson-400" />
                  Step 1 &bull; Private Login
                </div>
                <p className="mt-2 text-sm text-cream-200/90">
                  Log in with the personal username and password given by your organizer. Parents
                  can log out so children can sign in on the same phone.
                </p>
              </div>

              <div className="rounded-2xl border border-champagne-400/20 bg-forest-950/70 p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-champagne-300">
                  <Gift className="h-4 w-4 text-crimson-400" />
                  Step 2 &bull; One-Time Reveal
                </div>
                <p className="mt-2 text-sm text-cream-200/90">
                  Tap <strong>Reveal My Secret Santa</strong> once to unwrap your recipient&apos;s
                  name. For secrecy, it hides automatically after you leave!
                </p>
              </div>

              <div className="rounded-2xl border border-champagne-400/20 bg-forest-950/70 p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-champagne-300">
                  <ShieldCheck className="h-4 w-4 text-crimson-400" />
                  Step 3 &bull; True Secrecy
                </div>
                <p className="mt-2 text-sm text-cream-200/90">
                  Nobody — not even the organizer — can view the assignment list. Bring your wrapped
                  gift ({formatBudgetRange(eventInfo.gift_budget_min, eventInfo.gift_budget_max, eventInfo.currency)}) to the party!
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
