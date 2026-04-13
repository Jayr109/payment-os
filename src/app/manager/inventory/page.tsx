import ManagerHeader from "@/app/manager/shared/managerHeader";
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator} from "@/components/ui/breadcrumb";

import DataTable from "@/components/dataTable";
import pg from "pg";
import dotenv from "dotenv";
import path from "path";
import {columns, InventoryItem, InventoryTable} from "@/app/manager/inventory/columns";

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

async function TEMPGET(request: { url: string }) {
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

async function getEmployees(): Promise<InventoryItem[]> {
	const drinksResponse = await TEMPGET({url: "https://localhost:3000/api/data?table=inventory"});
	const drinksResponseJson = await drinksResponse.json();
	return Array.isArray(drinksResponseJson) ? drinksResponseJson : [];
}

export default async function MenuItemsPage() {
	const menuItems = await getEmployees();
	console.log(menuItems);

	return (
		<main className={"flex flex-col w-full"}>
			<ManagerHeader breadcrumbs={
				<Breadcrumb>
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink href="/manager" className="align-center">
								Manager
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator/>
						<BreadcrumbItem>
							Restaurant
						</BreadcrumbItem>
						<BreadcrumbSeparator/>
						<BreadcrumbItem>
							<BreadcrumbLink href="/manager/inventory" className="align-center">
								Inventory
							</BreadcrumbLink>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
			}/>
			<div className="shrink-0 max-h-128 mx-4 my-4 rounded-lg border overflow-auto">
				<InventoryTable data={menuItems}/>
			</div>
			<div className="">
				test
			</div>
		</main>
	)
}