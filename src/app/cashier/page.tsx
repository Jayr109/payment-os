import CashierDashboard, {DrinkDetails} from "@/app/cashier/dashboard";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import dotenv from "dotenv";
import path from "path";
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
	'employees',
	'incoming_shipments',
	'inventory',
	'inventory_usage',
	'menu_items',
	'menu_items_inventory_connector',
	'order_menu_item_connector',
	'orders',
	'transactions',
	'zreport',
]);

async function GET(request: { url: string }) {
	const { searchParams } = new URL(request.url);
	const table = searchParams.get('table') || 'inventory';

	if (!allowedTables.has(table)) {
		return Response.json({ error: 'Invalid table name' }, { status: 400 });
	}

	try {
		const result = await pool.query(`SELECT * FROM ${table} LIMIT 50`);
		return Response.json(result.rows);
	} catch (error: any) {
		console.error('DB ERROR:', error);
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

dotenv.config({ path: path.join(process.cwd(), '.env') });

export default async function CashierPage() {
	const session = await getServerSession(authOptions);
	if (!session) {
		redirect("/login?callbackUrl=/cashier");
	}

	// Wraps the client dashboard in a server component to allow us to provide it queried data

	// TODO: this is bad but works for a demo, pull query logic into a util function and call here
	const drinksResponse = await GET({url: "https://localhost:3000/api/data?table=menu_items"});
	const drinksResponseJson = await drinksResponse.json();

	let drinksList:DrinkDetails[] = [];
	if (Array.isArray(drinksResponseJson)) {
		for (let index in drinksResponseJson) {
			let drink = drinksResponseJson[index];
			if (drink && drink.active) {
				drinksList.push({
					drinkId: drink.id,
					displayName: drink.itemname,
					cost: drink.cost,
				});
			}
		}
	}

	return (
		<CashierDashboard drinks={drinksList} employeeId={0}/>
	)
}
