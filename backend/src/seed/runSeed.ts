import { connectDatabase, disconnectDatabase } from '../config/db';
import { seedInitialData } from './seedData';

async function run() {
  try {
    await connectDatabase();
    await seedInitialData();
    console.log('[Seed] Database seeding complete.');
  } catch (err) {
    console.error('[Seed] Seeding failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

void run();
