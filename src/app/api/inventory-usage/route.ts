import { NextRequest } from "next/server";
import { recordInventoryUsage } from "@/app/api/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
	try {
		const body = await request.json();
		const menuItemIds: number[] = body.menuItemIds;

		if (!Array.isArray(menuItemIds) || menuItemIds.length === 0) {
			return Response.json({ error: "menuItemIds must be a non-empty array" }, { status: 400 });
		}

		const inserted = await recordInventoryUsage(menuItemIds);
		return Response.json({ inserted });
	} catch (error: any) {
		return Response.json({ error: error.message }, { status: 500 });
	}
}
