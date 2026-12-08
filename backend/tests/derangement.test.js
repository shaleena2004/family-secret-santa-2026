import { describe, expect, it } from 'vitest';
import { generateDerangementPairs } from '../src/utils/derangement.js';

describe('Backend CSPRNG Derangement Algorithm', () => {
  it.each([2, 10, 32, 50])(
    'produces a valid derangement with no self-gifts or duplicate recipients for %i participants',
    (count) => {
      const ids = Array.from({ length: count }, (_, idx) => `user-${idx + 1}`);
      for (let run = 0; run < 30; run += 1) {
        const pairs = generateDerangementPairs(ids);
        expect(pairs).toHaveLength(count);

        const givers = new Set();
        const recipients = new Set();
        for (const pair of pairs) {
          expect(pair.giverId).not.toBe(pair.recipientId);
          givers.add(pair.giverId);
          recipients.add(pair.recipientId);
        }
        expect(givers.size).toBe(count);
        expect(recipients.size).toBe(count);
      }
    },
  );

  it('rejects fewer than 2 participants or duplicate IDs', () => {
    expect(() => generateDerangementPairs([])).toThrow();
    expect(() => generateDerangementPairs(['only-one'])).toThrow();
    expect(() => generateDerangementPairs(['a', 'a', 'b'])).toThrow();
  });
});
