import ManagerHeader from "@/app/manager/shared/managerHeader";
import {Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator} from "@/components/ui/breadcrumb";

import { columns, MenuItem } from "@/app/manager/restaurant/menuitems/columns";
import DataTable from "@/components/ui/dataTable";
import pg from "pg";
import dotenv from "dotenv";
import path from "path";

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

async function getMenuItems(): Promise<MenuItem[]> {
	const drinksResponse = await GET({url: "https://localhost:3000/api/data?table=menu_items"});
	const drinksResponseJson = drinksResponse.json();
	return drinksResponseJson;
}

export default async function MenuItemsPage() {
	const menuItems = await getMenuItems();

	return (
		<main className="flex flex-col w-full">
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
							<BreadcrumbLink href="/manager/restaurant/menuitems" className="align-center">
								Menu Items
							</BreadcrumbLink>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
			}/>
			<div className="container py-10">
				<DataTable columns={columns} data={menuItems}/>
			</div>
		</main>
	)
}