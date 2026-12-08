/**
 * Cryptographically secure unbiased random integer in [0, maxExclusive - 1].
 * Uses rejection sampling over 32-bit unsigned ints to eliminate modulo bias.
 */
export function secureRandomInt(maxExclusive) {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error('maxExclusive must be a positive integer');
  }
  if (maxExclusive === 1) return 0;

  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Cryptographically secure random generator is unavailable');
  }

  const range = 0x100000000; // 2^32
  const limit = range - (range % maxExclusive);
  const buffer = new Uint32Array(1);

  while (true) {
    cryptoObj.getRandomValues(buffer);
    const value = buffer[0];
    if (value < limit) {
      return value % maxExclusive;
    }
  }
}

/**
 * Generates a uniform random derangement using CSPRNG Fisher-Yates + rejection sampling.
 * Matches the exact algorithm implemented in PostgreSQL's generate_secret_santa_draw().
 *
 * @param {Array<string>} participantIds
 * @returns {Array<{ giverId: string, recipientId: string }>}
 */
export function generateDerangementPairs(participantIds) {
  if (!Array.isArray(participantIds)) {
    throw new Error('Participant IDs must be an array.');
  }

  const uniqueIds = [...new Set(participantIds)];
  if (uniqueIds.length !== participantIds.length) {
    throw new Error('Duplicate participant IDs detected.');
  }

  const n = uniqueIds.length;
  if (n < 2) {
    throw new Error('At least 2 participants are required for a Secret Santa draw.');
  }

  const maxAttempts = 2000;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const recipients = [...uniqueIds];

    for (let i = n - 1; i >= 1; i -= 1) {
      const j = secureRandomInt(i + 1);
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
