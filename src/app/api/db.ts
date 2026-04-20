import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';

export const runtime = 'nodejs';

dotenv.config({ path: path.join(process.cwd(), 'db_cred.env') });

export const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT || 5432),
  ssl: {
    rejectUnauthorized: false
  }
});