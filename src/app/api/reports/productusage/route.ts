import { NextRequest } from "next/server";
import pool from "@/lib/db";

export const runtime = "nodejs";

interface UsageRow {
	itemname: string;
	total_used: string;
}

export async function GET(request: NextRequest) {
	const { searchParams } = new URL(request.url);
	const from = searchParams.get("from");
	const to = searchParams.get("to");

	if (!from || !to) {
		return Response.json({ error: "Missing from or to query params" }, { status: 400 });
	}

	try {
		const result = await pool.query<UsageRow>(`
			SELECT i.itemname, COALESCE(SUM(u.quantity), 0) AS total_used
			FROM inventory_usage u
			JOIN inventory i ON u.inventoryid = i.id
			WHERE u.usedat BETWEEN $1 AND ($2::date + INTERVAL '1 day')
			GROUP BY i.itemname
			ORDER BY total_used DESC
		`, [from, to]);

		return Response.json(result.rows);
	} catch (error: any) {
		return Response.json({ error: error.message }, { status: 500 });
	}
}
