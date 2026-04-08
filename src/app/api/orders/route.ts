import { PoolClient } from "pg";
import { pool } from '../db';

export const runtime = 'nodejs';

// View

export async function viewAllEmployees() {
  try {
	const result = await pool.query("SELECT * FROM orders");
	return Response.json(result.rows);
  } catch (error: any){
	console.error('DB ERROR:', error.message);
	return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function viewOneEmployee(id: number) {
	const query = 'SELECT * FROM employees WHERE id=$1';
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

// Checkout

// Inserts a single order row and returns it
export async function insertOrder(name: string, date: Date, client: PoolClient) {
  const query = `
    INSERT INTO orders (id, name, status, createdat)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `;
  const o_id = crypto.randomUUID();
  const status = 'Pending';
  const result = await client.query(query, [o_id, name, status, date]);
  return result.rows[0];
}