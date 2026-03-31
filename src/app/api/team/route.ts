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
    const result = await pool.query("SELECT * FROM team_members");
    return Response.json(result.rows);
  } catch (error: any){
    console.error('DB ERROR:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

async function getItemCostById(number: number): Promise<number | null> {
  try {
    const result = await pool.query(
      'SELECT cost FROM menu_items WHERE number = $1',
      [number]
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

// Structure for delete function (deletes a single row in a table)
export async function DELETE(request: Request) {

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
      'DELETE FROM team_members WHERE name = $1', // team_members added as a placeholder for other tables 
      [id]                                        
    );

    if (result.rowCount === 0) {
      console.log(`No member found with id: ${id}`);
      return Response.json(
        { success: false, message: `No member found with id: ${id}` },
        { status: 404 }        
      );
    }

    console.log(`SUCCESS: Deleted member '${id}'`);
    return Response.json({
      success: true,
      message: `Member '${id}' deleted successfully.`
    });

  } catch (error: any) {
    console.error(`FAILURE: Could not delete member — ${error.message}`);
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }                        // 500 = Internal Server Error
    );
  }
}

