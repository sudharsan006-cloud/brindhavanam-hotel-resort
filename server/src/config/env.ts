import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  databaseUrl:
    process.env.DATABASE_URL ??
    'postgresql://postgres:postgres@localhost:5432/brindhavanam',
  jwtSecret:
    process.env.JWT_SECRET ?? 'brindhavanam_dev_secret_change_in_production',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
};
