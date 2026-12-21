import { neon } from '@neondatabase/serverless';

let client;
export function database() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured');
  return client ??= neon(process.env.DATABASE_URL);
}
