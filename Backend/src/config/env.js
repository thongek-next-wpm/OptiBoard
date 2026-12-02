import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DB_CLIENT: z.enum(['sqlite', 'postgres']).default(process.env.DATABASE_URL ? 'postgres' : 'sqlite'),
  SQLITE_PATH: z.string().default('./optiboard.db'),
  DATABASE_URL: z
    .string()
    .default('postgresql://postgres:postgres@localhost:5432/optiboard'),
  JWT_SECRET: z.string().min(8).default('dev-secret-change-in-production'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
});

export const env = envSchema.parse(process.env);
