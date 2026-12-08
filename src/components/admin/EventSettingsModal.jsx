import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { colomboInputToIso, toLocalDateTimeInputValue } from '../../utils/formatters';
import { ErrorAlert } from '../common/ErrorAlert';

export function EventSettingsModal({ open, event, loading = false, error = '', onClose, onSave }) {
  const [eventName, setEventName] = useState('');
  const [budgetMin, setBudgetMin] = useState(1000);
  const [budgetMax, setBudgetMax] = useState(2000);
  const [eventDate, setEventDate] = useState('');
  const [venue, setVenue] = useState('');
  const [targetParticipants, setTargetParticipants] = useState(32);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!open || !event) return;
    setLocalError('');
    setEventName(event.event_name || 'Family Christmas Party 2026');
    setBudgetMin(event.gift_budget_min ?? 1000);
    setBudgetMax(event.gift_budget_max ?? 2000);
    setEventDate(toLocalDateTimeInputValue(event.event_date));
    setVenue(event.venue || '');
    setTargetParticipants(event.target_participants ?? 32);
  }, [open, event]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');
    if (Number(budgetMin) < 0 || Number(budgetMax) < Number(budgetMin)) {
      setLocalError('Maximum budget must be greater than or equal to minimum budget.');
      return;
    }
    if (Number(targetParticipants) < 2) {
      setLocalError('Target participants must be at least 2.');
      return;
    }
    onSave({
      event_name: eventName.trim(),
      gift_budget_min: Number(budgetMin),
      gift_budget_max: Number(budgetMax),
      event_date: colomboInputToIso(eventDate),
      venue: venue.trim(),
      target_participants: Number(targetParticipants),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={loading ? undefined : onClose}
        className="fixed inset-0 bg-forest-950/65 backdrop-blur-sm"
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-champagne-200 bg-cream-50 p-6 text-forest-950 shadow-festive">
        <div className="flex items-center justify-between border-b border-cream-300 pb-3">
          <h2 className="font-display text-xl font-bold">Christmas Party Details</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close modal"
            className="rounded-lg p-1 text-forest-500 hover:bg-cream-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <ErrorAlert message={localError || error} />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
              Event Name
            </label>
            <input
              type="text"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-forest-700"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                Min Budget (LKR)
              </label>
              <input
                type="number"
                min="0"
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-forest-700"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                Max Budget (LKR)
              </label>
              <input
                type="number"
                min="0"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-forest-700"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                Gift Exchange Date & Time (Sri Lanka)
              </label>
              <input
                type="datetime-local"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-forest-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                Target Family Members
              </label>
              <input
                type="number"
                min="2"
                max="500"
                value={targetParticipants}
                onChange={(e) => setTargetParticipants(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-forest-700"
                required
              />
              <p className="mt-1 text-[11px] text-forest-600">
                Excludes organizer (total draw: {Number(targetParticipants || 32) + 1}).
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
              Party Venue
            </label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g., Amma & Thaththa's Home, Colombo"
              className="mt-1.5 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-forest-700"
              required
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-cream-300 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-cream-300 bg-white px-4 py-2.5 text-sm font-semibold text-forest-800 hover:bg-cream-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-cream-50 transition hover:bg-forest-800 disabled:opacity-60"
            >
              {loading ? 'Saving...' : 'Save Event Details'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
