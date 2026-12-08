import { validateEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { getOrCreateActiveEvent } from './services/eventService.js';
import { Assignment } from './models/Assignment.js';
import { createApp } from './app.js';

async function startServer() {
  const env = validateEnv();

  const connection = await connectDB(env.mongodbUri, env.mongodbDbName);
  await Assignment.syncIndexes();
  await getOrCreateActiveEvent();

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(
      `Family Secret Santa 2026 API listening on port ${env.port} (${env.nodeEnv}, db: ${connection.name})`,
    );
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start backend server:', err.message || err);
  process.exit(1);
});
