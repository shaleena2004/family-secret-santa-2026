import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Gift,
  Lock,
  LogOut,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { memberService } from '../services/memberService';
import { useCountdown } from '../hooks/useCountdown';
import { GiftBoxSvg } from '../components/festive/GiftBoxSvg';
import { SantaSleighSvg } from '../components/festive/SantaSleighSvg';
import { WaxSealBadge } from '../components/festive/WaxSealBadge';
import { HollyCorner } from '../components/festive/HollyCorner';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorAlert } from '../components/common/ErrorAlert';
import {
  formatBudgetRange,
  formatEventDate,
  formatShortTimestamp,
} from '../utils/formatters';

export function MemberDashboardPage() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revealing, setRevealing] = useState(false);
  const [revealedResult, setRevealedResult] = useState(null);

  const activeUserId = profile?.id;

  const loadStatus = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const data = await memberService.getMySantaStatus();
      if (activeUserId && data?.profile?.id && data.profile.id !== activeUserId) {
        return;
      }
      setStatusData(data);
    } catch (err) {
      setError(err?.message || 'Unable to load your Secret Santa dashboard.');
    } finally {
      setLoading(false);
    }
  }, [activeUserId]);

  useEffect(() => {
    setStatusData(null);
    setRevealedResult(null);
    setError('');
    loadStatus();
  }, [activeUserId, loadStatus]);

  const event = statusData?.event;
  const countdown = useCountdown(event?.event_date);

  const handleReveal = async () => {
    setError('');
    setRevealing(true);
    try {
      const result = await memberService.revealMyAssignment();
      setRevealedResult(result);
      setStatusData((prev) =>
        prev
          ? {
              ...prev,
              has_revealed: true,
              revealed_at: result.revealed_at,
            }
          : prev,
      );
    } catch (err) {
      setError(err?.message || 'Unable to reveal your assignment.');
      await loadStatus();
    } finally {
      setRevealing(false);
    }
  };

  const handleSwitchAccount = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="festive-card p-8">
          <LoadingSpinner label="Preparing your Christmas dashboard..." />
        </div>
      </DashboardLayout>
    );
  }

  const displayName = statusData?.profile?.full_name || profile?.full_name || 'Family Member';
  const displayUsername = statusData?.profile?.username || profile?.username;
  const drawCompleted = event?.draw_status === 'completed';
  const alreadyRevealedPreviously = Boolean(statusData?.has_revealed) && !revealedResult;
  const readyToReveal = drawCompleted && !statusData?.has_revealed && !revealedResult;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Welcome Banner */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl border border-champagne-400/30 bg-gradient-to-r from-forest-900 via-forest-800 to-crimson-900 p-6 text-cream-50 shadow-festive sm:p-8"
        >
          <SantaSleighSvg className="pointer-events-none absolute right-6 top-2 hidden h-12 w-44 opacity-25 lg:block" />
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-300">
                Merry Christmas 2026
              </p>
              <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
                Welcome, {displayName}!
              </h1>
              <p className="mt-1.5 text-sm text-cream-200">
                Signed in as{' '}
                <span className="font-mono text-champagne-200">@{displayUsername}</span>
                {profile?.participant_type === 'child' ? ' • Junior Participant' : ''}
              </p>
            </div>

            {countdown.isValid && !countdown.isPast && (
              <div className="flex items-center gap-2 rounded-2xl border border-champagne-400/25 bg-forest-950/60 px-4 py-3 text-center">
                {[
                  { label: 'Days', val: countdown.days },
                  { label: 'Hrs', val: countdown.hours },
                  { label: 'Min', val: countdown.minutes },
                  { label: 'Sec', val: countdown.seconds },
                ].map((item) => (
                  <div key={item.label} className="min-w-[44px]">
                    <div className="font-display text-xl font-bold text-champagne-300">
                      {String(item.val).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-cream-300">
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        <ErrorAlert message={error} onDismiss={() => setError('')} />

        {/* Main Secret Santa Card */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="festive-card relative flex h-full flex-col items-center justify-center overflow-hidden p-6 text-center text-forest-950 sm:p-10">
              <HollyCorner className="pointer-events-none absolute left-2 top-2 h-11 w-11 opacity-75" />
              <HollyCorner
                flip
                className="pointer-events-none absolute right-2 top-2 h-11 w-11 opacity-75"
              />
              <AnimatePresence mode="wait">
                {!drawCompleted && (
                  <motion.div
                    key="pending"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="max-w-md space-y-4"
                  >
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-champagne-100 text-champagne-700">
                      <Clock className="h-8 w-8" />
                    </div>
                    <h2 className="font-display text-2xl font-bold text-forest-950">
                      The Secret Santa Draw Is Coming Soon!
                    </h2>
                    <p className="text-sm leading-relaxed text-forest-700">
                      The family organizer is still adding everyone to the Christmas list. Once the
                      draw is generated, you will be able to unwrap your Secret Santa surprise right
                      here.
                    </p>
                  </motion.div>
                )}

                {readyToReveal && (
                  <motion.div
                    key="ready"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="flex max-w-md flex-col items-center space-y-5"
                  >
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-crimson-50 px-3.5 py-1 text-xs font-semibold text-crimson-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>One-Time Surprise Reveal</span>
                    </div>

                    <h2 className="font-display text-2xl font-bold text-forest-950 sm:text-3xl">
                      Your Christmas surprise is ready!
                    </h2>

                    <div className="relative flex items-center justify-center gap-3">
                      <GiftBoxSvg isOpen={false} className="h-36 w-36" />
                      <div className="-ml-4 flex flex-col items-center rounded-2xl border border-champagne-300 bg-cream-100/90 px-3 py-2.5 shadow-sm">
                        <WaxSealBadge className="h-12 w-12" />
                        <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-crimson-800">
                          Private Seal
                        </span>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-forest-700">
                      Make sure nobody else is peeking at your screen! You can reveal your Secret
                      Santa recipient <strong>only once</strong>. Keep a note of the name when it
                      appears.
                    </p>

                    <button
                      type="button"
                      onClick={handleReveal}
                      disabled={revealing}
                      className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-crimson-700 px-8 py-4 text-base font-bold tracking-wide text-white shadow-festive transition hover:bg-crimson-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                      <Gift className="h-5 w-5 text-champagne-200" />
                      <span>{revealing ? 'Unwrapping...' : 'REVEAL MY SECRET SANTA'}</span>
                    </button>
                  </motion.div>
                )}

                {revealedResult && (
                  <motion.div
                    key="revealed-now"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 160, damping: 16 }}
                    className="w-full max-w-md space-y-5"
                  >
                    <div className="flex justify-center">
                      <GiftBoxSvg isOpen={true} className="h-32 w-32" />
                    </div>

                    <div className="rounded-3xl border-2 border-champagne-400 bg-gradient-to-b from-forest-900 to-forest-950 p-7 text-cream-50 shadow-gold">
                      <p className="text-xs font-bold uppercase tracking-[0.22em] text-champagne-300">
                        🎁 YOUR SECRET SANTA PERSON IS...
                      </p>

                      <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="my-5 rounded-2xl border border-champagne-400/35 bg-forest-800/70 px-4 py-6"
                      >
                        <p className="font-display text-3xl font-bold uppercase tracking-wide text-champagne-200 sm:text-4xl">
                          {revealedResult.recipient_name}
                        </p>
                      </motion.div>

                      <p className="text-base font-medium text-cream-100">
                        Time to find the perfect Christmas gift!
                      </p>

                      <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-crimson-800/80 px-4 py-2 text-sm font-semibold text-champagne-200">
                        <span>
                          Gift Budget:{' '}
                          {formatBudgetRange(
                            revealedResult.gift_budget_min,
                            revealedResult.gift_budget_max,
                            revealedResult.currency,
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-champagne-300 bg-champagne-50 p-3.5 text-xs text-champagne-900">
                      <strong>Important:</strong> Remember or privately write down this name now.
                      When you refresh or log out, the name will remain hidden to keep your Secret
                      Santa secret!
                    </div>
                  </motion.div>
                )}

                {alreadyRevealedPreviously && (
                  <motion.div
                    key="already-revealed"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="max-w-md space-y-4"
                  >
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-100 text-forest-800">
                      <CheckCircle2 className="h-8 w-8" />
                    </div>
                    <h2 className="font-display text-2xl font-bold text-forest-950">
                      Your Surprise Has Been Revealed
                    </h2>
                    <p className="text-sm leading-relaxed text-forest-700">
                      You already opened your Secret Santa gift box on{' '}
                      <strong className="text-forest-950">
                        {formatShortTimestamp(statusData?.revealed_at)}
                      </strong>
                      .
                    </p>
                    <div className="flex items-start gap-2.5 rounded-xl border border-forest-200 bg-forest-50 p-3.5 text-left text-xs text-forest-800">
                      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                      <p>
                        To protect your secret — especially on shared family phones — your
                        recipient&apos;s name cannot be shown a second time. If you accidentally
                        forgot, please check privately with your family.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right Column: Party Info + Shared Phone Switch */}
          <div className="space-y-5 lg:col-span-5">
            <div className="festive-card p-6 text-forest-950">
              <h3 className="font-display text-xl font-bold text-forest-950">
                {event?.event_name || 'Family Christmas Party 2026'}
              </h3>

              <div className="mt-4 space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-crimson-50 text-crimson-700">
                    <Gift className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-forest-600">
                      Gift Budget
                    </p>
                    <p className="font-bold text-forest-950">
                      {formatBudgetRange(
                        event?.gift_budget_min,
                        event?.gift_budget_max,
                        event?.currency,
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-800">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-forest-600">
                      Gift Exchange Date
                    </p>
                    <p className="font-medium text-forest-900">
                      {formatEventDate(event?.event_date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-champagne-50 text-champagne-700">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-forest-600">
                      Party Venue
                    </p>
                    <p className="font-medium text-forest-900">
                      {event?.venue || 'To be announced by the organizer'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-champagne-400/30 bg-forest-900/90 p-5 text-cream-100">
              <div className="flex items-start gap-3">
                <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-champagne-300" />
                <div className="space-y-2.5">
                  <h4 className="font-semibold text-white">Sharing This Phone?</h4>
                  <p className="text-xs leading-relaxed text-cream-200">
                    If a child or another family member needs to check their Secret Santa on this
                    phone, log out first so they can sign in with their own username.
                  </p>
                  <button
                    type="button"
                    onClick={handleSwitchAccount}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-champagne-400 px-3.5 py-2 text-xs font-bold text-forest-950 transition hover:bg-champagne-300"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Log Out &amp; Switch Account
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-2xl border border-forest-700 bg-forest-950/60 px-4 py-3 text-xs text-cream-200">
              <ShieldCheck className="h-4 w-4 shrink-0 text-champagne-300" />
              <span>
                Your Secret Santa assignment is private. Neither other members nor the organizer can
                see who you got.
              </span>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
