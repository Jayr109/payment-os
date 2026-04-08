import { NextRequest } from "next/server";
import pool from "@/lib/db";

export const runtime = "nodejs";

// POST body: { menuItemIds: number[] }
// For each menu item, looks up which inventory items it uses via
// menu_items_inventory_connector and inserts a row into inventory_usage.
export async function POST(request: NextRequest) {
	try {
		const body = await request.json();
		const menuItemIds: number[] = body.menuItemIds;

		if (!Array.isArray(menuItemIds) || menuItemIds.length === 0) {
			return Response.json({ error: "menuItemIds must be a non-empty array" }, { status: 400 });
		}

		// Look up all inventory items used by the ordered menu items
		const connectorResult = await pool.query<{ inventoryid: number }>(
			`SELECT inventoryid FROM menu_items_inventory_connector
			 WHERE menuitemid = ANY($1::int[])`,
			[menuItemIds]
		);

		if (connectorResult.rows.length === 0) {
			return Response.json({ inserted: 0 });
		}

		// Insert one inventory_usage row per ingredient consumed (quantity = 1 per use)
		const values = connectorResult.rows
			.map((_, i) => `($${i + 1}, 1, NOW())`)
			.join(", ");
		const params = connectorResult.rows.map((r) => r.inventoryid);

		await pool.query(
			`INSERT INTO inventory_usage (inventoryid, quantity, usedat) VALUES ${values}`,
			params
		);

		return Response.json({ inserted: connectorResult.rows.length });
	} catch (error: any) {
		console.error("inventory-usage error:", error.message);
		return Response.json({ error: error.message }, { status: 500 });
	}
}
