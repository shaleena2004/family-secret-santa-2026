/**
 * Normalizes a full name into a clean lowercase alphanumeric base and picks
 * the next available username suffix (e.g., amma01, nimal02, putha01).
 */
export function generateUsername(fullName, existingUsernames = []) {
  const existingSet = new Set(
    existingUsernames.map((u) => String(u).trim().toLowerCase()),
  );

  const cleaned = String(fullName || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 16);

  const base = cleaned.length >= 2 ? cleaned : 'family';

  for (let num = 1; num <= 999; num += 1) {
    const suffix = String(num).padStart(2, '0');
    const candidate = `${base}${suffix}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }

  return `${base}${Date.now().toString().slice(-4)}`;
}

/**
 * Generates a strong, readable temporary password using CSPRNG.
 * Avoids visually ambiguous characters (0, O, 1, l, I).
 */
export function generateTempPassword(length = 12) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%*';
  const all = upper + lower + digits + symbols;

  const pick = (charset) => {
    const arr = new Uint32Array(1);
    const limit = 0x100000000 - (0x100000000 % charset.length);
    while (true) {
      globalThis.crypto.getRandomValues(arr);
      if (arr[0] < limit) {
        return charset[arr[0] % charset.length];
      }
    }
  };

  const targetLength = Math.max(8, length);
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  for (let i = chars.length; i < targetLength; i += 1) {
    chars.push(pick(all));
  }

  // Shuffle with CSPRNG Fisher-Yates
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const arr = new Uint32Array(1);
    const limit = 0x100000000 - (0x100000000 % (i + 1));
    let j = 0;
    while (true) {
      globalThis.crypto.getRandomValues(arr);
      if (arr[0] < limit) {
        j = arr[0] % (i + 1);
        break;
      }
    }
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

/**
 * Validates participant creation or edit inputs.
 */
export function validateParticipantInput({ fullName, username, password, isEdit = false }) {
  const errors = {};
  const trimmedName = String(fullName || '').trim();
  const cleanUsername = String(username || '').trim().toLowerCase();

  if (trimmedName.length < 1 || trimmedName.length > 80) {
    errors.fullName = 'Full name must be between 1 and 80 characters.';
  }

  if (!/^[a-z0-9_]{3,32}$/.test(cleanUsername)) {
    errors.username =
      'Username must be 3-32 characters using only lowercase letters, numbers, or underscores.';
  }

  if (!isEdit) {
    if (!password || String(password).length < 8) {
      errors.password = 'Temporary password must be at least 8 characters.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

function escapeCsvCell(value) {
  let str = String(value ?? '');
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Builds a CSV string for newly generated or reset credentials in the current session.
 */
export function buildCredentialsCsv(entries = [], siteUrl = '') {
  const header = ['Full Name', 'Username', 'Temporary Password', 'Category', 'Website URL'];
  const rows = entries.map((item) => [
    escapeCsvCell(item.full_name),
    escapeCsvCell(item.username),
    escapeCsvCell(item.password),
    escapeCsvCell(item.participant_type === 'child' ? 'Child' : 'Adult'),
    escapeCsvCell(siteUrl || (typeof window !== 'undefined' ? window.location.origin : '')),
  ]);

  return [header.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
}

/**
 * Formats a WhatsApp-friendly credential message for a family member or parent.
 */
export function formatCredentialMessage({ fullName, username, password, siteUrl }) {
  const url = siteUrl || (typeof window !== 'undefined' ? window.location.origin : 'https://family-secret-santa.vercel.app');
  return [
    `🎄 *Family Secret Santa 2026* 🎁`,
    ``,
    `Hi ${fullName}! Here are your private Secret Santa login details:`,
    `🌐 Website: ${url}/login`,
    `👤 Username: ${username}`,
    `🔑 Password: ${password}`,
    ``,
    `Note: You can only reveal your Secret Santa person ONCE, so keep a note of the name when you open your gift box!`,
  ].join('\n');
}
