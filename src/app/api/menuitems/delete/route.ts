import { updateTable } from "@/utils/db/updateTable";
import {deleteFromTable} from "@/utils/db/delete";

const allowedTables = new Set([
	'incoming_shipments',
	'inventory',
	'menu_items',
	'menu_items_inventory_connector',
	'order_menu_item_connector',
	'orders',
	'team_members',
	'transactions',
	'zreport',
]);

export async function POST(request: { url: string | URL; json: () => any; }) {
	const { searchParams } = new URL(request.url);

	try {
		const body = await request.json();

		if (!body || typeof body !== 'object' || Array.isArray(body)) {
			return Response.json({ error: 'Request body must be a JSON object' }, { status: 400 });
		}

		const columns = Object.keys(body);
		const values = Object.values(body);

		if (columns.length === 0) {
			return Response.json({ error: 'No fields provided' }, { status: 400 });
		}

		const result = await deleteFromTable(body["tableName"], body["conditionCol"], body["conditionVal"]);

		console.log(result);

		return Response.json("success", {status:201});
	} catch (error: any) {
		console.error('DB INSERT ERROR:', error);
		return Response.json(
			{
				error: error.message,
				code: error.code || null,
				detail: error.detail || null,
			},
			{ status: 500 }
		);
	}
}