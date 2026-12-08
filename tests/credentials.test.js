import { describe, expect, it } from 'vitest';
import {
  buildCredentialsCsv,
  generateTempPassword,
  generateUsername,
  validateParticipantInput,
} from '../src/utils/credentials';

describe('Participant Credential & Validation Utilities', () => {
  it('generates clean unique usernames like amma01 and avoids collisions', () => {
    const first = generateUsername('Amma', []);
    expect(first).toBe('amma01');

    const second = generateUsername('Amma', ['amma01']);
    expect(second).toBe('amma02');

    const child = generateUsername('Little Putha', ['amma01', 'amma02']);
    expect(child).toBe('littleputha01');
  });

  it('generates strong temporary passwords meeting complexity rules', () => {
    const passwords = new Set();
    for (let i = 0; i < 25; i += 1) {
      const pw = generateTempPassword(12);
      expect(pw.length).toBe(12);
      expect(/[A-Z]/.test(pw)).toBe(true);
      expect(/[a-z]/.test(pw)).toBe(true);
      expect(/[0-9]/.test(pw)).toBe(true);
      expect(/[!@#$%*]/.test(pw)).toBe(true);
      passwords.add(pw);
    }
    expect(passwords.size).toBe(25);
  });

  it('validates participant fields properly', () => {
    expect(
      validateParticipantInput({
        fullName: 'Nimal',
        username: 'nimal02',
        password: 'StrongPassword!2',
      }).valid,
    ).toBe(true);

    const invalid = validateParticipantInput({
      fullName: '',
      username: 'Bad User!',
      password: '123',
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.fullName).toBeDefined();
    expect(invalid.errors.username).toBeDefined();
    expect(invalid.errors.password).toBeDefined();
  });

  it('neutralizes CSV formula injection in exported credentials', () => {
    const csv = buildCredentialsCsv(
      [
        {
          full_name: '=CMD|calc',
          username: 'nimal02',
          password: '+Dangerous123',
          participant_type: 'adult',
        },
      ],
      'https://family-secret-santa.vercel.app',
    );
    expect(csv).toContain("'=CMD|calc");
    expect(csv).toContain("'+Dangerous123");
  });
});
