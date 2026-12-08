import { describe, expect, it } from 'vitest';
import { generateDerangementPairs } from '../src/utils/allocation';

/**
 * Simulates the server-side draw + reveal state machine to verify
 * admin exclusion, one-time reveal, admin secrecy, and idempotent draw constraints.
 */
function createSecretSantaBackendSimulator(participants) {
  const profiles = new Map(participants.map((p) => [p.id, { ...p }]));
  let drawStatus = 'pending';
  const assignments = new Map(); // giver_id -> { giver_id, recipient_id, revealed_at }

  return {
    generateDraw(callerId) {
      const caller = profiles.get(callerId);
      if (!caller || caller.role !== 'admin' || caller.account_status !== 'active') {
        throw new Error('FORBIDDEN');
      }
      if (drawStatus === 'completed') {
        throw new Error('DRAW_ALREADY_COMPLETED');
      }
      // Exclude admin/organizer accounts from draw eligibility
      const eligibleIds = [...profiles.values()]
        .filter((p) => p.role === 'member' && p.account_status === 'active')
        .map((p) => p.id);

      const pairs = generateDerangementPairs(eligibleIds);
      for (const pair of pairs) {
        assignments.set(pair.giverId, {
          giver_id: pair.giverId,
          recipient_id: pair.recipientId,
          revealed_at: null,
        });
      }
      drawStatus = 'completed';

      return {
        success: true,
        message: 'Secret Santa draw successfully generated!',
        total_participants: eligibleIds.length,
        draw_status: 'completed',
      };
    },

    getAdminSummary(callerId) {
      const caller = profiles.get(callerId);
      if (!caller || caller.role !== 'admin' || caller.account_status !== 'active') {
        throw new Error('FORBIDDEN');
      }
      let revealedCount = 0;
      for (const row of assignments.values()) {
        if (row.revealed_at) revealedCount += 1;
      }
      return {
        draw_status: drawStatus,
        revealed_count: revealedCount,
        participants: [...profiles.values()]
          .filter((p) => p.role === 'member')
          .map((p) => ({
            id: p.id,
            full_name: p.full_name,
            has_revealed: Boolean(assignments.get(p.id)?.revealed_at),
          })),
      };
    },

    revealMyAssignment(authenticatedUserId) {
      const user = profiles.get(authenticatedUserId);
      if (!user || user.account_status !== 'active') {
        throw new Error('ACCOUNT_DISABLED');
      }
      if (user.role === 'admin') {
        throw new Error('ADMIN_NOT_ELIGIBLE');
      }
      if (drawStatus !== 'completed') {
        throw new Error('DRAW_NOT_READY');
      }
      const row = assignments.get(authenticatedUserId);
      if (!row) {
        throw new Error('NO_ASSIGNMENT_FOUND');
      }
      if (row.revealed_at !== null) {
        throw new Error('ALREADY_REVEALED');
      }
      row.revealed_at = new Date().toISOString();
      const recipient = profiles.get(row.recipient_id);
      return {
        recipient_name: recipient.full_name,
        revealed_at: row.revealed_at,
      };
    },
  };
}

describe('Backend Authorization, Admin Exclusion & One-Time Reveal Rules', () => {
  const family = [
    { id: 'admin-1', full_name: 'Organizer', role: 'admin', account_status: 'active' },
    ...Array.from({ length: 32 }, (_, idx) => ({
      id: `member-${idx + 1}`,
      full_name: `Family Member ${idx + 1}`,
      role: 'member',
      account_status: 'active',
    })),
  ];

  it('blocks non-admin from generating the draw, excludes admin, and blocks second draw generation', () => {
    const backend = createSecretSantaBackendSimulator(family);

    expect(() => backend.generateDraw('member-1')).toThrow('FORBIDDEN');

    const drawResult = backend.generateDraw('admin-1');
    expect(drawResult.success).toBe(true);
    expect(drawResult.total_participants).toBe(32);
    expect(JSON.stringify(drawResult)).not.toContain('recipient');

    expect(() => backend.generateDraw('admin-1')).toThrow('DRAW_ALREADY_COMPLETED');
  });

  it('excludes admin from participant list and reveal while keeping admin secrecy intact', () => {
    const backend = createSecretSantaBackendSimulator(family);
    backend.generateDraw('admin-1');

    const summary = backend.getAdminSummary('admin-1');
    expect(summary.participants).toHaveLength(32);
    expect(summary.participants.some((p) => p.id === 'admin-1')).toBe(false);
    for (const p of summary.participants) {
      expect(p.recipient_id).toBeUndefined();
      expect(p.recipient_name).toBeUndefined();
    }

    expect(() => backend.revealMyAssignment('admin-1')).toThrow('ADMIN_NOT_ELIGIBLE');
  });

  it('enforces strict one-time reveal per member across 32 family members (admin excluded)', () => {
    const backend = createSecretSantaBackendSimulator(family);
    backend.generateDraw('admin-1');

    const members = family.filter((p) => p.role === 'member');
    const revealedNames = new Set();
    for (const person of members) {
      const res = backend.revealMyAssignment(person.id);
      expect(res.recipient_name).not.toBe(person.full_name);
      expect(res.recipient_name).not.toBe('Organizer');
      revealedNames.add(res.recipient_name);

      expect(() => backend.revealMyAssignment(person.id)).toThrow('ALREADY_REVEALED');
    }

    expect(revealedNames.size).toBe(32);
  });

  it('blocks disabled accounts from revealing', () => {
    const withDisabled = [
      ...family,
      { id: 'disabled-1', full_name: 'Disabled User', role: 'member', account_status: 'disabled' },
    ];
    const backend = createSecretSantaBackendSimulator(withDisabled);
    backend.generateDraw('admin-1');

    expect(() => backend.revealMyAssignment('disabled-1')).toThrow('ACCOUNT_DISABLED');
  });
});
