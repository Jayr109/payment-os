import { pool } from '../db';

export const runtime = 'nodejs';

// View

export async function viewAllEmployees() {
  try {
	const result = await pool.query("SELECT * FROM employees");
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

export async function updateEmployeeStatus(id : number, status : string) {

	const query = 'UPDATE employees SET status = $1 WHERE uid = $2 RETURNING *';
  try {
    const result = await pool.query(query, [status, id])
    if (result.rowCount === 0) {
     console.log(`No employee found with id: ${id}`);
      return Response.json(
        { success: false, message: `No employee found with id: ${id}` },
        { status: 404 }
      );
    }

    console.log(`SUCCESS: Updated employee status '${id}'`);
    return Response.json({ success: true, item: result.rows[0] });
  } catch (error: any) {
    console.error(`FAILURE: Could not update employee status |--| ${error.message}`);
    return Response.json({ success: false, error: error.message }, { status: 500 });
  } 
}

