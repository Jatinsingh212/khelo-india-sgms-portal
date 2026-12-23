/* Reads the settings (.env). On the first run on a PC, .env is made from .env.example. */
import { existsSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function loadEnv() {
  process.chdir(ROOT);
  if (!existsSync('.env') && existsSync('.env.example')) { copyFileSync('.env.example', '.env'); console.log('[setup] .env made from .env.example'); }
  try { process.loadEnvFile('.env'); } catch {}
  return process.env;
}

export const embedded = env => String(env.DB_EMBEDDED || '').toLowerCase() === 'true';
