import { AlertCircle } from 'lucide-react';

export function ErrorAlert({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-crimson-200 bg-crimson-50 px-4 py-3 text-sm text-crimson-900"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-crimson-700" aria-hidden="true" />
      <div className="flex-1">{message}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-semibold text-crimson-700 hover:text-crimson-900"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
