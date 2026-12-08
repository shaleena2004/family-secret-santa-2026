import mongoose from 'mongoose';
import { DEFAULT_MONGODB_DB_NAME, getEnv } from './env.js';

export async function connectDB(uri, dbName = undefined) {
  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  const resolvedDbName =
    (typeof dbName === 'string' && dbName.trim()) ||
    getEnv().mongodbDbName ||
    DEFAULT_MONGODB_DB_NAME;

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    dbName: resolvedDbName,
    serverSelectionTimeoutMS: 10000,
  });

  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
