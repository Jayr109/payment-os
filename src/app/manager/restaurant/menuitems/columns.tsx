"use client"

import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
	host: process.env.DB_HOST,
	user: process.env.DB_USER,
	password: process.env.DB_PASSWORD,
	database: process.env.DB_NAME,
	port: Number(process.env.DB_PORT || 5432),
	ssl: {
		rejectUnauthorized: false,
	},
});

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
	const table = searchParams.get('table');

	if (!table || !allowedTables.has(table)) {
		return Response.json({ error: 'Invalid or missing table name' }, { status: 400 });
	}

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

		// Build a parameterized query: INSERT INTO table (col1, col2) VALUES ($1, $2) RETURNING *
		const columnList = columns.map((c) => `"${c}"`).join(', ');
		const paramList = columns.map((_, i) => `$${i + 1}`).join(', ');

		const query = `INSERT INTO ${table} (${columnList}) VALUES (${paramList}) RETURNING *`;
		const result = await pool.query(query, values);

		return Response.json(result.rows[0], { status: 201 });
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

export function setMenuItemActive(menuItemId: number, active: boolean) {
	const drinksResponse = await POST({
		url: "https://localhost:3000/api/data?table=menu_items",
		json: {

		}
	});
	const drinksResponseJson = await drinksResponse.json();
}

import { Checkbox } from "@/components/ui/checkbox";
import { ColumnDef } from "@tanstack/react-table";

export type MenuItem = {
	id: number,
	itemname: string,
	cost: number,
	active: boolean
}



export const columns: ColumnDef<MenuItem>[] = [
	{
		accessorKey: "id",
		header: "ID",
	},
	{
		accessorKey: "itemname",
		header: "Name",
	},
	{
		accessorKey: "cost",
		header: "Cost",
	},
	{
		accessorKey: "active",
		header: "Active",
		cell: ({ row }) => {
			return (
				<Checkbox/>
			)
		}
	},
];

