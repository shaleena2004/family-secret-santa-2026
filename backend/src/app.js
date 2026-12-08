import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { getEnv } from './config/env.js';
import { apiLimiter } from './middleware/rateLimitMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import memberRoutes from './routes/memberRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

export function createApp() {
  const app = express();
  const { clientUrl, nodeEnv } = getEnv();

  const configuredOrigins = clientUrl
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const allowedOrigins = new Set(configuredOrigins);
  if (nodeEnv !== 'production') {
    for (const origin of configuredOrigins) {
      if (origin.includes('localhost')) {
        allowedOrigins.add(origin.replace('localhost', '127.0.0.1'));
      } else if (origin.includes('127.0.0.1')) {
        allowedOrigins.add(origin.replace('127.0.0.1', 'localhost'));
      }
    }
  }

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      hsts: nodeEnv === 'production',
    }),
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const normalizedOrigin = origin.replace(/\/+$/, '');
        if (allowedOrigins.has('*') || allowedOrigins.has(normalizedOrigin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'x-bootstrap-secret',
        'Cache-Control',
        'Pragma',
      ],
      credentials: false,
    }),
  );

  app.use(express.json({ limit: '64kb' }));

  // Public health check endpoint (never gated behind auth or rate limits)
  app.get('/api/health', (_req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.status(dbConnected ? 200 : 503).json({
      ok: dbConnected,
      status: dbConnected ? 'healthy' : 'degraded',
      database: dbConnected ? 'connected' : 'disconnected',
      databaseName: dbConnected ? mongoose.connection.name : null,
    });
  });

  app.use('/api', apiLimiter);

  const noStoreHeaders = (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Vary', 'Authorization');
    next();
  };

  app.use('/api/auth', noStoreHeaders, authRoutes);
  app.use('/api/event', eventRoutes);
  app.use('/api/member', noStoreHeaders, memberRoutes);
  app.use('/api/admin', noStoreHeaders, adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
