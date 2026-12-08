import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Edit3,
  Gift,
  KeyRound,
  Lock,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/adminService';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ToastNotification } from '../components/common/ToastNotification';
import { DrawControlCard } from '../components/admin/DrawControlCard';
import { ParticipantModal } from '../components/admin/ParticipantModal';
import { CredentialsModal } from '../components/admin/CredentialsModal';
import { EventSettingsModal } from '../components/admin/EventSettingsModal';
import { formatBudgetRange, formatEventDate } from '../utils/formatters';

export function AdminDashboardPage() {
  const { profile } = useAuth();

  const [summary, setSummary] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [revealFilter, setRevealFilter] = useState('all');

  // Modals & dialogs
  const [participantModal, setParticipantModal] = useState({
    open: false,
    mode: 'create',
    participant: null,
  });
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState('');

  const [credentialsOpen, setCredentialsOpen] = useState(false);
  // Session-only memory store for newly generated/reset passwords (never persisted to DB)
  const [sessionCredentials, setSessionCredentials] = useState([]);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [eventSaving, setEventSaving] = useState(false);
  const [eventError, setEventError] = useState('');

  const [confirmState, setConfirmState] = useState({
    open: false,
    type: null,
    target: null,
    loading: false,
  });

  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4000);
  }, []);

  const fetchAdminData = useCallback(async () => {
    setPageError('');
    try {
      const [summaryRes, participantsRes] = await Promise.all([
        adminService.getDashboardSummary(),
        adminService.getParticipants(),
      ]);
      setSummary(summaryRes);
      setParticipants(participantsRes);
    } catch (err) {
      setPageError(err?.message || 'Unable to load organizer dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setSummary(null);
    setParticipants([]);
    setSessionCredentials([]);
    setLoading(true);
    fetchAdminData();
  }, [profile?.id, fetchAdminData]);

  const event = summary?.event;
  const stats = summary?.stats;
  const drawCompleted = event?.draw_status === 'completed';

  const familyMembersCount = stats?.family_members_count ?? 0;
  const familyCapacity = stats?.family_member_capacity ?? event?.target_participants ?? 32;
  const totalDrawParticipants =
    stats?.total_draw_participants ?? stats?.active_participants ?? 0;
  const memberCapacityReached = familyMembersCount >= familyCapacity;

  const existingUsernames = useMemo(
    () => participants.map((p) => p.username),
    [participants],
  );

  const filteredParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return participants.filter((p) => {
      if (q) {
        const matchName = p.full_name.toLowerCase().includes(q);
        const matchUser = p.username.toLowerCase().includes(q);
        if (!matchName && !matchUser) return false;
      }
      if (typeFilter !== 'all' && p.participant_type !== typeFilter) return false;
      if (statusFilter !== 'all' && p.account_status !== statusFilter) return false;
      if (revealFilter === 'revealed' && !p.has_revealed) return false;
      if (revealFilter === 'unrevealed' && p.has_revealed) return false;
      return true;
    });
  }, [participants, searchQuery, typeFilter, statusFilter, revealFilter]);

  const handleParticipantSubmit = async (formValues) => {
    setModalError('');
    setModalLoading(true);
    try {
      if (participantModal.mode === 'create') {
        const res = await adminService.createParticipant(formValues);
        setSessionCredentials((prev) => [
          {
            full_name: res.participant.full_name,
            username: res.participant.username,
            password: formValues.password,
            participant_type: res.participant.participant_type,
            createdAt: Date.now(),
          },
          ...prev,
        ]);
        showToast(`${res.participant.full_name} added! Password saved in Session Credentials.`);
      } else if (participantModal.mode === 'edit') {
        await adminService.updateParticipant(formValues);
        showToast('Participant details updated.');
      } else if (participantModal.mode === 'reset_password') {
        await adminService.resetParticipantPassword(formValues.id, formValues.password);
        const target = participantModal.participant;
        setSessionCredentials((prev) => [
          {
            full_name: target.full_name,
            username: target.username,
            password: formValues.password,
            participant_type: target.participant_type,
            createdAt: Date.now(),
          },
          ...prev,
        ]);
        showToast(`Password reset for ${target.full_name}. Added to Session Credentials.`);
      }

      setParticipantModal({ open: false, mode: 'create', participant: null });
      await fetchAdminData();
    } catch (err) {
      setModalError(err?.message || 'Unable to save participant.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleSaveEventSettings = async (updates) => {
    if (!event?.id) return;
    setEventError('');
    setEventSaving(true);
    try {
      await adminService.updateEventSettings(event.id, updates);
      setEventModalOpen(false);
      showToast('Christmas party details updated.');
      await fetchAdminData();
    } catch (err) {
      setEventError(err?.message || 'Unable to save event settings.');
    } finally {
      setEventSaving(false);
    }
  };

  const handleConfirmAction = async () => {
    const { type, target } = confirmState;
    setConfirmState((prev) => ({ ...prev, loading: true }));
    try {
      if (type === 'delete' && target) {
        await adminService.deleteParticipant(target.id);
        showToast(`${target.full_name} removed from the participant list.`);
      } else if (type === 'toggle_status' && target) {
        const nextStatus = target.account_status === 'active' ? 'disabled' : 'active';
        await adminService.toggleParticipantStatus(target.id, nextStatus);
        showToast(
          `${target.full_name}'s account is now ${nextStatus === 'active' ? 'active' : 'disabled'}.`,
        );
      } else if (type === 'generate_draw') {
        const res = await adminService.generateDraw();
        showToast(res.message || 'Secret Santa draw successfully generated!');
      }

      setConfirmState({ open: false, type: null, target: null, loading: false });
      await fetchAdminData();
    } catch (err) {
      setConfirmState({ open: false, type: null, target: null, loading: false });
      showToast(err?.message || 'Operation failed.', 'error');
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="festive-card p-8">
          <LoadingSpinner label="Loading organizer console..." />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-300">
              Organizer Console &bull; System Administrator
            </p>
            <h1 className="font-display text-3xl font-bold text-white">
              {event?.event_name || 'Family Secret Santa 2026'}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                setEventError('');
                setEventModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-champagne-400/35 bg-forest-900 px-4 py-2.5 text-xs font-semibold text-cream-100 transition hover:bg-forest-800"
            >
              <Settings className="h-4 w-4 text-champagne-300" />
              Event Details
            </button>

            <button
              type="button"
              onClick={() => setCredentialsOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-champagne-400/35 bg-forest-900 px-4 py-2.5 text-xs font-semibold text-cream-100 transition hover:bg-forest-800"
            >
              <KeyRound className="h-4 w-4 text-champagne-300" />
              Session Credentials ({sessionCredentials.length})
            </button>

            <button
              type="button"
              disabled={drawCompleted || memberCapacityReached}
              title={
                memberCapacityReached
                  ? `Maximum capacity of ${familyCapacity} family members reached`
                  : undefined
              }
              onClick={() => {
                setModalError('');
                setParticipantModal({ open: true, mode: 'create', participant: null });
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-crimson-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-crimson-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add Participant
            </button>
          </div>
        </div>

        <ErrorAlert message={pageError} onDismiss={() => setPageError('')} />

        {/* Overview KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="festive-card p-5 text-forest-950">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-forest-600">
                Family Members
              </span>
              <Users className="h-5 w-5 text-crimson-700" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold">
              {familyMembersCount} / {familyCapacity}
            </p>
            <p className="mt-1 text-xs text-forest-600">
              {stats?.family_adult_count ?? stats?.adult_count ?? 0} Adults &bull;{' '}
              {stats?.family_child_count ?? stats?.child_count ?? 0} Children (Admin Excluded)
            </p>
          </div>

          <div className="festive-card p-5 text-forest-950">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-forest-600">
                Draw Status
              </span>
              {drawCompleted ? (
                <CheckCircle2 className="h-5 w-5 text-forest-700" />
              ) : (
                <Unlock className="h-5 w-5 text-champagne-600" />
              )}
            </div>
            <p className="mt-2 font-display text-2xl font-bold">
              {drawCompleted ? 'Completed' : 'Pending'}
            </p>
            <p className="mt-1 text-xs text-forest-600">
              {drawCompleted
                ? 'Assignments locked & active'
                : 'Ready when all 32 members are added'}
            </p>
          </div>

          <div className="festive-card p-5 text-forest-950">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-forest-600">
                Surprises Revealed
              </span>
              <Gift className="h-5 w-5 text-crimson-700" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold">
              {stats?.revealed_count || 0} / {drawCompleted ? totalDrawParticipants : 0}
            </p>
            <p className="mt-1 text-xs text-forest-600">
              Counts only — recipients stay secret
            </p>
          </div>

          <div className="festive-card p-5 text-forest-950">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-forest-600">
                Budget &amp; Date
              </span>
              <Calendar className="h-5 w-5 text-champagne-600" />
            </div>
            <p className="mt-2 font-display text-xl font-bold">
              {formatBudgetRange(event?.gift_budget_min, event?.gift_budget_max, event?.currency)}
            </p>
            <p className="mt-1 truncate text-xs text-forest-600" title={event?.venue}>
              {formatEventDate(event?.event_date)}
            </p>
          </div>
        </div>

        {/* Draw Control Card */}
        <DrawControlCard
          event={event}
          stats={stats}
          generating={confirmState.open && confirmState.type === 'generate_draw' && confirmState.loading}
          onRequestGenerate={() =>
            setConfirmState({ open: true, type: 'generate_draw', target: null, loading: false })
          }
        />

        {/* Privacy Notice */}
        <div className="flex items-start gap-3 rounded-2xl border border-champagne-400/25 bg-forest-900/80 px-5 py-4 text-xs text-cream-200">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-champagne-300" />
          <p>
            <strong className="text-white">Administrator Privacy &amp; Role Separation:</strong>{' '}
            Your organizer account (<span className="font-mono">@{profile?.username}</span>) is
            exclusively for managing this event and is excluded from the Secret Santa draw. You
            cannot view any Secret Santa pairs or recipient names.
          </p>
        </div>

        {/* Participant Management Table */}
        <div className="festive-card overflow-hidden text-forest-950">
          <div className="border-b border-cream-300 p-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h2 className="font-display text-xl font-bold text-forest-950">
                  Family Participants ({filteredParticipants.length})
                </h2>
                <p className="text-xs text-forest-600">
                  Manage the {familyCapacity} family member accounts (adults and children). Admin
                  accounts are excluded.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:w-56 sm:flex-initial">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name or username..."
                    className="w-full rounded-xl border border-cream-300 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-forest-700"
                  />
                </div>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  aria-label="Filter by category"
                  className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-medium outline-none"
                >
                  <option value="all">All Ages</option>
                  <option value="adult">Adults</option>
                  <option value="child">Children</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by account status"
                  className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-medium outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="disabled">Disabled</option>
                </select>

                <select
                  value={revealFilter}
                  onChange={(e) => setRevealFilter(e.target.value)}
                  aria-label="Filter by reveal status"
                  className="rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-medium outline-none"
                >
                  <option value="all">All Reveals</option>
                  <option value="revealed">Revealed</option>
                  <option value="unrevealed">Not Revealed</option>
                </select>
              </div>
            </div>
          </div>

          {filteredParticipants.length === 0 ? (
            <div className="p-10 text-center text-sm text-forest-600">
              {participants.length === 0
                ? 'No family members added yet. Click "Add Participant" to add family members.'
                : 'No participants match your current filters.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-cream-300 bg-cream-100/80 text-[11px] font-bold uppercase tracking-wider text-forest-700">
                  <tr>
                    <th className="px-5 py-3.5">Participant</th>
                    <th className="px-4 py-3.5">Username</th>
                    <th className="px-4 py-3.5">Account</th>
                    <th className="px-4 py-3.5">Reveal Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {filteredParticipants.map((p) => (
                    <tr key={p.id} className="transition hover:bg-cream-100/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-forest-950">{p.full_name}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              p.participant_type === 'child'
                                ? 'bg-champagne-100 text-champagne-800'
                                : 'bg-forest-100 text-forest-800'
                            }`}
                          >
                            {p.participant_type}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs text-forest-700">
                        @{p.username}
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            p.account_status === 'active'
                              ? 'bg-forest-100 text-forest-800'
                              : 'bg-crimson-100 text-crimson-800'
                          }`}
                        >
                          {p.account_status === 'active' ? 'Active' : 'Disabled'}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        {!drawCompleted ? (
                          <span className="text-xs text-forest-500">Waiting for draw</span>
                        ) : p.has_revealed ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-champagne-100 px-2.5 py-0.5 text-xs font-semibold text-champagne-900">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Revealed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-cream-200 px-2.5 py-0.5 text-xs font-medium text-forest-700">
                            <Lock className="h-3 w-3" />
                            Not Revealed
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            title="Edit details"
                            onClick={() => {
                              setModalError('');
                              setParticipantModal({
                                open: true,
                                mode: 'edit',
                                participant: p,
                              });
                            }}
                            className="rounded-lg border border-cream-300 bg-white p-1.5 text-forest-700 transition hover:bg-cream-200"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            title="Reset password"
                            onClick={() => {
                              setModalError('');
                              setParticipantModal({
                                open: true,
                                mode: 'reset_password',
                                participant: p,
                              });
                            }}
                            className="rounded-lg border border-cream-300 bg-white p-1.5 text-forest-700 transition hover:bg-cream-200"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            title={
                              p.account_status === 'active'
                                ? 'Deactivate account'
                                : 'Activate account'
                            }
                            onClick={() =>
                              setConfirmState({
                                open: true,
                                type: 'toggle_status',
                                target: p,
                                loading: false,
                              })
                            }
                            className="rounded-lg border border-cream-300 bg-white p-1.5 text-forest-700 transition hover:bg-cream-200"
                          >
                            {p.account_status === 'active' ? (
                              <UserX className="h-3.5 w-3.5 text-crimson-700" />
                            ) : (
                              <UserCheck className="h-3.5 w-3.5 text-forest-700" />
                            )}
                          </button>

                          {!drawCompleted && (
                            <button
                              type="button"
                              title="Remove participant"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  type: 'delete',
                                  target: p,
                                  loading: false,
                                })
                              }
                              className="rounded-lg border border-crimson-200 bg-crimson-50 p-1.5 text-crimson-700 transition hover:bg-crimson-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {drawCompleted && (
            <div className="flex items-center gap-2 border-t border-cream-300 bg-cream-100 px-5 py-3 text-xs text-forest-700">
              <ShieldAlert className="h-4 w-4 text-champagne-700" />
              <span>
                Adding or deleting participants is locked because the Secret Santa draw has already
                been generated. You can still reset passwords or disable accounts.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <ParticipantModal
        open={participantModal.open}
        mode={participantModal.mode}
        participant={participantModal.participant}
        existingUsernames={existingUsernames}
        drawCompleted={drawCompleted}
        loading={modalLoading}
        serverError={modalError}
        onClose={() => setParticipantModal({ open: false, mode: 'create', participant: null })}
        onSubmit={handleParticipantSubmit}
      />

      <CredentialsModal
        open={credentialsOpen}
        entries={sessionCredentials}
        onClose={() => setCredentialsOpen(false)}
      />

      <EventSettingsModal
        open={eventModalOpen}
        event={event}
        loading={eventSaving}
        error={eventError}
        onClose={() => setEventModalOpen(false)}
        onSave={handleSaveEventSettings}
      />

      <ConfirmDialog
        open={confirmState.open}
        loading={confirmState.loading}
        variant={confirmState.type === 'toggle_status' ? 'warning' : 'danger'}
        title={
          confirmState.type === 'generate_draw'
            ? 'Generate Secret Santa Draw?'
            : confirmState.type === 'delete'
              ? `Remove ${confirmState.target?.full_name}?`
              : confirmState.target?.account_status === 'active'
                ? `Disable ${confirmState.target?.full_name}'s Account?`
                : `Activate ${confirmState.target?.full_name}'s Account?`
        }
        description={
          confirmState.type === 'generate_draw'
            ? `This will randomly pair all ${familyCapacity} active family members (admin excluded). Once generated, the draw is permanent, cannot be rerun, and even you as the organizer will never be able to see who got whom.`
            : confirmState.type === 'delete'
              ? 'This permanently removes their account before the draw. This action cannot be undone.'
              : confirmState.target?.account_status === 'active'
                ? 'A disabled user cannot log in and will be excluded from the draw.'
                : 'Re-enabling this account allows the family member to log in again.'
        }
        confirmLabel={
          confirmState.type === 'generate_draw'
            ? 'Yes, Generate Draw Permanently'
            : confirmState.type === 'delete'
              ? 'Remove Participant'
              : 'Confirm'
        }
        onCancel={() =>
          setConfirmState({ open: false, type: null, target: null, loading: false })
        }
        onConfirm={handleConfirmAction}
      />

      <ToastNotification toast={toast} onClose={() => setToast(null)} />
    </DashboardLayout>
  );
}
