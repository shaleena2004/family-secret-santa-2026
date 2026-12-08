import { CheckCircle2, Lock, ShieldCheck, Sparkles, AlertTriangle } from 'lucide-react';
import { formatShortTimestamp } from '../../utils/formatters';

export function DrawControlCard({
  event,
  stats,
  generating = false,
  onRequestGenerate,
}) {
  const isCompleted = event?.draw_status === 'completed';
  const familyMembersCount = stats?.family_members_count ?? 0;
  const familyCapacity = stats?.family_member_capacity ?? event?.target_participants ?? 32;
  const disabledCount = stats?.disabled_participants || 0;
  const canGenerate = !isCompleted && familyMembersCount === familyCapacity;

  return (
    <div className="rounded-2xl border border-champagne-400/35 bg-gradient-to-br from-forest-900 via-forest-900 to-forest-950 p-6 text-cream-50 shadow-festive">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-champagne-400/35 bg-champagne-400/15 px-3 py-1 text-xs font-semibold text-champagne-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Zero-Knowledge Cryptographic Draw Engine</span>
          </div>

          {isCompleted ? (
            <>
              <h2 className="font-display text-2xl font-bold text-champagne-200">
                Secret Santa draw successfully generated!
              </h2>
              <p className="text-sm text-cream-200">
                All {familyCapacity} family member assignments have been securely allocated.
                Generated on{' '}
                <strong className="text-white">
                  {formatShortTimestamp(event?.draw_generated_at)}
                </strong>
                . Every family member can now log in and reveal their own assignment once.
              </p>
            </>
          ) : (
            <>
              <h2 className="font-display text-2xl font-bold text-white">
                Secret Santa Draw Readiness
              </h2>
              <p className="max-w-2xl text-sm text-cream-200">
                All <strong>{familyCapacity} active family members</strong> (adults and children)
                will be placed in one unified Secret Santa draw. Administrator/organizer accounts are
                strictly excluded, nobody can receive themselves, and even the organizer cannot
                view the final assignment list.
              </p>
            </>
          )}

          <div className="flex flex-wrap gap-3 pt-1 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-forest-800/90 px-3 py-1.5 text-cream-100">
              <CheckCircle2 className="h-3.5 w-3.5 text-champagne-300" />
              Family Members: {familyMembersCount} / {familyCapacity}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-lg bg-forest-800/90 px-3 py-1.5 font-semibold text-champagne-200">
              <ShieldCheck className="h-3.5 w-3.5 text-champagne-300" />
              Admin Excluded
            </span>

            {disabledCount > 0 && !isCompleted && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-crimson-900/70 px-3 py-1.5 text-crimson-100">
                <AlertTriangle className="h-3.5 w-3.5 text-champagne-300" />
                {disabledCount} Disabled Account{disabledCount > 1 ? 's' : ''} Excluded
              </span>
            )}

            {!isCompleted && familyMembersCount < familyCapacity && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-champagne-500/20 px-3 py-1.5 text-champagne-200">
                <AlertTriangle className="h-3.5 w-3.5" />
                {familyCapacity - familyMembersCount} more active family member
                {familyCapacity - familyMembersCount === 1 ? '' : 's'} required to run draw
              </span>
            )}
          </div>
        </div>

        <div className="shrink-0">
          {isCompleted ? (
            <button
              type="button"
              disabled
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-champagne-400/30 bg-forest-800/80 px-6 py-3.5 text-sm font-semibold text-champagne-200 opacity-85 lg:w-auto"
            >
              <Lock className="h-4 w-4" />
              Draw Locked &amp; Complete
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestGenerate}
              disabled={!canGenerate || generating}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-crimson-700 px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-crimson-600 disabled:cursor-not-allowed disabled:opacity-50 lg:w-auto"
            >
              <Sparkles className="h-4 w-4 text-champagne-200" />
              {generating ? 'Generating Secure Draw...' : 'Generate Secret Santa Draw'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
