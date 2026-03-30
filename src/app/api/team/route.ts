import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';

export const runtime = 'nodejs';

dotenv.config({ path: path.join(process.cwd(), 'db_cred.env') });

console.log({
  DB_HOST: process.env.DB_HOST,
  DB_USER: process.env.DB_USER,
  DB_NAME: process.env.DB_NAME,
  passwordLoaded: !!process.env.DB_PASSWORD,
});

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT || 5432),
  ssl: {
    rejectUnauthorized: false
  }
});

export async function GET() {
  try {
    const result = await pool.query("SELECT * FROM menu_items");
    return Response.json(result.rows);
  } catch (error: any){
    console.error('DB ERROR:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

async function getItemCostById(id: number): Promise<number | null> {
  try {
    const result = await pool.query(
      'SELECT cost FROM menu_items WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0].cost;
  } catch (error: any) {
    console.error('DB ERROR:', error.message);
    throw error;
  }
}

