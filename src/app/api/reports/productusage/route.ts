import { NextRequest } from "next/server";
import { getProductUsage } from "@/app/api/db";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
	const { searchParams } = new URL(request.url);
	const from = searchParams.get("from");
	const to = searchParams.get("to");

	if (!from || !to) {
		return Response.json({ error: "Missing from or to query params" }, { status: 400 });
	}

	try {
		const rows = await getProductUsage(from, to);
		return Response.json(rows);
	} catch (error: any) {
		return Response.json({ error: error.message }, { status: 500 });
	}
}
