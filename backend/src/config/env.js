import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const DEFAULT_MONGODB_DB_NAME = 'family_secret_santa_2026';

if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}

export function getEnv() {
  const configuredDbName = (process.env.MONGODB_DB_NAME || '').trim();

  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT) || 5001,
    mongodbUri: process.env.MONGODB_URI || '',
    mongodbDbName: configuredDbName || DEFAULT_MONGODB_DB_NAME,
    jwtSecret: process.env.JWT_SECRET || '',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
    adminBootstrapSecret: process.env.ADMIN_BOOTSTRAP_SECRET || '',
    bcryptRounds: process.env.NODE_ENV === 'test' ? 10 : 12,
  };
}

export function validateEnv() {
  const env = getEnv();
  const missing = [];
  if (!env.mongodbUri) missing.push('MONGODB_URI');
  if (!env.jwtSecret || env.jwtSecret.length < 16) missing.push('JWT_SECRET (at least 16 chars)');

  if (/[\s/\\."$*<>:|?]/.test(env.mongodbDbName)) {
    missing.push('MONGODB_DB_NAME (invalid characters)');
  }

  if (missing.length > 0) {
    throw new Error(`Missing or invalid environment variables: ${missing.join(', ')}`);
  }
  return env;
}
