import { useEffect, useState } from 'react';
import { Eye, EyeOff, RefreshCw, X } from 'lucide-react';
import {
  generateTempPassword,
  generateUsername,
  validateParticipantInput,
} from '../../utils/credentials';
import { ErrorAlert } from '../common/ErrorAlert';

export function ParticipantModal({
  open,
  mode = 'create', // 'create' | 'edit' | 'reset_password'
  participant = null,
  existingUsernames = [],
  drawCompleted = false,
  loading = false,
  serverError = '',
  onClose,
  onSubmit,
}) {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [participantType, setParticipantType] = useState('adult');
  const [role, setRole] = useState('member');
  const [showPassword, setShowPassword] = useState(true);
  const [usernameEditedManually, setUsernameEditedManually] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    if (mode === 'create') {
      setFullName('');
      setUsername('');
      setPassword(generateTempPassword(12));
      setParticipantType('adult');
      setRole('member');
      setShowPassword(true);
      setUsernameEditedManually(false);
    } else if (mode === 'edit' && participant) {
      setFullName(participant.full_name || '');
      setUsername(participant.username || '');
      setPassword('');
      setParticipantType(participant.participant_type || 'adult');
      setRole(participant.role || 'member');
      setUsernameEditedManually(true);
    } else if (mode === 'reset_password' && participant) {
      setFullName(participant.full_name || '');
      setUsername(participant.username || '');
      setPassword(generateTempPassword(12));
      setShowPassword(true);
    }
  }, [open, mode, participant]);

  if (!open) return null;

  const handleNameChange = (val) => {
    setFullName(val);
    if (mode === 'create' && !usernameEditedManually) {
      setUsername(generateUsername(val, existingUsernames));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'reset_password') {
      if (!password || password.length < 8) {
        setFieldErrors({ password: 'New temporary password must be at least 8 characters.' });
        return;
      }
      onSubmit({ id: participant.id, password });
      return;
    }

    const validation = validateParticipantInput({
      fullName,
      username,
      password,
      isEdit: mode === 'edit',
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    onSubmit({
      id: participant?.id,
      full_name: fullName.trim(),
      username: username.trim().toLowerCase(),
      password,
      participant_type: participantType,
      role,
    });
  };

  const title =
    mode === 'create'
      ? 'Add Family Participant'
      : mode === 'edit'
        ? 'Edit Participant Details'
        : `Reset Password for ${participant?.full_name || ''}`;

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
          <h2 className="font-display text-xl font-bold text-forest-950">{title}</h2>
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
          <ErrorAlert message={serverError} />

          {mode !== 'reset_password' && (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g., Amma, Nimal, Little Putha"
                  className="mt-1.5 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/15"
                  required
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-crimson-700">{fieldErrors.fullName}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                    Username
                  </label>
                  {mode === 'create' && (
                    <button
                      type="button"
                      onClick={() => {
                        setUsernameEditedManually(false);
                        setUsername(generateUsername(fullName, existingUsernames));
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-crimson-700 hover:text-crimson-800"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Regenerate
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsernameEditedManually(true);
                    setUsername(e.target.value.toLowerCase());
                  }}
                  placeholder="e.g., amma01"
                  className="mt-1.5 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm font-mono text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/15"
                  required
                />
                <p className="mt-1 text-[11px] text-forest-600">
                  Lowercase letters, numbers, and underscores only (3–32 characters).
                </p>
                {fieldErrors.username && (
                  <p className="mt-1 text-xs text-crimson-700">{fieldErrors.username}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                    Category
                  </label>
                  <select
                    value={participantType}
                    onChange={(e) => setParticipantType(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700"
                  >
                    <option value="adult">Adult</option>
                    <option value="child">Child (uses own or parent phone)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    disabled={mode === 'create' || (mode === 'edit' && (drawCompleted || participant?.role === 'admin'))}
                    className="mt-1.5 w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 disabled:bg-cream-200"
                  >
                    <option value="member">Family Member</option>
                    <option value="admin">Organizer (Admin)</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {(mode === 'create' || mode === 'reset_password') && (
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Temporary Password
                </label>
                <button
                  type="button"
                  onClick={() => setPassword(generateTempPassword(12))}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-crimson-700 hover:text-crimson-800"
                >
                  <RefreshCw className="h-3 w-3" />
                  Generate New
                </button>
              </div>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 bg-white px-3.5 py-2.5 pr-10 text-sm font-mono text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/15"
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
              <p className="mt-1 text-[11px] text-forest-600">
                Passwords are securely hashed and never stored in plaintext. Copy or download this
                password before leaving this session.
              </p>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-crimson-700">{fieldErrors.password}</p>
              )}
            </div>
          )}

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
              {loading
                ? 'Saving...'
                : mode === 'create'
                  ? 'Create Participant'
                  : mode === 'edit'
                    ? 'Save Changes'
                    : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
