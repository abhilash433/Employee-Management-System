import dns from 'dns';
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

  try {
    await mongoose.connect(uri);
  } catch (err) {
    // Some local/ISP DNS resolvers refuse SRV lookups required by mongodb+srv:// URIs.
    // Fall back to public DNS resolvers and retry once.
    if (
      uri.startsWith('mongodb+srv://') &&
      err instanceof Error &&
      'syscall' in err &&
      (err as { syscall?: string }).syscall === 'querySrv'
    ) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      await mongoose.connect(uri);
    } else {
      throw err;
    }
  }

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
