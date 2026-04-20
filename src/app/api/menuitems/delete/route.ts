import { allowedTables, deleteRow } from '@/app/api/db';

export const runtime = 'nodejs';

export async function POST(request: { url: string | URL; json: () => any }) {
	try {
		const body = await request.json();

		if (!body || typeof body !== 'object' || Array.isArray(body)) {
			return Response.json({ error: 'Request body must be a JSON object' }, { status: 400 });
		}

		if (Object.keys(body).length === 0) {
			return Response.json({ error: 'No fields provided' }, { status: 400 });
		}

		if (!allowedTables.has(body["tableName"])) {
			return Response.json({ error: 'Invalid table name' }, { status: 400 });
		}

		await deleteRow(body["tableName"], body["conditionCol"], body["conditionVal"]);

		return Response.json("success", { status: 201 });
	} catch (error: any) {
		return Response.json(
			{ error: error.message, code: error.code || null, detail: error.detail || null },
			{ status: 500 }
		);
	}
}
