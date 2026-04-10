import { pool } from '../db';
import { PoolClient } from 'pg';
import { insertOrder } from '../orders/route';

export const runtime = 'nodejs';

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

export async function newTransaction(orderid: string, name: string, cost: number, tip: number, employeeid: string) {
  const query = 'INSERT INTO transactions (id, orderid, name, date, cost, tip, employeeid) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *';
  const id: string = crypto.randomUUID();
  const date: Date = new Date();
  try {
    const result = await pool.query(query, [id, orderid, name, date, cost, tip, employeeid]);
    console.log(`SUCCESS: Inserted inventory item '${id}'`);
    return Response.json(result.rows[0]);
  } catch (error: any) {
    console.error(`FAILURE: Could not insert inventory item |--| ${error.message}`);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

// Inserts a single transaction row and returns it
export async function insertTransaction(o_id: string, name: string, date: Date, cost: number, tip: number, employeeid: string, client: PoolClient) {
  const query = `
    INSERT INTO transactions (id, orderid, name, date, cost, tip, employeeid)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `;
  const t_id = crypto.randomUUID();
  const result = await client.query(query, [t_id, o_id, name, date, cost, tip, employeeid]);
  return result.rows[0];
}

// Atomically creates an order + transaction together
export async function Checkout(name: string, cost: number, tip: number, employeeid: string) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const date = new Date();
    const order = await insertOrder(name, date, client);
    const transaction = await insertTransaction(order.id, name, date, cost, tip, employeeid, client);

    await client.query('COMMIT');

    console.log(`SUCCESS: Added new transaction '${transaction.id}'`);
    console.log(`SUCCESS: Added new pending order '${order.id}'`);

    return Response.json({ transaction, order });
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error(`FAILURE: Could not complete checkout |---| ${error.message}`);
    return Response.json({ error: error.message }, { status: 500 });
  } finally {
    client.release();
  }
}

export async function deleteOrder(request : Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return Response.json(
      { error: 'Missinng required field: id' },
      { status: 400 }
    );
  }

  try {
    const result = await pool.query(
      'DELETE FROM transactions WHERE id = $1',
      [id]
    );

    if (result.rowCount == 0) {
      console.log(`No transaction found with id: ${id}`);
      return Response.json(
        { success: false, message: `No transaction found with id: ${id}`},
        { status: 404 }
      );
    }

    console.log(`SUCCESS: Deleted transaction '${id}'`);
    return Response.json({
      success: true,
      message: `Transaction '${id}' deleted successfully.`
    });
  } catch (error:any) {
    console.error(`FAILURE: Could not delete transaction |--| ${error.message}`);
    return Response.json(
      {success: false, error: error.message },
      { status: 500 }
    );
  }
}