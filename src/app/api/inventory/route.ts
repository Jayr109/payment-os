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

export async function viewAllIItems() {
  try {
	const result = await pool.query("SELECT * FROM inventory");
	return Response.json(result.rows);
  } catch (error: any) {
	console.error('DB ERROR:', error.message);
	return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function viewIItem(id: number) {
	const query = 'SELECT * FROM inventory WHERE id=$1';
	try {
		const result = await pool.query(query, [id]);
		return Response.json(result.rows);
	} catch (error: any) {
		console.error('DB ERROR:', error.message);
		return Response.json({error:error.message}, {status: 500});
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

export async function updateIItem(id: number, name: string, cost: number) {
  const query = 'UPDATE inventory SET name=$1, cost=$2 WHERE id=$3 RETURNING *';
  try {
    const result = await pool.query(query, [name, cost, id]);

    if (result.rowCount === 0) {
      console.log(`No inventory item found with id: ${id}`);
      return Response.json(
        { success: false, message: `No inventory item found with id: ${id}` },
        { status: 404 }
      );
    }

    console.log(`SUCCESS: Updated inventory item '${id}'`);
    return Response.json({ success: true, item: result.rows[0] });
  } catch (error: any) {
    console.error(`FAILURE: Could not update inventory item |--| ${error.message}`);
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function updateIItemField(id: number, field: string, value: unknown) {
  const ALLOWED_COLUMNS = ['name', 'cost'];
  if (!ALLOWED_COLUMNS.includes(field)) {
    return Response.json(
      { error: `Invalid field: '${field}'. Allowed fields: ${ALLOWED_COLUMNS.join(', ')}` },
      { status: 400 }
    );
  }

  const query = `UPDATE inventory SET ${field}=$1 WHERE id=$2 RETURNING *`;
  try {
    const result = await pool.query(query, [value, id]);

    if (result.rowCount === 0) {
      console.log(`No inventory item found with id: ${id}`);
      return Response.json(
        { success: false, message: `No inventory item found with id: ${id}` },
        { status: 404 }
      );
    }

    console.log(`SUCCESS: Updated field '${field}' on inventory item '${id}'`);
    return Response.json({ success: true, item: result.rows[0] });
  } catch (error: any) {
    console.error(`FAILURE: Could not update field |--| ${error.message}`);
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function deleteIItem(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return Response.json(
      { error: 'Missing required field: id' },
      { status: 400 }
    );
  }

  try {
    const result = await pool.query(
      'DELETE FROM inventory WHERE id = $1',
      [id]
    );

    if (result.rowCount === 0) {
      console.log(`No inventory item found with id: ${id}`);
      return Response.json(
        { success: false, message: `No inventory item found with id: ${id}`},
        { status: 404 }
      );
    }

    console.log(`SUCCESS: Deleted inventory item '${id}'`);
    return Response.json({
      success: true,
      message: `Inventory item '${id}' deleted successfully.`
    });
  } catch (error:any) {
    console.error(`FAILURE: Could not delete inventory item |--| ${error.message}`);
    return Response.json(
      {success: false, error: error.message },
      { status: 500 }
    );
  }
}