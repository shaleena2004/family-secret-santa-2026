import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { User } from '../models/User.js';
import { RevokedToken } from '../models/RevokedToken.js';
import { AppError } from '../utils/errors.js';

export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError('UNAUTHORIZED', 'Missing or invalid authorization token.', 401));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError('UNAUTHORIZED', 'Authorization token is required.', 401));
    }

    const { jwtSecret } = getEnv();
    let decoded;
    try {
      decoded = jwt.verify(token, jwtSecret);
    } catch {
      return next(new AppError('UNAUTHORIZED', 'Your session has expired. Please log in again.', 401));
    }

    if (!decoded?.sub) {
      return next(new AppError('UNAUTHORIZED', 'Invalid authentication token.', 401));
    }

    if (decoded.jti) {
      const revoked = await RevokedToken.exists({ jti: decoded.jti });
      if (revoked) {
        return next(
          new AppError('UNAUTHORIZED', 'Your session has been logged out. Please log in again.', 401),
        );
      }
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return next(new AppError('UNAUTHORIZED', 'Account no longer exists.', 401));
    }

    if (typeof decoded.tokenVersion === 'number' && decoded.tokenVersion !== user.tokenVersion) {
      return next(
        new AppError('UNAUTHORIZED', 'Your credentials changed. Please log in again.', 401),
      );
    }

    if (user.accountStatus !== 'active') {
      return next(
        new AppError(
          'ACCOUNT_DISABLED',
          'Your account has been disabled by the family organizer.',
          403,
        ),
      );
    }

    req.user = user;
    req.authToken = decoded;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(
      new AppError('FORBIDDEN', 'Only the family organizer can access this resource.', 403),
    );
  }
  return next();
}
