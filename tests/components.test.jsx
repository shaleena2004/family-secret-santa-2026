import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from '../src/pages/HomePage';
import { MemberDashboardPage } from '../src/pages/MemberDashboardPage';
import { AdminDashboardPage } from '../src/pages/AdminDashboardPage';
import { ProtectedRoute } from '../src/components/common/ProtectedRoute';

const mockUseAuth = vi.fn();
const mockGetPublicEventInfo = vi.fn();
const mockGetMySantaStatus = vi.fn();
const mockRevealMyAssignment = vi.fn();
const mockGetDashboardSummary = vi.fn();
const mockGetParticipants = vi.fn();

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../src/services/adminService', () => ({
  adminService: {
    getDashboardSummary: (...args) => mockGetDashboardSummary(...args),
    getParticipants: (...args) => mockGetParticipants(...args),
  },
}));

vi.mock('../src/services/memberService', () => ({
  DEFAULT_EVENT_INFO: {
    event_name: 'Family Christmas Party 2026',
    gift_budget_min: 1000,
    gift_budget_max: 2000,
    currency: 'LKR',
    event_date: '2026-12-25T18:30:00+05:30',
    venue: 'Colombo Family Home',
    target_participants: 32,
  },
  memberService: {
    getPublicEventInfo: (...args) => mockGetPublicEventInfo(...args),
    getMySantaStatus: (...args) => mockGetMySantaStatus(...args),
    revealMyAssignment: (...args) => mockRevealMyAssignment(...args),
  },
}));

describe('Frontend Routing, Access Control, and One-Time Reveal UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetPublicEventInfo.mockResolvedValue({
      event_name: 'Family Christmas Party 2026',
      gift_budget_min: 1000,
      gift_budget_max: 2000,
      currency: 'LKR',
      event_date: '2026-12-25T18:30:00+05:30',
      venue: 'Colombo Family Home',
      target_participants: 32,
    });
  });

  it('renders public HomePage with event details and no public sign-up', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false, isAdmin: false, loading: false });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: /Family Secret Santa\s*2026/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Rs\. 1,000 – Rs\. 2,000/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: /Family Member Login/i })).toBeInTheDocument();
    expect(screen.queryByText(/Register/i)).not.toBeInTheDocument();
  });

  it('blocks unauthorized users from /admin and unauthenticated users from /dashboard', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false, isAdmin: false, loading: false });
    const { unmount } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <div>Member Secret</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('Login Screen')).toBeInTheDocument();
    unmount();

    mockUseAuth.mockReturnValue({ isAuthenticated: true, isAdmin: false, loading: false });
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/dashboard" element={<div>Member Dashboard Redirect</div>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin>
                <div>Admin Console</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('Member Dashboard Redirect')).toBeInTheDocument();
    expect(screen.queryByText('Admin Console')).not.toBeInTheDocument();
  });

  it('executes one-time reveal on MemberDashboardPage and hides recipient on subsequent login', async () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isAdmin: false,
      loading: false,
      profile: { full_name: 'Nimal', username: 'nimal02', role: 'member', participant_type: 'adult' },
      logout: vi.fn(),
    });

    mockGetMySantaStatus.mockResolvedValueOnce({
      profile: { full_name: 'Nimal', username: 'nimal02', role: 'member', participant_type: 'adult' },
      event: {
        event_name: 'Family Christmas Party 2026',
        gift_budget_min: 1000,
        gift_budget_max: 2000,
        currency: 'LKR',
        event_date: '2026-12-25T18:30:00+05:30',
        venue: 'Colombo Family Home',
        draw_status: 'completed',
      },
      has_assignment: true,
      has_revealed: false,
      revealed_at: null,
    });

    mockRevealMyAssignment.mockResolvedValueOnce({
      recipient_name: 'Amma',
      recipient_type: 'adult',
      revealed_at: '2026-12-10T10:00:00Z',
      gift_budget_min: 1000,
      gift_budget_max: 2000,
      currency: 'LKR',
    });

    const { unmount } = render(
      <MemoryRouter>
        <MemberDashboardPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Your Christmas surprise is ready!/i)).toBeInTheDocument();
    });

    const revealBtn = screen.getByRole('button', { name: /REVEAL MY SECRET SANTA/i });
    fireEvent.click(revealBtn);

    await waitFor(() => {
      expect(screen.getByText(/YOUR SECRET SANTA PERSON IS/i)).toBeInTheDocument();
      expect(screen.getByText('Amma')).toBeInTheDocument();
    });
    unmount();

    // Simulate logging out and logging back in: has_revealed is now true
    mockGetMySantaStatus.mockResolvedValueOnce({
      profile: { full_name: 'Nimal', username: 'nimal02', role: 'member', participant_type: 'adult' },
      event: {
        event_name: 'Family Christmas Party 2026',
        gift_budget_min: 1000,
        gift_budget_max: 2000,
        currency: 'LKR',
        event_date: '2026-12-25T18:30:00+05:30',
        venue: 'Colombo Family Home',
        draw_status: 'completed',
      },
      has_assignment: true,
      has_revealed: true,
      revealed_at: '2026-12-10T10:00:00Z',
    });

    render(
      <MemoryRouter>
        <MemberDashboardPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Your Surprise Has Been Revealed/i)).toBeInTheDocument();
    });
    expect(screen.queryByText('Amma')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /REVEAL MY SECRET SANTA/i })).not.toBeInTheDocument();
  });

  it('redirects admin from member-only /dashboard back to /admin', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isAdmin: true,
      loading: false,
      profile: { role: 'admin', account_status: 'active' },
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/admin" element={<div>Admin Console</div>} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute memberOnly>
                <div>Member Secret</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Admin Console')).toBeInTheDocument();
    expect(screen.queryByText('Member Secret')).not.toBeInTheDocument();
  });

  it('displays Family Members (0/32) and Admin Excluded on AdminDashboardPage', async () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isAdmin: true,
      loading: false,
      profile: {
        id: 'admin-1',
        full_name: 'Family Organizer',
        username: 'organizer01',
        role: 'admin',
        participant_type: 'adult',
      },
      logout: vi.fn(),
    });

    mockGetDashboardSummary.mockResolvedValueOnce({
      event: {
        id: 'evt-1',
        event_name: 'Family Christmas Party 2026',
        gift_budget_min: 1000,
        gift_budget_max: 2000,
        currency: 'LKR',
        event_date: '2026-12-25T18:30:00+05:30',
        venue: 'Colombo Family Home',
        target_participants: 32,
        draw_status: 'pending',
      },
      stats: {
        family_members_count: 0,
        family_member_capacity: 32,
        organizer_count: 1,
        organizer_excluded: true,
        total_draw_participants: 0,
        target_draw_participants: 32,
        family_adult_count: 0,
        family_child_count: 0,
        adult_count: 0,
        child_count: 0,
        disabled_participants: 0,
        revealed_count: 0,
      },
    });

    mockGetParticipants.mockResolvedValueOnce([]);

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('0 / 32')).toBeInTheDocument();
    });
    expect(screen.getAllByText(/Admin Excluded/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/0 \/ 0/)).toBeInTheDocument();
  });
});
