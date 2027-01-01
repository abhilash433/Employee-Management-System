import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { seedInitialData } from './seed/seedData';

async function startServer() {
  try {
    await connectDatabase();
    console.log('[DB] Connected to MongoDB successfully');

    // Auto-seed sample data when running in zero-config memory-db mode
    if (env.useMemoryDb) {
      await seedInitialData();
      console.log('[Seed] Populated in-memory database with default Admin & sample Employees');
    }

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(`[API] Server listening on http://localhost:${env.port} (${env.nodeEnv})`);
    });

    const shutdown = async (signal: string) => {
      console.log(`\n[API] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
  } catch (err) {
    console.error('[API] Failed to start server:', err);
    process.exit(1);
  }
}

void startServer();
