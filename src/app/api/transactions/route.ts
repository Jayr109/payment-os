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

// View

export async function view10Transactions() {
  try {
	const result = await pool.query("SELECT * FROM transactions FETCH FIRST 10 ROWS ONLY");
	return Response.json(result.rows);
  } catch (error: any){
	console.error('DB ERROR:', error.message);
	return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function viewTransaction(id: number) {
	const query = 'SELECT * FROM transactions WHERE id=$1';
	try {
		const result = await pool.query(query, [id]);
		return Response.json(result.rows);
	} catch (error: any) {
		console.error('DB ERROR:', error.message);
		return Response.json({error:error.message}, {status: 500});
	}
}

export async function viewTotalRevenue(uid: number): Promise<number | null> {
  try {
    const result = await pool.query(
      'SELECT total_revenue FROM employees WHERE uid = $1',
      [uid]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0].total_revenue;
  } catch (error: any) {
    console.error('DB ERROR:', error.message);
    throw error;
  }
}

export async function insertMItem(id: number, name: string, cost: number) {
	
}