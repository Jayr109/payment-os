import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';

export const runtime = 'nodejs';

dotenv.config({ path: path.join(process.cwd(), '.env') });

// console.log({
//   DB_HOST: process.env.DB_HOST,
//   DB_USER: process.env.DB_USER,
//   DB_NAME: process.env.DB_NAME,
//   passwordLoaded: !!process.env.DB_PASSWORD,
// });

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
  'inventory_usage',
  'menu_items',
  'menu_items_inventory_connector',
  'order_menu_item_connector',
  'orders',
  'employees',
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

export async function POST(request: { url: string | URL; json: () => any; }) {
  const { searchParams } = new URL(request.url);
  const table = searchParams.get('table');

  if (!table || !allowedTables.has(table)) {
    return Response.json({ error: 'Invalid or missing table name' }, { status: 400 });
  }

  try {
    const body = await request.json();

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return Response.json({ error: 'Request body must be a JSON object' }, { status: 400 });
    }

    const columns = Object.keys(body);
    const values = Object.values(body);

    if (columns.length === 0) {
      return Response.json({ error: 'No fields provided' }, { status: 400 });
    }

    // Build a parameterized query: INSERT INTO table (col1, col2) VALUES ($1, $2) RETURNING *
    const columnList = columns.map((c) => `"${c}"`).join(', ');
    const paramList = columns.map((_, i) => `$${i + 1}`).join(', ');

    const query = `INSERT INTO ${table} (${columnList}) VALUES (${paramList}) RETURNING *`;
    const result = await pool.query(query, values);

    return Response.json(result.rows[0], { status: 201 });
  } catch (error: any) {
    console.error('DB INSERT ERROR:', error);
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