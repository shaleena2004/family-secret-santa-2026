import { ApiError, apiRequest, isApiConfigured } from '../lib/apiClient';
import { authService } from './authService';

export const DEFAULT_EVENT_INFO = {
  event_name: 'Family Christmas Party 2026',
  gift_budget_min: 1000,
  gift_budget_max: 2000,
  currency: 'LKR',
  event_date: '2026-12-25T18:30:00+05:30',
  venue: 'Colombo Family Home',
  target_participants: 32,
};

export const memberService = {
  async getPublicEventInfo() {
    if (!isApiConfigured) {
      return DEFAULT_EVENT_INFO;
    }
    try {
      const data = await apiRequest('/api/event/public', {
        method: 'GET',
        includeAuth: false,
      });
      return data || DEFAULT_EVENT_INFO;
    } catch {
      return DEFAULT_EVENT_INFO;
    }
  },

  async getMySantaStatus() {
    const token = authService.getAccessToken();
    if (!token) {
      throw new ApiError('UNAUTHORIZED', 'Please log in to view your Secret Santa dashboard.', 401);
    }

    return apiRequest('/api/member/status', {
      method: 'GET',
      token,
    });
  },

  async revealMyAssignment() {
    const token = authService.getAccessToken();
    if (!token) {
      throw new ApiError('UNAUTHORIZED', 'Please log in again to reveal your Secret Santa.', 401);
    }

    return apiRequest('/api/member/reveal', {
      method: 'POST',
      token,
    });
  },
};
