import pg from 'pg';
import { env } from '../config/env.js';

const { Pool, types } = pg;

// Return numeric(12,2) / numeric(14,2) as JS numbers for clean JSON arithmetic
types.setTypeParser(types.builtins.NUMERIC, (val: string) =>
  val === null ? null : Number(val)
);

const isLocalDb =
  env.databaseUrl.includes('localhost') ||
  env.databaseUrl.includes('127.0.0.1') ||
  env.databaseUrl.includes('sslmode=disable');

export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: process.env.VERCEL ? 5 : 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 8000,
  ssl: isLocalDb ? false : { rejectUnauthorized: false },
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

export async function withTransaction<T>(
  fn: (client: pg.PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
