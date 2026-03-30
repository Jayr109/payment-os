import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';

export const runtime = 'nodejs';

dotenv.config({ path: path.join(process.cwd(), '.env') });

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
    rejectUnauthorized: false,
  },
});

const allowedTables = new Set([
  'incoming_shipments',
  'inventory',
  'menu_items',
  'menu_items_inventory_connector',
  'order_menu_item_connector',
  'orders',
  'team_members',
  'transactions',
  'zreport',
]);

export async function GET(request: { url: string | URL; }) {
  const { searchParams } = new URL(request.url);
  const table = searchParams.get('table') || 'inventory';

  if (!allowedTables.has(table)) {
    return Response.json({ error: 'Invalid table name' }, { status: 400 });
  }

  try {
    const result = await pool.query(`SELECT * FROM ${table} LIMIT 50`);
    return Response.json(result.rows);
  } catch (error: any) {
    console.error('DB ERROR:', error);
    return Response.json(
      {
        error: error.message,
        code: error.code || null,
        detail: error.detail || null,
      },
      { status: 500 }
    );
  }
}