import { allowedTables, queryTable, insertRow } from '@/app/api/db';

export const runtime = 'nodejs';

export async function GET(request: { url: string | URL }) {
  const { searchParams } = new URL(request.url);
  const table = searchParams.get('table') || 'inventory';

  if (!allowedTables.has(table)) {
    return Response.json({ error: 'Invalid table name' }, { status: 400 });
  }

  try {
    const rows = await queryTable(table);
    return Response.json(rows);
  } catch (error: any) {
    return Response.json(
      { error: error.message, code: error.code || null, detail: error.detail || null },
      { status: 500 }
    );
  }
}

export async function POST(request: { url: string | URL; json: () => any }) {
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

    if (Object.keys(body).length === 0) {
      return Response.json({ error: 'No fields provided' }, { status: 400 });
    }

    const row = await insertRow(table, body);
    return Response.json(row, { status: 201 });
  } catch (error: any) {
    return Response.json(
      { error: error.message, code: error.code || null, detail: error.detail || null },
      { status: 500 }
    );
  }
}
