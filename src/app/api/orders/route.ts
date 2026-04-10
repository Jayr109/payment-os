import { PoolClient } from "pg";
import { pool } from '../db';

export const runtime = 'nodejs';

// View

export async function viewFirst10Orders() {
  try {
	const result = await pool.query("SELECT * FROM orders FETCH FIRST 10 ROWS ONLY");
	return Response.json(result.rows);
  } catch (error: any){
	console.error('DB ERROR:', error.message);
	return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function viewOrder(id: number) {
	const query = 'SELECT * FROM orders WHERE id=$1';
	try {
		const result = await pool.query(query, [id]);
		return Response.json(result.rows);
	} catch (error: any) {
		console.error('DB ERROR:', error.message);
		return Response.json({error:error.message}, {status: 500});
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
      'DELETE FROM orders WHERE id = $1',
      [id]
    );

    if (result.rowCount == 0) {
      console.log(`No order found with id: ${id}`);
      return Response.json(
        { success: false, message: `No order found with id: ${id}`},
        { status: 404 }
      );
    }

    console.log(`SUCCESS: Deleted menu item '${id}'`);
    return Response.json({
      success: true,
      message: `Order '${id}' deleted successfully.`
    });
  } catch (error:any) {
    console.error(`FAILURE: Could not delete order |--| ${error.message}`);
    return Response.json(
      {success: false, error: error.message },
      { status: 500 }
    );
  }
}