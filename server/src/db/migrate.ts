import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function resolveSchemaPath(): Promise<string> {
  const candidates = [
    path.resolve(__dirname, 'schema.sql'),
    path.resolve(__dirname, '../../src/db/schema.sql'),
    path.join(process.cwd(), 'server/src/db/schema.sql'),
    path.join(process.cwd(), 'server/dist/db/schema.sql'),
  ];
  for (const candidate of candidates) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // Continue checking candidates
    }
  }
  throw new Error('Could not locate server/src/db/schema.sql');
}

export async function runMigrations(): Promise<void> {
  const schemaPath = await resolveSchemaPath();
  const sql = await fs.readFile(schemaPath, 'utf-8');
  await pool.query(sql);
}

if (process.argv[1] && process.argv[1].endsWith('migrate.ts')) {
  runMigrations()
    .then(() => {
      console.log('PostgreSQL schema migration completed successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
