import rateLimit from 'express-rate-limit';

function makeLimiter({ windowMs, max, message, keyGenerator }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message,
        },
      });
    },
  });
}

export const apiLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: 'Too many requests from your network. Please wait a moment and try again.',
});

// Keyed per IP + username so a family sharing one home Wi-Fi can all log in safely
export const loginLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  keyGenerator: (req) => {
    const username = String(req.body?.username || '').trim().toLowerCase();
    return `${req.ip}:${username}`;
  },
  message: 'Too many login attempts for this account. Please wait 15 minutes and try again.',
});

// Keyed per authenticated user ID (runs after authenticate middleware)
export const revealLimiter = makeLimiter({
  windowMs: 5 * 60 * 1000,
  max: 15,
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
  message: 'Too many reveal requests. Please wait a few minutes before retrying.',
});

// Keyed per authenticated admin user ID
export const drawLimiter = makeLimiter({
  windowMs: 5 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
  message: 'Too many draw generation requests. Please wait a few minutes before retrying.',
});

export const bootstrapLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many bootstrap attempts. Please wait and try again.',
});
