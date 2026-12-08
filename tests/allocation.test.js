import { describe, expect, it } from 'vitest';
import { generateDerangementPairs } from '../src/utils/allocation';

function assertValidDerangement(participantIds, pairs) {
  expect(pairs).toHaveLength(participantIds.length);

  const givers = new Set();
  const recipients = new Set();

  for (const pair of pairs) {
    // Nobody receives themselves
    expect(pair.giverId).not.toBe(pair.recipientId);
    givers.add(pair.giverId);
    recipients.add(pair.recipientId);
  }

  // Every participant gives exactly 1 gift and receives exactly 1 gift, no duplicates
  expect(givers.size).toBe(participantIds.length);
  expect(recipients.size).toBe(participantIds.length);

  for (const id of participantIds) {
    expect(givers.has(id)).toBe(true);
    expect(recipients.has(id)).toBe(true);
  }
}

describe('Secret Santa Derangement Allocation Algorithm', () => {
  it.each([2, 10, 32, 50])(
    'produces a mathematically valid derangement for %i participants',
    (count) => {
      const ids = Array.from({ length: count }, (_, idx) => `user-${idx + 1}`);
      for (let run = 0; run < 40; run += 1) {
        const pairs = generateDerangementPairs(ids);
        assertValidDerangement(ids, pairs);
      }
    },
  );

  it('produces randomized, non-deterministic assignments for 32 participants', () => {
    const ids = Array.from({ length: 32 }, (_, idx) => `family-${idx + 1}`);
    const signatures = new Set();

    for (let i = 0; i < 20; i += 1) {
      const pairs = generateDerangementPairs(ids);
      assertValidDerangement(ids, pairs);
      signatures.add(pairs.map((p) => `${p.giverId}->${p.recipientId}`).join('|'));
    }

    expect(signatures.size).toBeGreaterThan(15);
  });

  it('rejects fewer than 2 participants or duplicate IDs', () => {
    expect(() => generateDerangementPairs([])).toThrow();
    expect(() => generateDerangementPairs(['only-one'])).toThrow();
    expect(() => generateDerangementPairs(['a', 'a', 'b'])).toThrow();
  });
});
