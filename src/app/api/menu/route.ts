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

export async function viewAllMItem() {
  try {
	const result = await pool.query("SELECT * FROM menu_items");
	return Response.json(result.rows);
  } catch (error: any){
	console.error('DB ERROR:', error.message);
	return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function viewMItem(id: number) {
	// For example, fetch data from your DB here
	const query = 'SELECT * FROM menu_items WHERE id=$1';
	try {
		const result = await pool.query(query, [id]);
		return Response.json(result.rows);
	} catch (error: any) {
		console.error('DB ERROR:', error.message);
		return Response.json({error:error.message}, {status: 500});
	}
}

export async function viewItemCost(id: number): Promise<number | null> {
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

export async function insertIItem(id: number, name: string, cost: number) {
  const query = 'INSERT INTO inventory (id, name, cost) VALUES ($1, $2, $3) RETURNING *';
  try {
    const result = await pool.query(query, [id, name, cost]);
    console.log(`SUCCESS: Inserted inventory item '${id}'`);
    return Response.json(result.rows[0]);
  } catch (error: any) {
    console.error(`FAILURE: Could not insert inventory item |--| ${error.message}`);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function deleteMItem(request: Request) {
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
      'DELETE FROM menu_items WHERE id = $1',
      [id]
    );

    if (result.rowCount == 0) {
      console.log(`No menu item found with id: ${id}`);
      return Response.json(
        { success: false, message: `No menu item found with id: ${id}`},
        { status: 404 }
      );
    }

    console.log(`SUCCESS: Deleted menu item '${id}'`);
    return Response.json({
      success: true,
      message: `Menu item '${id}' deleted successfully.`
    });
  } catch (error:any) {
    console.error(`FAILURE: Could not delete menu item |--| ${error.message}`);
    return Response.json(
      {success: false, error: error.message },
      { status: 500 }
    );
  }
}