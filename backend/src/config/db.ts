import mongoose from 'mongoose';
import { env } from './env';

let memoryServer: { getUri: () => string; stop: () => Promise<boolean> } | null = null;

export async function connectDatabase(customUri?: string): Promise<string> {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection.host;
  }

  let uri = customUri || env.mongodbUri;

  if (!uri && env.useMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('[DB] Started local in-memory MongoDB instance for development');
  }

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Configure MONGODB_URI in backend/.env (or set USE_MEMORY_DB=true for local development).'
    );
  }

  await mongoose.connect(uri);
  return uri;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
