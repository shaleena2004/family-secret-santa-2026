import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-that-is-sufficiently-long-2026';
process.env.CLIENT_URL = 'http://localhost:5173';

const { DEFAULT_MONGODB_DB_NAME, getEnv, validateEnv } = await import('../src/config/env.js');
const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { Event } = await import('../src/models/Event.js');
const { getOrCreateActiveEvent } = await import('../src/services/eventService.js');

let replSet;
const originalDbName = process.env.MONGODB_DB_NAME;
const originalUri = process.env.MONGODB_URI;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
}, 60000);

afterEach(async () => {
  await disconnectDB();
  if (originalDbName === undefined) delete process.env.MONGODB_DB_NAME;
  else process.env.MONGODB_DB_NAME = originalDbName;

  if (originalUri === undefined) delete process.env.MONGODB_URI;
  else process.env.MONGODB_URI = originalUri;
});

afterAll(async () => {
  await disconnectDB();
  if (replSet) {
    await replSet.stop();
  }
});

describe('MongoDB Database Selection (MONGODB_DB_NAME)', () => {
  it('defaults to family_secret_santa_2026 when MONGODB_DB_NAME is unset or blank', () => {
    delete process.env.MONGODB_DB_NAME;
    expect(getEnv().mongodbDbName).toBe(DEFAULT_MONGODB_DB_NAME);
    expect(getEnv().mongodbDbName).toBe('family_secret_santa_2026');

    process.env.MONGODB_DB_NAME = '   ';
    expect(getEnv().mongodbDbName).toBe('family_secret_santa_2026');
  });

  it('uses MONGODB_DB_NAME when provided and validates against invalid database names', () => {
    process.env.MONGODB_URI = 'mongodb://localhost:27017';
    process.env.MONGODB_DB_NAME = 'family_secret_santa_2026_test';
    expect(validateEnv().mongodbDbName).toBe('family_secret_santa_2026_test');

    process.env.MONGODB_DB_NAME = 'invalid db name!';
    expect(() => validateEnv()).toThrow(/MONGODB_DB_NAME/);
  });

  it('connects Mongoose to family_secret_santa_2026 by default and reports it on /api/health', async () => {
    delete process.env.MONGODB_DB_NAME;
    const conn = await connectDB(replSet.getUri());
    expect(conn.readyState).toBe(1);
    expect(conn.name).toBe('family_secret_santa_2026');

    const app = createApp();
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.database).toBe('connected');
    expect(health.body.databaseName).toBe('family_secret_santa_2026');
  });

  it('connects exclusively to family_secret_santa_2026_test when MONGODB_DB_NAME is set and isolates collections', async () => {
    process.env.MONGODB_DB_NAME = 'family_secret_santa_2026_test';
    const conn = await connectDB(replSet.getUri());
    expect(conn.name).toBe('family_secret_santa_2026_test');

    await Event.init();
    const testEvent = await getOrCreateActiveEvent();
    expect(testEvent.eventName).toBe('Family Christmas Party 2026');
    expect(mongoose.connection.db.databaseName).toBe('family_secret_santa_2026_test');

    const app = createApp();
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.databaseName).toBe('family_secret_santa_2026_test');

    // Verify default production database remained untouched (no Event created in it)
    const prodDb = mongoose.connection.client.db('family_secret_santa_2026');
    const prodEventsCount = await prodDb.collection('events').countDocuments();
    expect(prodEventsCount).toBe(0);
  });
});
