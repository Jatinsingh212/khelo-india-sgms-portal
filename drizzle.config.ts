import { defineConfig } from 'drizzle-kit';

try { process.loadEnvFile('.env'); } catch {}
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/lib/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL || 'postgres://sgms:sgms@127.0.0.1:54329/sgms' }
});
