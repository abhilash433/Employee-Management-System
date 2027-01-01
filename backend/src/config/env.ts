import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

function requireEnv(key: string, devFallback: string): string {
  const value = process.env[key];
  if (value && value.trim().length > 0) {
    return value.trim();
  }
  if (isProduction) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return devFallback;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT || 5000),
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  useMemoryDb: process.env.USE_MEMORY_DB === 'true',
  jwtSecret: requireEnv('JWT_SECRET', 'dev-only-jwt-secret-change-in-production-32chars'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  appTimezone: process.env.APP_TIMEZONE || 'Asia/Colombo',
  seedAdminEmail: (process.env.SEED_ADMIN_EMAIL || 'admin@lesstaxi.com').toLowerCase(),
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || 'Admin@123',
  seedAdminName: process.env.SEED_ADMIN_NAME || 'System Administrator',
};
