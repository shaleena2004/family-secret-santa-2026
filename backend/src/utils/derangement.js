import crypto from 'node:crypto';

/**
 * Generates a uniform random derangement using Node.js CSPRNG (crypto.randomInt)
 * and Fisher-Yates shuffle with rejection sampling.
 *
 * Guarantees:
 * - Every participant gives exactly 1 gift.
 * - Every participant receives exactly 1 gift.
 * - Nobody is assigned to themselves (giverId !== recipientId).
 * - No duplicate recipients.
 *
 * @param {Array<string>} participantIds
 * @returns {Array<{ giverId: string, recipientId: string }>}
 */
export function generateDerangementPairs(participantIds) {
  if (!Array.isArray(participantIds)) {
    throw new Error('Participant IDs must be an array.');
  }

  const normalizedIds = participantIds.map((id) => String(id));
  const uniqueIds = [...new Set(normalizedIds)];

  if (uniqueIds.length !== normalizedIds.length) {
    throw new Error('Duplicate participant IDs detected.');
  }

  const n = uniqueIds.length;
  if (n < 2) {
    throw new Error('At least 2 active participants are required for a Secret Santa draw.');
  }

  const maxAttempts = 2000;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const recipients = [...uniqueIds];

    for (let i = n - 1; i >= 1; i -= 1) {
      const j = crypto.randomInt(0, i + 1);
      const tmp = recipients[i];
      recipients[i] = recipients[j];
      recipients[j] = tmp;
    }

    let isDerangement = true;
    for (let i = 0; i < n; i += 1) {
      if (recipients[i] === uniqueIds[i]) {
        isDerangement = false;
        break;
      }
    }

    if (isDerangement) {
      return uniqueIds.map((giverId, idx) => ({
        giverId,
        recipientId: recipients[idx],
      }));
    }
  }

  throw new Error('Failed to generate a valid derangement within maximum attempts.');
}
