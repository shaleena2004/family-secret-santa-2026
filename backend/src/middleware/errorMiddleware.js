import { AppError } from '../utils/errors.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'API endpoint not found.',
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      error: {
        code: 'DUPLICATE_KEY',
        message: `A record with this ${field} already exists.`,
      },
    });
  }

  if (err?.name === 'ValidationError') {
    const firstErr = Object.values(err.errors || {})[0];
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: firstErr?.message || 'Invalid data provided.',
      },
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body.',
      },
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled server error:', err);
  }

  return res.status(500).json({
    error: {
      code: 'SERVER_ERROR',
      message: 'An unexpected server error occurred. Please try again.',
    },
  });
}
