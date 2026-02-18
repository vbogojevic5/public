import path from 'path';
import { z } from 'zod';
import dotenv from 'dotenv';


const rootEnv = path.resolve(__dirname, '../../../.env');
dotenv.config({ path: rootEnv });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('5000'),
  DATABASE_URL: z.string().min(1),
  
  
  JWT_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().default('30m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  JWT_REFRESH_SECRET: z.string().min(32),
  
  
  BCRYPT_ROUNDS: z.string().default('12'),
  RATE_LIMIT_WINDOW_MS: z.string().default('900000'),
  RATE_LIMIT_MAX_REQUESTS: z.string().default('100'),
  CORS_ORIGIN_MOBILE: z.string().url(),
  CORS_ORIGIN_WEB: z.string().url(),
  
  
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_FILE_SIZE: z.string().default('5242880'),
  ALLOWED_FILE_TYPES: z.string().default('jpg,jpeg,png,webp'),
});

const env = envSchema.parse(process.env);

export default env;
