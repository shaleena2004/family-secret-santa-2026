import { ApiError, apiRequest } from '../lib/apiClient';
import { authService } from './authService';

function requireToken() {
  const token = authService.getAccessToken();
  if (!token) {
    throw new ApiError('UNAUTHORIZED', 'Organizer session expired. Please log in again.', 401);
  }
  return token;
}

export const adminService = {
  async getDashboardSummary() {
    const token = requireToken();
    return apiRequest('/api/admin/summary', {
      method: 'GET',
      token,
    });
  },

  async getParticipants() {
    const token = requireToken();
    const data = await apiRequest('/api/admin/participants', {
      method: 'GET',
      token,
    });
    return data?.participants || [];
  },

  async createParticipant({ full_name, username, password, participant_type, role = 'member' }) {
    const token = requireToken();
    return apiRequest('/api/admin/participants', {
      method: 'POST',
      token,
      body: {
        full_name,
        username,
        password,
        participant_type,
        role,
      },
    });
  },

  async updateParticipant({ id, full_name, username, participant_type, role }) {
    const token = requireToken();
    return apiRequest(`/api/admin/participants/${encodeURIComponent(id)}`, {
      method: 'PUT',
      token,
      body: {
        full_name,
        username,
        participant_type,
        role,
      },
    });
  },

  async deleteParticipant(id) {
    const token = requireToken();
    return apiRequest(`/api/admin/participants/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
    });
  },

  async resetParticipantPassword(id, new_password) {
    const token = requireToken();
    return apiRequest(`/api/admin/participants/${encodeURIComponent(id)}/reset-password`, {
      method: 'POST',
      token,
      body: { new_password },
    });
  },

  async toggleParticipantStatus(id, account_status) {
    const token = requireToken();
    return apiRequest(`/api/admin/participants/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      token,
      body: { account_status },
    });
  },

  async updateEventSettings(_eventId, updates) {
    const token = requireToken();
    const safePayload = {
      event_name: String(updates.event_name || '').trim(),
      gift_budget_min: Number(updates.gift_budget_min),
      gift_budget_max: Number(updates.gift_budget_max),
      event_date: updates.event_date || null,
      venue: String(updates.venue || '').trim(),
      target_participants: Number(updates.target_participants),
    };

    const data = await apiRequest('/api/admin/event', {
      method: 'PUT',
      token,
      body: safePayload,
    });
    return data?.event;
  },

  async generateDraw() {
    const token = requireToken();
    return apiRequest('/api/admin/draw', {
      method: 'POST',
      token,
    });
  },
};
