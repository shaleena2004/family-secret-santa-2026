import { useState } from 'react';
import { Check, Copy, Download, KeyRound, ShieldAlert, X } from 'lucide-react';
import { buildCredentialsCsv, formatCredentialMessage } from '../../utils/credentials';

export function CredentialsModal({ open, entries = [], onClose }) {
  const [copiedKey, setCopiedKey] = useState(null);

  if (!open) return null;

  const handleCopyMessage = async (entry) => {
    const text = formatCredentialMessage({
      fullName: entry.full_name,
      username: entry.username,
      password: entry.password,
    });
    await navigator.clipboard.writeText(text);
    setCopiedKey(entry.username);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDownloadCsv = () => {
    const csv = buildCredentialsCsv(entries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'family-secret-santa-2026-credentials.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-forest-950/65 backdrop-blur-sm"
      />
      <div className="relative z-10 flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-champagne-200 bg-cream-50 p-6 text-forest-950 shadow-festive">
        <div className="flex items-center justify-between border-b border-cream-300 pb-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-crimson-700" />
            <h2 className="font-display text-xl font-bold">
              Session Credentials Sheet ({entries.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close credentials sheet"
            className="rounded-lg p-1 text-forest-500 hover:bg-cream-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-champagne-300 bg-champagne-50 p-3 text-xs text-champagne-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-champagne-700" />
          <p>
            For security, passwords are hashed and never saved in the database. This list only
            shows accounts created or password-reset during your current browser session. Download
            or send them via WhatsApp now before closing this tab.
          </p>
        </div>

        <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {entries.length === 0 ? (
            <p className="py-8 text-center text-sm text-forest-600">
              No newly generated credentials in this session yet. Create a participant or reset a
              password to generate credentials here.
            </p>
          ) : (
            entries.map((entry) => (
              <div
                key={`${entry.username}-${entry.createdAt}`}
                className="flex flex-col justify-between gap-3 rounded-xl border border-cream-300 bg-white p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-forest-950">{entry.full_name}</span>
                    <span className="rounded-full bg-cream-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-forest-700">
                      {entry.participant_type}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-forest-700">
                    <span>
                      User: <strong className="text-forest-950">{entry.username}</strong>
                    </span>
                    <span>
                      Pass: <strong className="text-crimson-700">{entry.password}</strong>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyMessage(entry)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-forest-200 bg-forest-50 px-3 py-2 text-xs font-semibold text-forest-800 transition hover:bg-forest-100"
                >
                  {copiedKey === entry.username ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-forest-700" />
                      Copied WhatsApp Invite
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy WhatsApp Invite
                    </>
                  )}
                </button>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 flex flex-col-reverse gap-2 border-t border-cream-300 pt-4 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-cream-300 bg-white px-4 py-2.5 text-sm font-semibold text-forest-800 hover:bg-cream-100"
          >
            Close
          </button>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-crimson-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-crimson-800"
            >
              <Download className="h-4 w-4" />
              Download Credentials CSV
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
