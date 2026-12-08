import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { getEnv } from '../config/env.js';
import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { RevokedToken } from '../models/RevokedToken.js';
import { AppError } from '../utils/errors.js';
import { serializeUser } from '../utils/serializers.js';
import { getOrCreateActiveEvent } from './eventService.js';

function constantTimeEqual(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function hashPassword(plainPassword) {
  const { bcryptRounds } = getEnv();
  return bcrypt.hash(plainPassword, bcryptRounds);
}

export async function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

export function signAccessToken(user) {
  const { jwtSecret, jwtExpiresIn } = getEnv();
  const jti = crypto.randomUUID();
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion || 0,
    },
    jwtSecret,
    {
      expiresIn: jwtExpiresIn,
      jwtid: jti,
    },
  );
}

export async function loginWithUsername(username, password) {
  const cleanUsername = String(username || '').trim().toLowerCase();
  const user = await User.findOne({ username: cleanUsername }).select('+passwordHash');

  if (!user) {
    throw new AppError(
      'INVALID_CREDENTIALS',
      'Incorrect username or password. Please check with the family organizer.',
      401,
    );
  }

  const passwordValid = await verifyPassword(password, user.passwordHash);
  if (!passwordValid) {
    throw new AppError(
      'INVALID_CREDENTIALS',
      'Incorrect username or password. Please check with the family organizer.',
      401,
    );
  }

  if (user.accountStatus !== 'active') {
    throw new AppError(
      'ACCOUNT_DISABLED',
      'Your account is currently disabled. Please contact the family organizer.',
      403,
    );
  }

  const token = signAccessToken(user);

  return {
    token,
    profile: serializeUser(user),
  };
}

export async function logoutToken(decodedToken) {
  if (!decodedToken?.jti || !decodedToken?.exp) {
    return;
  }

  await RevokedToken.updateOne(
    { jti: decodedToken.jti },
    {
      $setOnInsert: {
        jti: decodedToken.jti,
        expiresAt: new Date(decodedToken.exp * 1000),
      },
    },
    { upsert: true },
  );
}

export async function bootstrapAdmin({ providedSecret, fullName, username, password, isChild }) {
  const { adminBootstrapSecret } = getEnv();
  if (!adminBootstrapSecret || adminBootstrapSecret.length < 16) {
    throw new AppError(
      'BOOTSTRAP_NOT_CONFIGURED',
      'ADMIN_BOOTSTRAP_SECRET is not configured on the server.',
      500,
    );
  }

  if (!providedSecret || !constantTimeEqual(providedSecret, adminBootstrapSecret)) {
    throw new AppError('UNAUTHORIZED', 'Invalid bootstrap secret.', 401);
  }

  const passwordHash = await hashPassword(password);
  const session = await mongoose.startSession();

  let createdAdmin;
  try {
    await session.withTransaction(async () => {
      const event = await getOrCreateActiveEvent(session);

      const existingAdminCount = await User.countDocuments({ role: 'admin' }).session(session);
      if (existingAdminCount > 0) {
        throw new AppError(
          'ADMIN_ALREADY_EXISTS',
          'An organizer account already exists. Bootstrap is permanently locked.',
          409,
        );
      }

      const lockedEvent = await Event.findOneAndUpdate(
        { _id: event._id, adminBootstrapped: { $ne: true } },
        { $set: { adminBootstrapped: true } },
        { new: true, session },
      );

      if (!lockedEvent) {
        throw new AppError(
          'ADMIN_ALREADY_EXISTS',
          'An organizer account already exists. Bootstrap is permanently locked.',
          409,
        );
      }

      const duplicateUser = await User.exists({ username }).session(session);
      if (duplicateUser) {
        throw new AppError('DUPLICATE_USERNAME', `Username "${username}" is already taken.`, 409);
      }

      const [user] = await User.create(
        [
          {
            fullName,
            username,
            passwordHash,
            role: 'admin',
            accountStatus: 'active',
            isChild: Boolean(isChild),
            hasRevealed: false,
          },
        ],
        { session },
      );

      createdAdmin = user;
    });
  } finally {
    await session.endSession();
  }

  return {
    message: 'Initial organizer account created successfully.',
    admin: serializeUser(createdAdmin),
  };
}
